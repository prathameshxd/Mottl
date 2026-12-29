"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface StatPoint {
  /** Such as "3 March". */
  label: string
  value: number
}

export interface StatCardProps {
  title: string
  points: StatPoint[]
  format?: (value: number) => string
  className?: string
}

const plain = (n: number) => Math.round(n).toLocaleString("en-US")

/** One number and how it got there. Run a finger along the line and the number goes back in time. */
export function StatCard({ title, points, format = plain, className }: StatCardProps) {
  const chart = React.useRef<HTMLDivElement>(null)
  const ball = React.useRef<HTMLSpanElement>(null)
  const line = React.useRef<HTMLSpanElement>(null)
  const seen = React.useRef<SVGRectElement>(null)
  const big = React.useRef<HTMLSpanElement>(null)
  const last = points.length - 1
  const [at, setAt] = React.useState(last)
  const clip = React.useId()
  const low = Math.min(...points.map((p) => p.value))
  const high = Math.max(...points.map((p) => p.value))
  const y = (v: number) => 92 - ((v - low) / (high - low || 1)) * 80
  const place = points.map((p, i) => [(i / last) * 100, y(p.value)] as const)
  // Smooth between points, without ever going past one.
  const path = place.map(([px, py], i) => (i ? `C${(place[i - 1][0] + px) / 2} ${place[i - 1][1]} ${(place[i - 1][0] + px) / 2} ${py} ${px} ${py}` : `M${px} ${py}`)).join("")
  const heightAt = (x: number) => {
    const i = Math.min(last - 1, Math.max(0, Math.floor(x * last)))
    const goal = x * last - i
    // The same curve as the line, so the ball stays on it.
    let t = goal
    for (let k = 0; k < 6; k++) t -= (1.5 * t * (1 - t) + t ** 3 - goal) / (1.5 - 3 * t + 3 * t * t || 1)
    const s = t * t * (3 - 2 * t)
    return points[i].value + (points[i + 1].value - points[i].value) * s
  }
  const spring = useSpring(
    (raw) => {
      const x = Math.min(100, Math.max(0, raw / 10))
      const value = heightAt(x / 100)
      if (ball.current) {
        ball.current.style.left = `${x}%`
        ball.current.style.top = `${y(value)}%`
      }
      if (line.current) line.current.style.left = `${x}%`
      seen.current?.setAttribute("width", String(x))
      if (big.current) big.current.textContent = format(value)
    },
    { start: 1000, stiffness: 320, damping: 32 },
  )
  const go = (i: number) => {
    const next = Math.min(last, Math.max(0, i))
    setAt(next)
    spring.to((next / last) * 1000)
  }
  const find = (x: number) => {
    const box = chart.current!.getBoundingClientRect()
    go(Math.round(((x - box.left) / box.width) * last))
  }
  useDrag(chart, { axis: "x", move: (d) => find(d.x), end: (d) => d.touch && go(last) })
  const change = Math.round((points[at].value / points[0].value - 1) * 100)

  return (
    <article data-slot="stat-card" className={cn("flex w-full flex-col overflow-hidden rounded-[1.75rem] bg-[#2743c9] text-white [container-type:inline-size]", className)}>
      <div className="p-6 pb-0">
        <div className="flex justify-between gap-4"><h3 className="text-lg font-medium">{title}</h3><p className="text-white/85">{points[at].label}</p></div>
        <p className="mt-3 text-[17cqw] font-semibold leading-[0.95] tracking-[-0.06em] tabular-nums"><span ref={big} /></p>
        <p className="mt-2 text-white/85">{at === 0 ? "Where it started" : `${change < 0 ? "Down" : "Up"} ${Math.abs(change)}% since ${points[0].label}`}</p>
      </div>
      <div
        ref={chart}
        role="slider"
        tabIndex={0}
        aria-label={`${title}, by day`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={at}
        aria-valuetext={`${points[at].label}, ${format(points[at].value)}`}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
          if (!by) return
          e.preventDefault()
          go(at + by)
        }}
        onPointerMove={(e) => e.pointerType === "mouse" && find(e.clientX)}
        onPointerLeave={(e) => e.pointerType === "mouse" && go(last)}
        onClick={(e) => find(e.clientX)}
        className="group relative mx-6 mt-5 h-44 cursor-crosshair touch-pan-y select-none outline-none"
      >
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <clipPath id={clip}><rect ref={seen} y="-10" height="130" /></clipPath>
          <path d={path} fill="none" stroke="#fff" strokeOpacity="0.32" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          <g clipPath={`url(#${clip})`}>
            <path d={`${path}V120H0Z`} fill="#fff" fillOpacity="0.12" />
            <path d={path} fill="none" stroke="#fff" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </g>
        </svg>
        <span ref={line} aria-hidden="true" className="absolute inset-y-0 w-px bg-white/40" />
        <span ref={ball} aria-hidden="true" className="absolute size-6 -translate-1/2 rounded-full bg-[#ffd84a] shadow-[0_0_0_5px_#2743c9] transition-[scale] duration-300 ease-bounce group-hover:scale-125 group-focus-visible:ring-4 group-focus-visible:ring-white" />
      </div>
    </article>
  )
}
