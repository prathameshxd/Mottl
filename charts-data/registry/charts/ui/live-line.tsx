"use client"

import * as React from "react"
import { Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"

export interface LiveLineProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  /** The latest value. Every change adds a point to the line. */
  value: number
  /** Goes up by one with each reading, so two equal readings in a row still count. */
  reading?: number
  format?: (value: number) => string
  /** How many seconds fit across the chart. */
  seconds?: number
  /** Values from before it was on the page, one per second, oldest first. */
  history?: number[]
}

const GRID = 11

/** Readings flow in from the right and never jump. The number rides on the end of the line. */
export function LiveLine({ label, value, reading, format = (n) => n.toFixed(1), seconds = 24, history = [], className, ...props }: LiveLineProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const tag = React.useRef<HTMLSpanElement>(null)
  const [still, setStill] = React.useState(false)
  const live = React.useRef({ still, format, seconds })
  live.current = { still, format, seconds }
  const past = React.useRef<{ time: number; value: number }[] | null>(null)
  // The clock of the chart, which stops while it is paused.
  const clock = React.useRef(0)
  if (!past.current) past.current = history.map((v, i) => ({ time: i - history.length, value: v }))
  const latest = React.useRef(value)

  React.useEffect(() => {
    latest.current = value
    if (live.current.still) return
    past.current!.push({ time: clock.current, value })
  }, [value, reading])

  React.useEffect(() => {
    const el = canvas.current
    const draw = el?.getContext("2d")
    if (!el || !draw) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    let last = 0
    let drawn = 0
    let end = latest.current
    let low = NaN
    let high = NaN
    let pulse = 0
    let count = past.current!.length

    const paint = (now: number) => {
      frame = requestAnimationFrame(paint)
      const { still, format } = live.current
      // With reduced motion it updates once a second instead of flowing.
      if (calm && now - drawn < 1000) return
      const passed = Math.min(calm ? 1.2 : 0.05, last ? (now - last) / 1000 : 0)
      last = now
      if (still && drawn) return
      drawn = now
      clock.current += passed
      const time = clock.current
      const wide = el.clientWidth
      const tall = el.clientHeight
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      if (el.width !== Math.round(wide * ratio) || el.height !== Math.round(tall * ratio)) {
        el.width = Math.round(wide * ratio)
        el.height = Math.round(tall * ratio)
      }
      draw.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw.clearRect(0, 0, wide, tall)

      const right = wide - 92
      // On a narrow chart, show less time instead of squeezing the line.
      const seconds = Math.min(live.current.seconds, Math.max(5, right / 14))
      const list = past.current!
      while (list.length > 3 && list[1].time < time - seconds - 2) {
        list.shift()
        count--
      }
      if (list.length > count) {
        count = list.length
        pulse = 1
      }
      pulse = Math.max(0, pulse - passed * 1.4)
      end += (latest.current - end) * (calm ? 1 : 1 - Math.exp(-passed * 7))
      const seenNow = [...list.map((p) => p.value), end]
      const [min, max] = [Math.min(...seenNow), Math.max(...seenNow)]
      const room = (max - min || 1) * 0.18
      const ease = calm || Number.isNaN(low) ? 1 : 1 - Math.exp(-passed * 3)
      low = Number.isNaN(low) ? min - room : low + (min - room - low) * ease
      high = Number.isNaN(high) ? max + room : high + (max + room - high) * ease

      const X = (t: number) => right - ((time - t) / seconds) * right
      const Y = (v: number) => 16 + (1 - (v - low) / (high - low)) * (tall - 32)
      // The newest point is the one still moving, so the line grows out of it.
      const points = [...list.slice(0, -1).map((p) => [X(p.time), Y(p.value)]), [right, Y(end)]].filter((p, i, all) => i === all.length - 1 || p[0] < right - 2)
      const look = getComputedStyle(el)
      const color = look.getPropertyValue("--chart-line") || look.color

      // Dots fill the space under the line, brightest just below it.
      draw.fillStyle = color
      const shift = ((time / seconds) * right) % GRID
      let seg = 0
      for (let x = -shift; x < right - 4; x += GRID) {
        while (seg < points.length - 2 && points[seg + 1][0] < x) seg++
        const [p, q] = [points[seg], points[Math.min(points.length - 1, seg + 1)]]
        if (x < p[0]) continue
        const k = Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0] || 1)))
        const top = p[1] + (q[1] - p[1]) * k * k * (3 - 2 * k)
        for (let y = Math.ceil((top + 9) / GRID) * GRID; y < tall; y += GRID) {
          const deep = (y - top) / (tall - top + 1)
          draw.globalAlpha = 0.62 * (1 - deep) * Math.max(0, Math.min(1, x / 60))
          draw.beginPath()
          draw.arc(x, y, 2.5 * (1 - deep) + 0.7, 0, 7)
          draw.fill()
        }
      }
      draw.globalAlpha = 1
      const fade = draw.createLinearGradient(0, 0, 70, 0)
      fade.addColorStop(0, "transparent")
      fade.addColorStop(1, color)
      draw.strokeStyle = fade
      draw.lineWidth = 3
      draw.lineJoin = draw.lineCap = "round"
      draw.beginPath()
      points.forEach(([x, y], i) => {
        if (!i) return draw.moveTo(x, y)
        const [px, py] = points[i - 1]
        const half = (x - px) / 2
        draw.bezierCurveTo(px + half, py, x - half, y, x, y)
      })
      draw.stroke()
      const tip = Y(end)
      if (pulse > 0 && !calm) {
        draw.globalAlpha = pulse * 0.5
        draw.beginPath()
        draw.arc(right, tip, 7 + (1 - pulse) * 20, 0, 7)
        draw.fill()
        draw.globalAlpha = 1
      }
      draw.beginPath()
      draw.arc(right, tip, 7, 0, 7)
      draw.fill()
      if (tag.current) {
        tag.current.style.transform = `translateY(${tip}px) translateY(-50%)`
        tag.current.textContent = format(end)
      }
    }
    // No work while nobody can see it.
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (e.isIntersecting) frame = requestAnimationFrame(paint)
    })
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div data-slot="live-line" className={cn("flex min-w-0 flex-col", className)} {...props}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-[15px] font-medium">{label}<span className="sr-only">: {format(value)}</span></p>
        <button type="button" onClick={() => setStill(!still)} aria-label={still ? "Carry on" : "Pause the chart"} className="grid size-11 place-items-center rounded-full bg-current/12 outline-none transition-[scale,background-color] duration-300 ease-spring hover:bg-current/20 active:scale-90 focus-visible:ring-2 focus-visible:ring-current motion-reduce:transition-none">
          {still ? <Play aria-hidden="true" className="size-4 fill-current" /> : <Pause aria-hidden="true" className="size-4 fill-current" />}
        </button>
      </div>
      <div aria-hidden="true" className="relative mt-3 min-h-52 flex-1">
        <canvas ref={canvas} className="absolute inset-0 size-full" />
        <span ref={tag} className="absolute right-0 top-0 w-[74px] text-[1.35rem] font-semibold tracking-[-0.03em] tabular-nums" />
      </div>
    </div>
  )
}
