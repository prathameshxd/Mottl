"use client"

import * as React from "react"
import { Check, Undo2, X } from "lucide-react"

import { cn } from "@/lib/utils"

export type SwipeSide = "left" | "right"

export interface SwipeDeckItem {
  id: string
  /** Read out when the card reaches the top. */
  label: string
  content: React.ReactNode
}

export interface SwipeDeckProps {
  items: SwipeDeckItem[]
  leftLabel?: string
  rightLabel?: string
  onDecide?: (id: string, side: SwipeSide) => void
  onUndo?: (id: string, side: SwipeSide) => void
  /** Shown when every card is gone. */
  empty?: React.ReactNode
  className?: string
}

/** Throw a card either way, or use the buttons. The last one can always come back. */
export function SwipeDeck({ items, leftLabel = "Skip", rightLabel = "Keep", onDecide, onUndo, empty, className }: SwipeDeckProps) {
  const [sides, setSides] = React.useState<SwipeSide[]>([])
  const [pull, setPull] = React.useState<{ x: number; y: number } | null>(null)
  const from = React.useRef<{ x: number; y: number; time: number } | null>(null)
  const at = sides.length
  const top = items[at]

  function decide(side: SwipeSide) {
    from.current = null
    setPull(null)
    if (!top) return
    setSides([...sides, side])
    onDecide?.(top.id, side)
  }
  function undo() {
    if (!at) return
    setSides(sides.slice(0, -1))
    onUndo?.(items[at - 1].id, sides[at - 1])
  }
  function drop(e: React.PointerEvent) {
    const start = from.current
    if (!start) return
    const x = e.clientX - start.x
    const quick = Math.abs(x) / Math.max(1, e.timeStamp - start.time) > 0.5 && Math.abs(x) > 24
    if (Math.abs(x) > 96 || quick) return decide(x > 0 ? "right" : "left")
    from.current = null
    setPull(null)
  }

  const round =
    "grid size-14 place-items-center rounded-full outline-none transition-[scale,opacity] duration-500 ease-bounce hover:scale-110 active:scale-[0.86] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-30 motion-reduce:transition-none [&_svg]:size-6"

  return (
    <div data-slot="swipe-deck" className={cn("flex w-full flex-col items-center gap-7", className)}>
      <div className="relative aspect-[4/5] w-full">
        <div className={cn("absolute inset-0 grid place-items-center text-center transition-opacity duration-300", top && "opacity-0")}>{top ? null : empty}</div>
        {items.map((item, i) => {
          // The thrown cards stay a moment, so they can leave and come back.
          if (i < at - 2 || i > at + 3) return null
          const depth = i - at
          const gone = depth < 0
          const held = depth === 0 && pull
          const transform = gone
            ? `translate(${sides[i] === "left" ? -130 : 130}%, 8%) rotate(${sides[i] === "left" ? -24 : 24}deg)`
            : held
              ? `translate(${pull.x}px, ${pull.y * 0.4}px) rotate(${pull.x * 0.06}deg)`
              : `translateY(${depth * 14}px) scale(${1 - depth * 0.055}) rotate(${depth === 0 ? 0 : depth % 2 ? 2.5 : -2.5}deg)`
          return (
            <div
              key={item.id}
              inert={depth !== 0}
              style={{ transform, zIndex: 20 - depth, opacity: gone || depth > 2 ? 0 : 1, transitionDuration: held ? "0ms" : gone ? "420ms" : "650ms" }}
              onPointerDown={(e) => {
                if (depth || e.button !== 0 || (e.target as Element).closest("button, a")) return
                e.currentTarget.setPointerCapture(e.pointerId)
                from.current = { x: e.clientX, y: e.clientY, time: e.timeStamp }
              }}
              onPointerMove={(e) => from.current && setPull({ x: e.clientX - from.current.x, y: e.clientY - from.current.y })}
              onPointerUp={drop}
              onPointerCancel={() => {
                from.current = null
                setPull(null)
              }}
              onDragStart={(e) => e.preventDefault()}
              className={cn(
                "absolute inset-0 origin-bottom touch-pan-y select-none overflow-hidden rounded-[1.75rem] bg-card shadow-[0_24px_48px_-24px_rgb(0_0_0/0.45)] transition-[transform,opacity] motion-reduce:transition-none",
                gone ? "ease-out" : "ease-spring",
                depth === 0 && "cursor-grab active:cursor-grabbing",
              )}
            >
              {item.content}
              {(["left", "right"] as const).map((side) => (
                <span
                  key={side}
                  aria-hidden="true"
                  style={{ opacity: held ? Math.min(1, Math.max(0, (side === "left" ? -pull.x : pull.x) / 80)) : 0 }}
                  className={cn("absolute top-5 rounded-full px-4 py-2 font-semibold", side === "left" ? "right-5 bg-white text-neutral-950" : "left-5 bg-neutral-950 text-white")}
                >
                  {side === "left" ? leftLabel : rightLabel}
                </span>
              ))}
            </div>
          )
        })}
      </div>
      <div className="relative z-30 flex items-center gap-4">
        <button type="button" aria-label={leftLabel} disabled={!top} onClick={() => decide("left")} className={cn(round, "bg-card text-card-foreground shadow-[inset_0_0_0_1px_var(--input)]")}><X aria-hidden="true" /></button>
        <button type="button" aria-label="Undo" disabled={!at} onClick={undo} className={cn(round, "size-11 bg-card text-card-foreground shadow-[inset_0_0_0_1px_var(--input)] [&_svg]:size-5")}><Undo2 aria-hidden="true" /></button>
        <button type="button" aria-label={rightLabel} disabled={!top} onClick={() => decide("right")} className={cn(round, "bg-primary text-primary-foreground")}><Check aria-hidden="true" /></button>
      </div>
      <span role="status" className="sr-only">{top ? `${top.label}. ${at + 1} of ${items.length}` : "No more cards"}</span>
    </div>
  )
}
