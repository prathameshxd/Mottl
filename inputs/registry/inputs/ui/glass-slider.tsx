"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Swing, useGlass, write } from "@/registry/inputs/hooks/use-glass"

export interface GlassSliderProps {
  label: string
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** A number is printed at every one of these. */
  mark?: number
  /** Turns a value into words for screen readers, such as "24 degrees". */
  format?: (value: number) => string
  /** The colour of the scale seen through the glass. */
  accent?: string
  className?: string
}

/** Room at both ends, so the glass can reach the first and the last number. */
const PAD = 40
const tidy = (v: number) => String(Math.round(v * 100) / 100)

/** A printed scale with a glass loupe on it. The loupe shows the exact number, and stretches when you throw it. */
export function GlassSlider({ label, value, onValueChange, min = 0, max = 100, step = 1, mark = 10, format = tidy, accent = "#d61f12", className }: GlassSliderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const part = (value - min) / (max - min || 1)
  const [s] = React.useState(() => ({ at: new Swing(part, 320, 24), press: new Swing(0, 380, 18) }))
  const width = () => Math.max(1, (root.current?.offsetWidth ?? 300) - PAD * 2)

  const scale = (c: CanvasRenderingContext2D, colour: string, inside: boolean) => {
    const w = width()
    const room = (mark / (max - min)) * w
    const lines = [10, 5, 2, 1].find((n) => room / n >= 7 && mark / n >= step) ?? 1
    // On a narrow screen only every second number, so they don't touch.
    const every = room < 34 ? 2 : 1
    c.fillStyle = colour
    for (let n = 0; n <= ((max - min) / mark) * lines + 1e-6; n++) {
      const x = ((n * mark) / lines / (max - min) - 0.5) * w
      const big = n % lines === 0
      c.globalAlpha = big || inside ? 1 : 0.55
      c.fillRect(x - (inside ? 1.1 : 0.75), 7, inside ? 2.2 : 1.5, big ? (inside ? 11 : 14) : 8)
      c.globalAlpha = 1
      // Inside the glass there is only the number it stands on.
      if (big && !inside && (n / lines) % every === 0) write(c, root.current, tidy(min + (n / lines) * mark), x, -6, colour)
    }
  }
  const { canvas, state, wake } = useGlass({
    under: (c) => scale(c, getComputedStyle(root.current!).color, false),
    through: (c) => scale(c, accent, true),
    ink: (c) => {
      const words = tidy(value)
      const big = words.length > 3 ? 1.3 : 1.7
      c.scale(big, big)
      write(c, root.current, words, 0, -5, accent)
    },
    frame: (dt, reduced) => {
      const moving = [s.at.step(dt, reduced), s.press.step(dt, reduced)].some(Boolean)
      const speed = s.at.speed * width()
      const fast = Math.min(1, Math.abs(speed) / 1500)
      const p = s.press.value
      return {
        moving, x: (s.at.value - 0.5) * width(), z: 13 + p * 5,
        width: 78 + fast * 34 + p * 6, height: 78 - fast * 12 + p * 6, depth: 23, round: 36, dome: 0.12,
        lean: -Math.max(-0.3, Math.min(0.3, speed * 0.00022)), zoom: 0.3 + p * 0.06, clean: true, shadow: 0.36,
      }
    },
  })
  React.useEffect(() => {
    s.at.to = part
    wake()
  }, [part, s, wake])
  const press = (on: number) => () => {
    s.press.to = on
    wake()
  }

  return (
    <div ref={root} data-slot="glass-slider" data-state={state} className={cn("relative h-24 w-full select-none text-[15px] font-semibold tabular-nums", className)}>
      {state === "ready" ? null : (
        <span aria-hidden="true" className="absolute inset-x-10 top-1/2 h-1 -translate-y-1/2 rounded-full bg-current/30">
          <span className="absolute top-1/2 grid h-14 min-w-14 -translate-1/2 place-items-center rounded-full bg-white px-3 text-2xl shadow-[0_2px_8px_rgb(0_0_0/0.35)]" style={{ left: `${part * 100}%`, color: accent }}>{tidy(value)}</span>
        </span>
      )}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-x-0 -inset-y-6 h-36 w-full" />
      <input
        type="range" aria-label={label} aria-valuetext={format(value)} min={min} max={max} step={step} value={value}
        onChange={(e) => onValueChange(Number(e.target.value))}
        onPointerDown={press(1)}
        onPointerUp={press(0)}
        onPointerCancel={press(0)}
        className="absolute inset-y-0 left-px m-0 h-full w-[calc(100%-2px)] cursor-grab touch-pan-y appearance-none rounded-[2rem] bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-current active:cursor-grabbing [&::-moz-range-thumb]:h-20 [&::-moz-range-thumb]:w-[78px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-20 [&::-webkit-slider-thumb]:w-[78px] [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  )
}
