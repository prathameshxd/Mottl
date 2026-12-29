"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, sum } from "@/registry/charts/hooks/chart-math"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"

export interface ActivityCalendarProps extends React.ComponentProps<"div"> {
  label: string
  /** One entry a day, oldest first, with no days left out. Dates look like 2026-10-05. */
  data: { date: string; value: number }[]
  /** What one of them is called, for “4 runs”. */
  unit?: [one: string, many: string]
}

const say = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...options })
const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7

/** A year in dots. Busier days are bigger, and the field swells around your pointer. */
export function ActivityCalendar({ label, data, unit = ["time", "times"], className, ...props }: ActivityCalendarProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const { width } = useSize(root)
  const seen = useSeen(root)
  const [at, setAt] = React.useState<number | null>(null)
  const [month, setMonth] = React.useState<string | null>(null)
  const dots = React.useRef<(SVGCircleElement | null)[]>([])
  const frame = React.useRef(0)

  // Show as many weeks as fit with dots big enough to hit.
  const skip = weekday(data[0].date)
  const weeks = Math.ceil((data.length + skip) / 7)
  const cols = clamp(Math.floor(width / 15), 8, weeks)
  const cell = Math.min(24, width / cols)
  const firstWeek = weeks - cols
  const start = Math.max(0, firstWeek * 7 - skip)
  const days = data.slice(start)
  const spot = (i: number) => {
    const place = start + i + skip
    return { col: Math.floor(place / 7) - firstWeek, row: place % 7 }
  }
  const top = Math.max(1, ...data.map((d) => d.value))
  const radius = (v: number) => cell * (v ? 0.13 + 0.33 * (v / top) ** 0.8 : 0.075)
  const height = cell * 7

  const months = days.flatMap((d, i) => (i === 0 || d.date.slice(0, 7) !== days[i - 1].date.slice(0, 7) ? [{ key: d.date.slice(0, 7), col: spot(i).col }] : [])).filter((m, i, all) => i === all.length - 1 || all[i + 1].col - m.col > 2)

  let streak = 0
  let best = 0
  for (const d of data) {
    streak = d.value ? streak + 1 : 0
    best = Math.max(best, streak)
  }
  const chosen = month ? days.filter((d) => d.date.startsWith(month)) : days
  const total = sum(chosen.map((d) => d.value))
  const count = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? unit[0] : unit[1]}`

  /** Grows the dots around a place, most in the middle. */
  const swell = (x: number, y: number) => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      dots.current.forEach((dot, i) => {
        if (!dot || !days[i]) return
        const { col, row } = spot(i)
        const far = Math.hypot((col + 0.5) * cell - x, (row + 0.5) * cell - y) / (cell * 2.4)
        dot.style.scale = far < 2.2 ? String(1 + 0.75 * Math.exp(-far * far)) : ""
      })
    })
  }
  const rest = () => {
    cancelAnimationFrame(frame.current)
    dots.current.forEach((dot) => dot && (dot.style.scale = ""))
    setAt(null)
  }
  const go = (i: number) => {
    const next = clamp(i, 0, days.length - 1)
    const { col, row } = spot(next)
    setAt(next)
    swell((col + 0.5) * cell, (row + 0.5) * cell)
  }
  const read = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const [x, y] = [e.clientX - box.left, e.clientY - box.top]
    swell(x, y)
    const i = (Math.floor(x / cell) + firstWeek) * 7 + clamp(Math.floor(y / cell), 0, 6) - skip - start
    setAt(i >= 0 && i < days.length ? i : null)
  }
  const day = at === null ? null : days[at]

  return (
    <div data-slot="activity-calendar" className={cn("min-w-0", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="text-[15px] font-medium opacity-75">{day ? say(day.date, { weekday: "long", day: "numeric", month: "long" }) : month ? say(`${month}-01`, { month: "long", year: "numeric" }) : label}</p>
          <p className="mt-1 text-4xl font-semibold leading-none tracking-[-0.04em] sm:text-5xl">{count(day ? day.value : total)}</p>
        </div>
        <p className="text-[15px] opacity-75">Longest streak <span className="font-semibold">{best} days</span></p>
      </div>
      <div ref={root} className="mt-7">
        {width ? (
          <>
            <div
              tabIndex={0}
              role="slider"
              aria-label={`${label}, day by day`}
              aria-valuemin={0}
              aria-valuemax={days.length - 1}
              aria-valuenow={at ?? days.length - 1}
              aria-valuetext={`${say((day ?? days[days.length - 1]).date, { day: "numeric", month: "long" })}: ${count((day ?? days[days.length - 1]).value)}`}
              onPointerMove={read}
              onPointerDown={read}
              onPointerLeave={rest}
              onPointerCancel={rest}
              onBlur={rest}
              onKeyDown={(e) => {
                const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key]
                if (e.key === "Escape") rest()
                if (!by) return
                e.preventDefault()
                go(at === null ? days.length - 1 : at + by)
              }}
              className="touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-8 focus-visible:ring-offset-transparent"
              style={{ width: cell * cols }}
            >
              <svg width={cell * cols} height={height} aria-hidden="true" className="block overflow-visible">
                {days.map((d, i) => {
                  const { col, row } = spot(i)
                  const off = month !== null && !d.date.startsWith(month)
                  return (
                    <circle
                      key={d.date}
                      ref={(el) => void (dots.current[i] = el)}
                      cx={(col + 0.5) * cell}
                      cy={(row + 0.5) * cell}
                      r={radius(d.value)}
                      fill={d.value ? "var(--chart-line, currentColor)" : "currentColor"}
                      className="origin-center transition-[transform,scale,opacity] duration-500 ease-spring [transform-box:fill-box] motion-reduce:transition-none"
                      style={{
                        opacity: (d.value ? 1 : 0.3) * (off ? 0.18 : 1),
                        transform: seen ? "none" : "scale(0)",
                        // The year fills in from the left, once.
                        transitionDelay: at === null && month === null ? `${col * 16 + row * 22}ms, 0ms, 0ms` : "0ms",
                      }}
                    />
                  )
                })}
              </svg>
            </div>
            <div className="relative mt-2 h-11" role="group" aria-label="Pick a month">
              {months.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={month === m.key}
                  onClick={() => setMonth(month === m.key ? null : m.key)}
                  className="absolute top-0 h-11 rounded-lg pr-2 text-sm opacity-70 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-current aria-pressed:font-semibold aria-pressed:opacity-100"
                  style={{ left: clamp(m.col * cell, 0, cell * cols - 30) }}
                >
                  {say(`${m.key}-01`, { month: "short" })}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
