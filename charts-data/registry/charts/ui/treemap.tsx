"use client"

import * as React from "react"
import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"
import { colour, ink, sum } from "@/registry/charts/hooks/chart-math"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"

export interface TreemapGroup {
  label: string
  color?: string
  items: { label: string; value: number }[]
}
export interface TreemapProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  data: TreemapGroup[]
  format?: (value: number) => string
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Fills a box with tiles as close to square as they will go. */
function tile(values: number[], box: Box): Box[] {
  const all = sum(values)
  if (!all || box.w <= 0 || box.h <= 0) return values.map(() => ({ ...box, w: 0, h: 0 }))
  const area = values.map((v) => (v / all) * box.w * box.h)
  const out: Box[] = []
  let { x, y, w, h } = box
  let i = 0
  const worst = (row: number[], side: number) => {
    const s = sum(row)
    return Math.max((side * side * Math.max(...row)) / (s * s), (s * s) / (side * side * Math.min(...row)))
  }
  while (i < area.length) {
    const side = Math.max(1, Math.min(w, h))
    let row = [area[i]]
    while (i + row.length < area.length && worst([...row, area[i + row.length]], side) <= worst(row, side)) row = [...row, area[i + row.length]]
    const deep = sum(row) / side
    let along = 0
    for (const a of row) {
      const long = a / deep
      out.push(w >= h ? { x, y: y + along, w: deep, h: long } : { x: x + along, y, w: long, h: deep })
      along += long
    }
    if (w >= h) [x, w] = [x + deep, w - deep]
    else [y, h] = [y + deep, h - deep]
    i += row.length
  }
  return out
}

/** Everything at once, by size. Tap a colour and it grows until it is the whole map. */
export function Treemap({ label, data, format = (n) => n.toLocaleString("en"), className, ...props }: TreemapProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(root)
  const seen = useSeen(root)
  const [open, setOpen] = React.useState<number | null>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const doors = React.useRef<(HTMLButtonElement | null)[]>([])

  const groups = React.useMemo(() => data.map((g, i) => ({ ...g, color: g.color ?? colour(i), total: sum(g.items.map((t) => t.value)), items: [...g.items].sort((a, b) => b.value - a.value) })).sort((a, b) => b.total - a.total), [data])
  const all = sum(groups.map((g) => g.total))
  const spots = tile(groups.map((g) => g.total), { x: 0, y: 0, w: width, h: height })
  const boxOf = (i: number): Box => {
    if (open === null) return spots[i]
    if (open === i) return { x: 0, y: 0, w: width, h: height }
    // The others are pushed off the edge they are nearest to.
    const [me, it] = [spots[i], spots[open]]
    const kx = width / it.w
    const ky = height / it.h
    return { x: (me.x - it.x) * kx, y: (me.y - it.y) * ky, w: me.w * kx, h: me.h * ky }
  }
  const go = (to: number | null) => {
    const was = open
    setOpen(to)
    requestAnimationFrame(() => (to === null ? doors.current[was ?? 0] : back.current)?.focus({ preventScroll: true }))
  }
  const whole = open === null ? all : groups[open].total

  return (
    <div data-slot="treemap" role="group" aria-label={label} className={cn("flex min-w-0 flex-col", className)} onKeyDown={(e) => e.key === "Escape" && open !== null && go(null)} {...props}>
      <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
        {open === null ? <p className="text-lg font-medium">{label}</p> : (
          <button ref={back} type="button" onClick={() => go(null)} className="ui-rise -ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {groups[open].label}
          </button>
        )}
        <p className="text-lg font-semibold tabular-nums">{format(whole)}</p>
      </div>
      <div ref={root} className="relative min-h-[26rem] flex-1 overflow-hidden rounded-2xl">
        {width ? groups.map((g, i) => {
          const box = boxOf(i)
          const inner = tile(g.items.map((t) => t.value), { x: 0, y: 0, w: Math.max(0, box.w), h: Math.max(0, box.h) })
          return (
            <div
              key={g.label}
              inert={open !== null && open !== i}
              className="absolute left-0 top-0 transition-[transform,width,height,opacity] duration-[750ms] ease-agent motion-reduce:transition-none"
              style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h, opacity: seen ? 1 : 0, transitionDelay: open === null && !seen ? `${i * 90}ms` : "0ms" }}
            >
              {g.items.map((t, j) => {
                const b = inner[j]
                const type = Math.min(26, Math.max(13, b.w / 9))
                const roomy = b.h > type * 1.25 + 46 && b.w > Math.max(56, Math.max(t.label.length, format(t.value).length) * 7.6 + 24)
                return (
                  <div
                    key={t.label}
                    className="absolute left-0 top-0 p-[1.5px] transition-[transform,width,height] duration-[750ms] ease-agent motion-reduce:transition-none"
                    style={{ transform: `translate(${b.x}px, ${b.y}px)`, width: b.w, height: b.h }}
                  >
                    <div className="size-full overflow-hidden rounded-lg p-2.5 sm:p-3" style={{ background: g.color, color: ink(g.color) }}>
                      {/* A tile too small for its words says nothing. Its value is still in the list for screen readers. */}
                      <span className={cn("block transition-opacity duration-300", !roomy && "opacity-0")}>
                        <span className="block truncate font-semibold leading-tight" style={{ fontSize: type }}>{t.label}</span>
                        <span className="block truncate text-[13px] tabular-nums opacity-90 sm:text-[15px]">{format(t.value)}</span>
                      </span>
                    </div>
                  </div>
                )
              })}
              {open === null ? (
                <button ref={(el) => void (doors.current[i] = el)} type="button" onClick={() => go(i)} aria-label={`${g.label}, ${format(g.total)}: ${g.items.map((t) => `${t.label} ${format(t.value)}`).join(", ")}. Open it`} className="absolute inset-[1.5px] rounded-lg bg-white/0 outline-none transition-colors hover:bg-white/15 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white" />
              ) : null}
            </div>
          )
        }) : null}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[15px]">
        {groups.map((g, i) => (
          <li key={g.label} className={cn("flex items-center gap-2 transition-opacity", open !== null && open !== i && "opacity-40")}>
            <span aria-hidden="true" className="size-3 rounded-[4px]" style={{ background: g.color }} />
            {g.label}
            <span className="tabular-nums opacity-70">{Math.round((g.total / all) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
