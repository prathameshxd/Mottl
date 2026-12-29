"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { slideKey, useSlide } from "@/registry/inputs/hooks/use-slide"

export interface PriceRangeProps {
  label: string
  value: [number, number]
  onValueChange: (value: [number, number]) => void
  min: number
  max: number
  step?: number
  /** How many things there are at each price, from cheap to dear. */
  counts: number[]
  format?: (value: number) => string
  className?: string
}

const TALL = 11

/** Two handles under a hill of dots, one dot for a few results. Dots outside the range shrink away, and dots near your finger swell. */
export function PriceRange({ label, value, onValueChange, min, max, step = 1, counts, format = String, className }: PriceRangeProps) {
  const [held, setHeld] = React.useState<0 | 1 | null>(null)
  const which = React.useRef<0 | 1>(0)
  const most = Math.max(...counts, 1)
  const part = (v: number) => (v - min) / (max - min)
  const set = (i: 0 | 1, v: number) => {
    const next: [number, number] = [...value]
    next[i] = i ? Math.max(value[0] + step, v) : Math.min(value[1] - step, v)
    if (next[i] !== value[i]) onValueChange(next)
  }
  const slide = useSlide(({ x, first }) => {
    const v = Math.round((min + x * (max - min)) / step) * step
    if (first) {
      which.current = Math.abs(v - value[0]) < Math.abs(v - value[1]) || (v < value[0] && value[0] === value[1]) ? 0 : 1
      setHeld(which.current)
    }
    set(which.current, Math.max(min, Math.min(max, v)))
  }, () => setHeld(null))

  return (
    <div data-slot="price-range" role="group" aria-label={label} className={cn("w-full select-none text-left", className)}>
      <div {...slide} className="relative touch-pan-y cursor-pointer pb-12">
        <div aria-hidden="true" className="flex items-end" style={{ aspectRatio: `${counts.length} / ${TALL + 1.5}` }}>
          {counts.map((n, i) => {
            const at = (i + 0.5) / counts.length
            const inside = at >= part(value[0]) && at <= part(value[1])
            const near = held === null ? 0 : Math.exp(-(((at - part(value[held])) * 14) ** 2))
            const dots = Math.max(1, Math.round((n / most) * TALL))
            return (
              <span key={i} className="flex flex-1 flex-col-reverse" style={{ translate: `0 ${near * -6}px`, transition: "translate 260ms var(--ease-agent)" }}>
                {Array.from({ length: dots }, (_, d) => (
                  <span key={d} style={{ scale: inside ? 0.74 + near * 0.32 : 0.3, opacity: inside ? 1 : 0.4, transitionDelay: `${d * 14}ms` }} className="aspect-square w-full rounded-full bg-current transition-[scale,opacity] duration-500 ease-spring motion-reduce:transition-none" />
                ))}
              </span>
            )
          })}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-11">
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-current/20" />
          <span aria-hidden="true" style={{ left: `${part(value[0]) * 100}%`, right: `${100 - part(value[1]) * 100}%` }} className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-current" />
          {([0, 1] as const).map((i) => (
            <span
              key={i}
              role="slider"
              tabIndex={0}
              aria-label={i ? "Highest price" : "Lowest price"}
              aria-valuemin={i ? value[0] : min}
              aria-valuemax={i ? max : value[1]}
              aria-valuenow={value[i]}
              aria-valuetext={format(value[i])}
              onKeyDown={(e) => {
                const next = slideKey(e, value[i], { min, max, step })
                if (next !== null) set(i, next)
              }}
              style={{ left: `${part(value[i]) * 100}%` }}
              className={cn("group absolute top-0 grid size-11 -translate-x-1/2 cursor-grab place-items-center outline-none", held === i && "z-[1] cursor-grabbing")}
            >
              <span aria-hidden="true" className={cn("size-8 rounded-full border-2 border-current bg-background shadow-[0_6px_12px_-6px_rgb(0_0_0/0.6)] transition-[scale] duration-500 ease-bounce group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background motion-reduce:transition-none", held === i && "scale-125")} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
