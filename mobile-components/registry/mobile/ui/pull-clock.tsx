"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { usePull } from "@/registry/mobile/hooks/use-pull"

export interface PullClockProps {
  /** Finish the promise when the new content is in. */
  onRefresh: () => Promise<unknown>
  children: React.ReactNode
  /** Colour of the second hand, as a stroke class. */
  hand?: string
  /** Space above the drawing, for a status bar. */
  inset?: number
  /** The page that gets pulled, as classes. */
  page?: string
  /** What is behind the page, as classes. */
  className?: string
}

const HOLD = 118
const two = (n: number) => String(Math.floor(n)).padStart(2, "0")

/** Pulling winds a clock back. Let go and it races forward to this minute. */
export function PullClock({ onRefresh, children, hand = "stroke-destructive", inset = 0, page, className }: PullClockProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const face = React.useRef<HTMLDivElement>(null)
  const [hour, minute, second] = [React.useRef<SVGLineElement>(null), React.useRef<SVGLineElement>(null), React.useRef<SVGLineElement>(null)]
  const [left, right] = [React.useRef<HTMLSpanElement>(null), React.useRef<HTMLSpanElement>(null)]

  const { state, busy, refresh } = usePull(root, list, {
    onRefresh,
    ready: HOLD,
    hold: HOLD,
    paint: ({ y, part, phase, time }) => {
      if (!face.current) return
      const today = new Date()
      // Up to a few hours back, then faster and faster to now.
      const back = phase === "done" ? 0 : phase === "busy" ? 300 * Math.max(0, 1 - (time / 1700) ** 2) : Math.max(0, y / HOLD) * 300
      const at = (today.getHours() * 60 + today.getMinutes() - back + 1440) % 1440
      hour.current!.style.transform = `rotate(${at / 2}deg)`
      minute.current!.style.transform = `rotate(${at * 6}deg)`
      second.current!.style.transform = `rotate(${phase === "busy" ? time * 0.9 : -y * 5}deg)`
      left.current!.textContent = two(at / 60)
      right.current!.textContent = two(at % 60)
      face.current.style.transform = `translateY(${(y - HOLD) / 2}px) scale(${0.7 + part * 0.3})`
      face.current.style.opacity = String(Math.min(1, part * 2))
    },
  })

  return (
    <div ref={root} data-slot="pull-clock" aria-busy={busy} className={cn("relative isolate h-full select-none overflow-hidden bg-muted", className)}>
      <div ref={face} aria-hidden="true" style={{ top: inset, height: HOLD - inset, opacity: 0 }} className="absolute inset-x-0 flex items-center justify-center gap-4 text-[3.4rem] font-semibold tabular-nums leading-none tracking-[-0.05em]">
        <span ref={left} className="w-[4.2rem] text-right" />
        <svg viewBox="-50 -50 100 100" strokeLinecap="round" className="size-[5.4rem] shrink-0">
          <circle r="47" className="fill-white" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} y1="-41" y2={i % 3 ? -38 : -34} strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30})`} className="stroke-neutral-950" />)}
          <line ref={hour} y1="5" y2="-20" strokeWidth="6" className="stroke-neutral-950" />
          <line ref={minute} y1="6" y2="-31" strokeWidth="4" className="stroke-neutral-950" />
          <line ref={second} y1="10" y2="-34" strokeWidth="2" className={hand} />
          <circle r="4" className="fill-neutral-950" />
        </svg>
        <span ref={right} className="w-[4.2rem]" />
      </div>
      <button type="button" onClick={refresh} className="sr-only z-20 rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:right-4 focus-visible:top-4 focus-visible:h-11 focus-visible:px-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Refresh</button>
      <div ref={list} className={cn("relative h-full overflow-y-auto bg-background [scrollbar-width:none]", page)}>{children}</div>
      <span role="status" className="sr-only">{state}</span>
    </div>
  )
}
