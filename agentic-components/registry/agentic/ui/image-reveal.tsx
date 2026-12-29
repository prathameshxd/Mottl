"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ImageRevealProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The finished image, or a preview of it. Leave it out while there's nothing to show. */
  src?: string
  alt: string
  /** From 0 to 1. At 1 the dots give way to the real image. */
  progress: number
}

/** An image that arrives as coarse dots, sharpens, then becomes itself. */
export function ImageReveal({ src, alt, progress, className, ...props }: ImageRevealProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const image = React.useRef<HTMLImageElement>(null)
  const now = React.useRef(progress)
  const done = progress >= 1 && !!src

  React.useEffect(() => {
    now.current = progress
  }, [progress])

  React.useEffect(() => {
    const el = canvas.current
    const draw = el?.getContext("2d")
    if (!el || !draw) return
    const small = document.createElement("canvas")
    const sample = small.getContext("2d", { willReadFrequently: true })
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    let last = 0
    let visible = false
    let finishedAt = 0

    const paint = (time: number) => {
      frame = requestAnimationFrame(paint)
      if (!visible || time - last < 40) return
      last = time
      const p = Math.min(1, Math.max(0, now.current))
      // Stop once the real image has faded in on top.
      if (p < 1) finishedAt = 0
      else if (!finishedAt) finishedAt = time
      else if (time - finishedAt > 1200) return
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
        el.width = Math.round(w * ratio)
        el.height = Math.round(h * ratio)
      }
      draw.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw.clearRect(0, 0, w, h)
      const gap = [26, 20, 15, 11, 8][Math.min(4, Math.floor(p * 5))]
      const cols = Math.ceil(w / gap)
      const rows = Math.ceil(h / gap)
      const img = image.current
      let pixels: Uint8ClampedArray | null = null
      if (img?.complete && img.naturalWidth && sample) {
        small.width = cols
        small.height = rows
        const scale = Math.max((cols * gap) / img.naturalWidth, (rows * gap) / img.naturalHeight) / gap
        const iw = img.naturalWidth * scale
        const ih = img.naturalHeight * scale
        sample.imageSmoothingQuality = "high"
        sample.drawImage(img, (cols - iw) / 2, (rows - ih) / 2, iw, ih)
        try {
          pixels = sample.getImageData(0, 0, cols, rows).data
        } catch {
          // An image from another site without CORS can't be read, so the dots stay plain.
        }
      }
      const ink = getComputedStyle(el).color
      const t = calm ? 0 : time / 1000
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4
          // Each dot takes its colour at its own moment, so the picture surfaces unevenly.
          const turn = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
          const known = pixels && p > turn * 0.55
          const pulse = 0.5 + 0.5 * Math.sin(x * gap * 0.02 + Math.sin(y * gap * 0.015 + t) * 2 + t * 2)
          const r = known ? gap * (0.3 + 0.24 * p + 0.06 * pulse * (1 - p)) : gap * (0.06 + 0.16 * pulse)
          draw.fillStyle = known && pixels ? `rgb(${pixels[i]} ${pixels[i + 1]} ${pixels[i + 2]})` : ink
          draw.beginPath()
          draw.arc((x + 0.5) * gap, (y + 0.5) * gap, r, 0, Math.PI * 2)
          draw.fill()
        }
      }
    }
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    seen.observe(el)
    frame = requestAnimationFrame(paint)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
    }
  }, [src])

  return (
    <div
      data-slot="image-reveal"
      role="img"
      aria-label={done ? alt : `Making an image: ${alt}`}
      aria-busy={!done}
      className={cn("relative aspect-video w-full overflow-hidden rounded-2xl bg-neutral-950 text-white/60", className)}
      {...props}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      {src ? (
        <img
          ref={image}
          src={src}
          alt=""
          className={cn(
            "absolute inset-0 size-full object-cover transition-[opacity,filter] duration-1000 ease-agent motion-reduce:transition-none",
            done ? "opacity-100 blur-0" : "opacity-0 blur-md",
          )}
        />
      ) : null}
    </div>
  )
}
