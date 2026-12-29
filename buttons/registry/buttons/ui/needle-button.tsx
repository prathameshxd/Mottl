"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const GAP = 13

/** Covered in tiny compass needles. They all turn to your pointer, and a press sends them spinning. */
export function NeedleButton({ className, children, onPointerDown, onClick, ...props }: React.ComponentProps<"button">) {
  const button = React.useRef<HTMLButtonElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const words = React.useRef<HTMLSpanElement>(null)
  const kick = React.useRef<(x: number, y: number) => void>(() => {})

  React.useEffect(() => {
    const el = button.current
    const draw = canvas.current?.getContext("2d")
    if (!el || !draw) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    let needles: { x: number; y: number; rest: number; turn: number; speed: number }[] = []
    let pointer: { x: number; y: number } | null = null
    let kicks: { x: number; y: number; at: number }[] = []
    let frame = 0
    let ink = ""

    const paint = () => {
      draw.clearRect(0, 0, el.offsetWidth, el.offsetHeight)
      draw.lineCap = "round"
      for (const n of needles) {
        const near = pointer ? Math.max(0, 1 - Math.hypot(pointer.x - n.x, pointer.y - n.y) / 130) : 0
        const c = Math.cos(n.turn) * (4.5 + near * 1.2)
        const s = Math.sin(n.turn) * (4.5 + near * 1.2)
        draw.lineWidth = 2 + near * 0.9
        draw.globalAlpha = 0.5 + near * 0.5
        draw.strokeStyle = ink
        draw.beginPath()
        draw.moveTo(n.x - c, n.y - s)
        draw.lineTo(n.x, n.y)
        draw.stroke()
        // The end that points is red.
        draw.globalAlpha = 0.8 + near * 0.2
        draw.strokeStyle = "#ff4326"
        draw.beginPath()
        draw.moveTo(n.x, n.y)
        draw.lineTo(n.x + c, n.y + s)
        draw.stroke()
      }
    }
    const shape = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      draw.canvas.width = w * ratio
      draw.canvas.height = h * ratio
      draw.setTransform(ratio, 0, 0, ratio, 0, 0)
      ink = getComputedStyle(el).color
      const cols = Math.floor((w - 14) / GAP)
      const rows = Math.floor((h - 14) / GAP)
      const text = words.current
      const tw = (text?.offsetWidth ?? 0) / 2 + 9
      const th = (text?.offsetHeight ?? 0) / 2 + 3
      needles = []
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const x = w / 2 + (c - (cols - 1) / 2) * GAP
          const y = h / 2 + (r - (rows - 1) / 2) * GAP
          // They leave room for the words, and for the round ends.
          if (Math.abs(x - w / 2) < tw && Math.abs(y - h / 2) < th) continue
          const round = Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0)
          const cx = Math.max(round, Math.min(w - round, x))
          const cy = Math.max(round, Math.min(h - round, y))
          if (Math.hypot(x - cx, y - cy) > round - 7 && round > 0 && (x !== cx || y !== cy) && (x < round || x > w - round) && (y < round || y > h - round)) continue
          const rest = -0.5 + Math.sin(x / 70) * 0.5 + Math.cos(y / 38) * 0.35
          needles.push({ x, y, rest, turn: rest, speed: 0 })
        }
      paint()
    }
    const step = (now: number) => {
      let busy = kicks.length ? 1 : 0
      kicks = kicks.filter((k) => now - k.at < 700)
      for (const n of needles) {
        const to = pointer ? Math.atan2(pointer.y - n.y, pointer.x - n.x) : n.rest
        // The short way round.
        const off = Math.atan2(Math.sin(to - n.turn), Math.cos(to - n.turn))
        n.speed = (n.speed + off * 0.055) * 0.88
        for (const k of kicks) {
          const front = (now - k.at) * 0.55
          if (Math.abs(Math.hypot(k.x - n.x, k.y - n.y) - front) < 11) n.speed += 0.16
        }
        n.turn += n.speed
        busy = Math.max(busy, Math.abs(n.speed), Math.abs(off) * 0.1)
      }
      paint()
      frame = busy > 0.002 ? requestAnimationFrame(step) : 0
    }
    const wake = () => {
      if (!frame && !calm.matches) frame = requestAnimationFrame(step)
    }
    kick.current = (x, y) => {
      if (calm.matches) return
      kicks.push({ x, y, at: performance.now() })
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
    // The needles take the text colour, so a theme change needs a new picture.
    const theme = new MutationObserver(() => requestAnimationFrame(shape))
    theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme"] })
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      watch.disconnect()
      theme.disconnect()
      cancelAnimationFrame(frame)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
    }
  }, [])

  return (
    <button
      ref={button}
      type="button"
      data-slot="needle-button"
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        kick.current(e.clientX - box.left, e.clientY - box.top)
        onPointerDown?.(e)
      }}
      onClick={(e) => {
        if (e.detail === 0) kick.current(e.currentTarget.offsetWidth / 2, e.currentTarget.offsetHeight / 2)
        onClick?.(e)
      }}
      className={cn(
        "relative isolate inline-flex h-28 select-none items-center justify-center overflow-hidden rounded-full bg-primary px-24 text-2xl font-semibold tracking-[-0.02em] text-primary-foreground outline-none",
        "transition-[scale] duration-500 ease-bounce active:scale-[0.96] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />
      <span ref={words} className="inline-flex items-center gap-2.5 whitespace-nowrap [&_svg]:size-6">{children}</span>
    </button>
  )
}
