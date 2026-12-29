"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface TimeSlot {
  /** In 24 hour form, such as "09:30". */
  time: string
  taken?: boolean
}

export interface TimeSlotsProps {
  label: string
  slots: TimeSlot[]
  value?: string
  onValueChange: (time: string) => void
  /** How long one booking takes, in minutes. Shows when it ends. */
  length?: number
  locale?: string
  className?: string
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

/** One row for each hour. Times that are gone fold flat, so only what you can book takes up room. */
export function TimeSlots({ label, slots, value, onValueChange, length = 30, locale, className }: TimeSlotsProps) {
  const name = React.useId()
  const show = (m: number, short?: boolean) => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: short ? undefined : "2-digit", timeZone: "UTC" }).format(new Date(m * 6e4))
  const hours = [...new Set(slots.map((s) => s.time.slice(0, 2)))]
  const free = slots.filter((s) => !s.taken).length
  return (
    <fieldset data-slot="time-slots" className={cn("w-full min-w-0 text-left", className)}>
      <legend className="sr-only">{label}, {free} free</legend>
      {hours.map((hour) => {
        const row = slots.filter((s) => s.time.startsWith(hour))
        const gone = row.every((s) => s.taken)
        return (
          <div key={hour} className={cn("flex items-stretch gap-3 transition-[height,margin] duration-700 ease-spring motion-reduce:transition-none", gone ? "mb-1 h-3.5" : "mb-1.5 h-14")}>
            <span aria-hidden="true" className={cn("w-14 shrink-0 self-center text-right text-[15px] tabular-nums transition-opacity duration-300", gone ? "opacity-0" : "opacity-70")}>{show(Number(hour) * 60, true)}</span>
            <div className="flex min-w-0 flex-1 gap-1.5">
              {row.map((s) => {
                const at = minutes(s.time)
                const on = value === s.time && !s.taken
                return (
                  <label
                    key={s.time}
                    className={cn(
                      "group relative min-w-0 overflow-hidden transition-[flex-grow,flex-basis,background-color,color,border-radius,scale] duration-700 ease-spring motion-reduce:transition-none",
                      s.taken
                        ? cn("shrink-0 basis-3.5 rounded-[5px] text-foreground/35 [background:repeating-linear-gradient(-45deg,currentColor_0_1.5px,transparent_1.5px_5px)]", gone ? "grow" : "grow-0")
                        : "grow basis-0 cursor-pointer rounded-2xl has-focus-visible:ring-2 has-focus-visible:ring-ring active:scale-[0.97]",
                      !s.taken && (on ? "bg-foreground text-background" : "bg-current/8 hover:bg-current/14"),
                    )}
                  >
                    <input type="radio" name={name} value={s.time} disabled={s.taken} checked={on} onChange={() => onValueChange(s.time)} aria-label={s.taken ? `${show(at)}, taken` : `${show(at)} to ${show(at + length)}`} className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:pointer-events-none" />
                    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 grid place-items-center whitespace-nowrap text-[17px] font-medium tabular-nums transition-opacity duration-300", s.taken && "opacity-0")}>
                      <span className={cn("transition-transform duration-500 ease-spring motion-reduce:transition-none", on && "-translate-y-[0.6rem]")}>{show(at)}</span>
                      <span className={cn("absolute text-[13px] font-normal transition-[translate,opacity] duration-500 ease-spring motion-reduce:transition-none", on ? "translate-y-[0.7rem] opacity-85" : "translate-y-8 opacity-0")}>to {show(at + length)}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        )
      })}
    </fieldset>
  )
}
