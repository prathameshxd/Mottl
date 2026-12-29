"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, curve, mix, type Point } from "@/registry/charts/hooks/chart-math"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"
import { useTween } from "@/registry/charts/hooks/use-tween"

export interface ForecastProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  past: { label: string; value: number }[]
  /** Eight times out of ten, the real value lands between low and high. */
  future: { label: string; low: number; mid: number; high: number }[]
  defaultGoal: number
  onGoalChange?: (goal: number) => void
  format?: (value: number) => string
  /** How far one press of an arrow key moves the goal. */
  step?: number
}

const GRID = 10
const PAD = { top: 20, bottom: 30 }
/** The chance that a normal value ends up below z. */
const below = (z: number) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const tail = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return z > 0 ? 1 - tail : tail
}

/** The line opens into a cloud of what could happen. Drag the goal, and see your chances of reaching it. */
export function Forecast({ label, past, future, defaultGoal, onGoalChange, format = (n) => n.toLocaleString("en"), step = 1, className, ...props }: ForecastProps) {
  const plot = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(plot)
  const seen = useSeen(plot)
  const [goal, setGoal] = React.useState(defaultGoal)
  const held = React.useRef(0)
  const id = React.useId()

  const steps = past.length + future.length - 1
  const everything = [...past.map((p) => p.value), ...future.flatMap((f) => [f.low, f.high])]
  const spread = Math.max(...everything) - Math.min(...everything)
  const low = Math.min(...everything) - spread * 0.12
  const high = Math.max(...everything) + spread * 0.12
  const tall = Math.max(1, height - PAD.top - PAD.bottom)
  const X = (i: number) => (i / steps) * width
  const Y = (v: number) => PAD.top + (1 - (v - low) / (high - low)) * tall
  const value = (y: number) => low + (1 - (y - PAD.top) / tall) * (high - low)

  const now = past[past.length - 1]
  const fan = [{ label: now.label, low: now.value, mid: now.value, high: now.value }, ...future]
  const end = future[future.length - 1]
  const sigma = (f: { low: number; high: number }) => (f.high - f.low) / 2.563
  const chance = clamp(1 - below((goal - end.mid) / (sigma(end) || 1)), 0.01, 0.99)
  const [shown] = useTween([chance * 100], { ms: 350 })
  const [open] = useTween([seen ? 1 : 0], { from: [0], ms: 1500 })

  const from = X(past.length - 1)
  const dots: { x: number; y: number; r: number; over: boolean }[] = []
  if (width) {
    for (let x = from + GRID; x < width - 2; x += GRID) {
      const at = (x / width) * steps - (past.length - 1)
      const i = Math.min(fan.length - 2, Math.floor(at))
      const k = at - i
      const mid = mix(fan[i].mid, fan[i + 1].mid, k)
      const wide = mix(sigma(fan[i]), sigma(fan[i + 1]), k) || 1
      for (let y = PAD.top; y < height - PAD.bottom; y += GRID) {
        const v = value(y)
        const near = Math.exp(-(((v - mid) / wide) ** 2) / 2)
        if (near > 0.1) dots.push({ x, y, r: 1 + near * 3.1, over: v >= goal })
      }
    }
  }
  const move = (to: number) => {
    const next = clamp(Math.round(to / step) * step, Math.ceil(low / step) * step, Math.floor(high / step) * step)
    setGoal(next)
    onGoalChange?.(next)
  }

  return (
    <div data-slot="forecast" className={cn("flex min-w-0 flex-col", className)} {...props}>
      <p className="text-[15px] font-medium opacity-80">{label}</p>
      <p className="mt-1 text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[2.6rem]">
        <span className="tabular-nums">{Math.round(shown)}%</span> chance of {format(goal)} by {end.label}
      </p>
      <div ref={plot} className="relative mt-4 min-h-72 flex-1">
        {width ? (
          <>
            <svg width={width} height={height} aria-hidden="true" className="absolute inset-0 overflow-visible">
              <clipPath id={id}><rect x={from - 6} y={0} width={(width - from + 12) * open} height={height} /></clipPath>
              <g clipPath={`url(#${id})`}>
                {dots.map((d) => <circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r={d.r} fill="var(--chart-line, currentColor)" className="transition-opacity duration-300" style={{ opacity: d.over ? 1 : 0.26 }} />)}
              </g>
              <path d={curve(past.map((p, i): Point => [X(i), Y(p.value)]))} fill="none" stroke="var(--chart-line, currentColor)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={from} cy={Y(now.value)} r={7} fill="var(--chart-line, currentColor)" stroke="var(--card)" strokeWidth={3} />
              {[[0, past[0].label, "start"], [from, now.label, "middle"], [width, end.label, "end"]].map(([x, text, anchor]) => <text key={text} x={x} y={height - 4} textAnchor={anchor as "start"} fill="currentColor" className="text-sm opacity-80">{text}</text>)}
            </svg>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Goal"
              aria-orientation="vertical"
              aria-valuemin={Math.ceil(low)}
              aria-valuemax={Math.floor(high)}
              aria-valuenow={goal}
              aria-valuetext={`${format(goal)}, ${Math.round(chance * 100)}% chance`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                held.current = e.clientY - Y(goal)
              }}
              onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(value(e.clientY - held.current))}
              onKeyDown={(e) => {
                const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]
                if (!by) return
                e.preventDefault()
                move(goal + by * step)
              }}
              className="group absolute inset-x-0 flex h-11 -translate-y-1/2 cursor-ns-resize touch-none select-none items-center outline-none"
              style={{ top: Y(goal) }}
            >
              <span aria-hidden="true" className="h-0.5 flex-1 bg-current" />
              <span className="flex h-9 items-center gap-2 rounded-full bg-current px-3.5 text-[15px] font-semibold tabular-nums transition-[scale] duration-300 ease-spring group-active:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-current group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-card motion-reduce:transition-none">
                <span className="flex items-center gap-2 text-card">
                  <svg viewBox="0 0 8 14" aria-hidden="true" className="h-3.5 w-2"><path d="M4 0 8 5H0ZM4 14 0 9h8Z" fill="currentColor" /></svg>
                  {format(goal)}
                </span>
              </span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
