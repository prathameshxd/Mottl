"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { colour, sum } from "@/registry/charts/hooks/chart-math"
import { useSeen, useSize } from "@/registry/charts/hooks/use-size"

export interface FlowLink {
  from: string
  to: string
  value: number
}
export interface MoneyFlowProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  links: FlowLink[]
  /** A colour for a name. Others take the next chart colour. */
  colors?: Record<string, string>
  format?: (value: number) => string
}

const BAR = 6
const GAP = 14
/** Above the middle on narrow screens, where its name has no room beside it. */
const HEAD = 46

/** Follow an amount from where it came from to where it went. */
export function MoneyFlow({ label, links, colors = {}, format = (n) => n.toLocaleString("en"), className, ...props }: MoneyFlowProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(root)
  const seen = useSeen(root)
  const [over, setOver] = React.useState<string | null>(null)
  const id = React.useId()

  const narrow = width < 560
  const { nodes, ribbons } = React.useMemo(() => {
    const names = [...new Set(links.flatMap((l) => [l.from, l.to]))]
    const depth: Record<string, number> = Object.fromEntries(names.map((n) => [n, 0]))
    // Each name sits one column after the last thing that feeds it.
    for (let i = 0; i < names.length; i++) for (const l of links) depth[l.to] = Math.min(names.length, Math.max(depth[l.to], depth[l.from] + 1))
    const deepest = Math.max(...Object.values(depth))
    const list = names.map((name, i) => {
      const into = links.filter((l) => l.to === name)
      const out = links.filter((l) => l.from === name)
      return { name, col: out.length ? depth[name] : deepest, value: Math.max(sum(into.map((l) => l.value)), sum(out.map((l) => l.value))), color: colors[name] ?? colour(i), y: 0, h: 0, x: 0 }
    })
    const head = narrow && deepest > 1 ? HEAD : 0
    const room = height - head
    const columns = Array.from({ length: deepest + 1 }, (_, c) => list.filter((n) => n.col === c))
    const scale = Math.min(...columns.map((c) => (room - GAP * (c.length - 1) - 4) / sum(c.map((n) => n.value))))
    columns.forEach((col, c) => {
      const used = sum(col.map((n) => n.value * scale))
      // Spread the names over the full height, so small ones keep room for their label.
      const gap = col.length > 1 ? (room - 4 - used) / (col.length - 1) : 0
      let y = head + (col.length > 1 ? 2 : (room - used) / 2)
      for (const n of col) {
        n.h = Math.max(3, n.value * scale)
        n.y = y
        n.x = (c / deepest) * (width - BAR)
        y += n.h + gap
      }
    })
    const by = Object.fromEntries(list.map((n) => [n.name, n]))
    const [sent, got] = [{} as Record<string, number>, {} as Record<string, number>]
    const ribbons = links.map((l) => {
      const [a, b] = [by[l.from], by[l.to]]
      const h = l.value * scale
      const y0 = a.y + (sent[l.from] ?? 0) + h / 2
      const y1 = b.y + (got[l.to] ?? 0) + h / 2
      sent[l.from] = (sent[l.from] ?? 0) + h
      got[l.to] = (got[l.to] ?? 0) + h
      // Whatever flows out of the middle takes the colour of where it is going.
      return { ...l, h, y0, y1, x0: a.x + BAR, x1: b.x, color: a.col ? b.color : a.color, first: a.col === 0, last: b.col === deepest }
    })
    return { nodes: list, ribbons }
  }, [links, colors, width, height, narrow])

  // Everything up and down the stream from the chosen name.
  const lit = React.useMemo(() => {
    if (!over) return null
    const names = new Set([over])
    for (const way of ["down", "up"] as const) {
      const edge = [over]
      while (edge.length) {
        const name = edge.pop()!
        for (const l of links) {
          const next = way === "down" ? (l.from === name ? l.to : null) : l.to === name ? l.from : null
          if (next && !names.has(next)) {
            names.add(next)
            edge.push(next)
          }
        }
      }
    }
    return names
  }, [over, links])
  const deepest = Math.max(...nodes.map((n) => n.col))
  const isLit = (r: FlowLink) => !lit || (lit.has(r.from) && lit.has(r.to))

  return (
    <div ref={root} role="group" aria-label={label} data-slot="money-flow" className={cn("relative h-[30rem] min-w-0 select-none", className)} onKeyDown={(e) => e.key === "Escape" && setOver(null)} {...props}>
      {width ? (
        <>
          <svg width={width} height={height} aria-hidden="true" className="absolute inset-0">
            <clipPath id={`${id}-in`}><rect width={width} height={height} className="origin-left transition-transform duration-[1600ms] ease-agent motion-reduce:transition-none" style={{ transform: `scaleX(${seen ? 1 : 0})` }} /></clipPath>
            <g clipPath={`url(#${id}-in)`}>
              {ribbons.map((r, i) => {
                const half = (r.x1 - r.x0) / 2
                const line = (dy: number) => `M${r.x0},${r.y0 + dy}C${r.x0 + half},${r.y0 + dy} ${r.x1 - half},${r.y1 + dy} ${r.x1},${r.y1 + dy}`
                const lanes = Math.max(1, Math.floor(r.h / 12))
                const on = isLit(r)
                const words = (name: string) => Math.min(0.75, (name.length * (narrow ? 7 : 8.5) + 28) / (r.x1 - r.x0))
                const start = r.first || !narrow ? words(r.from) : 0
                const last = r.last ? words(r.to) : 0
                return (
                  <g key={`${r.from}-${r.to}`} fill="none" className="transition-opacity duration-300" style={{ opacity: on ? 1 : 0.18 }}>
                    {/* No dots behind the words at either end. */}
                    <linearGradient id={`${id}-${i}`} gradientUnits="userSpaceOnUse" x1={r.x0} x2={r.x1}>
                      <stop offset={start * 0.75} stopColor={r.color} stopOpacity={start ? 0 : 1} />
                      <stop offset={start} stopColor={r.color} />
                      <stop offset={Math.max(start, 1 - last)} stopColor={r.color} />
                      <stop offset={Math.max(start, 1 - last * 0.75)} stopColor={r.color} stopOpacity={r.last ? 0 : 1} />
                    </linearGradient>
                    <path d={line(0)} stroke={r.color} strokeWidth={Math.max(1, r.h - 1)} className={cn("transition-opacity duration-300", lit && on ? "opacity-45" : "opacity-25")} />
                    {/* The dots are the money moving. */}
                    {Array.from({ length: lanes }, (_, lane) => (
                      <path key={lane} d={line(((lane + 0.5) / lanes - 0.5) * r.h)} stroke={`url(#${id}-${i})`} strokeWidth={Math.min(4, r.h * 0.6)} strokeLinecap="round" strokeDasharray="0 22" className="[animation:ui-flow_1.5s_linear_infinite] motion-reduce:[animation:none]" style={{ animationDelay: `${-((lane * 0.37 + i * 0.21) % 1.5)}s`, animationPlayState: seen ? "running" : "paused" }} />
                    ))}
                  </g>
                )
              })}
            </g>
            {nodes.map((n) => <rect key={n.name} x={n.x} y={n.y} width={BAR} height={n.h} rx={3} fill={n.color} className="transition-opacity duration-300" style={{ opacity: !lit || lit.has(n.name) ? 1 : 0.25 }} />)}
          </svg>
          {nodes.map((n) => {
            const above = narrow && n.col > 0 && n.col < deepest
            return (
            <button
              key={n.name}
              type="button"
              aria-pressed={over === n.name}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOver(n.name)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setOver(null)}
              onClick={() => setOver(over === n.name ? null : n.name)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOver(n.name)}
              onBlur={() => setOver(null)}
              className={cn("absolute flex min-h-11 flex-col justify-center rounded-lg px-1.5 text-[13px] leading-tight outline-none transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-ring sm:text-[15px]", above ? "items-center whitespace-nowrap" : n.col === deepest ? "items-end text-right" : "items-start text-left", lit && !lit.has(n.name) && "opacity-35")}
              style={above ? { top: n.y - 24, left: n.x + BAR / 2, transform: "translate(-50%, -50%)" } : { top: Math.min(height - 22, Math.max(22, n.y + n.h / 2)), transform: "translateY(-50%)", ...(n.col === deepest ? { right: width - n.x + 4 } : { left: n.x + BAR + 4 }) }}
            >
              <span className="font-semibold">{n.name}</span>
              <span className="tabular-nums opacity-80">{format(n.value)}</span>
            </button>
            )
          })}
        </>
      ) : null}
    </div>
  )
}
