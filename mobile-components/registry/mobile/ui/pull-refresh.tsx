"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface PullRefreshProps {
  /** Finish the promise when the new content is in. */
  onRefresh: () => Promise<unknown>
  children: React.ReactNode
  /** Colour of the dots, as a text class. */
  dots?: string
  /** Space above the dots, for a status bar or a fixed header. */
  inset?: number
  className?: string
}

const DOTS = 9
const READY = 92
const HOLD = 76

/** Pull to refresh on a string of dots. It sags under your thumb, snaps tight, then ripples until the news is in. */
export function PullRefresh({ onRefresh, children, dots = "text-foreground", inset = 0, className }: PullRefreshProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const line = React.useRef<HTMLDivElement>(null)
  const armed = React.useRef(false)
  const [state, setState] = React.useState<"" | "Refreshing" | "Up to date">("")
  const busy = state === "Refreshing"

  const pull = useSpring((y) => {
    if (!list.current || !line.current) return
    list.current.style.transform = y ? `translateY(${y}px)` : ""
    const part = Math.max(0, Math.min(1, y / READY))
    ;[...line.current.children].forEach((dot, i) => {
      const away = Math.abs(i - (DOTS - 1) / 2) / ((DOTS - 1) / 2)
      // The middle hangs lowest, and the dots arrive from the middle out.
      const sag = Math.max(-10, y - 26) * 0.42 * (1 - away * away)
      const size = Math.max(0, Math.min(1, part * 2.1 - away))
      ;(dot as HTMLElement).style.transform = `translateY(${10 + sag}px) scale(${size})`
    })
  }, { stiffness: 260, damping: 17 })

  function arm(on: boolean) {
    if (armed.current === on) return
    armed.current = on
    line.current?.toggleAttribute("data-ready", on)
    if (on) tick(12)
  }

  async function refresh() {
    if (busy) return
    setState("Refreshing")
    pull.to(HOLD)
    try {
      await onRefresh()
    } finally {
      setState("Up to date")
      arm(false)
      pull.to(0)
    }
  }

  useDrag(root, {
    axis: "y",
    claim: ({ dy }) => !busy && dy > 0 && list.current!.scrollTop <= 0,
    move: ({ dy }) => {
      pull.set(170 * (1 - Math.exp(-Math.max(0, dy) / 190)))
      arm(pull.value > READY)
    },
    end: () => {
      if (armed.current) refresh()
      else pull.to(0)
    },
  })

  return (
    <div ref={root} data-slot="pull-refresh" aria-busy={busy} className={cn("relative h-full select-none overflow-hidden", className)}>
      <div ref={line} aria-hidden="true" style={{ top: inset }} className={cn("group/dots absolute inset-x-0 flex justify-center gap-[7px]", dots)}>
        {Array.from({ length: DOTS }, (_, i) => (
          <span key={i} className="block">
            <span
              style={busy ? { animationDelay: `${i * 70}ms` } : undefined}
              className={cn(
                "block size-2 rounded-full bg-current opacity-35 transition-[opacity,scale] duration-300 ease-bounce group-data-ready/dots:scale-125 group-data-ready/dots:opacity-100 motion-reduce:transition-none",
                busy && "animate-[ui-hop_900ms_ease-in-out_infinite] motion-reduce:animate-pulse",
              )}
            />
          </span>
        ))}
      </div>
      <button type="button" onClick={refresh} className="sr-only z-20 rounded-full bg-primary font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:right-4 focus-visible:top-4 focus-visible:h-11 focus-visible:px-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Refresh</button>
      <div ref={list} className="relative h-full overflow-y-auto [scrollbar-width:none]">{children}</div>
      <span role="status" className="sr-only">{state}</span>
    </div>
  )
}
