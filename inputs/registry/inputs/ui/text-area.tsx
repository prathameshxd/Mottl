"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { FieldFrame, FieldLabel } from "@/registry/inputs/ui/text-field"

export interface TextAreaProps extends Omit<React.ComponentProps<"textarea">, "value" | "onChange" | "placeholder" | "maxLength"> {
  label: string
  value: string
  onValueChange: (value: string) => void
  /** How many letters fit. People can go over it, and see exactly what to cut. */
  limit?: number
}

const DOTS = 12
const type = "whitespace-pre-wrap [overflow-wrap:anywhere] px-4 pb-12 pt-4 text-[17px] leading-relaxed"

/** Grows with the text. A ring of dots fills up as you write, and anything past the limit is marked. */
export function TextArea({ label, value, onValueChange, limit = 280, className, id, rows = 3, ...props }: TextAreaProps) {
  const auto = React.useId()
  const name = id ?? auto
  const left = limit - value.length
  const full = Math.min(1, value.length / limit)
  return (
    <div data-slot="text-area" data-over={left < 0} className={cn("relative grid w-full text-left", className)}>
      <span aria-hidden="true" className="absolute inset-0 rounded-2xl bg-card dark:bg-background" />
      {/* The same text underneath sets the height and carries the marks. */}
      <div aria-hidden="true" style={{ minHeight: `calc(${rows} * 1.75rem + 4rem)` }} className={cn(type, "relative text-transparent [grid-area:1/1]")}>
        {value.slice(0, limit)}
        <mark className="rounded-[4px] bg-destructive/20 text-transparent [box-decoration-break:clone]">{value.slice(limit)}</mark>{"\u200b"}
      </div>
      <textarea
        id={name}
        value={value}
        placeholder=" "
        onChange={(e) => onValueChange(e.target.value)}
        aria-invalid={left < 0 || undefined}
        aria-describedby={`${name}-left`}
        className={cn(type, "peer absolute inset-0 size-full resize-none overflow-hidden rounded-2xl bg-transparent outline-none")}
        {...props}
      />
      <FieldFrame invalid={left < 0} />
      <FieldLabel htmlFor={name} invalid={left < 0}>{label}</FieldLabel>
      <div className={cn("pointer-events-none absolute bottom-3 right-3.5 flex items-center gap-2.5 text-[15px] tabular-nums transition-colors duration-300", left < 0 ? "text-destructive" : "text-muted-foreground")}>
        <span key={left < 0 ? "over" : "ok"} aria-hidden="true" className={cn("transition-opacity duration-300", left > limit * 0.2 && "opacity-0", left < 0 && "font-semibold ui-pop")}>{left}</span>
        <svg viewBox="0 0 28 28" aria-hidden="true" className={cn("size-7 transition-[rotate,scale] duration-700 ease-spring motion-reduce:transition-none", left < 0 && "rotate-90 scale-110")}>
          {Array.from({ length: DOTS }, (_, i) => {
            const on = left < 0 || full * DOTS > i + 0.02
            const turn = (i / DOTS) * Math.PI * 2 - Math.PI / 2
            return <circle key={i} cx={14 + Math.cos(turn) * 10.5} cy={14 + Math.sin(turn) * 10.5} r="2.1" fill="currentColor" style={{ scale: on ? 1 : 0.55, opacity: on ? 1 : 0.35 }} className="[transform-box:fill-box] [transform-origin:center] transition-[scale,opacity] duration-500 ease-bounce motion-reduce:transition-none" />
          })}
        </svg>
      </div>
      <span id={`${name}-left`} className="sr-only">{left < 0 ? `${-left} letters too long` : `Up to ${limit} letters`}</span>
      <span role="status" className="sr-only">{left < 0 ? "Too long" : left <= 20 ? "Almost full" : ""}</span>
    </div>
  )
}
