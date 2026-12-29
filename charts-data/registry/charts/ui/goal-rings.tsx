"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { colour } from "@/registry/charts/hooks/chart-math"
import { useSeen } from "@/registry/charts/hooks/use-size"
import { spring, useTween } from "@/registry/charts/hooks/use-tween"

export interface Goal {
  id: string
  label: string
  value: number
  goal: number
  color?: string
  format?: (value: number) => string
}
export interface GoalRingsProps extends React.ComponentProps<"div"> {
  label: string
  goals: Goal[]
}

const OUTER = 100
const plain = (n: number) => n.toLocaleString("en")

/** Tap a goal and its ring takes the room. Past the goal, the ring laps itself. */
export function GoalRings({ label, goals, className, ...props }: GoalRingsProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  const [picked, setPicked] = React.useState(0)
  const id = React.useId()
  const n = goals.length
  // The chosen ring is thick, the others make room for it.
  const thin = n > 1 ? 30 / (n - 1) : 0
  let edge = OUTER
  const goal = goals.flatMap((_, i) => {
    const thick = i === picked ? 25 : thin - 3
    const middle = edge - thick / 2
    edge -= thick + 3
    return [middle, thick]
  })
  const size = useTween(goal, { ms: 750, ease: spring })
  const done = useTween(seen ? goals.map((g) => g.value / g.goal) : goals.map(() => 0), { from: goals.map(() => 0), ms: 1300, stagger: 0.3 })
  const chosen = goals[picked]
  const share = Math.round((chosen.value / chosen.goal) * 100)

  return (
    <div ref={root} role="group" aria-label={label} data-slot="goal-rings" className={cn("@container w-full", className)} {...props}>
      <div className="grid items-center gap-x-10 gap-y-6 @lg:grid-cols-2">
      <div className="relative mx-auto aspect-square w-full max-w-80">
        <svg viewBox="-104 -104 208 208" aria-hidden="true" className="size-full -rotate-90 overflow-visible">
          {goals.map((g, i) => {
            const [r, w] = [size[i * 2], Math.max(1, size[i * 2 + 1])]
            const round = 2 * Math.PI * r
            const color = g.color ?? colour(i)
            const k = done[i]
            const tip = k * 2 * Math.PI
            return (
              <g key={g.id} fill="none" strokeWidth={w} stroke={color} className="cursor-pointer" onClick={() => setPicked(i)}>
                <circle r={r} className="opacity-18" />
                {k > 0.002 ? <circle r={r} strokeLinecap="round" strokeDasharray={`${Math.min(1, k) * round} ${round * 2}`} /> : null}
                {k > 1 ? (
                  <>
                    {/* The second lap, with a shadow just ahead of its tip. */}
                    <filter id={`${id}-${i}`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3" /></filter>
                    <circle cx={Math.cos(tip + 0.06) * r} cy={Math.sin(tip + 0.06) * r} r={w / 2 - 1} fill="#000" stroke="none" className="opacity-40" filter={`url(#${id}-${i})`} />
                    <circle r={r} strokeLinecap="round" strokeDasharray={`${Math.min(1, k - 1) * round} ${round * 2}`} />
                    <circle cx={Math.cos(tip) * r} cy={Math.sin(tip) * r} r={w / 2} fill={color} stroke="none" />
                  </>
                ) : null}
              </g>
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span key={chosen.id} className="ui-rise text-[2rem] font-semibold leading-none tracking-[-0.045em]">{share}%</span>
        </div>
      </div>
      <div role="radiogroup" aria-label={label}>
        {goals.map((g, i) => (
          <label key={g.id} className={cn("flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl px-4 transition-colors duration-300 has-focus-visible:ring-2 has-focus-visible:ring-ring", i === picked && "bg-current/8")}>
            <input type="radio" name={id} className="sr-only" checked={i === picked} onChange={() => setPicked(i)} />
            <span aria-hidden="true" className={cn("w-3 rounded-full transition-[height] duration-500 ease-spring motion-reduce:transition-none", i === picked ? "h-9" : "h-3")} style={{ background: g.color ?? colour(i) }} />
            <span className="min-w-0">
              <span className="block font-medium">{g.label}</span>
              <span className="block text-[15px] opacity-75">{(g.format ?? plain)(g.value)} of {(g.format ?? plain)(g.goal)}</span>
            </span>
          </label>
        ))}
      </div>
      </div>
    </div>
  )
}
