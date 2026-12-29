"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, colour, ink } from "@/registry/charts/hooks/chart-math"

export interface ScheduleItem {
  id: string
  label: string
  /** The first day, like 2026-10-05. */
  start: string
  /** How many days it takes. */
  days: number
  color?: string
}
export interface ScheduleProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  label: string
  items: ScheduleItem[]
  onItemsChange: (items: ScheduleItem[]) => void
  /** The first day shown. */
  from: string
  /** How many days are shown. */
  days: number
  /** Draws a line on this day. */
  today?: string
}

const DAY = 864e5
const ROW = 56
const num = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
const say = (n: number, options: Intl.DateTimeFormatOptions) => new Date(n * DAY).toLocaleDateString("en-GB", { timeZone: "UTC", ...options })

/** A plan you can pull around. Move a bar or stretch either end, and it clicks into the nearest day. */
export function Schedule({ label, items, onItemsChange, from, days, today, className, ...props }: ScheduleProps) {
  const [drag, setDrag] = React.useState<{ id: string; part: "move" | "start" | "end"; by: number } | null>(null)
  const first = num(from)
  const list = Array.from({ length: days }, (_, i) => first + i)
  const now = today ? num(today) - first : null

  const change = (item: ScheduleItem, part: "move" | "start" | "end", by: number) => {
    const at = num(item.start) - first
    let [start, long] = [at, item.days]
    if (part === "move") start = clamp(at + by, 0, days - long)
    if (part === "end") long = clamp(long + by, 1, days - at)
    if (part === "start") {
      start = clamp(at + by, 0, at + item.days - 1)
      long = item.days + at - start
    }
    if (start !== at || long !== item.days) onItemsChange(items.map((i) => (i.id === item.id ? { ...i, start: iso(first + start), days: long } : i)))
  }

  const grab = (e: React.PointerEvent<HTMLElement>, item: ScheduleItem) => {
    if (e.button !== 0) return
    const el = e.currentTarget
    const part = ((e.target as HTMLElement).dataset.part ?? "move") as "move" | "start" | "end"
    const cell = el.parentElement!.clientWidth / days
    const x = e.clientX
    el.setPointerCapture(e.pointerId)
    setDrag({ id: item.id, part, by: 0 })
    const move = (e: PointerEvent) => setDrag({ id: item.id, part, by: (e.clientX - x) / cell })
    const end = (e: PointerEvent) => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", end)
      el.removeEventListener("pointercancel", end)
      setDrag(null)
      if (e.type === "pointerup") change(item, part, Math.round((e.clientX - x) / cell))
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", end)
    el.addEventListener("pointercancel", end)
  }

  return (
    <div role="group" aria-label={label} data-slot="schedule" className={cn("min-w-0 overflow-x-auto overscroll-x-contain rounded-[1.5rem] bg-card text-card-foreground [scrollbar-width:thin]", className)} {...props}>
      <div className="relative px-4 pb-4" style={{ minWidth: days * 34 + 32 }}>
        <div aria-hidden="true" className="flex h-20 items-end pb-2 text-center">
          {list.map((d, i) => {
            const date = new Date(d * DAY)
            const off = date.getUTCDay() % 6 === 0
            return (
              <span key={d} className={cn("relative flex-1 text-[13px] tabular-nums", off ? "text-muted-foreground/70" : "text-muted-foreground")}>
                {i === 0 || date.getUTCDate() === 1 ? <span className="absolute -top-6 left-2 whitespace-nowrap font-medium text-foreground">{say(d, { month: "long" })}</span> : null}
                <span className={cn("mx-auto grid size-7 place-items-center rounded-full", i === now && "bg-[#2b59ff] font-semibold text-white")}>{date.getUTCDate()}</span>
              </span>
            )
          })}
        </div>
        <div className="relative" style={{ height: ROW * items.length }}>
          <div aria-hidden="true" className="absolute inset-0 flex">
            {list.map((d) => <span key={d} className={cn("flex-1 rounded-md", new Date(d * DAY).getUTCDay() % 6 === 0 && "bg-current/5")} />)}
          </div>
          {now === null ? null : <span aria-hidden="true" className="absolute -top-1 bottom-0 w-0.5 -translate-x-1/2 rounded-full bg-[#2b59ff]" style={{ left: `${((now + 0.5) / days) * 100}%` }} />}
          {items.map((item, row) => {
            const mine = drag?.id === item.id ? drag : null
            const at = num(item.start) - first
            // While you hold it, the bar follows the finger. It snaps when you let go.
            let [start, long] = [at, item.days]
            if (mine?.part === "move") start = clamp(at + mine.by, 0, days - long)
            if (mine?.part === "end") long = clamp(long + mine.by, 0.8, days - at)
            if (mine?.part === "start") {
              start = clamp(at + mine.by, 0, at + item.days - 0.8)
              long = item.days + at - start
            }
            const [a, b] = [Math.round(start), Math.max(1, Math.round(long))]
            const when = `${say(first + a, { day: "numeric", month: "short" })}${b > 1 ? ` to ${say(first + a + b - 1, { day: "numeric", month: "short" })}` : ""}`
            const color = item.color ?? colour(row)
            return (
              <div key={item.id} className="absolute inset-x-0" style={{ top: row * ROW + 4, height: ROW - 8 }}>
                {mine ? <span aria-hidden="true" className="absolute inset-y-0 rounded-2xl opacity-25 transition-[left,width] duration-200 ease-agent motion-reduce:transition-none" style={{ left: `${(a / days) * 100}%`, width: `${(b / days) * 100}%`, background: color }} /> : null}
                <button
                  type="button"
                  aria-label={`${item.label}, ${when}, ${b} ${b === 1 ? "day" : "days"}`}
                  aria-description="Arrow keys move it. Hold shift to change its length."
                  onPointerDown={(e) => grab(e, item)}
                  onKeyDown={(e) => {
                    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
                    if (!by) return
                    e.preventDefault()
                    change(item, e.shiftKey ? "end" : "move", by)
                  }}
                  className={cn("group absolute inset-y-0 flex touch-none select-none items-center rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card", mine ? "z-10 cursor-grabbing shadow-[0_16px_28px_-14px_rgb(0_0_0/0.6)]" : "cursor-grab transition-[left,width] duration-500 ease-spring motion-reduce:transition-none")}
                  style={{ left: `${(start / days) * 100}%`, width: `${(long / days) * 100}%`, background: color, color: ink(color) }}
                >
                  <span data-part="start" className="absolute inset-y-0 -left-1 z-10 w-5 cursor-ew-resize touch-none after:absolute after:inset-y-3.5 after:left-2.5 after:w-[3px] after:rounded-full after:bg-current/50 pointer-coarse:w-6" />
                  <span data-part="end" className="absolute inset-y-0 -right-1 z-10 w-5 cursor-ew-resize touch-none after:absolute after:inset-y-3.5 after:right-2.5 after:w-[3px] after:rounded-full after:bg-current/50 pointer-coarse:w-6" />
                  <span className="pointer-events-none min-w-0 flex-1 truncate px-5 text-[15px] font-medium">{mine ? when : item.label}</span>
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
