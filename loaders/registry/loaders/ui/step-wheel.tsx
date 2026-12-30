"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Spring, useFrames } from "@/registry/loaders/hooks/use-frames"

export interface StepWheelProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What has to happen, in order. */
  steps: string[]
  /** The one that is happening now, from 0. */
  step: number
  /** True once all of it is done. The wheel then turns on to `doneText`. */
  done?: boolean
  doneText?: string
  label?: string
}

/** Degrees between two steps on the wheel. */
const apart = 27

/** Steps on a heavy wheel. Each one that is done rolls up and away with a tick, and the wheel strains against the next. */
export function StepWheel({ steps, step, done = false, doneText = "All done", label = "Progress", className, style, ...props }: StepWheelProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef<(HTMLDivElement | null)[]>([])
  const all = [...steps, doneText]
  const at = done ? steps.length : Math.min(steps.length - 1, Math.max(0, step))
  const wheel = React.useRef<Spring>(undefined)
  wheel.current ??= new Spring(at, 105, 12.5)
  useFrames(root, (t, dt, calm) => {
    const spring = wheel.current!
    // It leans into the next step, slips back, and leans again.
    const push = done || calm ? 0 : 0.13 * Math.max(0, Math.sin(t * 2.3)) ** 3
    const place = calm ? spring.set(at) : spring.to(at + push, dt)
    rows.current.slice(0, all.length).forEach((el, i) => {
      if (!el) return
      const turn = (i - place) * apart
      const near = Math.max(0, 1 - Math.abs(i - place))
      el.style.transform = `translateY(-50%) rotateX(${-turn}deg) translateZ(var(--deep))`
      el.style.opacity = String(Math.abs(turn) > 84 ? 0 : 0.16 + 0.84 * near ** 1.4 + 0.2 * Math.max(0, 1 - Math.abs(turn) / 60) * (1 - near))
      el.style.setProperty("--near", String(near))
    })
    return done && spring.at(at)
  })
  return (
    <div
      ref={root}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={steps.length}
      aria-valuenow={at}
      aria-valuetext={all[at]}
      data-slot="step-wheel"
      className={cn("relative h-[8.4em] w-full overflow-hidden text-2xl font-semibold tracking-[-0.02em] [mask-image:linear-gradient(transparent,#000_30%_70%,transparent)] [perspective:22em]", className)}
      style={{ "--deep": "4.1em", ...style } as React.CSSProperties}
      {...props}
    >
      <div aria-hidden="true" className="absolute inset-0 [transform:translateZ(-4.1em)] [transform-style:preserve-3d]">
        {all.map((text, i) => {
          const past = i < at || (done && i === at)
          return (
            <div key={i} ref={(el) => void (rows.current[i] = el)} className="absolute inset-x-0 top-1/2 flex items-center gap-[0.5em] [backface-visibility:hidden]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-[1em] shrink-0">
                <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" className={cn("origin-center transition-[scale] duration-300 motion-reduce:transition-none", past ? "scale-0" : "scale-100")} />
                <path d="M4.5 12.8 9.7 18 19.5 6.6" pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-500 ease-agent motion-reduce:transition-none" style={{ strokeDashoffset: past ? 0 : 1, opacity: past ? 1 : 0 }} />
              </svg>
              <span className="truncate">{text}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
