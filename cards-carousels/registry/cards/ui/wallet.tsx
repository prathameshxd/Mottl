"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface WalletItem {
  id: string
  label: string
  /** The face of the card. Its top strip is what shows in the pile. */
  content: React.ReactNode
}

export interface WalletProps {
  items: WalletItem[]
  /** The card that is pulled out, or null when all of them are in the pile. */
  value: string | null
  onValueChange: (id: string | null) => void
  className?: string
}

/** Cards in a pile, each showing its top edge. Tap one and it jumps out while the rest duck down. */
export function Wallet({ items, value, onValueChange, className }: WalletProps) {
  const picked = items.findIndex((i) => i.id === value)
  const rest = items.length - 1
  // The height of a payment card at this width, the same as Bank card.
  const face = "63.08cqw"
  return (
    <div className={cn("w-full [container-type:inline-size]", className)}>
      <div
        role="group"
        aria-label="Cards"
        data-slot="wallet"
        onKeyDown={(e) => e.key === "Escape" && value && onValueChange(null)}
        style={{ height: `calc(${face} + ${rest * 3.75 + 2.5}rem)` }}
        // Room at the sides and top for shadows and the bounce.
        className="relative -mx-4 -mt-4 overflow-hidden px-4 pt-4 [mask-image:linear-gradient(#000_calc(100%-1.75rem),transparent)]"
      >
        {items.map((item, i) => {
          const on = i === picked
          const below = i > picked ? i - 1 : i
          const y = picked < 0 ? `${i * 3.75}rem` : on ? `${rest * 1.4}rem` : `calc(${face} + ${rest * 3.75 - (rest - below) * 0.95}rem)`
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              aria-label={item.label}
              onClick={() => onValueChange(on ? null : item.id)}
              style={{
                translate: `0 ${y}`,
                scale: picked >= 0 && !on ? 0.9 + below * 0.03 : 1,
                height: face,
                transitionDelay: `${Math.abs(i - Math.max(0, picked)) * 25}ms`,
              }}
              className={cn(
                "group absolute inset-x-4 top-4 select-none overflow-hidden rounded-[3.7cqw] text-left outline-none shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.35),0_16px_32px_-20px_rgb(0_0_0/0.4)]",
                "transition-[translate,scale] duration-[700ms] ease-spring focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none",
              )}
            >
              <span className={cn("block size-full transition-transform duration-500 ease-bounce motion-reduce:transition-none", picked < 0 && "group-hover:-translate-y-1.5")}>{item.content}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
