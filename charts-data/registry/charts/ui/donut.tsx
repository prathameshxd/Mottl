"use client"

import * as React from "react"
import { ArrowLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { colour, slice, sum } from "@/registry/charts/hooks/chart-math"
import { useSeen } from "@/registry/charts/hooks/use-size"
import { useTween } from "@/registry/charts/hooks/use-tween"

export interface DonutPart {
  label: string
  value: number
}
export interface DonutSlice {
  label: string
  /** Leave out when it has parts: they are added up. */
  value?: number
  color?: string
  parts?: DonutPart[]
}
export interface DonutProps extends React.ComponentProps<"div"> {
  label: string
  data: DonutSlice[]
  format?: (value: number) => string
}

const PAD = 0.006
const tint = (color: string, k: number) => `color-mix(in oklab, ${color}, var(--donut-tint, var(--card)) ${Math.round(k * 100)}%)`

/** Tap a slice and it opens into a whole ring of what is inside it. */
export function Donut({ label, data, format = (n) => n.toLocaleString("en"), className, ...props }: DonutProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  const [open, setOpen] = React.useState<number | null>(null)
  const [over, setOver] = React.useState<string | null>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const rows = React.useRef<(HTMLButtonElement | null)[]>([])

  const slices = data.map((s, i) => ({ ...s, color: s.color ?? colour(i), total: s.parts ? sum(s.parts.map((p) => p.value)) : (s.value ?? 0) }))
  const all = sum(slices.map((s) => s.total))
  // Every part is always on the page. Opening a slice only gives its parts all the room.
  const leaves = slices.flatMap((s, i) => (s.parts ?? [{ label: s.label, value: s.total }]).map((p, j, list) => ({ ...p, of: i, first: j === 0, last: j === list.length - 1, index: j, count: list.length })))
  const goal: number[] = []
  let turn = 0
  for (const leaf of leaves) {
    const share = open === null ? leaf.value / all : leaf.of === open ? leaf.value / slices[open].total : 0
    const [before, after] = open === null ? [leaf.first ? PAD / 2 : 0, leaf.last ? PAD / 2 : 0] : share ? [PAD / 2, PAD / 2] : [0, 0]
    goal.push(turn + before, turn + share - after)
    turn += share
  }
  const turns = useTween(seen ? goal : goal.map(() => 0), { from: goal.map(() => 0), ms: 900 })

  const list = open === null
    ? slices.map((s) => ({ key: s.label, label: s.label, value: s.total, color: s.color, opens: !!s.parts }))
    : slices[open].parts!.map((p, i, l) => ({ key: p.label, label: p.label, value: p.value, color: tint(slices[open].color, (i / l.length) * 0.7), opens: false }))
  const whole = open === null ? all : slices[open].total
  const hot = list.find((l) => l.key === over)
  const [number] = useTween([hot?.value ?? whole], { ms: 300 })

  const go = (to: number | null) => {
    const was = open
    setOpen(to)
    setOver(null)
    requestAnimationFrame(() => (to === null ? rows.current[was ?? 0] : back.current)?.focus({ preventScroll: true }))
  }

  return (
    <div ref={root} role="group" aria-label={label} data-slot="donut" className={cn("@container w-full", className)} onKeyDown={(e) => e.key === "Escape" && open !== null && go(null)} {...props}>
      <div className="grid items-center gap-x-10 gap-y-6 @lg:grid-cols-2">
      <div className="relative mx-auto aspect-square w-full max-w-80">
        <svg viewBox="-110 -110 220 220" aria-hidden="true" className="size-full overflow-visible">
          {leaves.map((leaf, i) => {
            const [a, b] = [turns[i * 2], turns[i * 2 + 1]]
            if (b - a < 0.0006) return null
            const s = slices[leaf.of]
            const hit = over !== null && over === (open === null ? s.label : leaf.label)
            return (
              <path
                key={`${s.label}-${leaf.label}`}
                d={slice(66, 100, a, b)}
                style={{ scale: hit ? "1.06" : "1" }}
                fill={open === leaf.of ? tint(s.color, (leaf.index / leaf.count) * 0.7) : s.color}
                stroke={open === leaf.of ? tint(s.color, (leaf.index / leaf.count) * 0.7) : s.color}
                strokeWidth={open === null && leaf.count > 1 ? 0.6 : 0}
                className={cn("origin-[0_0] transition-[fill,opacity,scale] duration-300 ease-agent motion-reduce:transition-none", open === null && s.parts && "cursor-pointer", over !== null && !hit && "opacity-35")}
                onPointerEnter={() => setOver(open === null ? s.label : leaf.label)}
                onPointerLeave={() => setOver(null)}
                onClick={() => open === null && s.parts && go(leaf.of)}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="mx-auto max-w-32 text-[15px] leading-tight opacity-75">{hot?.label ?? (open === null ? label : slices[open].label)}</span>
          <span className="mt-1 text-[1.7rem] font-semibold leading-none tracking-[-0.04em] tabular-nums">{format(Math.round(number))}</span>
        </div>
      </div>

      <div key={open ?? "all"} className="min-w-0">
        {open === null ? null : (
          <button ref={back} type="button" onClick={() => go(null)} className="ui-rise -ml-2 mb-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {slices[open].label}
          </button>
        )}
        <ul>
          {list.map((l, i) => {
            const inside = (
              <>
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: l.color }} />
                <span className="min-w-0 flex-1 truncate text-left">{l.label}</span>
                <span className="font-medium tabular-nums">{format(l.value)}</span>
                <span className="w-10 text-right tabular-nums opacity-70">{Math.round((l.value / whole) * 100)}%</span>
                {open === null ? <ChevronRight aria-hidden="true" className={cn("size-4 opacity-50", !l.opens && "invisible")} /> : null}
              </>
            )
            const row = cn("flex min-h-11 w-full items-center gap-3 rounded-lg px-2 outline-none transition-colors", over === l.key && "bg-current/8")
            const hover = { onPointerEnter: () => setOver(l.key), onPointerLeave: () => setOver(null) }
            return (
              <li key={l.key} className="ui-rise -mx-2" style={{ animationDelay: `${i * 45}ms` }}>
                {l.opens ? (
                  <button ref={(el) => void (rows.current[i] = el)} type="button" aria-label={`${l.label}, ${format(l.value)}. Open it`} className={cn(row, "focus-visible:ring-2 focus-visible:ring-ring")} onClick={() => go(i)} onFocus={() => setOver(l.key)} onBlur={() => setOver(null)} {...hover}>{inside}</button>
                ) : (
                  <div className={row} {...hover}>{inside}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      </div>
    </div>
  )
}
