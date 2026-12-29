"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { usePull } from "@/registry/mobile/hooks/use-pull"

export interface PullEyesProps {
  /** Finish the promise when the new content is in. */
  onRefresh: () => Promise<unknown>
  children: React.ReactNode
  /** Colour of the hands, as a background class. */
  skin?: string
  /** Space above the drawing, for a status bar. */
  inset?: number
  /** The page that gets pulled, as classes. */
  page?: string
  /** What is behind the page, as classes. */
  className?: string
}

/** Somebody lives behind the page. Pull it down and they peek over the edge, watch your thumb, and look around until the news is in. */
export function PullEyes({ onRefresh, children, skin = "bg-primary", inset = 0, page, className }: PullEyesProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const face = React.useRef<HTMLDivElement>(null)
  const hands = React.useRef<HTMLDivElement>(null)

  const { state, busy, refresh } = usePull(root, list, {
    onRefresh,
    paint: ({ y, part, x, phase, time }) => {
      if (!face.current || !hands.current) return
      const busy = phase === "busy"
      const up = Math.max(0, Math.min(1, (part - 0.12) * 1.5))
      face.current.style.transform = `translate(-50%, ${y - up * 60 + (busy ? Math.sin(time / 260) * 3 : 0)}px)`
      // Left, right, a blink on the way, and down at what came in.
      const look = busy ? Math.max(-1, Math.min(1, Math.sin(time / 420) * 2.4)) : phase === "done" ? 0 : (x - 0.5) * 2
      const wide = busy && time % 1500 < 130 ? 0.08 : 0.35 + up * 0.65
      for (const eye of face.current.children as Iterable<HTMLElement>) {
        const dot = eye.firstElementChild as HTMLElement
        eye.style.transform = `scaleY(${wide})`
        dot.style.transform = `translate(${look * 13}px, ${busy ? -4 : phase === "done" ? 13 : 6}px) scale(${phase === "ready" ? 1.3 : 1})`
      }
      const grip = Math.max(0, Math.min(1, (part - 0.45) * 2.6))
      hands.current.style.transform = `translate(-50%, ${Math.max(0, y) - 9}px)`
      for (const finger of hands.current.children as Iterable<HTMLElement>) finger.style.transform = `scaleY(${grip})`
    },
  })

  return (
    <div ref={root} data-slot="pull-eyes" aria-busy={busy} className={cn("relative isolate h-full select-none overflow-hidden bg-primary", className)}>
      <div ref={face} aria-hidden="true" style={{ transform: "translate(-50%, 0)", top: inset / 2 }} className="absolute left-1/2 flex gap-1.5">
        {[0, 1].map((i) => (
          <span key={i} className="grid size-[4.25rem] place-items-center overflow-hidden rounded-full bg-white shadow-[inset_0_-5px_8px_rgb(0_0_0/0.14)]">
            <span className="block size-8 rounded-full bg-neutral-950 transition-transform duration-100 ease-out motion-reduce:transition-none"><span className="ml-[17px] mt-1 block size-2.5 rounded-full bg-white" /></span>
          </span>
        ))}
      </div>
      <button type="button" onClick={refresh} className="sr-only z-20 rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:right-4 focus-visible:top-4 focus-visible:h-11 focus-visible:px-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Refresh</button>
      <div ref={list} className={cn("relative h-full overflow-y-auto bg-background [scrollbar-width:none]", page)}>{children}</div>
      <div ref={hands} aria-hidden="true" style={{ transform: "translate(-50%, 0)" }} className="pointer-events-none absolute left-1/2 top-0 flex w-[15.5rem]">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} style={{ height: i % 3 === 1 ? 30 : 26, transform: "scaleY(0)" }} className={cn("w-[1.15rem] origin-top rounded-full shadow-[0_3px_4px_rgb(0_0_0/0.2),inset_0_-3px_3px_rgb(0_0_0/0.12)]", i === 3 ? "ml-auto" : i > 0 && "ml-0.5", skin)} />
        ))}
      </div>
      <span role="status" className="sr-only">{state}</span>
    </div>
  )
}
