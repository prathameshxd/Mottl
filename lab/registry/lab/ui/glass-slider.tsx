"use client"

import * as React from "react"

import { Spring, useGlass, write } from "@/registry/lab/hooks/use-glass"
import { cn } from "@/lib/utils"

export interface GlassSliderProps {
  /** What it sets, for screen readers. */
  label: string
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** A number is printed at every one of these. */
  mark?: number
  /** Turns a value into words, such as "24 °C". */
  format?: (value: number) => string
  /** The colour of the scale seen through the glass. */
  accent?: string
  className?: string
}

const PAD = 40

/** A printed scale with a glass loupe on it. The loupe shows the exact number, and stretches when you throw it. */
export function GlassSlider({ label, value, onValueChange, min = 0, max = 100, step = 1, mark = 10, format = String, accent = "#e5251b", className }: GlassSliderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const part = (v: number) => (v - min) / (max - min || 1)
  const [s] = React.useState(() => ({ at: new Spring(part(value), 320, 24), press: new Spring(0, 380, 18) }))
  const width = () => Math.max(1, (root.current?.offsetWidth ?? 300) - PAD * 2)
  const scale = (c: CanvasRenderingContext2D, colour: string, bold: boolean) => {
    const w = width()
    const small = Math.max(step, (max - min) / Math.max(1, Math.floor(w / 7)))
    const nice = [1, 2, 5, 10].map((n) => (mark * n) / 10).find((n) => n >= small) ?? mark
    // On a narrow screen every second number, so they don't touch.
    const every = (mark / (max - min)) * w < 34 ? mark * 2 : mark
    c.fillStyle = colour
    for (let v = min; v <= max + 1e-6; v += nice) {
      const n = Math.round((v - min) / nice)
      const x = (part(v) - 0.5) * w
      const big = Math.abs((v - min) / mark - Math.round((v - min) / mark)) < 1e-4
      c.globalAlpha = big || bold ? 1 : 0.5
      c.fillRect(x - (bold ? 1.1 : 0.75), 7, bold ? 2.2 : 1.5, big ? 14 : 8)
      // Inside the glass there is only the number it stands on.
      if (big && !bold && Math.abs((n * nice) / every - Math.round((n * nice) / every)) < 1e-4) {
        c.globalAlpha = 1
        write(c, root.current, String(Math.round(v * 100) / 100), x, -6, colour)
      }
    }
  }
  const { canvas, state, wake } = useGlass({
    under: (c) => scale(c, getComputedStyle(root.current!).color, false),
    through: (c) => scale(c, accent, true),
    ink: (c) => {
      c.scale(1.7, 1.7)
      write(c, root.current, String(Math.round(value * 100) / 100), 0, -5, accent)
    },
    frame: (dt, reduced) => {
      const moving = [s.at.step(dt, reduced), s.press.step(dt, reduced)].some(Boolean)
      const v = s.at.speed * width()
      const fast = Math.min(1, Math.abs(v) / 1500)
      const p = s.press.value
      return {
        moving,
        lean: [0, -Math.max(-0.3, Math.min(0.3, v * 0.00022)), 0],
        shapes: [{ x: (s.at.value - 0.5) * width(), y: 0, z: 13 + p * 5, width: 78 + fast * 34 + p * 6, height: 78 - fast * 12 + p * 6, depth: 23, round: 36, dome: 0.12 }],
        zoom: 0.3 + p * 0.06,
        shadow: 0.36,
        carry: true,
      }
    },
  })
  React.useEffect(() => {
    s.at.to = (value - min) / (max - min || 1)
    wake()
  }, [value, min, max, s, wake])

  return (
    <div ref={root} data-slot="glass-slider" data-state={state} className={cn("relative h-24 w-full select-none text-[15px] font-semibold tabular-nums", className)}>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-x-0 -inset-y-6 h-36 w-full" />
      <input
        type="range" aria-label={label} aria-valuetext={format(value)} min={min} max={max} step={step} value={value}
        onChange={(e) => onValueChange(Number(e.target.value))}
        onPointerDown={() => {
          s.press.to = 1
          wake()
        }}
        onPointerUp={() => {
          s.press.to = 0
          wake()
        }}
        onPointerCancel={() => {
          s.press.to = 0
          wake()
        }}
        className={cn("absolute inset-y-0 left-px h-full w-[calc(100%-2px)] cursor-grab touch-pan-y appearance-none rounded-[2rem] bg-transparent outline-none active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-current [&::-moz-range-thumb]:h-20 [&::-moz-range-thumb]:w-[78px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-20 [&::-webkit-slider-thumb]:w-[78px] [&::-webkit-slider-thumb]:appearance-none", state === "failed" && "appearance-auto")}
      />
    </div>
  )
}
