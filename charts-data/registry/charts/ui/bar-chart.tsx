"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, sum, ticks } from "@/registry/charts/hooks/chart-math"
import { useScrub } from "@/registry/charts/hooks/use-scrub"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"
import { useTween } from "@/registry/charts/hooks/use-tween"

export type BarGroup = "day" | "week" | "month"
export interface BarChartProps extends Omit<React.ComponentProps<"section">, "title" | "onChange"> {
  title: string
  /** One value a day, oldest first. Dates look like 2026-10-05. */
  data: { date: string; value: number }[]
  defaultGroup?: BarGroup
  format?: (value: number) => string
}

const GROUPS: BarGroup[] = ["day", "week", "month"]
const AXIS = 24
const TOP = 34
/** Room on the left for the numbers. */
const SIDE = 46
const say = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...options })
const monday = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
const keyOf = { day: (d: string) => d, week: monday, month: (d: string) => d.slice(0, 7) }

/** Days pile up into weeks, and weeks into months. Every day keeps its own block, so nothing jumps. */
export function BarChart({ title, data, defaultGroup = "day", format = (n) => n.toLocaleString("en"), className, ...props }: BarChartProps) {
  const [group, setGroup] = React.useState(defaultGroup)
  const plot = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(plot)
  const seen = useSeen(plot)
  const name = React.useId()

  const bars = React.useMemo(() => {
    const map = new Map<string, number[]>()
    data.forEach((d, i) => {
      const key = keyOf[group](d.date)
      map.set(key, [...(map.get(key) ?? []), i])
    })
    return [...map.values()].map((days) => ({ days, total: sum(days.map((i) => data[i].value)) }))
  }, [data, group])

  const steps = ticks(Math.max(...bars.map((b) => b.total)))
  const [top] = useTween([steps[steps.length - 1]], { ms: 600 })
  const tall = Math.max(1, height - AXIS - TOP)
  const room = Math.max(1, width - SIDE)
  const slot = room / bars.length
  const thick = Math.min(group === "month" ? 88 : 40, slot - Math.max(1.5, slot * 0.22))
  const nameOf = (i: number) => {
    const days = bars[i].days
    const [first, last] = [data[days[0]].date, data[days[days.length - 1]].date]
    if (group === "day") return say(first, { weekday: "short", day: "numeric", month: "short" })
    if (group === "month") return say(first, { month: "long" })
    return `${say(first, { day: "numeric", month: "short" })} to ${say(last, { day: "numeric", month: "short" })}`
  }
  const { at, bind } = useScrub({
    count: bars.length,
    indexAt: (x) => Math.floor((x - SIDE) / slot),
    describe: (i) => `${nameOf(i)}: ${format(bars[i].total)}`,
    label: `${title} by ${group}`,
  })
  const [shown] = useTween([at === null ? sum(data.map((d) => d.value)) : bars[at].total], { ms: 260 })

  const blocks = data.map(() => ({ x: 0, y: 0, h: 0, bar: 0, depth: 0 }))
  bars.forEach((bar, b) => {
    let floor = 0
    bar.days.forEach((i, depth) => {
      const h = (data[i].value / steps[steps.length - 1]) * tall
      // A two pixel gap keeps the days apart inside a taller bar.
      const gap = bar.days.length > 1 && depth ? 2 : 0
      blocks[i] = { x: SIDE + b * slot + (slot - thick) / 2, y: TOP + tall - floor - h, h: Math.max(0.5, h - gap), bar: b, depth }
      floor += h
    })
  })
  // Name as many bars along the bottom as there is room for.
  const named = Math.ceil(bars.length / Math.max(1, Math.floor(room / 70)))

  return (
    <section data-slot="bar-chart" aria-label={title} className={cn("flex min-w-0 flex-col", className)} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-[15px] font-medium opacity-75">{title}</p>
          <p className="mt-1 text-4xl font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-5xl">{format(Math.round(shown))}</p>
        </div>
        <fieldset className="flex gap-1">
          <legend className="sr-only">Group by</legend>
          {GROUPS.map((g) => (
            <label key={g} className="grid min-h-9 cursor-pointer place-items-center rounded-full px-3.5 text-sm font-medium capitalize opacity-70 transition-[background-color,opacity] hover:opacity-100 has-checked:bg-current/10 has-checked:opacity-100 has-focus-visible:outline-2 pointer-coarse:min-h-11">
              <input type="radio" name={name} className="sr-only" checked={g === group} onChange={() => setGroup(g)} />
              {g}
            </label>
          ))}
        </fieldset>
      </div>

      <div ref={plot} {...bind} className="relative mt-4 min-h-72 flex-1 touch-pan-y select-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {width ? (
          <svg width={width} height={height} aria-hidden="true" className="absolute inset-0 overflow-visible">
            {steps.slice(1).map((s) => {
              const y = TOP + tall - (s / top) * tall
              return y < TOP - 8 ? null : (
                <g key={s}>
                  <line x1={SIDE} x2={width} y1={y} y2={y} stroke="currentColor" className="opacity-10" />
                  <text x={SIDE - 10} y={y} textAnchor="end" dominantBaseline="central" fill="currentColor" className="text-[13px] tabular-nums opacity-65">{format(s)}</text>
                </g>
              )
            })}
            {blocks.map((b, i) => (
              <rect
                key={data[i].date}
                rx={Math.min(3.5, thick / 2.5)}
                fill="var(--chart-1)"
                className="transition-[x,y,width,height,opacity] duration-700 ease-agent motion-reduce:transition-none"
                style={{
                  x: b.x, width: thick, y: seen ? b.y : TOP + tall, height: seen ? b.h : 0,
                  opacity: at === null || at === b.bar ? 1 : 0.28,
                  transitionDelay: seen ? `${group === "day" ? i * 3 : b.depth * 14}ms, ${group === "day" ? i * 3 : b.depth * 14}ms, 0ms, 0ms, 0ms` : "0ms",
                  transitionDuration: "700ms, 700ms, 700ms, 700ms, 160ms",
                } as React.CSSProperties}
              />
            ))}
            <line x1={SIDE} x2={width} y1={TOP + tall + 1} y2={TOP + tall + 1} stroke="currentColor" className="opacity-30" />
            {bars.map((bar, i) => i % named ? null : (
              <text key={bar.days[0]} x={SIDE + (group === "day" ? i * slot : (i + 0.5) * slot)} y={height - 4} textAnchor={group === "day" ? "start" : "middle"} fill="currentColor" className="ui-fade text-[13px] opacity-65">
                {say(data[bar.days[0]].date, group === "month" ? { month: "short" } : { day: "numeric", month: "short" })}
              </text>
            ))}
          </svg>
        ) : null}
        {at === null ? null : (
          <span
            className="pointer-events-none absolute whitespace-nowrap rounded-full bg-foreground px-3 py-1 text-sm font-medium text-background"
            style={{ left: clamp(SIDE + (at + 0.5) * slot, 60, Math.max(60, width - 60)), top: TOP + tall - (bars[at].total / steps[steps.length - 1]) * tall - 36, transform: "translateX(-50%)" }}
          >
            {nameOf(at)}
          </span>
        )}
      </div>
    </section>
  )
}
