"use client"

import type * as React from "react"

import { cn } from "@/lib/utils"
import type { ReelItem, ReelOptions, useReel } from "@/registry/cards/hooks/use-reel"

export interface ReelProps extends Omit<ReelOptions, "items"> {
  label: string
  /** They go round for ever. Three to ten work best. */
  items: readonly ReelItem[]
  /** The wall behind it. */
  background?: string
  /** The colour of the words. */
  ink?: string
  className?: string
}

/** The words, the keys and the buttons of a 3D carousel. Before it is ready, and where WebGL is missing, it shows the picture itself. */
export function ReelFrame({ slot, label, items, reel: { at, go, host, state }, background, ink = "#fff", className }: Pick<ReelProps, "label" | "items" | "background" | "ink" | "className"> & { slot: string; reel: ReturnType<typeof useReel> }) {
  const now = items[at]
  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      data-slot={slot}
      data-state={state}
      onKeyDown={(e: React.KeyboardEvent) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
        if (!by) return
        e.preventDefault()
        go(by)
      }}
      className={cn("group/reel relative isolate h-[30rem] w-full overflow-hidden rounded-[2rem] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-[38rem]", className)}
      style={{ background, color: ink }}
    >
      <img src={now.src} alt="" loading="lazy" draggable={false} style={{ objectPosition: now.focus }} className="absolute inset-x-[12%] top-[12%] -z-10 h-[66%] w-[76%] rounded-3xl object-cover transition-opacity duration-500 group-data-[state=ready]/reel:opacity-0 motion-reduce:transition-none sm:inset-x-[24%] sm:w-[52%]" />
      <div ref={host} className="absolute inset-0 select-none opacity-0 transition-opacity duration-500 group-data-[state=ready]/reel:opacity-100 motion-reduce:transition-none" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-5 group-data-[state=failed]/reel:max-sm:pb-16 sm:p-7">
        <p aria-live="polite" className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">{now.title}<span className="sr-only">, {at + 1} of {items.length}</span></p>
        <p aria-hidden="true" className="text-lg font-medium tabular-nums group-data-[state=failed]/reel:hidden">{at + 1}/{items.length}</p>
      </div>
      {/* Arrow keys, a tap and a pull do the same. These are for screen readers, and for when there is nothing to pull. */}
      <div className={state === "failed" ? "absolute bottom-3 left-1 flex sm:bottom-6 sm:left-auto sm:right-6 sm:gap-1" : "sr-only"}>
        {([[-1, "Previous"], [1, "Next"]] as const).map(([by, name]) => <button key={name} type="button" tabIndex={state === "failed" ? 0 : -1} onClick={() => go(by)} className="min-h-11 rounded-full px-4 text-[1.1875rem] font-bold underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-current">{name}</button>)}
      </div>
    </section>
  )
}
