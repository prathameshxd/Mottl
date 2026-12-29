"use client"

import * as React from "react"
import { Pause, Play, RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"
import { useSize } from "@/registry/charts/hooks/use-size"
import { useTween } from "@/registry/charts/hooks/use-tween"

export interface RankingProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  items: { id: string; label: string }[]
  /** One frame a period, oldest first, with a value for every item. */
  frames: { label: string; values: Record<string, number> }[]
  format?: (value: number) => string
  /** How long the play button stays on each period, in milliseconds. */
  pace?: number
}

const ROW = 56

/** Drag through time and the rows overtake each other. The one moving up lifts over the rest. */
export function Ranking({ label, items, frames, format = (n) => Math.round(n).toLocaleString("en"), pace = 1100, className, ...props }: RankingProps) {
  const list = React.useRef<HTMLOListElement>(null)
  const { width } = useSize(list)
  const last = frames.length - 1
  const [at, setAt] = React.useState(last)
  const [playing, setPlaying] = React.useState(false)
  const { values } = frames[at]
  const order = [...items].sort((a, b) => values[b.id] - values[a.id]).map((i) => i.id)
  const shown = useTween(items.map((i) => values[i.id]), { ms: 650 })
  const top = Math.max(...shown, 1)

  // Remember who just climbed, so they pass in front.
  const before = React.useRef(order)
  const [climbing, setClimbing] = React.useState<string[]>([])
  const key = order.join()
  React.useEffect(() => {
    const was = before.current
    before.current = key.split(",")
    const up = before.current.filter((id, i) => was.indexOf(id) > i)
    if (!up.length) return
    setClimbing(up)
    const t = setTimeout(() => setClimbing([]), 420)
    return () => clearTimeout(t)
  }, [key])

  React.useEffect(() => {
    if (!playing) return
    if (at === last) return setPlaying(false)
    const t = setTimeout(() => setAt(at + 1), pace)
    return () => clearTimeout(t)
  }, [playing, at, last, pace])

  return (
    <div role="group" aria-label={label} data-slot="ranking" className={cn("min-w-0", className)} {...props}>
      <div className="flex items-end justify-between gap-4">
        <p className="text-[15px] font-medium">{label}</p>
        <p aria-hidden="true" className="text-4xl font-semibold leading-none tracking-[-0.04em] tabular-nums">{frames[at].label}</p>
      </div>
      <ol ref={list} className="relative mt-5" style={{ height: ROW * items.length }}>
        {items.map((item, i) => {
          const place = order.indexOf(item.id)
          const up = climbing.includes(item.id)
          const long = (shown[i] / top) * Math.max(0, width - 32)
          // Words that don't fit in the bar stand just after it.
          const inside = long > item.label.length * 7.8 + 84
          const words = <><span className="min-w-0 flex-1 truncate font-medium">{item.label}</span><span className="text-[15px] tabular-nums">{format(shown[i])}</span></>
          return (
            <li
              key={item.id}
              aria-label={`${place + 1}. ${item.label}, ${format(values[item.id])}`}
              className="absolute inset-x-0 top-0 flex items-center gap-3 transition-transform duration-[650ms] ease-spring motion-reduce:transition-none"
              style={{ height: ROW, transform: `translateY(${place * ROW}px)`, zIndex: up ? 2 : 1, order: place }}
            >
              <span className="w-5 shrink-0 text-lg font-semibold tabular-nums">{place + 1}</span>
              <span className="flex h-11 min-w-0 flex-1 items-center">
                <span className={cn("flex h-full shrink-0 items-center gap-3 rounded-xl bg-(--chart-line,var(--foreground)) text-(--chart-ink,var(--background)) transition-[scale,box-shadow] duration-300 ease-agent motion-reduce:transition-none", up && "shadow-[0_14px_26px_-10px_rgb(0_0_0/0.55)] motion-safe:scale-[1.03]")} style={{ width: long }}>
                  {inside ? <span className="flex min-w-0 flex-1 items-center gap-3 px-4">{words}</span> : null}
                </span>
                {inside ? null : <span className="flex min-w-0 items-center gap-2.5 pl-3">{words}</span>}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          aria-label={playing ? "Pause" : at === last ? "Play from the start" : "Play"}
          onClick={() => {
            if (!playing && at === last) setAt(0)
            setPlaying(!playing)
          }}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-(--chart-line,var(--foreground)) text-(--chart-ink,var(--background)) outline-none transition-[scale] duration-300 ease-spring active:scale-90 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none [&_svg]:size-4"
        >
          {playing ? <Pause aria-hidden="true" className="fill-current" /> : at === last ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" className="ml-0.5 fill-current" />}
        </button>
        <span className="relative flex h-11 flex-1 items-center">
          <span aria-hidden="true" className="absolute inset-x-[11px] flex justify-between">
            {frames.map((f, i) => <span key={f.label} className={cn("size-1.5 rounded-full bg-current transition-opacity", i > at && "opacity-30")} />)}
          </span>
          <input
            type="range"
            min={0}
            max={last}
            value={at}
            aria-label="Period"
            aria-valuetext={frames[at].label}
            onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)) }}
            className="relative h-11 w-full cursor-grab appearance-none rounded-full bg-transparent outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-current [&::-moz-range-thumb]:size-[22px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-current [&::-webkit-slider-thumb]:size-[22px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-current"
          />
        </span>
      </div>
    </div>
  )
}
