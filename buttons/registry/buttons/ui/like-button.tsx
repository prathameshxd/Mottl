"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"

export interface LikeButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange"> {
  liked: boolean
  onLikedChange: (liked: boolean) => void
  /** Leave out to show the heart alone. */
  count?: number
  label?: string
}

const SPARKS = 14

export function LikeButton({ liked, onLikedChange, count, label = "Like", className, ...props }: LikeButtonProps) {
  // Bursts only after a press, not when it first appears.
  const [burst, setBurst] = React.useState(0)
  return (
    <button
      type="button"
      data-slot="like-button"
      aria-pressed={liked}
      aria-label={count === undefined ? label : `${label}, ${count}`}
      onClick={() => {
        if (!liked) setBurst((b) => b + 1)
        onLikedChange(!liked)
      }}
      className={cn(
        "group inline-flex h-14 shrink-0 select-none items-center gap-2.5 rounded-full bg-card text-[17px] font-medium text-card-foreground outline-none shadow-[inset_0_0_0_1px_var(--input)]",
        "transition-[scale] duration-500 ease-bounce active:scale-[0.92] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        count === undefined ? "w-14 justify-center" : "pl-5 pr-6",
        className,
      )}
      {...props}
    >
      <span className={cn("relative grid size-6 place-items-center", liked && "text-love")}>
        <svg key={burst} viewBox="0 0 24 24" aria-hidden="true" className={cn("size-6 overflow-visible", liked && burst > 0 && "animate-[ui-heart_620ms_var(--ease-bounce)] motion-reduce:animate-none")}>
          <path d="M12 20.5C5.5 16 2.5 12.6 2.5 8.7A5.2 5.2 0 0 1 12 5.8a5.2 5.2 0 0 1 9.5 2.9c0 3.9-3 7.3-9.5 11.8Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className={cn("transition-[fill-opacity] duration-200", !liked && "[fill-opacity:0]")} />
        </svg>
        {liked && burst > 0
          ? Array.from({ length: SPARKS }, (_, i) => (
              <span key={`${burst}-${i}`} aria-hidden="true" style={{ rotate: `${(i * 360) / SPARKS}deg` }} className="pointer-events-none absolute inset-0 motion-reduce:hidden">
                <span
                  style={{ "--far": i % 2 ? "-36px" : "-26px" } as React.CSSProperties}
                  className={cn("absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] animate-[ui-spark_800ms_60ms_var(--ease-agent)_both] rounded-full bg-current", i % 2 ? "size-[6px]" : "size-[4.5px]")}
                />
              </span>
            ))
          : null}
      </span>
      {count === undefined ? null : <RollingNumber value={count} />}
    </button>
  )
}
