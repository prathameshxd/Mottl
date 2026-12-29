"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface PeelButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  icon?: React.ReactNode
  /** Printed on the backing, under the sticker. */
  underLabel: string
  onPeel?: () => void
  /** A fresh sticker goes on after this many milliseconds. Leave out to keep it off. */
  resetAfter?: number
}

type P = [number, number]
// The way the sticker comes off: from the bottom right corner.
const N: P = [0.9, 0.436]
const ROOM = 150

/** A sticker. The corner lifts as you come near, and a press peels it right off. */
export function PeelButton({ label, icon, underLabel, onPeel, resetAfter, className, ...props }: PeelButtonProps) {
  const [off, setOff] = React.useState(false)
  const button = React.useRef<HTMLButtonElement>(null)
  const front = React.useRef<HTMLSpanElement>(null)
  const flap = React.useRef<SVGPathElement>(null)
  const shade = React.useRef<SVGPathElement>(null)
  const light = React.useRef<SVGLinearGradientElement>(null)
  const id = React.useId()
  const curl = React.useRef({ at: 0, speed: 0, to: 0, frame: 0, run: () => {} })

  React.useLayoutEffect(() => {
    const el = button.current
    const c = curl.current
    if (!el) return
    const draw = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const r = Math.min(20, h / 2)
      const far = N[0] * w + N[1] * h
      const fold = far - c.at * (far + 30)
      // The outline of the sticker, corners and all.
      const edge: P[] = []
      const corners = [[w - r, r, -90], [w - r, h - r, 0], [r, h - r, 90], [r, r, 180]]
      for (const [cx, cy, from] of corners)
        for (let i = 0; i <= 8; i++) {
          const a = ((from + (i * 90) / 8) * Math.PI) / 180
          edge.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
        }
      const depth = (p: P) => N[0] * p[0] + N[1] * p[1] - fold
      const cut = (keep: (d: number) => boolean) =>
        edge.flatMap((p, i) => {
          const q = edge[(i + 1) % edge.length]
          const [a, b] = [depth(p), depth(q)]
          const list: P[] = keep(a) ? [p] : []
          if (a < 0 !== b < 0) list.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)])
          return list
        })
      const path = (points: P[]) => (points.length > 2 ? `M${points.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z` : "M0 0")
      const stuck = path(cut((d) => d < 0))
      if (front.current) front.current.style.clipPath = `path("${stuck}")`
      // What is past the fold lies mirrored on top.
      const turned = path(cut((d) => d >= 0).map((p) => [p[0] - 2 * depth(p) * N[0], p[1] - 2 * depth(p) * N[1]]))
      flap.current?.setAttribute("d", turned)
      shade.current?.setAttribute("d", turned)
      const reach = Math.max(12, Math.min(90, far - fold))
      const mid: P = [N[0] * fold, N[1] * fold]
      for (const [k, v] of Object.entries({ x1: mid[0], y1: mid[1], x2: mid[0] - N[0] * reach, y2: mid[1] - N[1] * reach })) light.current?.setAttribute(k, v.toFixed(1))
      const gone = Math.max(0, (c.at - 0.86) / 0.14)
      if (flap.current?.ownerSVGElement) flap.current.ownerSVGElement.style.opacity = String(1 - Math.min(1, gone))
    }
    const step = () => {
      const slow = c.to === 1
      c.speed = (c.speed + (c.to - c.at) * (slow ? 0.006 : 0.05)) * (slow ? 0.9 : 0.8)
      c.at = Math.max(0, Math.min(1, c.at + c.speed))
      const rest = Math.abs(c.to - c.at) < 0.001 && Math.abs(c.speed) < 0.001
      if (rest) Object.assign(c, { at: c.to, speed: 0 })
      draw()
      c.frame = rest ? 0 : requestAnimationFrame(step)
    }
    c.run = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        c.at = c.to
        draw()
      } else if (!c.frame) c.frame = requestAnimationFrame(step)
    }
    c.at = c.to = REST
    draw()
    const watch = new ResizeObserver(draw)
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(c.frame)
      c.frame = 0
    }
  }, [])

  const to = (n: number) => {
    curl.current.to = n
    curl.current.run()
  }
  React.useEffect(() => {
    to(off ? 1 : REST)
    if (!off || !resetAfter) return
    const t = setTimeout(() => setOff(false), resetAfter)
    return () => clearTimeout(t)
  }, [off, resetAfter])

  return (
    <button
      ref={button}
      type="button"
      data-slot="peel-button"
      data-off={off || undefined}
      aria-disabled={off || undefined}
      onPointerEnter={() => !off && to(0.2)}
      onPointerLeave={() => !off && to(REST)}
      onFocus={() => !off && to(0.2)}
      onBlur={() => !off && to(REST)}
      onClick={() => {
        if (off) return
        setOff(true)
        onPeel?.()
      }}
      className={cn(
        "relative inline-grid h-20 min-w-60 select-none place-items-center rounded-[20px] px-10 text-xl font-semibold tracking-[-0.01em] outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.97] motion-reduce:transition-none",
        "bg-foreground/8 text-foreground shadow-[inset_0_0_0_1.5px_color-mix(in_oklch,var(--foreground)_16%,transparent)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    >
      <span aria-hidden={!off} className="[grid-area:1/1]">{underLabel}</span>
      <span aria-hidden={off} className="invisible flex gap-2.5 [grid-area:1/1] [&_svg]:size-6">{icon}{label}</span>
      <span ref={front} aria-hidden={off} className="absolute inset-0 flex items-center justify-center gap-2.5 bg-[#ffd21f] text-[#1c1600] [&_svg]:size-6">
        <span aria-hidden="true" className="absolute inset-[5px] rounded-[15px] border-2 border-[#1c1600]" />
        {icon}
        {label}
      </span>
      <svg aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: `calc(100% + ${ROOM * 2}px)`, height: `calc(100% + ${ROOM * 2}px)` }} className="pointer-events-none absolute z-10 max-w-none">
        <defs>
          <linearGradient ref={light} id={id} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#000" stopOpacity="0.2" />
            <stop offset="0.2" stopColor="#000" stopOpacity="0.03" />
            <stop offset="0.42" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="0.75" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="1" stopColor="#000" stopOpacity="0.07" />
          </linearGradient>
        </defs>
        <g transform={`translate(${ROOM} ${ROOM})`} className="[filter:drop-shadow(-3px_4px_5px_rgb(0_0_0/0.28))]">
          <path ref={flap} fill="#efece2" />
          <path ref={shade} fill={`url(#${id})`} />
        </g>
      </svg>
      <span role="status" className="sr-only">{off ? underLabel : ""}</span>
    </button>
  )
}

/** How far the corner is lifted when nobody is near. */
const REST = 0.075
