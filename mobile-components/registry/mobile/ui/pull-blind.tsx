"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { usePull } from "@/registry/mobile/hooks/use-pull"

export interface PullBlindProps {
  /** Finish the promise when the new content is in. */
  onRefresh: () => Promise<unknown>
  children: React.ReactNode
  /** Colour of the slats, as a background class. */
  slats?: string
  /** Space above the drawing, for a status bar. */
  inset?: number
  /** The page that gets pulled, as classes. */
  page?: string
  /** What is behind the page, as classes. */
  className?: string
}

const SLATS = 9
const TALL = 22

/** Pull the page and a blind opens onto the sky. The slats ripple while it waits, and the sun comes up. */
export function PullBlind({ onRefresh, children, slats = "bg-card", inset = 0, page, className }: PullBlindProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const blind = React.useRef<HTMLDivElement>(null)
  const sun = React.useRef<HTMLSpanElement>(null)

  const { state, busy, refresh } = usePull(root, list, {
    onRefresh,
    ready: 124,
    hold: 124,
    paint: ({ y, part, phase, time }) => {
      if (!blind.current || !sun.current) return
      const busy = phase === "busy"
      const slat = blind.current.children as HTMLCollectionOf<HTMLElement>
      for (let i = 0; i < slat.length; i++) {
        // The lowest slats turn first.
        const open = Math.max(0, Math.min(1, part * 1.7 - (SLATS - i) * 0.06))
        const turn = phase === "done" ? 82 : open * 66 + (busy ? Math.sin(time / 170 - i * 0.7) * 15 : 0)
        slat[i].style.transform = `rotateX(${turn}deg)`
      }
      const rise = phase === "done" ? 1 : busy ? 0.45 + Math.min(0.5, time / 4000) : part * 0.45
      sun.current.style.transform = `translate(-50%, ${Math.max(20, y) + 30 - rise * 124}px)`
    },
  })

  return (
    <div ref={root} data-slot="pull-blind" aria-busy={busy} className={cn("relative isolate h-full select-none overflow-hidden bg-[linear-gradient(#3f9fe8,#bfe6fa_150px)]", className)}>
      <span ref={sun} aria-hidden="true" className="absolute left-1/2 top-0 size-20 rounded-full bg-[#ffe14d] shadow-[0_0_0_14px_rgb(255_240_160/0.35),0_0_50px_22px_rgb(255_235_140/0.55)]" />
      <div ref={blind} aria-hidden="true" style={{ top: inset }} className="absolute inset-x-0 [perspective:700px]">
        {Array.from({ length: SLATS }, (_, i) => (
          <span key={i} style={{ height: TALL }} className={cn("block rounded-[3px] shadow-[0_2px_3px_rgb(0_0_0/0.22),inset_0_2px_1px_rgb(255_255_255/0.7),inset_0_-3px_4px_rgb(0_0_0/0.1)]", slats)} />
        ))}
      </div>
      {["18%", "82%"].map((left) => <span key={left} aria-hidden="true" style={{ left }} className="absolute inset-y-0 w-0.5 bg-black/20" />)}
      <button type="button" onClick={refresh} className="sr-only z-20 rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:right-4 focus-visible:top-4 focus-visible:h-11 focus-visible:px-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Refresh</button>
      <div ref={list} className={cn("relative h-full overflow-y-auto bg-background [scrollbar-width:none]", page)}>{children}</div>
      <span role="status" className="sr-only">{state}</span>
    </div>
  )
}
