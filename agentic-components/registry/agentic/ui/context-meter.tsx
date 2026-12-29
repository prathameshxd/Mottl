"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { DotText } from "@/registry/agentic/ui/dot-text"

export interface ContextMeterProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What fills the agent's memory, largest first. Up to four. */
  parts: { label: string; tokens: number }[]
  limit: number
  /** Turns blue from this share on, because someone should act. */
  warnAt?: number
  /** Shown once it turns blue, for example a "Make room" button. */
  action?: React.ReactNode
}

const DOTS = 200
const shades = ["opacity-100", "opacity-65", "opacity-45", "opacity-30"]
const short = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n))

/** How full the agent's memory is. Every dot is a two-hundredth of the limit. */
export function ContextMeter({ parts, limit, warnAt = 0.85, action, className, ...props }: ContextMeterProps) {
  const [focus, setFocus] = React.useState<number | null>(null)
  const used = parts.reduce((sum, p) => sum + p.tokens, 0)
  const share = limit > 0 ? Math.min(1, used / limit) : 0
  const full = share >= warnAt
  let sum = 0
  const ends = parts.map((p) => Math.round(((sum += p.tokens) / Math.max(limit, 1)) * DOTS))

  return (
    <div
      data-slot="context-meter"
      data-full={full}
      className={cn(
        "rounded-2xl p-5 text-sm transition-[background-color,color,box-shadow] duration-700 ease-agent",
        full
          ? "bg-signal-solid text-signal-foreground shadow-[0_24px_48px_-24px_var(--signal-solid)]"
          : "bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] dark:bg-muted",
        className,
      )}
      {...props}
    >
      <div className="flex items-end justify-between gap-4">
        <DotText text={`${Math.round(share * 100)}%`} width={23} className="w-32" />
        <p className="text-right tabular-nums">
          {short(used)} of {short(limit)}
          <span className="block">tokens used</span>
        </p>
      </div>
      <div aria-hidden="true" className="mt-5 grid grid-cols-[repeat(25,minmax(0,1fr))] gap-[3px]">
        {Array.from({ length: DOTS }, (_, i) => {
          const part = ends.findIndex((end) => i < end)
          const lit = part >= 0
          return (
            <span
              key={i}
              style={{ transitionDelay: `${(i % 25) * 8}ms` }}
              className={cn(
                "aspect-square rounded-full bg-current transition-[opacity,scale] duration-300 ease-agent motion-reduce:transition-none",
                lit ? shades[Math.min(part, 3)] : "scale-50 opacity-20",
                lit && focus !== null && (focus === part ? "scale-110 opacity-100" : "scale-[0.6] opacity-25"),
              )}
            />
          )
        })}
      </div>
      <ul className="mt-4 grid gap-0.5">
        {parts.map((p, i) => (
          <li
            key={p.label}
            onPointerEnter={() => setFocus(i)}
            onPointerLeave={() => setFocus(null)}
            className="flex items-center gap-2.5 py-1"
          >
            <span aria-hidden="true" className={cn("size-2.5 rounded-full bg-current", shades[Math.min(i, 3)])} />
            <span className="min-w-0 flex-1 truncate">{p.label}</span>
            <span className="tabular-nums">{short(p.tokens)}</span>
          </li>
        ))}
      </ul>
      {full && action ? <div className="agent-rise mt-4">{action}</div> : null}
    </div>
  )
}
