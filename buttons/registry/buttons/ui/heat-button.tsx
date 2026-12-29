"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const CELL = 6
// What a thermal camera sees, cold to hot.
const SCALE = [[14, 10, 34], [44, 14, 110], [122, 16, 140], [206, 32, 96], [246, 84, 32], [255, 158, 30], [255, 236, 150]]
const COLOURS = Array.from({ length: 256 }, (_, i) => {
  const at = (i / 255) * (SCALE.length - 1)
  const a = SCALE[Math.floor(at)]
  const b = SCALE[Math.min(SCALE.length - 1, Math.floor(at) + 1)]
  return a.map((n, j) => n + (b[j] - n) * (at % 1))
})

/** Remembers your touch. Fingers and pointers leave a warm trail that slowly cools. */
export function HeatButton({ className, children, onPointerDown, onClick, ...props }: React.ComponentProps<"button">) {
  const button = React.useRef<HTMLButtonElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const warm = React.useRef<(x: number, y: number, heat: number, size: number) => void>(() => {})

  React.useEffect(() => {
    const el = button.current
    const draw = canvas.current?.getContext("2d")
    if (!el || !draw) return
    let cols = 0
    let rows = 0
    let heat = new Float32Array(0)
    let rest = new Float32Array(0)
    let image: ImageData
    let frame = 0

    const paint = () => {
      for (let i = 0; i < heat.length; i++) {
        const c = COLOURS[Math.max(0, Math.min(255, Math.round((heat[i] + rest[i]) * 255)))]
        image.data.set([c[0], c[1], c[2], 255], i * 4)
      }
      draw.putImageData(image, 0, 0)
    }
    const shape = () => {
      cols = Math.max(3, Math.ceil(el.offsetWidth / CELL))
      rows = Math.max(3, Math.ceil(el.offsetHeight / CELL))
      draw.canvas.width = cols
      draw.canvas.height = rows
      image = draw.createImageData(cols, rows)
      heat = new Float32Array(cols * rows)
      // It is never quite cold: a little warmth stays along the bottom.
      rest = Float32Array.from(heat, (_, i) => {
        const x = (i % cols) / cols
        const y = Math.floor(i / cols) / rows
        return 0.05 + 0.5 * y ** 2 * (0.55 + 0.45 * Math.sin(x * 7 + 0.6)) * (0.7 + 0.3 * Math.sin(x * 17))
      })
      paint()
    }
    const step = () => {
      let most = 0
      const was = heat.slice()
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const beside = (was[y * cols + Math.max(0, x - 1)] + was[y * cols + Math.min(cols - 1, x + 1)] + was[Math.max(0, y - 1) * cols + x] + was[Math.min(rows - 1, y + 1) * cols + x]) / 4
          heat[i] = (was[i] + (beside - was[i]) * 0.34) * 0.985
          most = Math.max(most, heat[i])
        }
      paint()
      frame = most > 0.004 ? requestAnimationFrame(step) : 0
    }
    warm.current = (px, py, much, size) => {
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const far = Math.hypot((x + 0.5) * CELL - px, (y + 0.5) * CELL - py) / size
          const i = y * cols + x
          heat[i] = Math.min(0.8, heat[i] + much * Math.exp(-far * far))
        }
      if (!frame) frame = requestAnimationFrame(step)
    }
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      warm.current(e.clientX - box.left, e.clientY - box.top, 0.16, 17)
    }
    shape()
    const watch = new ResizeObserver(shape)
    watch.observe(el)
    el.addEventListener("pointermove", move)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
      el.removeEventListener("pointermove", move)
    }
  }, [])

  return (
    <button
      ref={button}
      type="button"
      data-slot="heat-button"
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        warm.current(e.clientX - box.left, e.clientY - box.top, 0.9, 34)
        onPointerDown?.(e)
      }}
      onClick={(e) => {
        if (e.detail === 0) warm.current(e.currentTarget.offsetWidth / 2, e.currentTarget.offsetHeight / 2, 0.9, 44)
        onClick?.(e)
      }}
      className={cn(
        "relative isolate inline-flex h-24 select-none items-center justify-center overflow-hidden rounded-[1.75rem] px-14 text-2xl font-semibold tracking-[-0.02em] text-white outline-none",
        "shadow-[0_22px_36px_-24px_rgb(122_16_140/0.9)] transition-[scale] duration-500 ease-bounce active:scale-[0.96] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {/* A few big cells, blurred by stretching them. */}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />
      <span className="inline-flex items-center gap-3 [text-shadow:0_1px_10px_rgb(20_0_30/0.75),0_0_2px_rgb(20_0_30/0.6)] [&_svg]:size-6">{children}</span>
    </button>
  )
}
