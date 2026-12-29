"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface MagneticButtonProps extends React.ComponentProps<"button"> {
  /** How far it follows, from 0 to 1. */
  pull?: number
}

/** Leaves its place to meet the pointer, label first, then snaps home. */
export function MagneticButton({ pull = 0.4, className, children, ...props }: MagneticButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null)

  function follow(e: React.PointerEvent) {
    if (!button.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Measured on the field around it, which stays still.
    const box = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2
    const y = e.clientY - box.top - box.height / 2
    button.current.dataset.held = ""
    button.current.style.setProperty("--x", `${x * pull}px`)
    button.current.style.setProperty("--y", `${y * pull}px`)
  }
  function rest() {
    if (!button.current) return
    delete button.current.dataset.held
    button.current.style.setProperty("--x", "0px")
    button.current.style.setProperty("--y", "0px")
  }

  const glide = "duration-[900ms] ease-bounce group-data-held/magnet:duration-150 group-data-held/magnet:ease-out motion-reduce:transition-none"
  return (
    <span onPointerMove={follow} onPointerLeave={rest} onPointerCancel={rest} className="inline-grid p-8">
      <button
        ref={button}
        type="button"
        data-slot="magnetic-button"
        className={cn(
          "group/magnet inline-flex h-16 select-none items-center justify-center rounded-full bg-primary px-9 text-lg font-medium text-primary-foreground outline-none [translate:var(--x,0)_var(--y,0)]",
          "shadow-[0_18px_32px_-18px_rgb(0_0_0/0.6)] transition-[translate,scale] duration-[900ms] ease-bounce active:scale-[0.92] data-held:duration-150 data-held:ease-out motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
        {...props}
      >
        <span className={cn("inline-flex items-center gap-2.5 transition-[translate] [translate:calc(var(--x,0px)*0.45)_calc(var(--y,0px)*0.45)] [&_svg]:size-5", glide)}>{children}</span>
      </button>
    </span>
  )
}
