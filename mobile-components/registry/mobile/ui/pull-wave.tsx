"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { usePull } from "@/registry/mobile/hooks/use-pull"

export interface PullWaveProps {
  /** Finish the promise when the new content is in. */
  onRefresh: () => Promise<unknown>
  children: React.ReactNode
  /** Colour of each layer, from the back to the front, as text classes. */
  layers?: string[]
  /** Space above the drawing, for a status bar. */
  inset?: number
  /** The page that gets pulled, as classes. */
  page?: string
  /** What is behind the page, as classes. */
  className?: string
}

const STEPS = 28

/** The top of the page is soft. It bends under your thumb in layers, wobbles when you let go, and rolls until the news is in. */
export function PullWave({ onRefresh, children, layers = ["text-primary/30", "text-primary/60", "text-primary"], inset = 0, page, className }: PullWaveProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const sheet = React.useRef<SVGSVGElement>(null)
  const wide = React.useRef(400)
  React.useEffect(() => {
    const size = new ResizeObserver(([e]) => void (wide.current = e.contentRect.width))
    size.observe(root.current!)
    return () => size.disconnect()
  }, [])

  const { state, busy, refresh } = usePull(root, list, {
    onRefresh,
    damping: 11,
    paint: ({ y, x, phase, time }) => {
      if (!sheet.current) return
      const w = wide.current
      const rolling = phase === "busy" ? Math.min(1, time / 400) : 0
      const layer = sheet.current.children
      for (let i = 0; i < layer.length; i++) {
        const reach = 1 - (i * 0.55) / Math.max(1, layer.length - 1)
        let d = "M0 -400"
        for (let s = 0; s <= STEPS; s++) {
          const at = s / STEPS
          // Deepest under the thumb.
          const bend = 0.4 + 0.6 * Math.exp(-((at - x) ** 2) / 0.07)
          const roll = rolling * Math.min(1, y / 60) * Math.sin(at * 7 + time / 230 + i * 1.5) * 13
          d += `L${(at * w).toFixed(1)} ${Math.max(-60, y * (bend + (0.76 - bend) * rolling) * reach + roll).toFixed(1)}`
        }
        layer[i].setAttribute("d", `${d}L${w} -400Z`)
      }
    },
  })

  return (
    <div ref={root} data-slot="pull-wave" aria-busy={busy} className={cn("relative isolate h-full select-none overflow-hidden bg-background", className)}>
      <button type="button" onClick={refresh} className="sr-only z-20 rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:right-4 focus-visible:top-4 focus-visible:h-11 focus-visible:px-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Refresh</button>
      <div ref={list} className={cn("relative h-full overflow-y-auto bg-background [scrollbar-width:none]", page)}>{children}</div>
      <svg ref={sheet} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px w-full overflow-visible">
        {layers.map((colour) => <path key={colour} fill="currentColor" className={colour} />)}
      </svg>
      <span role="status" className="sr-only">{state}</span>
    </div>
  )
}
