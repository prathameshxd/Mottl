"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const GAP = 7
const LIFE = 1100

/** Its surface is a sheet of tiny dots. Every press sends a wave through them. */
export function RippleButton({ className, children, onPointerDown, onClick, ...props }: React.ComponentProps<"button">) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const waves = React.useRef<{ x: number; y: number; at: number }[]>([])
  const frame = React.useRef(0)

  const paint = React.useCallback((now: number) => {
    const el = canvas.current
    const draw = el?.getContext("2d")
    if (!el || !draw) return
    const w = el.clientWidth
    const h = el.clientHeight
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
    }
    draw.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw.clearRect(0, 0, w, h)
    waves.current = waves.current.filter((v) => now - v.at < LIFE)
    draw.fillStyle = getComputedStyle(el).color
    for (let y = GAP / 2; y < h; y += GAP)
      for (let x = GAP / 2; x < w; x += GAP) {
        let lift = 0
        for (const v of waves.current) {
          const age = (now - v.at) / LIFE
          const far = Math.hypot(x - v.x, y - v.y)
          lift += Math.exp(-(((far - age * (w + 60)) / 20) ** 2)) * (1 - age)
        }
        const r = 0.65 + Math.min(1, lift) * 2.6
        draw.globalAlpha = 0.24 + Math.min(1, lift) * 0.76
        draw.beginPath()
        draw.arc(x, y, r, 0, Math.PI * 2)
        draw.fill()
      }
    frame.current = waves.current.length ? requestAnimationFrame(paint) : 0
  }, [])

  React.useEffect(() => {
    const el = canvas.current
    if (!el) return
    const redraw = () => !frame.current && paint(performance.now())
    const size = new ResizeObserver(redraw)
    size.observe(el)
    // The dots take the text colour, so a theme change needs a new picture.
    const theme = new MutationObserver(() => requestAnimationFrame(redraw))
    theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme"] })
    return () => {
      size.disconnect()
      theme.disconnect()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [paint])

  function wave(x: number, y: number) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    waves.current.push({ x, y, at: performance.now() })
    if (!frame.current) frame.current = requestAnimationFrame(paint)
  }

  return (
    <button
      type="button"
      data-slot="ripple-button"
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        wave(e.clientX - box.left, e.clientY - box.top)
        onPointerDown?.(e)
      }}
      onClick={(e) => {
        if (e.detail === 0) wave(e.currentTarget.offsetWidth / 2, e.currentTarget.offsetHeight / 2)
        onClick?.(e)
      }}
      className={cn(
        "relative isolate inline-flex h-20 select-none items-center justify-center overflow-hidden rounded-[1.75rem] bg-primary px-12 text-xl font-medium text-primary-foreground outline-none",
        "transition-[scale] duration-500 ease-bounce active:scale-[0.95] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />
      {/* Clears a quiet patch, so the label stays easy to read. */}
      <span className="inline-flex items-center gap-2.5 rounded-full bg-primary px-4 py-1.5 [&_svg]:size-5">{children}</span>
    </button>
  )
}
