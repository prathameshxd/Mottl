"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, curve, type Point } from "@/registry/charts/hooks/chart-math"
import { useScrub } from "@/registry/charts/hooks/use-scrub"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"
import { useTween } from "@/registry/charts/hooks/use-tween"

export interface LineRange {
  /** On the switch, like “1M”. */
  label: string
  data: { label: string; value: number }[]
}

export interface LineChartProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: string
  ranges: LineRange[]
  defaultRange?: number
  format?: (value: number) => string
}

const PAD = { top: 44, bottom: 14, right: 10 }
const plain = (n: number) => n.toLocaleString("en")

/** Slide along the line and the big number follows. With a mouse, press and drag to measure between two points. */
export function LineChart({ title, ranges, defaultRange = 0, format = plain, className, ...props }: LineChartProps) {
  const [picked, setPicked] = React.useState(defaultRange)
  const plot = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(plot)
  const seen = useSeen(plot)
  const id = React.useId()
  const { data } = ranges[picked]
  const values = data.map((d) => d.value)
  const low = Math.min(...values)
  const high = Math.max(...values)

  const wide = Math.max(1, width - PAD.right)
  const tall = Math.max(1, height - PAD.top - PAD.bottom)
  const shape = useTween(values.map((v) => (v - low) / (high - low || 1)), { ms: 800 })
  const points = shape.map((k, i): Point => [(i / (shape.length - 1)) * wide, PAD.top + (1 - k) * tall])
  const path = width ? curve(points) : ""

  const { at, from, bind } = useScrub({
    count: data.length,
    indexAt: (x) => Math.round((x / wide) * (data.length - 1)),
    describe: (i) => `${data[i].label}: ${format(data[i].value)}`,
    label: `${title}, ${ranges[picked].label}`,
    measure: true,
  })
  const here = at ?? data.length - 1
  const since = from ?? 0
  const [a, b] = since < here ? [since, here] : [here, since]
  const [shown] = useTween([values[here]], { ms: at === null ? 700 : 220 })
  const change = values[b] - values[a]
  const share = values[a] ? change / Math.abs(values[a]) : 0
  const dot = points[here]
  // The lit part of the line: up to your finger, or between the two points you hold.
  const lit = from === null ? [0, at === null ? wide : points[here][0]] : [points[a][0], points[b][0]]

  return (
    <section data-slot="line-chart" aria-label={title} className={cn("flex min-w-0 flex-col", className)} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-[15px] font-medium opacity-75">{title}</p>
          <p className="mt-1 text-5xl font-semibold leading-none tracking-[-0.045em] tabular-nums sm:text-6xl">{format(shown)}</p>
          <p className="mt-3 text-[15px] font-medium">
            <svg viewBox="0 0 10 10" aria-hidden="true" className={cn("mr-1.5 inline size-2.5 transition-transform duration-500 ease-spring motion-reduce:transition-none", change < 0 && "rotate-180")}><path d="M5 1 9.4 9H.6Z" fill="currentColor" /></svg>
            {change < 0 ? "Down" : "Up"} {format(Math.abs(change))} ({Math.abs(share * 100).toFixed(1)}%)
            <span className="font-normal opacity-75"> {from === null ? `since ${data[0].label}` : `${data[a].label} to ${data[b].label}`}</span>
          </p>
        </div>
        <Switch name={id} options={ranges.map((r) => r.label)} value={picked} onChange={setPicked} label="Period" />
      </div>

      <div ref={plot} {...bind} className="group relative mt-4 min-h-64 flex-1 cursor-crosshair touch-pan-y select-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-current sm:min-h-72">
        {width ? (
          <svg width={width} height={height} aria-hidden="true" className="absolute inset-0 overflow-visible">
            <clipPath id={`${id}-lit`}><rect x={lit[0] - (lit[0] ? 0 : 4)} y={-10} width={Math.max(0, lit[1] - lit[0] + (lit[0] ? 0 : 4) + (at === null ? 6 : 0))} height={height + 20} /></clipPath>
            <clipPath id={`${id}-draw`}><rect x={-4} y={-10} height={height + 20} width={width + 8} className="origin-left transition-transform duration-[1400ms] ease-agent [transform-box:fill-box] motion-reduce:transition-none" style={{ transform: `scaleX(${seen ? 1 : 0})` }} /></clipPath>
            <g clipPath={`url(#${id}-draw)`} fill="none" stroke="var(--chart-line, currentColor)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
              <path d={path} className="opacity-25" />
              <path d={path} clipPath={`url(#${id}-lit)`} strokeWidth={from === null ? 3 : 5} className="transition-[stroke-width] duration-200" />
            </g>
            {from === null ? null : <circle cx={points[from][0]} cy={points[from][1]} r={6} fill="var(--chart-line, currentColor)" stroke="var(--card)" strokeWidth={3} />}
            {at === null ? null : <line x1={dot[0]} x2={dot[0]} y1={PAD.top - 12} y2={height} stroke="currentColor" strokeWidth={1.5} className="opacity-40" />}
            <g className="transition-opacity delay-700 duration-500 motion-reduce:transition-none" style={{ opacity: seen ? 1 : 0 }}>
              <circle cx={dot[0]} cy={dot[1]} r={7} fill="var(--chart-line, currentColor)" stroke="var(--card)" strokeWidth={3} />
            </g>
          </svg>
        ) : null}
        {at === null ? null : (
          <span className="pointer-events-none absolute top-1 whitespace-nowrap rounded-full bg-current px-3 py-1 text-sm font-medium" style={{ left: clamp(dot[0], 44, Math.max(44, width - 44)), transform: "translateX(-50%)" }}>
            <span className="text-card">{data[here].label}</span>
          </span>
        )}
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between text-sm opacity-75"><span>{data[0].label}</span><span>{data[data.length - 1].label}</span></div>
    </section>
  )
}

function Switch({ name, label, options, value, onChange }: { name: string; label: string; options: string[]; value: number; onChange: (i: number) => void }) {
  if (options.length < 2) return null
  return (
    <fieldset className="relative grid auto-cols-fr grid-flow-col rounded-full bg-current/10 p-1">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className="absolute inset-y-1 left-1 rounded-full bg-current transition-transform duration-500 ease-spring motion-reduce:transition-none" style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${value * 100}%)` }} />
      {options.map((o, i) => (
        <label key={o} className="relative grid min-h-9 min-w-11 cursor-pointer place-items-center rounded-full px-3 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 pointer-coarse:min-h-11">
          <input type="radio" name={name} className="sr-only" checked={i === value} onChange={() => onChange(i)} />
          <span className={cn("transition-colors duration-200", i === value && "text-card")}>{o}</span>
        </label>
      ))}
    </fieldset>
  )
}
