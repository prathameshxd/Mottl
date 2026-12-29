"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface DustButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** What it reads now. Change it and the button turns to dust and settles as the new one. */
  label: string
}

const GRAIN = 3
const ROOM = 90
const TIME = 1300

/** Blows apart into grains, then gathers into its next state. */
export function DustButton({ label, className, ...props }: DustButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const before = React.useRef<{ label: string; grains: Grain[]; width: number } | null>(null)
  const [flying, setFlying] = React.useState(false)

  React.useLayoutEffect(() => {
    const el = button.current
    const sheet = canvas.current
    if (!el || !sheet) return
    const old = before.current
    if (old?.label === label) return
    const next = { label, grains: grind(el, label), width: el.offsetWidth }
    before.current = next
    if (!old || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const draw = sheet.getContext("2d")
    if (!draw) return
    const w = Math.max(old.width, next.width) + ROOM * 2
    const h = el.offsetHeight + ROOM * 2
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    sheet.width = w * ratio
    sheet.height = h * ratio
    sheet.style.width = `${w}px`
    sheet.style.height = `${h}px`
    draw.scale(ratio, ratio)
    const from = (w - old.width) / 2
    const to = (w - next.width) / 2
    const total = Math.max(old.grains.length, next.grains.length)
    const grains = Array.from({ length: total }, (_, i) => {
      const a = old.grains[Math.floor((i / total) * old.grains.length)]
      const b = next.grains[Math.floor((i / total) * next.grains.length)]
      const angle = Math.random() * Math.PI * 2
      const push = 18 + Math.random() * 62
      return { ax: a.x + from, ay: a.y + ROOM, bx: b.x + to, by: b.y + ROOM, a: a.colour, b: b.colour, dx: Math.cos(angle) * push + 20, dy: Math.sin(angle) * push * 0.8 - 12, late: (a.x / old.width) * 0.28 + Math.random() * 0.06 }
    })
    const start = performance.now()
    let frame = 0
    setFlying(true)
    const paint = (now: number) => {
      const t = Math.min(1, (now - start) / TIME)
      draw.clearRect(0, 0, w, h)
      for (const g of grains) {
        const k = Math.min(1, Math.max(0, (t - g.late) / (1 - 0.34)))
        const move = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
        // Out and back again, strongest halfway.
        const loose = Math.sin(Math.PI * k) ** 1.4
        draw.fillStyle = k < 0.5 ? g.a : g.b
        const size = GRAIN * (1 - loose * 0.45)
        draw.fillRect(g.ax + (g.bx - g.ax) * move + g.dx * loose, g.ay + (g.by - g.ay) * move + g.dy * loose, size, size)
      }
      if (t < 1) frame = requestAnimationFrame(paint)
      else setFlying(false)
    }
    paint(start)
    frame = requestAnimationFrame(paint)
    return () => {
      cancelAnimationFrame(frame)
      setFlying(false)
    }
  }, [label])

  return (
    <span className="relative inline-grid place-items-center">
      <button
        ref={button}
        type="button"
        data-slot="dust-button"
        data-flying={flying || undefined}
        className={cn(
          "h-16 select-none whitespace-nowrap rounded-full bg-primary px-10 text-lg font-medium text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
          flying && "opacity-0",
          className,
        )}
        {...props}
      >
        {label}
      </button>
      <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute left-1/2 top-1/2 z-10 max-w-none -translate-x-1/2 -translate-y-1/2", !flying && "hidden")} />
    </span>
  )
}

interface Grain {
  x: number
  y: number
  colour: string
}

/** Draws the button off screen and keeps one coloured grain for every few pixels. */
function grind(el: HTMLElement, label: string): Grain[] {
  const w = el.offsetWidth
  const h = el.offsetHeight
  const look = getComputedStyle(el)
  const sheet = document.createElement("canvas")
  sheet.width = w
  sheet.height = h
  const draw = sheet.getContext("2d", { willReadFrequently: true })
  if (!draw) return []
  draw.fillStyle = look.backgroundColor
  draw.beginPath()
  draw.roundRect(0, 0, w, h, Math.min(h / 2, parseFloat(look.borderTopLeftRadius) || 0))
  draw.fill()
  draw.fillStyle = look.color
  draw.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`
  draw.textAlign = "center"
  draw.textBaseline = "middle"
  draw.fillText(label, w / 2, h / 2 + 1)
  const { data } = draw.getImageData(0, 0, w, h)
  const grains: Grain[] = []
  for (let x = 1; x < w; x += GRAIN)
    for (let y = 1; y < h; y += GRAIN) {
      const i = (y * w + x) * 4
      if (data[i + 3] > 120) grains.push({ x, y, colour: `rgb(${data[i]} ${data[i + 1]} ${data[i + 2]})` })
    }
  return grains
}
