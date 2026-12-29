"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp } from "@/registry/charts/hooks/chart-math"
import { useScrub } from "@/registry/charts/hooks/use-scrub"
import { useSeen } from "@/registry/charts/hooks/use-size"
import { useTween } from "@/registry/charts/hooks/use-tween"

export interface NumberTileProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  label: string
  /** Oldest first. The last one is the big number. */
  trend: { label: string; value: number }[]
  format?: (value: number) => string
  /** For numbers that are better when they fall, like waiting time. */
  goodWhen?: "up" | "down"
}

const ROWS = 7

/** One number, how it changed, and a small dot graph you can run a finger over. */
export function NumberTile({ label, trend, format = (n) => Math.round(n).toLocaleString("en"), goodWhen = "up", className, ...props }: NumberTileProps) {
  const graph = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(graph)
  const values = trend.map((t) => t.value)
  const last = trend.length - 1
  const { at, bind } = useScrub({
    count: trend.length,
    indexAt: (x) => Math.floor((x / (graph.current?.clientWidth || 1)) * trend.length),
    describe: (i) => `${trend[i].label}: ${format(trend[i].value)}`,
    label: `${label} over time`,
  })
  const here = at ?? last
  const [shown] = useTween([values[here]], { ms: 300 })
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const dotsIn = (v: number) => clamp(Math.round(1 + ((v - low) / (high - low || 1)) * (ROWS - 1)), 1, ROWS)
  const before = values[here - 1]
  const change = before ? ((values[here] - before) / before) * 100 : null
  const good = change !== null && (goodWhen === "up" ? change >= 0 : change <= 0)

  return (
    <div data-slot="number-tile" className={cn("flex min-w-0 flex-col rounded-[1.5rem] bg-card p-5 text-card-foreground", className)} {...props}>
      <p className="text-[15px] text-muted-foreground">{label}</p>
      <p className="mt-1 text-[2.5rem] font-semibold leading-tight tracking-[-0.045em]">{format(shown)}</p>
      <p className="min-h-6 text-[15px]">
        {change === null ? <span className="text-muted-foreground">{trend[here].label}</span> : (
          <>
            <span className={cn("font-medium", good ? "text-positive" : "text-destructive")}>
              <svg viewBox="0 0 10 10" aria-hidden="true" className={cn("mr-1 inline size-2.5 -translate-y-px transition-transform duration-500 ease-spring motion-reduce:transition-none", change < 0 && "rotate-180")}><path d="M5 1 9.4 9H.6Z" fill="currentColor" /></svg>
              {Math.abs(change).toFixed(1)}%
            </span>
            <span className="text-muted-foreground"> {at === null ? `on ${trend[here - 1].label}` : `in ${trend[here].label}`}</span>
          </>
        )}
      </p>
      <div ref={graph} {...bind} className="mt-4 flex touch-pan-y select-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {trend.map((t, i) => (
          <span key={i} aria-hidden="true" className="grid flex-1 justify-items-center gap-[3px]">
            {Array.from({ length: ROWS }, (_, r) => {
              const on = ROWS - r <= dotsIn(t.value)
              return (
                <span
                  key={r}
                  className={cn("size-[7px] rounded-full transition-[scale,background-color,opacity] duration-500 ease-spring motion-reduce:transition-none", i === here ? "bg-(--tile-color,var(--chart-1))" : "bg-current", on ? (i === here ? "" : "opacity-30") : "opacity-10")}
                  style={{ scale: seen && on ? (i === here ? "1.15" : "1") : "0.4", transitionDelay: seen && at === null ? `${i * 22 + (ROWS - r) * 26}ms` : "0ms" }}
                />
              )
            })}
          </span>
        ))}
      </div>
    </div>
  )
}
