"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface CheckboxProps extends Omit<React.ComponentProps<"input">, "type" | "onChange"> {
  onCheckedChange?: (checked: boolean) => void
  /** Draws a line through the text once it's ticked, for lists of things to do. */
  strike?: boolean
  /** Some of the things below it are ticked. */
  mixed?: boolean
}

/** Ink fills the box from the middle, and the tick is drawn past its edge. With strike, the pen carries on through the text. */
export function Checkbox({ onCheckedChange, strike, mixed = false, className, children, ...props }: CheckboxProps) {
  const ref = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => void (ref.current!.indeterminate = mixed), [mixed])
  return (
    <label data-slot="checkbox" className={cn("group/check relative flex min-h-11 cursor-pointer items-start gap-3.5 py-2 text-left text-[17px] leading-7 has-disabled:cursor-default has-disabled:opacity-50", className)}>
      <input ref={ref} type="checkbox" onChange={(e) => onCheckedChange?.(e.target.checked)} className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default" {...props} />
      <span aria-hidden="true" className="relative size-7 shrink-0 rounded-[9px] border-2 border-current/45 transition-[scale,border-color] duration-500 ease-bounce group-active/check:scale-85 peer-checked:border-transparent peer-indeterminate:border-transparent peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none">
        <span className="absolute -inset-0.5 overflow-hidden rounded-[9px]">
          <span className="absolute -inset-2 scale-0 rounded-full bg-foreground transition-[scale] duration-[450ms] ease-agent group-has-checked/check:scale-100 group-has-indeterminate/check:scale-100 motion-reduce:transition-none" />
        </span>
        <svg viewBox="0 0 28 28" fill="none" strokeLinecap="round" strokeLinejoin="round" className="absolute -left-0.5 -top-0.5 size-7 overflow-visible">
          {/* Two strokes: one outside the box in ink, one inside it in paper. */}
          {["stroke-foreground", "stroke-background [clip-path:inset(0_round_9px)]"].map((c) => (
            <path key={c} d="M7.5 14.8 12.6 20.2Q18 8 29 -1.5" pathLength="1" strokeWidth="3.4" strokeDasharray="1 2" className={cn("opacity-0 [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[420ms] ease-agent group-has-checked/check:opacity-100 group-has-checked/check:delay-100 group-has-checked/check:[stroke-dashoffset:0] group-has-indeterminate/check:opacity-0 motion-reduce:transition-none", c)} />
          ))}
          <path d="M8 14h12" strokeWidth="3.4" className="origin-center scale-x-0 stroke-background transition-[scale] duration-500 ease-bounce group-has-indeterminate/check:scale-x-100 motion-reduce:transition-none" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        {strike ? (
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-[position:0_56%] bg-no-repeat transition-[background-size,opacity] duration-500 ease-agent group-has-checked/check:bg-[length:100%_2px] group-has-checked/check:opacity-55 group-has-checked/check:delay-200 motion-reduce:transition-none">{children}</span>
        ) : children}
      </span>
    </label>
  )
}
