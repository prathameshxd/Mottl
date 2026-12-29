"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { slideKey, useSlide } from "@/registry/inputs/hooks/use-slide"
import { useSpring } from "@/registry/inputs/hooks/use-spring"

export interface SliderProps {
  label: string
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** How many lines are on the scale. */
  ticks?: number
  format?: (value: number) => string
  className?: string
}

/** A scale of thin lines. They rise in a wave around your finger, and the wave swings to a stop. */
export function Slider({ label, value, onValueChange, min = 0, max = 100, step = 1, ticks = 61, format = String, className }: SliderProps) {
  const lines = React.useRef<HTMLDivElement>(null)
  const flag = React.useRef<HTMLSpanElement>(null)
  const [held, setHeld] = React.useState(false)
  const goal = ((value - min) / (max - min)) * 100

  const wave = useSpring((x, speed) => {
    if (!lines.current || !flag.current) return
    const lean = Math.max(-0.8, Math.min(0.8, speed / 260))
    ;[...lines.current.children].forEach((line, i) => {
      const at = (i / (ticks - 1)) * 100
      const off = (at - x) / 5.5
      // The wave trails behind while it moves.
      const lift = Math.exp(-((off + lean * Math.min(1, Math.abs(off))) ** 2))
      ;(line as HTMLElement).style.transform = `scaleY(${0.3 + lift * 0.7})`
      ;(line as HTMLElement).style.opacity = String(at <= x + 0.8 ? 1 : 0.32 + lift * 0.3)
    })
    flag.current.style.left = `${Math.max(0, Math.min(100, x))}%`
    flag.current.style.rotate = `${Math.max(-16, Math.min(16, speed / -14))}deg`
  }, { start: goal, stiffness: 420, damping: 24 })
  React.useLayoutEffect(() => wave.to(goal), [goal, wave])

  const slide = useSlide(({ x }) => {
    setHeld(true)
    const next = Math.max(min, Math.min(max, Math.round((min + x * (max - min)) / step) * step))
    if (next !== value) onValueChange(next)
  }, () => setHeld(false))

  return (
    <div
      {...slide}
      data-slot="slider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      onKeyDown={(e) => {
        const next = slideKey(e, value, { min, max, step })
        if (next !== null) onValueChange(next)
      }}
      className={cn("group relative w-full cursor-grab touch-pan-y select-none pt-14 outline-none active:cursor-grabbing", className)}
    >
      <span ref={flag} aria-hidden="true" className="absolute top-0 origin-bottom -translate-x-1/2">
        <span className={cn("grid h-10 min-w-14 origin-bottom place-items-center whitespace-nowrap rounded-full bg-foreground px-3.5 text-[17px] font-semibold tabular-nums text-background transition-[scale] duration-500 ease-bounce group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background motion-reduce:transition-none", held && "scale-115")}>{format(value)}</span>
      </span>
      <div ref={lines} aria-hidden="true" className="flex h-16 items-end justify-between">
        {Array.from({ length: ticks }, (_, i) => <span key={i} className="max-sm:even:hidden -mx-px h-full w-[3px] origin-bottom rounded-full bg-current" />)}
      </div>
    </div>
  )
}
