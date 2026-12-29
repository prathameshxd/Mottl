"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface PeelProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The sheet on top. */
  children: React.ReactNode
  /** What is waiting underneath. */
  under: React.ReactNode
  peeled: boolean
  onPeeledChange: (peeled: boolean) => void
  /** The colour of the sticky side. */
  back?: string
  label?: string
}

type Point = [number, number]
const HINT = 46

/** Cuts a shape along a line and keeps the side the test likes. */
function cut(shape: Point[], side: (p: Point) => number) {
  const kept: Point[] = []
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length]
    const at = side(a)
    const to = side(b)
    if (at >= 0) kept.push(a)
    if (at >= 0 !== to >= 0) {
      const t = at / (at - to)
      kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  })
  return kept
}
const polygon = (shape: Point[]) => (shape.length > 2 ? `polygon(${shape.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})` : "polygon(0 0)")

/** Take the corner and peel. The sheet folds exactly where paper would, all the way off. */
export function Peel({ children, under, peeled, onPeeledChange, back = "#f4f1ea", label = "Peel it off", className, ...props }: PeelProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const front = React.useRef<HTMLDivElement>(null)
  const flap = React.useRef<HTMLDivElement>(null)
  const lift = React.useRef<HTMLDivElement>(null)
  const below = React.useRef<HTMLDivElement>(null)
  const size = React.useRef({ w: 1, h: 1 })
  const tip = React.useRef({ x: HINT, y: HINT })
  const hold = React.useRef<{ x: number; y: number } | null>(null)
  const [busy, setBusy] = React.useState(false)

  // x and y are how far the corner has come from its place.
  function draw() {
    const { w, h } = size.current
    const x = Math.max(0.5, tip.current.x)
    const y = Math.max(0.5, tip.current.y)
    const long = Math.hypot(x, y)
    const nx = x / long
    const ny = y / long
    const mx = w - x / 2
    const my = h - y / 2
    const side = ([px, py]: Point) => (px - mx) * nx + (py - my) * ny
    const page: Point[] = [[0, 0], [w, 0], [w, h], [0, h]]
    const lifted = cut(page, side)
    const flat = cut(page, (p) => -side(p))
    if (!front.current || !flap.current || !lift.current) return
    front.current.style.clipPath = polygon(flat)
    flap.current.style.clipPath = polygon(lifted)
    const push = 2 * (mx * nx + my * ny)
    lift.current.style.transform = `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${push * nx},${push * ny})`
    // Light runs across the fold, so the curl looks round.
    const angle = Math.atan2(nx, -ny)
    const line = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))
    const fold = line / 2 + side([w / 2, h / 2]) * -1
    const curl = Math.min(90, long * 0.45)
    flap.current.style.backgroundImage = `linear-gradient(${angle}rad, rgb(0 0 0 / .34) ${fold}px, rgb(0 0 0 / .06) ${fold + curl * 0.35}px, rgb(255 255 255 / .75) ${fold + curl * 0.62}px, rgb(0 0 0 / .03) ${fold + curl}px, rgb(0 0 0 / .1) ${fold + long / 2 + 2}px)`
    const gone = lifted.length > 2 && flat.length < 3
    lift.current.parentElement!.style.opacity = gone ? "0" : "1"
  }
  const across = useSpring((x) => { tip.current.x = x; draw() }, { start: HINT, stiffness: 120, damping: 15 })
  const down = useSpring((y) => { tip.current.y = y; draw() }, { start: HINT, stiffness: 120, damping: 15 })

  const off = React.useRef(peeled)
  off.current = peeled
  React.useLayoutEffect(() => {
    const watch = new ResizeObserver(() => {
      size.current = { w: root.current!.clientWidth, h: root.current!.clientHeight }
      if (off.current) {
        across.set(size.current.w * 2.4)
        down.set(size.current.h * 2.4)
      } else if (!hold.current) draw()
    })
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [across, down])
  React.useEffect(() => {
    if (size.current.w < 2) return
    across.to(peeled ? size.current.w * 2.4 : HINT)
    down.to(peeled ? size.current.h * 2.4 : HINT)
    if (peeled && root.current?.contains(document.activeElement)) below.current?.focus({ preventScroll: true })
  }, [peeled, across, down])

  function release() {
    if (!hold.current) return
    hold.current = null
    setBusy(false)
    const { w, h } = size.current
    if (Math.hypot(tip.current.x / w, tip.current.y / h) > 0.95) return onPeeledChange(true)
    across.to(HINT)
    down.to(HINT)
  }

  return (
    <div ref={root} data-slot="peel" data-peeled={peeled} className={cn("relative isolate", className)} {...props}>
      <div ref={below} tabIndex={-1} inert={!peeled} className={cn("absolute overflow-hidden rounded-[inherit] outline-none", peeled ? "inset-0" : "inset-px")}>{under}</div>
      <div ref={front} inert={peeled} className="absolute inset-0 overflow-hidden">{children}</div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [filter:drop-shadow(-3px_-4px_7px_rgb(0_0_0/0.35))]">
        <div ref={lift} className="absolute inset-0 origin-top-left">
          <div ref={flap} className="absolute inset-0" style={{ backgroundColor: back }} />
        </div>
      </div>
      <button
        type="button"
        aria-label={label}
        disabled={peeled}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          onPeeledChange(true)
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          hold.current = { x: e.clientX + across.value, y: e.clientY + down.value }
          setBusy(true)
        }}
        onPointerMove={(e) => {
          if (!hold.current) return
          across.set(Math.max(8, hold.current.x - e.clientX))
          down.set(Math.max(8, hold.current.y - e.clientY))
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className={cn("absolute bottom-0 right-0 size-24 touch-none rounded-tl-[3rem] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:hidden", busy ? "cursor-grabbing" : "cursor-grab")}
      />
    </div>
  )
}
