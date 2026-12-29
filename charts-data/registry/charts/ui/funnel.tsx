"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"
import { spring, useTween } from "@/registry/charts/hooks/use-tween"

export interface FunnelProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  steps: { label: string; value: number }[]
  format?: (value: number) => string
}

/** People pour in on the left. The ones who leave drip out between two steps. */
export function Funnel({ label, steps, format = (n) => n.toLocaleString("en"), className, ...props }: FunnelProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(root)
  const seen = useSeen(root)
  const [over, setOver] = React.useState<number | null>(null)
  const most = steps[0].value || 1
  const n = steps.length
  const slot = width / n
  const deep = height * 0.72
  const size = useTween(seen ? steps.map((s) => (s.value / most) * deep) : steps.map(() => deep * 0.03), { ms: 1100, ease: spring, stagger: 0.5 })
  const flat = slot * 0.34
  // Drawn a little smaller, then outlined, which rounds its corners.
  const EDGE = 7

  // Flat across each step, with a smooth neck to the next one.
  const upper = size.map((h, i) => ({ y: 0, h, a: i * slot, b: i * slot + flat }))
  const lid = (y: (h: number) => number, back?: boolean) => {
    const list = back ? [...upper].reverse() : upper
    return list.map((s, i) => {
      const [x0, x1] = back ? [i === 0 ? width - EDGE : s.b, i === n - 1 ? EDGE : s.a] : [i === 0 ? EDGE : s.a, i === n - 1 ? width - EDGE : s.b]
      const next = list[i + 1]
      const to = next ? (back ? next.b : next.a) : 0
      const neck = next ? `C${(x1 + to) / 2},${y(s.h)} ${(x1 + to) / 2},${y(next.h)} ${to},${y(next.h)}` : ""
      return `${i || back ? "L" : "M"}${x0},${y(s.h)}L${x1},${y(s.h)}${neck}`
    }).join("")
  }
  const middle = deep / 2 + EDGE
  const half = (h: number) => Math.max(0.5, h / 2 - EDGE)
  const shape = width ? `${lid((h) => middle - half(h))}${lid((h) => middle + half(h), true)}Z` : ""
  const id = React.useId()

  return (
    <div data-slot="funnel" role="group" aria-label={label} className={cn("@container flex min-w-0 flex-col", className)} {...props}>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {steps.map((s, i) => {
          const kept = i ? Math.round((s.value / steps[i - 1].value) * 100) : 100
          return (
            <button
              key={s.label}
              type="button"
              aria-label={`${s.label}: ${format(s.value)}${i ? `, ${kept}% of the step before` : ""}`}
              onPointerEnter={() => setOver(i)}
              onPointerLeave={() => setOver(null)}
              onFocus={() => setOver(i)}
              onBlur={() => setOver(null)}
              className={cn("flex min-w-0 flex-col rounded-lg pr-2 text-left outline-none transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-current", over !== null && over !== i && "opacity-50")}
            >
              <span className="text-[13px] leading-tight opacity-80 @max-lg:min-h-8 @lg:text-[15px]">{s.label}</span>
              <span className="mt-1 text-lg font-semibold leading-none tracking-[-0.03em] @md:text-2xl @xl:text-3xl">{format(s.value)}</span>
              <span className="mt-1.5 text-[13px] opacity-80 @lg:text-[15px]">{i ? `${kept}%` : "Everyone"}<span className="@max-lg:hidden">{i ? " kept" : ""}</span></span>
            </button>
          )
        })}
      </div>
      <div ref={root} className="mt-5 min-h-64 flex-1 overflow-hidden" aria-hidden="true">
        {width ? (
          <svg width={width} height={height} className="block overflow-visible">
            <mask id={id}><path d={shape} fill="#fff" stroke="#fff" strokeWidth={EDGE * 2 + 1} strokeLinejoin="round" /></mask>
            {steps.slice(1).map((s, i) => {
              const lost = (steps[i].value - s.value) / most
              const drops = Math.min(22, Math.round(lost * 34))
              const x = upper[i].b
              const wide = slot - flat
              return Array.from({ length: drops }, (_, d) => {
                const spot = (d * 0.618) % 1
                // Each drop starts on the underside of the neck.
                const bend = spot * spot * (3 - 2 * spot)
                const y = middle + (size[i] + (size[i + 1] - size[i]) * bend) / 2 - 4
                return <circle key={`${i}-${d}`} cx={x + spot * wide} cy={y} r={2.2 + (d % 3) * 0.8} fill="var(--chart-line, currentColor)" className="[animation:ui-drip_2.6s_cubic-bezier(0.5,0,0.9,0.6)_infinite] motion-reduce:[animation:none]" style={{ "--fall": `${height - y + 10}px`, animationDelay: `${-((d * 0.731) % 2.6)}s`, animationPlayState: seen ? "running" : "paused" } as React.CSSProperties} />
              })
            })}
            <path d={shape} fill="var(--chart-line, currentColor)" stroke="var(--chart-line, currentColor)" strokeWidth={EDGE * 2} strokeLinejoin="round" />
            <g mask={`url(#${id})`}>
              {steps.map((s, i) => <rect key={s.label} x={i * slot} width={slot + 1} height={height} fill="var(--card)" className="transition-opacity duration-300" style={{ opacity: over !== null && over !== i ? 0.55 : 0 }} />)}
            </g>
          </svg>
        ) : null}
      </div>
    </div>
  )
}
