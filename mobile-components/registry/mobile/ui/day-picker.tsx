"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { rubber, useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface DayPickerProps {
  value: Date
  onValueChange: (day: Date) => void
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Puts a dot under a day. */
  marked?: (day: Date) => boolean
  disabled?: (day: Date) => boolean
  /** 0 is Sunday, 1 is Monday. */
  weekStart?: number
  locale?: string
  className?: string
}

const ROW = 46
const add = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
const same = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/** One week that opens into the whole month. Pull the handle down, or swipe to move through time. */
export function DayPicker({ value, onValueChange, open, onOpenChange, marked, disabled, weekStart = 1, locale, className }: DayPickerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const frame = React.useRef<HTMLDivElement>(null)
  const grid = React.useRef<HTMLDivElement>(null)
  const start = React.useRef(0)
  const keys = React.useRef(false)
  // The week or month on show, which is not always the one with the chosen day.
  const [around, setAround] = React.useState(value)
  const first = new Date(around.getFullYear(), around.getMonth(), 1)
  const lead = (first.getDay() - weekStart + 7) % 7
  const from = add(first, -lead)
  const rows = Math.ceil((lead + new Date(around.getFullYear(), around.getMonth() + 1, 0).getDate()) / 7)
  const row = Math.floor((lead + around.getDate() - 1) / 7)
  const far = (rows - 1) * ROW
  const days = Array.from({ length: rows * 7 }, (_, i) => add(from, i))
  const picked = days.findIndex((d) => same(d, value))
  const today = new Date()

  const fold = useSpring((y) => {
    if (!frame.current || !grid.current) return
    const t = Math.max(0, Math.min(1, y / far))
    frame.current.style.height = `${ROW + y}px`
    grid.current.style.transform = `translateY(${-row * ROW * (1 - t)}px)`
    ;[...grid.current.children].forEach((line, i) => i < rows && ((line as HTMLElement).style.opacity = i === row ? "1" : String(Math.max(0, t * 1.6 - 0.6))))
  }, { stiffness: 260, damping: 24 })

  React.useLayoutEffect(() => {
    // Months differ in height, so an open one eases to its own.
    if (open) fold.to(far)
    else if (Math.abs(fold.value) < 1) fold.set(0)
    else fold.to(0)
  }, [open, far, row, fold])

  React.useEffect(() => {
    if (!keys.current) return
    keys.current = false
    grid.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus({ preventScroll: true })
  }, [value])

  function go(way: number, at = 0) {
    const next = open ? new Date(around.getFullYear(), around.getMonth() + way, 1) : add(around, way * 7)
    setAround(next)
    tick()
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    frame.current?.animate([{ transform: `translateX(${at || way * 60}px)`, opacity: at ? 0.4 : 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
  }
  function pick(day: Date) {
    if (disabled?.(day)) return
    if (!same(day, value)) tick()
    setAround(day)
    onValueChange(day)
  }

  useDrag(root, {
    axis: "y",
    claim: ({ dy }) => {
      if (open ? dy > 0 : dy < 0) return false
      start.current = fold.value
    },
    move: ({ dy }) => {
      const y = start.current + dy
      fold.set(y < 0 ? 0 : y > far ? far + rubber(y - far, 40) : y)
    },
    end: ({ vy }) => {
      const next = fold.value + vy * 0.15 > far / 2
      if (next !== open) tick()
      onOpenChange(next)
      fold.to(next ? far : 0, vy)
    },
  })
  useDrag(frame, {
    axis: "x",
    move: ({ dx }) => {
      frame.current!.style.transform = `translateX(${dx * 0.7}px)`
      frame.current!.style.opacity = String(Math.max(0.3, 1 - Math.abs(dx) / 260))
    },
    end: ({ dx, vx }) => {
      const el = frame.current!
      const aim = dx + vx * 0.12
      const at = el.style.transform
      el.style.transform = el.style.opacity = ""
      if (Math.abs(aim) > 70) go(aim > 0 ? -1 : 1, aim > 0 ? -90 : 90)
      else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ transform: at }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
    },
  })

  const title = new Intl.DateTimeFormat(locale, { month: "long", year: around.getFullYear() === today.getFullYear() ? undefined : "numeric" }).format(around)
  const round = "grid size-11 place-items-center rounded-full outline-none transition-[scale,background-color] duration-500 ease-bounce hover:bg-current/10 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
  return (
    <div ref={root} data-slot="day-picker" data-open={open} className={cn("select-none", className)}>
      <div className="flex items-center justify-between pl-1.5">
        <h3 aria-live="polite" className="text-xl font-semibold tracking-[-0.025em]">{title}</h3>
        <div className="flex">
          <button type="button" aria-label={open ? "Last month" : "Last week"} onClick={() => go(-1)} className={round}><ChevronLeft aria-hidden="true" className="size-5" /></button>
          <button type="button" aria-label={open ? "Next month" : "Next week"} onClick={() => go(1)} className={round}><ChevronRight aria-hidden="true" className="size-5" /></button>
        </div>
      </div>
      <div aria-hidden="true" className="grid grid-cols-7 pb-1 pt-1.5 text-center text-[13px] font-medium opacity-70">
        {days.slice(0, 7).map((d) => <span key={d.getDay()}>{new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(d)}</span>)}
      </div>
      <div ref={frame} className="overflow-hidden" style={{ height: ROW }}>
        <div
          ref={grid}
          key={`${first.getTime()}`}
          role="group"
          aria-label={title}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
            if (!by) return
            e.preventDefault()
            let next = add(value, by)
            for (let i = 0; i < 60 && disabled?.(next); i++) next = add(next, Math.sign(by))
            keys.current = true
            pick(next)
          }}
          className="relative"
        >
          {Array.from({ length: rows }, (_, r) => (
            <div key={r} inert={!open && r !== row} className="relative z-[1] grid grid-cols-7">
              {days.slice(r * 7, r * 7 + 7).map((d, c) => {
                const on = r * 7 + c === picked
                const off = disabled?.(d)
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    aria-disabled={off || undefined}
                    aria-label={new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(d)}
                    tabIndex={on || (picked < 0 && r === row && c === 0) ? 0 : -1}
                    onClick={() => pick(d)}
                    style={{ height: ROW }}
                    className={cn(
                      "group/d relative grid place-items-center text-[17px] font-medium tabular-nums outline-none transition-colors duration-300",
                      on ? "text-primary-foreground" : off ? "opacity-30" : d.getMonth() !== around.getMonth() && open ? "opacity-40" : "",
                      same(d, today) && !on && "font-bold underline decoration-2 underline-offset-4",
                    )}
                  >
                    <span className="grid size-10 place-items-center rounded-full transition-[scale] duration-500 ease-bounce group-focus-visible/d:ring-2 group-focus-visible/d:ring-ring group-focus-visible/d:ring-offset-2 group-active/d:scale-75 motion-reduce:transition-none">{d.getDate()}</span>
                    {marked?.(d) && !on ? <span aria-hidden="true" className="absolute bottom-0.5 size-1 rounded-full bg-current" /> : null}
                  </button>
                )
              })}
            </div>
          ))}
          {picked >= 0 ? (
            <span
              aria-hidden="true"
              style={{ width: `${100 / 7}%`, height: ROW, transform: `translate(${(picked % 7) * 100}%, ${Math.floor(picked / 7) * 100}%)` }}
              className="absolute left-0 top-0 grid place-items-center transition-transform duration-500 ease-spring motion-reduce:transition-none"
            >
              <span className="size-10 rounded-full bg-primary" />
            </span>
          ) : null}
        </div>
      </div>
      <button type="button" aria-expanded={open} aria-label={open ? "Show one week" : "Show the whole month"} onClick={() => onOpenChange(!open)} className="group mx-auto grid h-8 w-24 cursor-grab place-items-center outline-none active:cursor-grabbing">
        <span className="h-[5px] w-10 rounded-full bg-current opacity-20 transition-[width,opacity] duration-500 ease-spring group-hover:w-14 group-hover:opacity-40 group-focus-visible:opacity-100 motion-reduce:transition-none" />
      </button>
    </div>
  )
}
