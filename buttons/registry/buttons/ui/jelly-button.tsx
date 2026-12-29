"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const POINTS = 44
const ROOM = 28

/** A pill with a soft skin. It bulges towards the pointer and wobbles when pressed. */
export function JellyButton({ className, children, onPointerDown, onClick, ...props }: React.ComponentProps<"button">) {
  const button = React.useRef<HTMLButtonElement>(null)
  const skin = React.useRef<SVGPathElement>(null)
  const poke = React.useRef<(x: number, y: number, force: number) => void>(() => {})

  React.useLayoutEffect(() => {
    const el = button.current
    const path = skin.current
    if (!el || !path) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    // Each point has a resting place, a direction outwards, and a spring.
    let points: { x: number; y: number; nx: number; ny: number; out: number; speed: number }[] = []
    let pointer: { x: number; y: number } | null = null
    let frame = 0

    const draw = () => {
      const at = points.map((p) => [p.x + p.nx * p.out + ROOM, p.y + p.ny * p.out + ROOM])
      const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`
      let d = `M${mid(at[at.length - 1], at[0])}`
      at.forEach((p, i) => (d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${mid(p, at[(i + 1) % at.length])}`))
      path.setAttribute("d", d + "Z")
    }
    const shape = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const r = h / 2
      const straight = Math.max(0, w - h)
      const around = straight * 2 + Math.PI * h
      points = Array.from({ length: POINTS }, (_, i) => {
        let s = (i / POINTS) * around
        const p = { out: 0, speed: 0 }
        if (s < straight) return { ...p, x: r + s, y: 0, nx: 0, ny: -1 }
        s -= straight
        if (s < Math.PI * r) {
          const a = s / r - Math.PI / 2
          return { ...p, x: w - r + Math.cos(a) * r, y: r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }
        }
        s -= Math.PI * r
        if (s < straight) return { ...p, x: w - r - s, y: h, nx: 0, ny: 1 }
        const a = (s - straight) / r + Math.PI / 2
        return { ...p, x: r + Math.cos(a) * r, y: r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }
      })
      draw()
    }
    const step = () => {
      let busy = 0
      const outs = points.map((p) => p.out)
      points.forEach((p, i) => {
        const near = pointer ? Math.max(0, 1 - Math.hypot(p.x - pointer.x, p.y - pointer.y) / 62) : 0
        const beside = (outs[(i + 1) % POINTS] + outs[(i + POINTS - 1) % POINTS]) / 2
        p.speed += (near * 15 - p.out) * 0.09 + (beside - p.out) * 0.28
        p.speed *= 0.87
        p.out = Math.max(-16, Math.min(22, p.out + p.speed))
        busy = Math.max(busy, Math.abs(p.speed))
      })
      draw()
      frame = busy > 0.01 ? requestAnimationFrame(step) : 0
    }
    const wake = () => {
      if (!frame && !calm.matches) frame = requestAnimationFrame(step)
    }
    poke.current = (x, y, force) => {
      points.forEach((p) => (p.speed += Math.cos(Math.hypot(p.x - x, p.y - y) / 26) * force))
      wake()
    }
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top }
      wake()
    }
    const leave = () => {
      pointer = null
      wake()
    }
    shape()
    const watch = new ResizeObserver(shape)
    watch.observe(el)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
    }
  }, [])

  return (
    <button
      ref={button}
      type="button"
      data-slot="jelly-button"
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        poke.current(e.clientX - box.left, e.clientY - box.top, -5)
        onPointerDown?.(e)
      }}
      onClick={(e) => {
        // A keyboard press has no pointer, so it wobbles from the middle.
        if (e.detail === 0) poke.current(e.currentTarget.offsetWidth / 2, e.currentTarget.offsetHeight / 2, -5)
        onClick?.(e)
      }}
      className={cn("group relative isolate inline-flex h-16 select-none items-center justify-center rounded-full px-10 text-lg font-medium text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-8 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <svg aria-hidden="true" style={{ inset: -ROOM, width: `calc(100% + ${ROOM * 2}px)`, height: `calc(100% + ${ROOM * 2}px)` }} className="pointer-events-none absolute -z-10 max-w-none overflow-visible">
        <path ref={skin} className="fill-primary" />
      </svg>
      <span className="inline-flex items-center gap-2.5 transition-[scale] duration-500 ease-bounce group-active:scale-90 motion-reduce:transition-none [&_svg]:size-5">{children}</span>
    </button>
  )
}
