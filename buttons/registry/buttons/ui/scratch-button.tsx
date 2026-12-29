"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ScratchButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  /** Printed on the foil. */
  label: string
  /** What is under it, such as a code. */
  children: React.ReactNode
  onReveal?: () => void
  /** Runs when it is pressed after the reveal, such as copying the code. */
  onPress?: () => void
}

/** Silver foil over a secret. Scratch it with a finger, or press once and it scratches itself. */
export function ScratchButton({ label, children, onReveal, onPress, className, ...props }: ScratchButtonProps) {
  const [open, setOpen] = React.useState(false)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const last = React.useRef<{ x: number; y: number; moved: number } | null>(null)
  const frame = React.useRef(0)
  const touched = React.useRef(false)

  const foil = React.useCallback(() => {
    const el = canvas.current
    const draw = el?.getContext("2d", { willReadFrequently: true })
    if (!el || !draw || touched.current) return
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    el.width = w * ratio
    el.height = h * ratio
    draw.scale(ratio, ratio)
    const metal = draw.createLinearGradient(0, 0, w, h * 1.6)
    ;["#b9bdc4", "#f3f5f7", "#a9adb5", "#e4e7ea", "#9fa4ad", "#d6dade"].forEach((c, i) => metal.addColorStop(i / 5, c))
    draw.fillStyle = metal
    draw.fillRect(0, 0, w, h)
    // A fine print, as on a real card.
    draw.strokeStyle = "rgb(60 66 80 / 0.16)"
    draw.lineWidth = 0.8
    for (let y = -8; y < h + 8; y += 5) {
      draw.beginPath()
      for (let x = 0; x <= w; x += 5) draw.lineTo(x, y + Math.sin(x / 13 + y / 9) * 4)
      draw.stroke()
    }
    const look = getComputedStyle(el)
    draw.font = `600 ${look.fontSize} ${look.fontFamily}`
    draw.textAlign = "center"
    draw.textBaseline = "middle"
    draw.fillStyle = "rgb(255 255 255 / 0.8)"
    draw.fillText(label, w / 2, h / 2 + 2)
    draw.fillStyle = "#30343d"
    draw.fillText(label, w / 2, h / 2 + 1)
  }, [label])

  React.useLayoutEffect(() => {
    foil()
    document.fonts?.ready.then(foil)
    const watch = new ResizeObserver(foil)
    if (canvas.current) watch.observe(canvas.current)
    return () => watch.disconnect()
  }, [foil])
  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const rub = (x: number, y: number, fromX: number, fromY: number) => {
    const draw = canvas.current?.getContext("2d", { willReadFrequently: true })
    if (!draw) return
    touched.current = true
    draw.globalCompositeOperation = "destination-out"
    const steps = Math.max(1, Math.ceil(Math.hypot(x - fromX, y - fromY) / 4))
    for (let i = 1; i <= steps; i++) {
      const px = fromX + ((x - fromX) * i) / steps
      const py = fromY + ((y - fromY) * i) / steps
      // Several rough spots, so the edge looks scraped and not cut.
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2
        draw.beginPath()
        draw.arc(px + Math.cos(a) * 9 * Math.random(), py + Math.sin(a) * 9 * Math.random(), 4 + Math.random() * 6, 0, 7)
        draw.fill()
      }
    }
  }
  const reveal = () => {
    if (open) return
    setOpen(true)
    onReveal?.()
  }
  const cleared = () => {
    const el = canvas.current
    const draw = el?.getContext("2d", { willReadFrequently: true })
    if (!el || !draw) return 0
    const { data } = draw.getImageData(0, 0, el.width, el.height)
    let clear = 0
    let all = 0
    for (let i = 3; i < data.length; i += 4 * 97, all++) if (data[i] < 40) clear++
    return clear / all
  }
  const scribble = () => {
    const el = canvas.current
    if (!el || frame.current) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return reveal()
    const w = el.clientWidth
    const h = el.clientHeight
    const start = performance.now()
    let was: [number, number] = [0, h]
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 850)
      const next: [number, number] = [t * w, h / 2 + Math.cos(t * Math.PI * 13) * h * 0.55]
      rub(...next, ...was)
      was = next
      if (t < 1) frame.current = requestAnimationFrame(step)
      else {
        frame.current = 0
        reveal()
      }
    }
    frame.current = requestAnimationFrame(step)
  }
  const spot = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  return (
    <button
      type="button"
      data-slot="scratch-button"
      data-open={open || undefined}
      aria-label={open ? undefined : label}
      onPointerDown={(e) => {
        if (open || e.button) return
        last.current = { ...spot(e), moved: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const from = last.current
        if (open || !from || !e.buttons) return
        const at = spot(e)
        rub(at.x, at.y, from.x, from.y)
        last.current = { ...at, moved: from.moved + Math.hypot(at.x - from.x, at.y - from.y) }
      }}
      onPointerUp={() => last.current && last.current.moved > 8 && cleared() > 0.42 && reveal()}
      onClick={() => {
        const scratched = (last.current?.moved ?? 0) > 8
        last.current = null
        if (scratched) return
        if (open) onPress?.()
        else scribble()
      }}
      className={cn(
        "relative inline-grid h-20 min-w-64 touch-pan-y select-none place-items-center overflow-hidden rounded-2xl bg-[#0d5c3f] px-10 font-mono text-2xl font-medium tracking-[0.08em] text-[#eafff0] outline-none",
        "shadow-[0_18px_30px_-20px_rgb(0_0_0/0.7)] transition-[scale] duration-500 ease-bounce active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="ui-dots absolute inset-0 opacity-15" />
      <span aria-hidden={!open} className={cn("relative transition-[scale] duration-500 ease-bounce motion-reduce:transition-none", !open && "scale-90")}>{children}</span>
      <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full font-sans text-lg tracking-normal transition-opacity duration-300", open && "opacity-0")} />
    </button>
  )
}
