"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix } from "@/registry/charts/hooks/chart-math"
import { useSeen } from "@/registry/charts/hooks/use-size"
import { spring, useTween } from "@/registry/charts/hooks/use-tween"

export interface GaugeProps extends React.ComponentProps<"div"> {
  label: string
  value: number
  min?: number
  max?: number
  format?: (value: number) => string
  /** Names for parts of the dial, lowest first. `to` is where each one ends. */
  zones?: { to: number; label: string; color: string }[]
}

const TICKS = 61

/** A dial made of ticks. They stand up as the needle goes past, like grass in the wind. */
export function Gauge({ label, value, min = 0, max = 100, format = (n) => String(Math.round(n)), zones, className, ...props }: GaugeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  const share = (v: number) => clamp((v - min) / (max - min || 1), 0, 1)
  const [at] = useTween([seen ? share(value) : 0], { from: [0], ms: 1500, ease: spring })
  const [shown] = useTween([value], { ms: 900 })
  const zoneOf = (k: number) => zones?.find((z) => k <= share(z.to) + 1e-6) ?? zones?.[zones.length - 1]
  const zone = zoneOf(share(value))

  return (
    <div ref={root} data-slot="gauge" role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${format(value)}${zone ? `, ${zone.label}` : ""}`} className={cn("relative w-full max-w-96", className)} {...props}>
      <svg viewBox="-110 -110 220 132" aria-hidden="true" className="block w-full overflow-visible">
        {Array.from({ length: TICKS }, (_, i) => {
          const k = i / (TICKS - 1)
          const near = Math.exp(-(((k - at) * 15) ** 2))
          const passed = k <= at + 0.004
          const turn = mix(-100, 100, k)
          return (
            <line
              key={i}
              y1={-80 + (passed ? 0 : 4)}
              y2={-92 - near * 15 - (passed ? 2 : 0)}
              strokeWidth={2.3 + near * 1.1}
              strokeLinecap="round"
              stroke={passed ? (zoneOf(k)?.color ?? "var(--chart-1)") : "currentColor"}
              // Ticks close to the needle lean away from it.
              transform={`rotate(${turn + near * (k - at) * 55})`}
              className={passed ? "" : "opacity-25"}
            />
          )
        })}
        <g transform={`rotate(${mix(-100, 100, at)})`}><circle cy={-66} r={4} fill="currentColor" /></g>
      </svg>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 text-center">
        <p className="text-6xl font-semibold leading-none tracking-[-0.05em]">{format(shown)}</p>
        <p className="mt-2 text-[17px] opacity-75">{zone?.label ?? label}</p>
      </div>
    </div>
  )
}
