"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

export interface DateRangeValue {
  from?: Date
  to?: Date
}

export interface DateRangeProps {
  value: DateRangeValue
  onValueChange: (value: DateRangeValue) => void
  /** Two months sit side by side when there is room. */
  months?: 1 | 2
  /** The month to open on. */
  start?: Date
  disabled?: (day: Date) => boolean
  /** 0 is Sunday, 1 is Monday. */
  weekStart?: number
  locale?: string
  className?: string
}

const add = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
const same = (a?: Date, b?: Date) => Boolean(a && b && a.toDateString() === b.toDateString())
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

/** The band between two dates stretches as you drag it. Two taps work too, and so do the arrow keys. */
export function DateRange({ value, onValueChange, months = 1, start, disabled, weekStart = 1, locale, className }: DateRangeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const pages = React.useRef<HTMLDivElement>(null)
  // The end that stays put while the other one moves.
  const drag = React.useRef<{ fixed: Date; down: string; moved: boolean; pick: boolean } | null>(null)
  const [first, setFirst] = React.useState(() => {
    const d = start ?? value.from ?? new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [over, setOver] = React.useState<Date>()
  const [cursor, setCursor] = React.useState(value.from ?? first)
  const refocus = React.useRef(false)
  const { from } = value
  const to = value.to ?? (from && over && over > from ? over : undefined)
  const [wide, setWide] = React.useState(false)
  const shown = Array.from({ length: wide ? months : 1 }, (_, i) => new Date(first.getFullYear(), first.getMonth() + i, 1))

  React.useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    root.current?.querySelector<HTMLElement>(`[data-day="${key(cursor)}"]`)?.focus()
  }, [cursor])

  React.useLayoutEffect(() => {
    const watch = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 600))
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])

  function turn(way: number) {
    setFirst(new Date(first.getFullYear(), first.getMonth() + way, 1))
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    pages.current?.animate([{ transform: `translateX(${way * 48}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
  }
  function pick(day: Date) {
    setOver(undefined)
    if (!from || value.to || day < from) onValueChange({ from: day })
    else onValueChange({ from, to: day })
  }
  const dayAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>("[data-day]")
    if (!el || el.disabled || !root.current?.contains(el)) return
    const [y, m, d] = el.dataset.day!.split("-").map(Number)
    return new Date(y, m, d)
  }

  const say = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  const round = "grid size-11 place-items-center rounded-full outline-none transition-[scale,background-color] duration-500 ease-bounce hover:bg-current/10 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-5"
  return (
    <div
      ref={root}
      data-slot="date-range"
      className={cn("w-full select-none text-left", className)}
      onPointerDown={(e) => {
        const day = e.button === 0 ? dayAt(e) : undefined
        if (!day) return
        const end = same(day, from) ? value.to : same(day, value.to) ? from : undefined
        // A finger can only drag from an end, so the page still scrolls everywhere else.
        if (e.pointerType === "touch" && !same(day, from) && !end) return
        drag.current = { fixed: end ?? day, down: key(day), moved: false, pick: true }
      }}
      onPointerMove={(e) => {
        const day = dayAt(e)
        const d = drag.current
        if (!d || !(e.buttons & 1)) return void (e.pointerType === "mouse" && from && !value.to && day && !same(day, over) && setOver(day))
        if (!day || (!d.moved && key(day) === d.down)) return
        d.moved = true
        const [a, b] = day < d.fixed ? [day, d.fixed] : [d.fixed, day]
        if (!same(a, from) || !same(b, value.to)) onValueChange({ from: a, to: b })
      }}
      onPointerLeave={() => setOver(undefined)}
      onClickCapture={(e) => {
        // Letting go of a drag is not a tap.
        if (drag.current?.moved) e.stopPropagation()
        drag.current = null
      }}
      onKeyDown={(e) => {
        const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
        const page = { PageUp: -1, PageDown: 1 }[e.key]
        if ((!by && !page) || !(e.target as HTMLElement).dataset.day) return
        e.preventDefault()
        const next = by ? add(cursor, by) : new Date(cursor.getFullYear(), cursor.getMonth() + page!, Math.min(cursor.getDate(), 28))
        const last = shown.at(-1)!
        if (next < first) turn(-1)
        else if (next >= new Date(last.getFullYear(), last.getMonth() + 1, 1)) turn(1)
        refocus.current = true
        setCursor(next)
        setOver(next)
      }}
    >
      <div className="relative">
        <div className="absolute -top-2 right-0 z-10 flex">
          <button type="button" aria-label="Last month" onClick={() => turn(-1)} className={round}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Next month" onClick={() => turn(1)} className={round}><ChevronRight aria-hidden="true" /></button>
        </div>
        <div ref={pages} className={cn("grid gap-x-10", shown.length === 2 && "grid-cols-2")}>
          {shown.map((month, m) => {
            const lead = (month.getDay() - weekStart + 7) % 7
            const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
            const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month)
            return (
              <div key={m}>
                <h3 aria-live="polite" className="text-xl font-semibold leading-7 tracking-[-0.025em]">{title}</h3>
                <div aria-hidden="true" className="mt-3 grid grid-cols-7 text-center text-[13px] font-medium opacity-70">
                  {Array.from({ length: 7 }, (_, i) => <span key={i}>{new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(new Date(2024, 8, 1 + weekStart + i))}</span>)}
                </div>
                <div role="group" aria-label={title} className="mt-1 grid gap-y-1">
                  {Array.from({ length: 6 }, (_, w) => {
                    const days = Array.from({ length: 7 }, (_, c) => w * 7 + c - lead + 1).map((n) => (n > 0 && n <= count ? new Date(month.getFullYear(), month.getMonth(), n) : null))
                    const real = days.filter((d) => d !== null)
                    const inside = days.map((d) => Boolean(d && from && (same(d, from) || (to && d >= from && d <= to))))
                    const a = inside.indexOf(true)
                    const z = inside.lastIndexOf(true)
                    // An empty row keeps its band folded at the side the range would come from.
                    const side = from && real.length && real[0] > from ? 0 : 100
                    return (
                      <div key={w} className="relative grid h-11 grid-cols-7">
                        <span aria-hidden="true" style={{ left: a < 0 ? `${side}%` : `${(a / 7) * 100}%`, right: a < 0 ? `${100 - side}%` : `${((6 - z) / 7) * 100}%` }} className="absolute inset-y-0 rounded-full bg-current/12 transition-[left,right] duration-500 ease-spring motion-reduce:transition-none" />
                        {days.map((d, c) => {
                          if (!d) return <span key={c} />
                          const end = same(d, from) || same(d, to)
                          const off = disabled?.(d)
                          return (
                            <button
                              key={c}
                              type="button"
                              data-day={key(d)}
                              disabled={off}
                              tabIndex={same(d, cursor) || (n1(d) && !shown.some((s) => s.getMonth() === cursor.getMonth() && s.getFullYear() === cursor.getFullYear()) && m === 0) ? 0 : -1}
                              aria-label={say.format(d)}
                              aria-pressed={inside[c]}
                              onFocus={() => !same(d, cursor) && setCursor(d)}
                              onClick={() => pick(d)}
                              className={cn("group relative grid place-items-center text-[17px] tabular-nums outline-none disabled:line-through disabled:opacity-35", end && "z-[1] cursor-grab touch-none")}
                            >
                              <span aria-hidden="true" className={cn("absolute left-1/2 top-0 size-11 -translate-x-1/2 rounded-full transition-[scale,background-color] duration-500 ease-bounce group-focus-visible:ring-2 group-focus-visible:ring-ring motion-reduce:transition-none", end ? "scale-100 bg-foreground group-active:scale-110" : "scale-75 group-hover:scale-100 group-hover:bg-current/10 group-disabled:hidden")} />
                              <span className={cn("relative", end && "font-semibold text-background", same(d, new Date()) && "underline decoration-2 underline-offset-4")}>{d.getDate()}</span>
                            </button>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <span role="status" className="sr-only">{from ? `${say.format(from)}${value.to ? ` to ${say.format(value.to)}` : ". Now choose the last day"}` : ""}</span>
    </div>
  )
}

const n1 = (d: Date) => d.getDate() === 1

/** How many nights are in a range. */
export const nightsIn = ({ from, to }: DateRangeValue) => (from && to ? Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 864e5) : 0)
