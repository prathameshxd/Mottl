"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface PaidDotsProps {
  /** Already written out, such as "₹1,250". */
  amount: string
  /** Who it went to. */
  to: string
  /** A second line, such as the time or the account. */
  detail?: string
  title?: string
  /** Buttons at the bottom. */
  children?: React.ReactNode
  /** Its colours, as classes. The dots take the text colour. */
  className?: string
}

const SIDE = 23
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
/** Distance from a point to the tick, and how far along it, in units of the disc's radius. */
const TICK = [[-0.42, 0.04], [-0.12, 0.34], [0.46, -0.3]]
function onTick(x: number, y: number) {
  let best = { far: 9, along: 0 }
  let gone = 0
  for (let i = 0; i < 2; i++) {
    const [ax, ay] = TICK[i]
    const [bx, by] = TICK[i + 1]
    const long = Math.hypot(bx - ax, by - ay)
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long ** 2))
    const far = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t)
    if (far < best.far) best = { far, along: gone + long * t }
    gone += long
  }
  return { far: best.far, along: best.along / gone }
}

/** Paid, said by a few hundred dots. They burst out of one, settle into a disc, and swell into a tick. Touch them and they scatter. */
export function PaidDots({ amount, to, detail, title = "Paid", children, className }: PaidDotsProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const el = canvas.current!
    const pen = el.getContext("2d")!
    const dots = Array.from({ length: SIDE * SIDE }, (_, i) => {
      const x = ((i % SIDE) / (SIDE - 1)) * 2 - 1
      const y = (Math.floor(i / SIDE) / (SIDE - 1)) * 2 - 1
      const { far, along } = onTick(x, y)
      return { home: [x, y], out: Math.hypot(x, y), bold: Math.max(0, Math.min(1, (0.15 - far) / 0.07)), along, x: 0, y: 0, vx: 0, vy: 0 }
    }).filter((d) => d.out <= 1.02)
    let size = 0
    let frame = 0
    let last = 0
    let time = calm() ? 9 : 0
    let finger: { x: number; y: number } | null = null
    let buzzed = calm()

    const draw = (now: number) => {
      const step = Math.min(0.032, last ? (now - last) / 1000 : 0.016)
      last = now
      time += step
      const mid = size / 2
      const reach = mid * 0.86
      const gap = (reach * 2) / (SIDE - 1)
      let busy = time < 2.6 || !!finger
      pen.clearRect(0, 0, size, size)
      pen.fillStyle = getComputedStyle(el).color
      for (const d of dots) {
        if (time > 5) { if (d.x === 0 && d.y === 0 && d.vx === 0) [d.x, d.y] = d.home }
        const free = time - 0.18 > d.out * 0.12
        if (free) {
          let ax = (d.home[0] - d.x) * 150 - d.vx * 15
          let ay = (d.home[1] - d.y) * 150 - d.vy * 15
          if (finger) {
            const fx = d.x - finger.x
            const fy = d.y - finger.y
            const near = Math.hypot(fx, fy) || 0.01
            if (near < 0.42) {
              ax += (fx / near) * (0.42 - near) * 260
              ay += (fy / near) * (0.42 - near) * 260
            }
          }
          d.vx += ax * step
          d.vy += ay * step
          d.x += d.vx * step
          d.y += d.vy * step
          if (Math.abs(d.vx) + Math.abs(d.vy) > 0.01) busy = true
        }
        // The tick is written from its short end to its long one.
        const inked = Math.max(0, Math.min(1, (time - 0.75 - d.along * 0.42) / 0.22))
        const pop = inked < 1 ? inked * (1 + Math.sin(inked * Math.PI) * 0.7) : 1
        const wave = Math.exp(-(((time - 1.25) * 1.5 - d.out) ** 2) * 28) * (time > 1.2 && time < 2.6 ? 1 : 0)
        const start = Math.max(0, 1 - time / 0.3)
        const r = gap * (0.15 + d.bold * pop * 0.36 + wave * 0.13) + start * gap * 0.9
        pen.globalAlpha = 0.45 + 0.55 * Math.max(d.bold * pop, wave, start)
        pen.beginPath()
        pen.arc(mid + d.x * reach, mid + d.y * reach, Math.max(0, r), 0, 7)
        pen.fill()
      }
      if (!buzzed && time > 1.3) {
        buzzed = true
        tick(24)
      }
      frame = busy ? requestAnimationFrame(draw) : 0
    }
    const wake = () => {
      if (frame) return
      last = 0
      frame = requestAnimationFrame(draw)
    }
    const watch = new ResizeObserver(() => {
      const scale = Math.min(3, devicePixelRatio || 1)
      size = el.offsetWidth
      el.width = el.height = Math.round(size * scale)
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      wake()
    })
    watch.observe(el)
    const touch = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      finger = { x: ((e.clientX - box.left) / box.width - 0.5) / 0.43, y: ((e.clientY - box.top) / box.height - 0.5) / 0.43 }
      wake()
    }
    const leave = () => {
      finger = null
      wake()
    }
    if (!calm()) {
      el.addEventListener("pointermove", touch)
      el.addEventListener("pointerdown", touch)
      for (const e of ["pointerleave", "pointercancel", "pointerup"] as const) el.addEventListener(e, leave)
    }
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      el.removeEventListener("pointermove", touch)
      el.removeEventListener("pointerdown", touch)
      for (const e of ["pointerleave", "pointercancel", "pointerup"] as const) el.removeEventListener(e, leave)
    }
  }, [])

  return (
    <section data-slot="paid-dots" className={cn("flex h-full flex-col bg-primary px-6 pb-[max(2.25rem,env(safe-area-inset-bottom))] pt-[max(4rem,env(safe-area-inset-top))] text-primary-foreground", className)}>
      <canvas ref={canvas} aria-hidden="true" className="mx-auto aspect-square w-full max-w-[19rem] touch-pan-y" />
      <div role="status" className="mt-auto ui-rise [animation-delay:900ms]">
        <p className="text-xl font-medium">{title}</p>
        <p className="mt-1 text-[4.2rem] font-semibold tabular-nums leading-[0.95] tracking-[-0.06em]">{amount}</p>
        <p className="mt-3 text-lg leading-snug">To {to}{detail ? <span className="block opacity-80">{detail}</span> : null}</p>
      </div>
      {children ? <div className="mt-7 ui-rise [animation-delay:1050ms]">{children}</div> : null}
    </section>
  )
}
