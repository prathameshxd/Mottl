"use client"

import * as React from "react"
import { Minus, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { useWidth } from "@/registry/buttons/hooks/use-width"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"

export interface QuantityButtonProps {
  value: number
  onValueChange: (value: number) => void
  /** Shown at zero: "Add to bag". */
  label?: string
  /** What is being counted, for screen readers. */
  itemName?: string
  max?: number
  className?: string
}

/** A button at zero, a counter after that. Going back to zero folds it up again. */
export function QuantityButton({ value, onValueChange, label = "Add", itemName = "items", max = 99, className }: QuantityButtonProps) {
  const open = value > 0
  const [small, smallWidth] = useWidth<HTMLButtonElement>()
  const [large, largeWidth] = useWidth<HTMLDivElement>()
  const more = React.useRef<HTMLButtonElement>(null)
  const was = React.useRef(open)

  // Focus follows the shape, but only if it was inside to begin with.
  React.useEffect(() => {
    if (was.current === open) return
    was.current = open
    const from = open ? small.current : large.current
    if (from?.parentElement?.contains(document.activeElement) || document.activeElement === document.body)
      (open ? more : small).current?.focus({ preventScroll: true })
  }, [open, small, large])

  const layer = "absolute left-1/2 top-0 -translate-x-1/2 transition-[opacity,scale,filter] duration-300 ease-agent motion-reduce:transition-none"
  const away = "pointer-events-none scale-75 opacity-0 blur-[4px]"
  const round =
    "grid size-12 place-items-center rounded-full outline-none transition-[scale,background-color] duration-500 ease-bounce hover:bg-current/15 active:scale-[0.82] active:duration-100 focus-visible:ring-2 focus-visible:ring-current disabled:opacity-35 motion-reduce:transition-none [&_svg]:size-5"

  return (
    <div
      data-slot="quantity-button"
      data-open={open}
      role="group"
      aria-label={`Number of ${itemName}`}
      style={{ width: open ? largeWidth : smallWidth }}
      className={cn("relative h-14 shrink-0 overflow-hidden rounded-full bg-primary text-[17px] font-medium text-primary-foreground transition-[width] duration-[600ms] ease-spring motion-reduce:transition-none", className)}
    >
      <button
        ref={small}
        type="button"
        inert={open}
        onClick={() => onValueChange(1)}
        className={cn(layer, "flex h-14 w-max items-center gap-2 rounded-full pl-5 pr-7 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", open && away)}
      >
        <Plus aria-hidden="true" className="size-5" />
        {label}
      </button>
      <div ref={large} inert={!open} className={cn(layer, "flex h-14 w-max items-center gap-1 px-1", !open && away)}>
        <button type="button" aria-label={value === 1 ? `Remove ${itemName}` : "One less"} onClick={() => onValueChange(value - 1)} className={round}><Minus aria-hidden="true" /></button>
        <span role="status" className="flex min-w-12 justify-center text-xl"><RollingNumber value={Math.max(1, value)} /></span>
        <button ref={more} type="button" aria-label="One more" disabled={value >= max} onClick={() => onValueChange(value + 1)} className={round}><Plus aria-hidden="true" /></button>
      </div>
    </div>
  )
}
