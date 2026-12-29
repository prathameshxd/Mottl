"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { slice } from "@/registry/charts/hooks/chart-math"
import { useSeen } from "@/registry/charts/hooks/use-size"
import { spring, useTween } from "@/registry/charts/hooks/use-tween"

export interface DayClockProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  /** 24 values for each day, from midnight. */
  days: { label: string; hours: number[] }[]
  defaultDay?: number
  /** The hour it starts on, 0 to 23. */
  defaultHour?: number
  /** A few words for a value, like “32 people”. */
  format?: (value: number) => string
}

const INNER = 60
const LONG = 42
const oclock = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? "am" : "pm"}`

/** The busy hours of a day, laid out like the day itself. Turn the hand to read an hour. */
export function DayClock({ label, days, defaultDay = 0, defaultHour = 12, format = (n) => n.toLocaleString("en"), className, ...props }: DayClockProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  const [day, setDay] = React.useState(defaultDay)
  const [hour, setHour] = React.useState(defaultHour)
  const name = React.useId()
  const top = Math.max(1, ...days.flatMap((d) => d.hours))
  const { hours } = days[day]
  const size = useTween(seen ? hours.map((h) => h / top) : hours.map(() => 0), { from: hours.map(() => 0), ms: 1000, ease: spring, stagger: 0.5 })
  // Keep turning the short way round past midnight.
  const turns = React.useRef(defaultHour)
  const set = (h: number) => {
    const next = (h + 24) % 24
    turns.current += ((next - turns.current) % 24 + 36) % 24 - 12
    setHour(next)
  }
  const [hand] = useTween([turns.current], { ms: 450, ease: spring })
  const read = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const angle = Math.atan2(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY) / (2 * Math.PI)
    set(Math.floor((((angle % 1) + 1) % 1) * 24))
  }

  return (
    <div ref={root} role="group" aria-label={label} data-slot="day-clock" className={cn("flex w-full min-w-0 flex-col items-center", className)} {...props}>
      <div className="relative aspect-square w-full max-w-96">
        <svg
          viewBox="-116 -116 232 232"
          role="slider"
          tabIndex={0}
          aria-label="Hour"
          aria-valuemin={0}
          aria-valuemax={23}
          aria-valuenow={hour}
          aria-valuetext={`${oclock(hour)}: ${format(hours[hour])}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            read(e)
          }}
          onPointerMove={(e) => (e.pointerType === "mouse" || e.currentTarget.hasPointerCapture(e.pointerId)) && read(e)}
          onKeyDown={(e) => {
            const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
            if (!by) return
            e.preventDefault()
            set(hour + by)
          }}
          className="size-full cursor-pointer touch-none overflow-visible rounded-full outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          <circle r={INNER + LONG + 4} fill="currentColor" className="opacity-6" />
          {size.map((k, h) => (
            <path key={h} d={slice(INNER, INNER + 3 + Math.max(0, k) * LONG, (h + 0.1) / 24, (h + 0.9) / 24)} fill={h === hour ? "var(--chart-line, currentColor)" : "currentColor"} stroke={h === hour ? "var(--chart-line, currentColor)" : "currentColor"} strokeWidth={2} strokeLinejoin="round" className="transition-opacity duration-200" style={{ opacity: h === hour ? 1 : 0.4 }} />
          ))}
          {Array.from({ length: 24 }, (_, h) => {
            const angle = (h / 24) * 2 * Math.PI
            if (h % 3) return null
            return h % 6 === 0
              ? <text key={h} x={Math.sin(angle) * 46} y={-Math.cos(angle) * 46} fill="currentColor" textAnchor="middle" dominantBaseline="central" className="text-[8.5px] font-medium opacity-80">{["12am", "6am", "12pm", "6pm"][h / 6]}</text>
              : <circle key={h} cx={Math.sin(angle) * 52} cy={-Math.cos(angle) * 52} r={1.1} fill="currentColor" className="opacity-50" />
          })}
          <g transform={`rotate(${((hand + 0.5) / 24) * 360})`}>
            <circle cy={-(INNER + LONG + 11)} r={5} fill="var(--chart-line, currentColor)" />
          </g>
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-2xl font-semibold leading-none tracking-[-0.04em]">{oclock(hour)}</span>
          <span className="mt-1 text-[13px] opacity-80">{format(hours[hour])}</span>
        </div>
      </div>
      <fieldset className="mt-5 flex w-full max-w-96 justify-between">
        <legend className="sr-only">Day</legend>
        {days.map((d, i) => (
          <label key={d.label} className="grid h-11 max-w-11 flex-1 cursor-pointer place-items-center rounded-full text-[15px] font-medium transition-[background-color,color] has-checked:bg-(--chart-line,currentColor) has-checked:text-card has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
            <input type="radio" name={name} className="sr-only" aria-label={d.label} checked={i === day} onChange={() => setDay(i)} />
            <span aria-hidden="true">{d.label[0]}</span>
          </label>
        ))}
      </fieldset>
    </div>
  )
}
