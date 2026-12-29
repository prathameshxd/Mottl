"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { usePull } from "@/registry/mobile/hooks/use-pull"

export interface PullDropProps {
  /** Finish the promise when the new content is in. */
  onRefresh: () => Promise<unknown>
  children: React.ReactNode
  /** Colour of the liquid, as a text class. */
  liquid?: string
  /** Space above the drawing, for a status bar. */
  inset?: number
  /** The page that gets pulled, as classes. */
  page?: string
  /** What is behind the page, as classes. */
  className?: string
}

const R = 17
const MID = 120

/** Pull and a drop hangs off the top edge, stretches and lets go. It hops on the page until the news is in, then jumps back up. */
export function PullDrop({ onRefresh, children, liquid = "text-primary", inset = 0, page, className }: PullDropProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const neck = React.useRef<SVGPathElement>(null)
  const bead = React.useRef<SVGGElement>(null)

  const { state, busy, refresh } = usePull(root, list, {
    onRefresh,
    paint: ({ y, part, phase, time }) => {
      if (!neck.current || !bead.current) return
      const loose = phase !== "rest"
      const busy = phase === "busy"
      // The page is the floor it hops on.
      const floor = y - inset - R
      const hop = busy ? Math.abs(Math.sin(time / 190)) : 0
      const land = busy ? Math.max(0, 1 - hop * 5) : 0
      const at = phase === "done" ? -inset - R * 2 : busy ? floor - hop * Math.max(0, floor - R) * 0.75 : phase === "ready" ? floor * 0.62 : y * 0.6 - R * 0.6 - inset * (1 - part)
      const grow = Math.min(1, part * 1.5)
      bead.current.style.transform = `translate(${MID}px, ${at}px) scale(${grow * (1 + land * 0.2)}, ${grow * (1 + (loose ? -land * 0.24 : part * 0.14))})`
      // The neck gets thinner until it can't hold on.
      const top = -inset
      const r = R * grow
      const thin = r * (1 - part * 0.92)
      const wide = 34 + 40 * part
      const down = at - top
      neck.current.setAttribute("d", loose || y <= 0 ? "" : `M${MID - wide} ${top}C${MID - thin - 8} ${top} ${MID - thin} ${top + down * 0.3} ${MID - thin} ${top + down * 0.5}Q${MID - thin} ${at - r * 0.75} ${MID - r * 0.96} ${at}H${MID + r * 0.96}Q${MID + thin} ${at - r * 0.75} ${MID + thin} ${top + down * 0.5}C${MID + thin} ${top + down * 0.3} ${MID + thin + 8} ${top} ${MID + wide} ${top}Z`)
    },
  })

  return (
    <div ref={root} data-slot="pull-drop" aria-busy={busy} className={cn("relative isolate h-full select-none overflow-hidden bg-muted", className)}>
      <svg aria-hidden="true" viewBox="0 0 240 10" style={{ top: inset }} className={cn("absolute left-1/2 h-2.5 w-60 -translate-x-1/2 overflow-visible", liquid)}>
        <path ref={neck} fill="currentColor" />
        <g ref={bead} style={{ transform: "scale(0)" }} className={cn(state === "Up to date" && "transition-transform duration-300 ease-in motion-reduce:transition-none")}>
          <circle r={R} fill="currentColor" />
          <path d="M-9 -4a10 10 0 0 1 6-6" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      </svg>
      <button type="button" onClick={refresh} className="sr-only z-20 rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:right-4 focus-visible:top-4 focus-visible:h-11 focus-visible:px-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Refresh</button>
      <div ref={list} className={cn("relative h-full overflow-y-auto bg-background [scrollbar-width:none]", page)}>{children}</div>
      <span role="status" className="sr-only">{state}</span>
    </div>
  )
}
