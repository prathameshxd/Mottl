"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface WishboneButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  /** What the longer piece is worth. */
  prize: React.ReactNode
  /** Runs once it has snapped. */
  onSnap?: () => void
  /** Whole again after this many milliseconds. Leave out to stay broken. */
  resetAfter?: number
}

const W = 288
const H = 84
/** The bone stands over the words. Measured from the middle of the button. */
const FOOT = { x: 104, y: 27 }
const CROWN = -39
/** Where it gives: this far up one of its arms. */
const BREAK = 0.84
const ROOM = 120
/** Pull further than this and it snaps. */
const GIVES = 44
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
type Point = [number, number, number]

/** A point on an arm, with how thick it is there. 0 is the foot and 1 is the top. */
function arm(side: number, t: number, pull: number): Point {
  const top = CROWN + pull * 0.3
  const [ax, ay] = [FOOT.x + pull, FOOT.y - pull * 0.08]
  const [bx, by] = [FOOT.x + pull * 0.9, FOOT.y - 46 + pull * 0.34]
  const [cx, cy] = [38 + pull * 0.45, top + 15 - pull * 0.16]
  const k = 1 - t
  const x = k * k * k * ax + 3 * k * k * t * bx + 3 * k * t * t * cx
  const y = k * k * k * ay + 3 * k * k * t * by + 3 * k * t * t * cy + t * t * t * top
  // Round at the foot, thin in the middle, and strong again where the arms meet.
  const thick = 4.1 + 2.9 * Math.exp(-((t - 0.03) ** 2) / 0.005) + 2.7 * Math.max(0, t - 0.5) ** 1.3 * 2
  return [side * x, y, thick]
}

/** One solid shape round a row of points. A broken end is left rough. */
function solid(row: Point[], rough: boolean) {
  const up: string[] = []
  const down: string[] = []
  row.forEach(([x, y, r], i) => {
    const [ax, ay] = row[Math.max(0, i - 1)]
    const [bx, by] = row[Math.min(row.length - 1, i + 1)]
    const far = Math.hypot(bx - ax, by - ay) || 1
    const [nx, ny] = [-(by - ay) / far, (bx - ax) / far]
    up.push(`${(x + nx * r).toFixed(2)} ${(y + ny * r).toFixed(2)}`)
    down.unshift(`${(x - nx * r).toFixed(2)} ${(y - ny * r).toFixed(2)}`)
  })
  const [[sx, sy, sr], [qx, qy]] = row
  const [[ex, ey, er], [px, py]] = [row[row.length - 1], row[row.length - 2]]
  const out = Math.hypot(ex - px, ey - py) || 1
  const [dx, dy] = [(ex - px) / out, (ey - py) / out]
  const teeth = [0.72, 0.4, 0.1, -0.28, -0.6].map((k, i) => `${(ex - dy * er * k + dx * [3.6, 0.4, 4.8, 1, 3][i]).toFixed(2)} ${(ey + dx * er * k + dy * [3.6, 0.4, 4.8, 1, 3][i]).toFixed(2)}`)
  const back = Math.hypot(qx - sx, qy - sy) || 1
  const foot = `Q${(sx - ((qx - sx) / back) * sr * 1.5).toFixed(2)} ${(sy - ((qy - sy) / back) * sr * 1.5).toFixed(2)} ${up[0]}Z`
  const end = rough ? `L${teeth.join("L")}L` : `Q${(ex + dx * er * 1.5).toFixed(2)} ${(ey + dy * er * 1.5).toFixed(2)} `
  return `M${up.join("L")}${end}${down.join("L")}${foot}`
}

/** A lucky dip. Pull both ends until the wishbone cracks, and the longer piece is yours. */
export function WishboneButton({ label, prize, onSnap, resetAfter, className, ...props }: WishboneButtonProps) {
  const id = React.useId()
  const [snapped, setSnapped] = React.useState(false)
  const root = React.useRef<HTMLButtonElement>(null)
  const act = React.useRef({ snap: () => {}, mend: () => {}, pull: (_: number) => {}, settle: () => {} })
  const hand = React.useRef<{ x: number; side: number; moved: boolean; done: boolean } | null>(null)

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const all = <T extends Element>(name: string) => [...el.querySelectorAll<T>(`[data-${name}]`)]
    const pieces = all<SVGGElement>("piece")
    const shapes = pieces.map((piece) => [...piece.querySelectorAll<SVGPathElement>("[data-shape]")])
    const lights = pieces.map((piece) => piece.querySelector<SVGPathElement>("[data-light]")!)
    const shades = pieces.map((piece) => piece.querySelector<SVGPathElement>("[data-shade]")!)
    const marrow = pieces.map((piece) => piece.querySelector<SVGPathElement>("[data-marrow]")!)
    const [crown] = all<SVGGElement>("crown")
    const chips = all<SVGPathElement>("chip")
    const letters = all<HTMLElement>("letter")
    // Piece 0 is the short one. It can be on either side.
    const s = { pull: 0, shake: 0, open: 0, short: -1 }
    const loose = [0, 1].map(() => ({ x: 0, y: 0, turn: 0 }))

    const draw = () => {
      const time = gsap.ticker.time
      const mid = H / 2
      const row = (from: number, to: number, side: number) => Array.from({ length: 27 }, (_, i) => arm(side, from + ((to - from) * i) / 26, s.pull))
      const small = row(0, BREAK, s.short)
      // Until it breaks, one of them is the whole bone.
      const reach = s.open ? 8 : 26
      const big = [...row(0, 1, -s.short), ...Array.from({ length: reach }, (_, i) => arm(s.short, 1 - ((s.open ? 1 - BREAK : 1) * (i + 1)) / reach, s.pull))]
      pieces[0].style.display = s.open ? "" : "none"
      ;[small, big].forEach((points, i) => {
        const d = solid(points, s.open > 0)
        for (const shape of shapes[i]) shape.setAttribute("d", d)
        // Lit from above: one soft line along the upper side, and a shadow along the lower.
        const line = (k: number) => `M${points.map(([x, y, r]) => `${x.toFixed(1)} ${(y + r * k).toFixed(1)}`).join("L")}`
        lights[i].setAttribute("d", line(-0.42))
        shades[i].setAttribute("d", line(0.72))
        const [x, y, r] = points[points.length - 1]
        marrow[i].setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 6).toFixed(2)})`)
        marrow[i].style.opacity = s.open ? "1" : "0"
        const p = loose[i]
        // A loose piece turns about the foot that is in your hand.
        const side = i ? -s.short : s.short
        const jolt = s.shake * Math.sin(time * 90 + i * 2)
        pieces[i].setAttribute("transform", `translate(${(W / 2 + p.x + jolt).toFixed(2)} ${(mid + p.y).toFixed(2)}) rotate(${p.turn.toFixed(2)} ${(side * FOOT.x).toFixed(1)} ${FOOT.y})`)
      })
      crown.setAttribute("transform", `translate(0 ${(CROWN + s.pull * 0.3).toFixed(2)})`)
      // The words are pulled apart with it.
      letters.forEach((letter, i) => (letter.style.transform = `translateX(${((i - (letters.length - 1) / 2) * s.pull * 0.1).toFixed(2)}px)`))
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => {
        const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
        build(tl)
        if (calm()) tl.progress(1)
      })
    }
    act.current = {
      snap: () =>
        run((tl) => {
          const begin = s.pull > 24 ? 0 : 0.44
          // It bends further than you think it can.
          if (begin) tl.to(s, { pull: 40, duration: begin, ease: "power2.in" }, 0).to(s, { shake: 1.1, duration: 0.24, ease: "power2.in" }, begin - 0.24)
          tl.set(s, { open: 1, shake: 0, short: Math.random() < 0.5 ? -1 : 1 }, begin)
            .call(() => crown.parentNode !== pieces[1] && pieces[1].append(crown), [], begin)
            .to(s, { pull: 0, duration: 0.75, ease: "elastic.out(1.3, 0.22)" }, begin + 0.01)
            .to("[data-words]", { autoAlpha: 0, scale: 1.25, filter: "blur(5px)", duration: 0.16 }, begin)
            .to("[data-plate]", { scaleX: 1.045, scaleY: 0.95, duration: 0.07, ease: "power2.out" }, begin)
            .to("[data-plate]", { scaleX: 1, scaleY: 1, duration: 0.9, ease: "elastic.out(1.1, 0.3)" }, begin + 0.07)
          const ways = () => (s.short < 0 ? [-1, 1] : [1, -1])
          // Away from each other. The short end drops, and the long one is held up high.
          tl.to(loose[0], { x: () => ways()[0] * 30, duration: 0.5, ease: "power3.out" }, begin)
            .to(loose[0], { turn: () => ways()[0] * 62, duration: 0.24, ease: "power3.out" }, begin)
            .to(loose[0], { turn: () => ways()[0] * 46, duration: 1.1, ease: "elastic.out(1, 0.38)" }, begin + 0.24)
            .to(loose[0], { y: -20, duration: 0.2, ease: "power2.out" }, begin)
            .to(loose[0], { y: 5, duration: 0.55, ease: "bounce.out" }, begin + 0.2)
            .to(loose[1], { x: () => ways()[1] * 20, duration: 0.5, ease: "power3.out" }, begin)
            .to(loose[1], { turn: () => ways()[1] * 64, duration: 0.3, ease: "power3.out" }, begin)
            .to(loose[1], { turn: () => ways()[1] * 40, duration: 1.3, ease: "elastic.out(1, 0.36)" }, begin + 0.3)
            .fromTo("[data-prize]", { autoAlpha: 0, scale: 0.3, filter: "blur(6px)" }, { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.85, ease: "elastic.out(1.1, 0.5)" }, begin + 0.2)
          chips.forEach((chip, i) => {
            const go = { t: 0 }
            const [vx, vy, spin] = [gsap.utils.random(-150, 150), gsap.utils.random(-210, -40), gsap.utils.random(-700, 700)]
            tl.set(chip, { opacity: 1 }, begin)
              .to(go, { t: 0.75, duration: 0.75, ease: "none", onUpdate: () => chip.setAttribute("transform", `translate(${(W / 2 + s.short * 20 + vx * go.t).toFixed(1)} ${(H / 2 + CROWN + 12 + vy * go.t + 520 * go.t ** 2).toFixed(1)}) rotate(${(spin * go.t).toFixed(0)}) scale(${0.6 + (i % 3) * 0.3})`) }, begin)
              .to(chip, { opacity: 0, duration: 0.25 }, begin + 0.5)
          })
        }),
      mend: () =>
        run((tl) => {
          tl.to("[data-prize]", { autoAlpha: 0, scale: 0.8, filter: "blur(4px)", duration: 0.22 }, 0)
            .set(chips, { opacity: 0 }, 0)
            .to(loose, { x: 0, y: 0, turn: 0, duration: 0.5, ease: "power3.inOut" }, 0.05)
            .set(s, { open: 0 }, 0.55)
            .fromTo(s, { pull: 0 }, { pull: -6, duration: 0.07, ease: "power2.out" }, 0.55)
            .to(s, { pull: 0, duration: 0.8, ease: "elastic.out(1, 0.3)" }, 0.62)
            .fromTo("[data-words]", { autoAlpha: 0, scale: 0.9, filter: "blur(4px)" }, { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.5, ease: "power2.out" }, 0.55)
        }),
      pull: (by) => {
        story?.kill()
        // Bone gives a little, and less the harder you pull.
        s.pull = by < 0 ? by * 0.12 : by * 0.95
        s.shake = gsap.utils.clamp(0, 1, (by - GIVES * 0.55) / GIVES)
        draw()
      },
      settle: () => run((tl) => tl.to(s, { shake: 0, duration: 0.1 }, 0).to(s, { pull: 0, duration: 0.9, ease: "elastic.out(1.2, 0.25)" }, 0)),
    }
    draw()
    return () => {
      story?.kill()
      scope.revert()
    }
  }, [])

  const shown = React.useRef(snapped)
  React.useEffect(() => {
    if (shown.current !== snapped) act.current[snapped ? "snap" : "mend"]()
    shown.current = snapped
    if (!snapped || !resetAfter) return
    const t = setTimeout(() => setSnapped(false), resetAfter)
    return () => clearTimeout(t)
  }, [snapped, resetAfter])

  const snap = () => {
    if (snapped) return
    setSnapped(true)
    onSnap?.()
  }
  const drop = () => {
    const h = hand.current
    if (h?.moved && !h.done) act.current.settle()
  }
  return (
    <button
      ref={root}
      type="button"
      data-slot="wishbone-button"
      data-snapped={snapped || undefined}
      aria-disabled={snapped || undefined}
      aria-label={label}
      onPointerDown={(e) => {
        hand.current = null
        if (e.button || snapped) return
        const box = e.currentTarget.getBoundingClientRect()
        hand.current = { x: e.clientX, side: e.clientX < box.left + box.width / 2 ? -1 : 1, moved: false, done: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h || h.done) return
        // Take either end: away from the middle is always "pull".
        const by = (e.clientX - h.x) * h.side
        if (!h.moved && Math.abs(by) < 6) return
        h.moved = true
        if (by < GIVES) return act.current.pull(by)
        h.done = true
        snap()
      }}
      onPointerUp={drop}
      onPointerCancel={() => {
        drop()
        hand.current = null
      }}
      onClick={() => {
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) snap()
      }}
      style={{ width: W, height: H }}
      className={cn("relative isolate mt-6 inline-block touch-pan-y select-none rounded-full text-[17px] font-medium text-[#f3eee4] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      {/* A glazed plate, dark enough for bone to stand out. */}
      <span data-plate="" className="absolute inset-0 rounded-full bg-[radial-gradient(70%_90%_at_50%_0%,#50628f,transparent),linear-gradient(180deg,#34446d,#273458_55%,#1b2542)] shadow-[inset_0_1.5px_1.5px_rgb(255_255_255/0.35),inset_0_0_0_5px_rgb(255_255_255/0.035),inset_0_-8px_14px_-3px_rgb(0_0_0/0.4),0_2px_3px_rgb(16_24_50/0.3),0_18px_26px_-8px_rgb(16_24_50/0.5)]">
        <span className="absolute inset-x-10 top-[3px] h-3 rounded-full bg-[linear-gradient(180deg,rgb(255_255_255/0.28),transparent)] blur-[2px]" />
      </span>
      <span data-words="" aria-hidden="true" className="absolute inset-0 grid place-items-center pt-6">
        <span>{[...label].map((letter, i) => <span key={i} data-letter="" className="inline-block whitespace-pre">{letter}</span>)}</span>
      </span>
      <span data-prize="" aria-hidden="true" className="invisible absolute inset-0 grid place-items-center text-2xl font-semibold tracking-[-0.02em] text-[#fff8ea] [text-shadow:0_2px_6px_rgb(8_14_34/0.6)]">{prize}</span>
      <svg aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} className="pointer-events-none absolute max-w-none">
        <defs>
          <linearGradient id={`${id}-bone`} gradientUnits="userSpaceOnUse" x1="0" y1="-50" x2="0" y2="40"><stop stopColor="#fffaf0" /><stop offset="0.5" stopColor="#f1e6d0" /><stop offset="1" stopColor="#dccbaa" /></linearGradient>
          <filter id={`${id}-soft`} filterUnits="userSpaceOnUse" x="-200" y="-200" width="400" height="400"><feGaussianBlur stdDeviation="1.5" /></filter>
        </defs>
        <g transform={`translate(${ROOM} ${ROOM})`}>
          {[0, 1].map((i) => (
            <g key={i} data-piece="" className="[filter:drop-shadow(0_1px_1px_rgb(8_12_30/0.45))_drop-shadow(0_8px_7px_rgb(8_12_30/0.42))]">
              <clipPath id={`${id}-${i}`}><path data-shape="" d="M0 0" /></clipPath>
              <path data-shape="" d="M0 0" fill={`url(#${id}-bone)`} />
              <g clipPath={`url(#${id}-${i})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path data-shade="" d="M0 0" stroke="#8f744c" strokeWidth="4.4" opacity="0.6" filter={`url(#${id}-soft)`} />
                <path data-light="" d="M0 0" stroke="#fff" strokeWidth="2.6" opacity="0.95" filter={`url(#${id}-soft)`} />
              </g>
              {/* Where it broke, bone is full of tiny holes. */}
              <g data-marrow="" opacity="0">
                <ellipse rx="4" ry="4.6" fill="#c9ab7d" opacity="0.75" filter={`url(#${id}-soft)`} />
                {[[-1.6, -1.8], [1.3, -0.6], [-0.6, 1.6], [1.8, 2.3]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.75" fill="#7c5a30" opacity="0.7" />)}
              </g>
              {i === 1 && (
                <g data-crown="" transform={`translate(0 ${CROWN})`}>
                  <path d="M-15 7.5C-8.5 3 -6.6 -3 -6.4 -8C-6.2 -14 -7 -17 -4.4 -20.5C-2.4 -23 2.4 -23 4.4 -20.5C7 -17 6.2 -14 6.4 -8C6.6 -3 8.5 3 15 7.5C7 4.5 -7 4.5 -15 7.5Z" fill={`url(#${id}-bone)`} />
                  <path d="M-3.6 -2C-3.6 -9 -4.4 -14 -2.4 -17.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" filter={`url(#${id}-soft)`} />
                  <path d="M5 0C4.6 -8 5.4 -14 3.4 -18" fill="none" stroke="#8f744c" strokeWidth="2" strokeLinecap="round" opacity="0.5" filter={`url(#${id}-soft)`} />
                </g>
              )}
            </g>
          ))}
          {Array.from({ length: 12 }, (_, i) => <path key={i} data-chip="" d={["M-2 -1L1 -1.6L2.4 1L-1 1.4Z", "M-3 -0.5L2.6 -0.9L3 0.5L-2 0.8Z", "M-1.2 -1.4L1.4 -0.6L0.6 1.5Z"][i % 3]} fill={i % 2 ? "#f6ecd8" : "#d9c6a2"} opacity="0" />)}
        </g>
      </svg>
      <span role="status" className="sr-only">{snapped ? prize : null}</span>
    </button>
  )
}
