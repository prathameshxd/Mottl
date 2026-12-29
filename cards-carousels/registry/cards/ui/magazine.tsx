"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface MagazinePage {
  id: string
  /** Read out when the page is open. */
  title: string
  /** Fills the page. It is drawn once for each strip of paper, so keep it still and light. Size text in cqw, a hundredth of the page's width. */
  content: React.ReactNode
}

export interface MagazineProps {
  label: string
  /** The first is the front cover and the last is the back. An even number. */
  pages: MagazinePage[]
  /** How many sheets are turned. 0 is the closed magazine. */
  value: number
  onValueChange: (turned: number) => void
  className?: string
}

/** Strips in each sheet. More of them bend more smoothly. */
const STRIPS = 9
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))

/**
 * A magazine with paper that bends. Pull a page over, or flick through it. The
 * loose edge always arrives after the spine.
 */
export function Magazine({ label, pages, value, onValueChange, className }: MagazineProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const book = React.useRef<HTMLDivElement>(null)
  const sheets = React.useRef<(HTMLDivElement | null)[]>([])
  const count = Math.ceil(pages.length / 2)
  const held = React.useRef<{ sheet: number; from: number } | null>(null)
  const aim = React.useRef(value)
  const engine = React.useRef({ wake: () => {}, hold: (_sheet: number, _to: number) => {}, let: (_push: number) => {} })

  React.useLayoutEffect(() => {
    aim.current = value
    engine.current.wake()
  }, [value])

  React.useLayoutEffect(() => {
    const el = book.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    // How far each sheet has turned, from 0 to 1, and how much it is bent, in degrees.
    const at = new Float32Array(count)
    const speed = new Float32Array(count)
    const bend = new Float32Array(count)
    const sway = new Float32Array(count)
    let grip = -1
    let pull = 0
    let frame = 0
    let last = 0
    for (let i = 0; i < count; i++) at[i] = aim.current > i ? 1 : 0

    const strips = sheets.current.map((s) => (s ? [...s.querySelectorAll<HTMLElement>("[data-strip]")] : []))
    const shades = strips.map((all) => all.map((s) => [...s.querySelectorAll<HTMLElement>(":scope > [data-face] > [data-shade]")]))
    const draw = () => {
      for (let i = 0; i < count; i++) {
        const sheet = sheets.current[i]
        if (!sheet) continue
        const p = at[i]
        const spine = -180 * p
        // The higher sheet on either side lies on top.
        sheet.style.transform = `translateZ(${(p < 0.5 ? count - i : i + 1) * 0.6}px)`
        // An open sheet curls a little by the spine, as bound paper does.
        const curl = bend[i] / STRIPS
        let angle = spine
        strips[i].forEach((s, j) => {
          const by = j ? curl : spine - bend[i] * 0.42
          if (j) angle += by
          else angle = by
          s.style.transform = j ? `translateX(100%) rotateY(${by}deg)` : `rotateY(${by}deg)`
          const tilt = Math.sin((angle * Math.PI) / 180)
          const [front, back] = shades[i][j]
          if (front) front.style.opacity = String(clamp(-tilt * 0.42 + (p > 0.02 && p < 0.98 ? 0.04 : 0)))
          if (back) back.style.opacity = String(clamp(-tilt * 0.3))
        })
      }
      // A closed magazine sits in the middle. It moves over as it opens.
      const first = clamp(at[0])
      const end = clamp(at[count - 1])
      el.style.transform = `translateX(${(first - 1) * 25 + end * 25}%) rotateX(9deg)`
    }
    const loop = (now: number) => {
      const time = Math.min(0.034, (now - last) / 1000)
      last = now
      let busy = false
      for (let i = 0; i < count; i++) {
        const goal = aim.current > i ? 1 : 0
        for (let k = 0; k < 4; k++) {
          const dt = time / 4
          if (grip === i) speed[i] = (pull - at[i]) * 16
          else speed[i] += ((goal - at[i]) * 46 - speed[i] * 11.5) * dt
          at[i] += speed[i] * dt
          if (at[i] < 0 || at[i] > 1) {
            at[i] = clamp(at[i])
            speed[i] *= -0.12
          }
          // Air holds the loose edge back, and lifting the paper arches it.
          const want = clamp(speed[i] * 34, -75, 75) + Math.sin(at[i] * Math.PI) * 30 * (grip === i ? 1.25 : 1) * (goal || grip === i ? 1 : -1)
          sway[i] += ((want - bend[i]) * 190 - sway[i] * 17) * dt
          bend[i] += sway[i] * dt
          // Paper can't go through the page under it.
          bend[i] = clamp(bend[i], -at[i] * 180, (1 - at[i]) * 180 + at[i] * 175)
          if (at[i] === 0) bend[i] = Math.max(0, bend[i])
        }
        if (Math.abs(speed[i]) > 0.002 || Math.abs((grip === i ? pull : goal) - at[i]) > 0.001 || Math.abs(sway[i]) > 0.3 || Math.abs(bend[i]) > 0.2) busy = true
        else if (grip !== i) at[i] = goal
      }
      draw()
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (calm.matches && grip < 0) {
        for (let i = 0; i < count; i++) at[i] = aim.current > i ? 1 : 0
        bend.fill(0)
        speed.fill(0)
        return draw()
      }
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    engine.current = {
      wake,
      hold(sheet, to) {
        grip = sheet
        pull = to
        wake()
      },
      let(push) {
        if (grip >= 0) speed[grip] = push
        grip = -1
        wake()
      },
    }
    draw()
    return () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }, [count])

  const go = (to: number) => {
    const next = clamp(to, 0, count)
    aim.current = next
    engine.current.wake()
    if (next !== value) onValueChange(next)
  }
  const wide = () => (root.current?.clientWidth ?? 600) * 0.8
  useDrag(root, {
    axis: "x",
    claim: (d) => {
      const sheet = d.dx < 0 ? value : value - 1
      if (sheet < 0 || sheet >= count) return false
      held.current = { sheet, from: d.dx < 0 ? 0 : 1 }
    },
    move: (d) => held.current && engine.current.hold(held.current.sheet, clamp(held.current.from - d.dx / wide(), 0.01, 0.99)),
    end: (d) => {
      const h = held.current
      if (!h) return
      held.current = null
      const place = h.from - d.dx / wide()
      const over = Math.abs(d.vx) > 350 ? d.vx < 0 : place > 0.5
      aim.current = over ? h.sheet + 1 : h.sheet
      engine.current.let(clamp(-d.vx / wide(), -4, 4))
      if (aim.current !== value) onValueChange(aim.current)
    },
  })

  const left = pages[value * 2 - 1]
  const right = pages[value * 2]
  const strip = (n: number, j: number): React.ReactNode => {
    const front = pages[n * 2]
    const back = pages[n * 2 + 1]
    const face = (page: MagazinePage | undefined, side: "front" | "back") => (
      <span data-face={side} className="absolute inset-y-0 left-0 w-[calc(100%+0.7px)] overflow-hidden bg-[#f7f4ee] [backface-visibility:hidden]" style={side === "back" ? { transform: "rotateY(180deg)" } : undefined}>
        <span className="absolute inset-y-0 block [container-type:size]" style={{ width: `${STRIPS * 100}%`, left: `${(side === "front" ? -j : j - STRIPS + 1) * 100}%` }}>{page?.content}</span>
        {/* The gutter, where the page dips to the spine. */}
        {j < 2 ? <span className={cn("absolute inset-0", side === "front" ? "bg-linear-to-r" : "bg-linear-to-l", j ? "from-black/8 to-transparent" : "from-black/30 to-black/8")} /> : null}
        <span data-shade className="absolute inset-0 bg-black opacity-0" />
      </span>
    )
    return (
      <span data-strip className={cn("absolute inset-y-0 left-0 block origin-left [transform-style:preserve-3d]", j ? "w-full" : "w-[calc(100%/9)]")}>
        {face(front, "front")}
        {face(back, "back")}
        {j < STRIPS - 1 ? strip(n, j + 1) : null}
      </span>
    )
  }

  return (
    <div ref={root} data-slot="magazine" className={cn("w-full cursor-grab touch-pan-y select-none [perspective:2600px] active:cursor-grabbing", className)}>
      <div
        ref={book}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={value}
        aria-valuetext={[left?.title, right?.title].filter(Boolean).join(" and ")}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
          if (!by) return
          e.preventDefault()
          go(value + by)
        }}
        onClick={(e) => {
          const box = root.current!.getBoundingClientRect()
          const right = value === 0 || (value < count && e.clientX > box.left + box.width / 2)
          go(value + (right ? 1 : -1))
        }}
        className="group relative aspect-[3/2] w-full outline-none [transform-style:preserve-3d]"
      >
        {Array.from({ length: count }, (_, n) => (
          <div key={n} ref={(el) => void (sheets.current[n] = el)} aria-hidden="true" className="absolute inset-y-0 left-1/2 w-1/2 [transform-style:preserve-3d]">
            {strip(n, 0)}
          </div>
        ))}
      </div>
    </div>
  )
}
