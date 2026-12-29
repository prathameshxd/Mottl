"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type DotFieldMode = "idle" | "thinking" | "listening" | "waiting" | "done"

export interface DotFieldProps extends React.ComponentProps<"canvas"> {
  mode?: DotFieldMode
  /** Loudness from 0 to 1, used while listening. */
  level?: number
  /** Distance between dots, in pixels. */
  gap?: number
  /** Where ripples start, from 0 to 1 across and down. */
  origin?: [number, number]
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))

// Size of the dot at x, y (pixels from the origin) after t seconds, from 0 to 1.
const shapes: Record<DotFieldMode, (x: number, y: number, t: number, level: number) => number> = {
  idle: (x, y, t) => 0.2 + 0.12 * Math.sin(x * 0.012 + t * 0.5) * Math.cos(y * 0.014 - t * 0.4),
  thinking: (x, y, t) => {
    const a = Math.sin(x * 0.016 + Math.sin(y * 0.011 + t * 0.9) * 2 + t * 1.3)
    const b = Math.cos(y * 0.019 - t * 0.8 + Math.sin(x * 0.008 - t * 0.5) * 1.6)
    return clamp(0.1 + 0.5 * (a * b + 0.55))
  },
  listening: (x, y, t, level) => {
    const wave = Math.sin(x * 0.021 + t * 4) * 0.5 + Math.sin(x * 0.047 - t * 6.3) * 0.3 + Math.sin(x * 0.009 + t * 2) * 0.4
    const reach = 14 + Math.abs(wave) * level * 150
    return 0.12 + 0.88 * clamp(1 - Math.abs(y) / reach)
  },
  waiting: (x, y, t) => {
    const far = Math.hypot(x, y)
    return clamp(0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.sin(far * 0.022 - t * 1.9), 3))
  },
  done: (x, y, t) => {
    const far = Math.hypot(x, y)
    return 0.18 + 0.82 * Math.exp(-Math.pow((far - t * 900) / 90, 2))
  },
}

/** Drawn in the current text colour. Rests when off screen or when motion is reduced. */
export function DotField({ mode = "idle", level = 0, gap = 12, origin, className, ...props }: DotFieldProps) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const [ox, oy] = origin ?? [0.5, 0.5]
  const live = React.useRef({ mode, before: mode, since: -10, level })

  React.useEffect(() => {
    if (live.current.mode !== mode) {
      live.current.before = live.current.mode
      live.current.mode = mode
      live.current.since = performance.now() / 1000
    }
    live.current.level = level
  }, [mode, level])

  React.useEffect(() => {
    const canvas = ref.current
    const draw = canvas?.getContext("2d")
    if (!canvas || !draw) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: -999, y: -999 }
    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let visible = false
    let loud = 0

    const paint = (now: number) => {
      const { mode, before, since, level } = live.current
      const still = calm.matches
      const t = still ? 1.2 : now / 1000
      const age = now / 1000 - since
      const mix = still ? 1 : clamp(age / 0.7)
      const ease = 1 - Math.pow(1 - mix, 3)
      loud += (level - loud) * 0.35
      const to = shapes[mode]
      const from = shapes[before]
      const time = (m: DotFieldMode) => (m === "done" ? (still ? 9 : age) : t)
      const max = gap * 0.36
      const left = width * ox
      const top = height * oy
      draw.clearRect(0, 0, width, height)
      draw.fillStyle = getComputedStyle(canvas).color
      draw.beginPath()
      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          let size = to(x - left, y - top, time(mode), loud)
          if (ease < 1) size = from(x - left, y - top, time(before), loud) * (1 - ease) + size * ease
          const near = Math.hypot(x - pointer.x, y - pointer.y)
          if (near < 90) size = Math.min(1.15, size + (1 - near / 90) * 0.7)
          const r = size * max
          if (r < 0.2) continue
          draw.moveTo(x + r, y)
          draw.arc(x, y, r, 0, Math.PI * 2)
        }
      }
      draw.fill()
    }
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      if (now - last < 30) return
      last = now
      paint(now)
    }
    const wake = () => {
      cancelAnimationFrame(frame)
      if (!visible) return
      if (calm.matches) paint(performance.now())
      else frame = requestAnimationFrame(loop)
    }
    const resized = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      draw.setTransform(ratio, 0, 0, ratio, 0, 0)
      if (visible) paint(performance.now())
    })
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake()
    })
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !visible) return
      const box = canvas.getBoundingClientRect()
      pointer.x = e.clientX - box.left
      pointer.y = e.clientY - box.top
    }
    resized.observe(canvas)
    seen.observe(canvas)
    calm.addEventListener("change", wake)
    window.addEventListener("pointermove", move, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      resized.disconnect()
      seen.disconnect()
      calm.removeEventListener("change", wake)
      window.removeEventListener("pointermove", move)
    }
    // `mode` is here so that a still picture is redrawn when it changes.
  }, [gap, ox, oy, mode])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-slot="dot-field"
      data-mode={mode}
      className={cn("pointer-events-none block size-full", className)}
      {...props}
    />
  )
}
