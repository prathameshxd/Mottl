"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useWidth } from "@/registry/buttons/hooks/use-width"

export interface FlipButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange"> {
  on: boolean
  onChange: (on: boolean) => void
  offLabel: React.ReactNode
  onLabel: React.ReactNode
}

/** A solid block with one answer on each side. Pressing it rolls the block over. */
export function FlipButton({ on, onChange, offLabel, onLabel, className, ...props }: FlipButtonProps) {
  const [front, frontWidth] = useWidth<HTMLSpanElement>()
  const [top, topWidth] = useWidth<HTMLSpanElement>()
  // Always turns the same way, so it keeps count.
  const [turns, setTurns] = React.useState(on ? 1 : 0)
  if ((turns % 2 === 1) !== on) setTurns(turns + 1)

  const side = "absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl [backface-visibility:hidden]"
  const inner = "flex w-max items-center gap-2.5 px-9 [&_svg]:size-5"
  return (
    <button
      type="button"
      data-slot="flip-button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      style={{ width: on ? topWidth : frontWidth }}
      className={cn(
        "relative inline-block h-16 select-none rounded-2xl text-lg font-medium outline-none [perspective:700px] transition-[width,scale] duration-[700ms] ease-spring active:scale-[0.94] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <span
        style={{ transform: `translateZ(-2rem) rotateX(${turns * -90}deg)` }}
        className="absolute inset-0 transition-transform duration-[800ms] ease-spring [transform-style:preserve-3d] motion-reduce:transition-none"
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            aria-hidden={turns % 4 !== i}
            style={{ transform: `rotateX(${i * 90}deg) translateZ(2rem)` }}
            className={cn(side, i % 2 ? "bg-[#ff6a1f] text-[#260b00]" : "bg-primary text-primary-foreground")}
          >
            <span ref={i === 0 ? front : i === 1 ? top : undefined} className={inner}>{i % 2 ? onLabel : offLabel}</span>
          </span>
        ))}
      </span>
    </button>
  )
}
