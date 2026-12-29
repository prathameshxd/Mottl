"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface BadgeProps {
  /** What the button is called, such as "Asha Rao's pass". */
  label: string
  front: React.ReactNode
  back: React.ReactNode
  /** Printed along the strap. */
  strap?: string
  /** Any CSS colours. */
  strapColour?: string
  strapInk?: string
  className?: string
}

const LINKS = 11

/** A pass on a real strap. Drag it, throw it, let it swing. Tap to turn it over. */
export function Badge({ label, front, back, strap = "", strapColour = "#e8391d", strapInk = "#fff4e6", className }: BadgeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const card = React.useRef<HTMLButtonElement>(null)
  const paths = React.useRef<(SVGPathElement | null)[]>([])
  const [turned, setTurned] = React.useState(false)
  const flipped = React.useRef(false)
  const engine = React.useRef({ wake: () => {}, hold: (_x: number, _y: number, _first: boolean) => {}, drop: (_vx: number, _vy: number) => {} })
  const id = React.useId()

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    // A chain of points. The last one is the middle of the pass, on a stiff arm.
    const pts = Array.from({ length: LINKS + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 }))
    let link = 16
    let arm = 190
    let frame = 0
    let last = 0
    let left = 0
    let grip: { x: number; y: number; ox: number; oy: number } | null = null
    let twist = 0
    let twisting = 0
    const box = () => el.getBoundingClientRect()

    const draw = () => {
      const hook = pts[LINKS - 1]
      const mid = pts[LINKS]
      const angle = Math.atan2(mid.x - hook.x, mid.y - hook.y)
      if (card.current) card.current.style.transform = `translate(${hook.x}px, ${hook.y}px) rotate(${-angle}rad) rotateY(${twist}deg)`
      const w = el.clientWidth / 2
      let d = `M${w + pts[0].x} ${pts[0].y - 30}`
      for (let i = 0; i < LINKS - 1; i++) d += `Q${(w + pts[i].x).toFixed(1)} ${pts[i].y.toFixed(1)} ${(w + (pts[i].x + pts[i + 1].x) / 2).toFixed(1)} ${((pts[i].y + pts[i + 1].y) / 2).toFixed(1)}`
      d += `L${(w + hook.x).toFixed(1)} ${hook.y.toFixed(1)}`
      paths.current.forEach((p) => p?.setAttribute("d", d))
    }
    const step = (dt: number) => {
      for (let i = 1; i <= LINKS; i++) {
        const p = pts[i]
        const heavy = i === LINKS
        const vx = (p.x - p.px) * (heavy ? 0.9975 : 0.985)
        const vy = (p.y - p.py) * (heavy ? 0.9975 : 0.985)
        p.px = p.x
        p.py = p.y
        p.x += vx
        p.y += vy + 2600 * dt * dt
      }
      if (grip) {
        const m = pts[LINKS]
        m.x += (grip.x - m.x) * 0.35
        m.y += (grip.y - m.y) * 0.35
      }
      for (let k = 0; k < 14; k++) {
        pts[0].x = 0
        pts[0].y = 0
        for (let i = 0; i < LINKS; i++) {
          const a = pts[i]
          const b = pts[i + 1]
          const stiff = i === LINKS - 1
          const long = stiff ? arm : link
          const dx = b.x - a.x
          const dy = b.y - a.y
          const far = Math.hypot(dx, dy) || 0.01
          // Cloth can go slack. The pass can't.
          if (!stiff && far < long) continue
          const off = (far - long) / far
          // The pass weighs far more than the strap, so the strap does most of the moving.
          const wa = i === 0 ? 0 : 1
          const wb = i + 1 === LINKS ? 0.09 : 1
          const sum = wa + wb
          a.x += (dx * off * wa) / sum
          a.y += (dy * off * wa) / sum
          b.x -= (dx * off * wb) / sum
          b.y -= (dy * off * wb) / sum
        }
      }
    }
    const loop = (now: number) => {
      left += Math.min(0.05, (now - last) / 1000)
      last = now
      const dt = 1 / 240
      while (left > dt) {
        step(dt)
        left -= dt
        const mid = pts[LINKS]
        const goal = flipped.current ? 180 : 0
        // Swinging sideways twists it.
        twisting += ((goal - twist) * 46 - twisting * 4.4 + (mid.x - mid.px) * 240 * (grip ? 0.6 : 0.22)) * dt
        twist += twisting * dt
      }
      const mid = pts[LINKS]
      const moving = Math.hypot(mid.x - mid.px, mid.y - mid.py) * 240
      const goal = flipped.current ? 180 : 0
      const busy = grip || moving > 1.6 || Math.abs(mid.x) > 0.7 || Math.abs(twisting) > 0.8 || Math.abs(goal - twist) > 0.4
      if (!busy) twist = goal
      draw()
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    const settle = () => {
      let y = 0
      pts.forEach((p, i) => {
        if (i) y += i === LINKS ? arm : link
        p.x = p.px = 0
        p.y = p.py = y
      })
    }
    const wake = () => {
      if (calm.matches && !grip) {
        settle()
        twist = flipped.current ? 180 : 0
        twisting = 0
        return draw()
      }
      if (frame) return
      last = performance.now()
      left = 0
      frame = requestAnimationFrame(loop)
    }
    engine.current = {
      wake,
      hold(x, y, first) {
        const b = box()
        const px = x - b.left - b.width / 2
        const py = y - b.top
        const m = pts[LINKS]
        if (first || !grip) grip = { x: m.x, y: m.y, ox: m.x - px, oy: m.y - py }
        grip.x = px + grip.ox
        grip.y = py + grip.oy
        wake()
      },
      drop(vx, vy) {
        const m = pts[LINKS]
        m.px = m.x - Math.max(-2200, Math.min(2200, vx)) / 240
        m.py = m.y - Math.max(-2200, Math.min(2200, vy)) / 240
        grip = null
        wake()
      },
    }
    const measure = () => {
      if (!el.clientWidth || !card.current) return
      arm = card.current.offsetHeight / 2 + 18
      link = Math.max(8, (el.clientHeight * 0.27) / (LINKS - 1))
      settle()
      draw()
    }
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    // It drops in the first time it is seen.
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        if (calm.matches) return
        pts.forEach((p, i) => {
          if (!i) return
          p.x = p.px = i * 7
          p.y = p.py = p.y * 0.35 - 40
        })
        wake()
      },
      { threshold: 0.35 },
    )
    watch.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      frame = 0
      sized.disconnect()
      watch.disconnect()
    }
  }, [])

  useDrag(card, {
    axis: "both",
    // A mouse can go any way. A finger moving up or down is scrolling the page.
    claim: (d) => (d.touch && Math.abs(d.dy) > Math.abs(d.dx) ? false : engine.current.hold(d.x - d.dx, d.y - d.dy, true)),
    move: (d) => engine.current.hold(d.x, d.y, false),
    end: (d) => engine.current.drop(d.vx, d.vy),
  })

  const face = "absolute inset-0 block overflow-hidden rounded-[1.4rem] bg-[#f6f3ec] text-left text-neutral-950 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] [backface-visibility:hidden]"
  return (
    <div ref={root} data-slot="badge" className={cn("relative h-[37rem] w-full select-none [perspective:1300px]", className)}>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <path ref={(el) => void (paths.current[0] = el)} fill="none" stroke="rgb(0 0 0 / 0.16)" strokeWidth="26" strokeLinejoin="round" transform="translate(5 7)" className="blur-[4px]" />
        <path ref={(el) => void (paths.current[1] = el)} fill="none" stroke={strapColour} strokeWidth="26" strokeLinejoin="round" />
        <path ref={(el) => void (paths.current[2] = el)} fill="none" stroke="rgb(0 0 0 / 0.13)" strokeWidth="26" strokeDasharray="1 2" />
        <path id={`${id}strap`} ref={(el) => void (paths.current[3] = el)} fill="none" />
        <text fill={strapInk} fontSize="13" fontWeight="600" dominantBaseline="central" letterSpacing="0.02em"><textPath href={`#${id}strap`} startOffset="16">{strap}</textPath></text>
      </svg>
      <button
        ref={card}
        type="button"
        aria-label={label}
        aria-pressed={turned}
        onClick={() => {
          flipped.current = !turned
          setTurned(!turned)
          engine.current.wake()
        }}
        className="group absolute left-1/2 top-0 -ml-[8rem] block h-[22.5rem] w-[16rem] origin-top cursor-grab touch-pan-y outline-none will-change-transform [transform-style:preserve-3d] active:cursor-grabbing"
      >
        {/* The clip and its ring. */}
        <span aria-hidden="true" className="absolute left-1/2 top-[-13px] h-[22px] w-[38px] -translate-x-1/2 rounded-[5px] bg-linear-to-b from-[#f4f4f5] via-[#a9abb0] to-[#d9dadd] shadow-[0_2px_5px_rgb(0_0_0/0.4)]" />
        <span aria-hidden="true" className="absolute left-1/2 top-[5px] h-[42px] w-[17px] -translate-x-1/2 rounded-full border-[4px] border-[#b4b6bb] shadow-[0_2px_4px_rgb(0_0_0/0.3),inset_0_1px_1px_rgb(0_0_0/0.3)]" />
        <span className="absolute inset-x-0 bottom-0 top-[18px] block rounded-[1.4rem] shadow-[0_34px_50px_-26px_rgb(0_0_0/0.6)] [transform-style:preserve-3d] group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background">
          <span aria-hidden={turned} className={face}>{front}<Slot /></span>
          <span aria-hidden={!turned} className={cn(face, "[transform:rotateY(180deg)]")}>{back}<Slot /></span>
        </span>
      </button>
    </div>
  )
}

/** The hole that the ring goes through, and the light on the plastic. */
const Slot = () => (
  <>
    <span className="absolute inset-0 bg-[linear-gradient(118deg,rgb(255_255_255/0.32),transparent_26%,transparent_70%,rgb(255_255_255/0.14))]" />
    <span className="absolute left-1/2 top-3 h-[11px] w-14 -translate-x-1/2 rounded-full bg-neutral-950/85 shadow-[0_1px_0_rgb(255_255_255/0.5)]" />
  </>
)
