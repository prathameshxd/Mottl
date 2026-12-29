"use client"

import * as React from "react"

import { Spring, useGlass, write } from "@/registry/lab/hooks/use-glass"
import { cn } from "@/lib/utils"

export interface CrystalDialProps {
  /** What it sets, for screen readers. */
  label: string
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Turns a value into words, such as "24 °C". */
  format?: (value: number) => string
  /** The colour of the stone and of the lit marks. */
  color?: string
  className?: string
}

const SWEEP = Math.PI * 1.5
const TICKS = 41

/** A knob cut from one piece of crystal. Turn it up and the stone burns brighter and lights the page. */
export function CrystalDial({ label, value, onValueChange, min = 0, max = 100, step = 1, format = String, color = "#ff9d1e", className }: CrystalDialProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const part = (value - min) / (max - min || 1)
  const [s] = React.useState(() => ({ turn: new Spring(part, 240, 21), press: new Spring(0, 380, 18), x: new Spring(0, 150, 14), y: new Spring(0, 150, 14) }))
  const drag = React.useRef<{ angle: number; raw: number } | null>(null)
  const angle = (k: number) => Math.PI * 0.75 + k * SWEEP
  const { canvas, state, wake } = useGlass({
    under: (c) => {
      const ink = getComputedStyle(root.current!).color
      for (let i = 0; i < TICKS; i++) {
        const k = i / (TICKS - 1)
        const on = k <= part + 1e-6
        c.save()
        c.rotate(angle(k))
        c.globalAlpha = on ? 1 : 0.28
        c.fillStyle = on ? color : ink
        c.beginPath()
        c.roundRect(92, -1.6, i % 10 ? 9 : 15, 3.2, 1.6)
        c.fill()
        c.restore()
      }
    },
    through: (c) => {
      // A light under the stone, on the side it points to.
      const a = angle(part)
      const g = c.createRadialGradient(Math.cos(a) * 34, Math.sin(a) * 34, 2, 0, 0, 98)
      g.addColorStop(0, "#fffdf4")
      g.addColorStop(0.35, color)
      g.addColorStop(1, `color-mix(in oklab, ${color} 45%, #1a0b05)`)
      c.fillStyle = g
      c.beginPath()
      c.arc(0, 0, 110, 0, 7)
      c.fill()
      // Turned down, it goes dim.
      c.fillStyle = `rgb(20 9 3 / ${0.42 * (1 - part) ** 1.5})`
      c.fill()
    },
    ink: (c) => write(c, root.current, format(value), 0, 0, "#1b0d04"),
    frame: (dt, reduced) => {
      const moving = [s.turn, s.press, s.x, s.y].map((o) => o.step(dt, reduced)).some(Boolean)
      const p = s.press.value
      return {
        moving,
        lean: [s.y.value * 0.22, s.x.value * 0.22, 0],
        spin: -s.turn.value * SWEEP,
        shapes: [{ x: 0, y: 0, z: 34 - p * 5, width: 152, height: 152, depth: 58, round: 26, sides: 12, tint: color, dye: 0.35 }],
        shadow: 0.5,
        // The further you turn it, the brighter it burns.
        glow: { color, power: Math.max(0, s.turn.value) * 0.72 },
      }
    },
  })
  React.useEffect(() => {
    s.turn.to = part
    wake()
  }, [part, s, wake])

  const set = (v: number) => {
    const n = Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step))
    if (n !== value) onValueChange(Number(n.toFixed(6)))
  }
  const where = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect()
    return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2)
  }
  const keys: Record<string, number> = { ArrowRight: value + step, ArrowUp: value + step, ArrowLeft: value - step, ArrowDown: value - step, PageUp: value + step * 10, PageDown: value - step * 10, Home: min, End: max }
  const stop = () => {
    drag.current = null
    s.press.to = 0
    wake()
  }
  return (
    <div
      ref={root}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      data-slot="crystal-dial"
      data-state={state}
      onKeyDown={(e) => {
        if (!(e.key in keys)) return
        e.preventDefault()
        set(keys[e.key])
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { angle: where(e), raw: value }
        s.press.to = 1
        wake()
      }}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect()
        if (e.pointerType !== "touch") {
          s.x.to = ((e.clientX - b.left) / b.width) * 2 - 1
          s.y.to = ((e.clientY - b.top) / b.height) * 2 - 1
          wake()
        }
        const d = drag.current
        if (!d) return
        const a = where(e)
        let by = a - d.angle
        if (by > Math.PI) by -= Math.PI * 2
        if (by < -Math.PI) by += Math.PI * 2
        d.angle = a
        d.raw = Math.min(max, Math.max(min, d.raw + (by / SWEEP) * (max - min)))
        set(d.raw)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={() => {
        s.x.to = s.y.to = 0
        wake()
      }}
      className={cn("relative size-60 cursor-grab touch-none select-none rounded-full text-3xl font-semibold tracking-[-0.03em] outline-none active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-current", className)}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute -inset-14 size-88 max-w-none" />
      {state === "failed" ? <span className="absolute inset-0 grid place-items-center">{format(value)}</span> : null}
    </div>
  )
}
