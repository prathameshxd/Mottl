"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface TiltCardProps extends React.ComponentProps<"div"> {
  /** What sits behind everything, such as an image. */
  backdrop?: React.ReactNode
  /** The furthest it leans, in degrees. */
  lean?: number
}

/** Leans towards the pointer or finger, and a foil of dots catches the light. */
export function TiltCard({ backdrop, lean = 14, className, children, ...props }: TiltCardProps) {
  const card = React.useRef<HTMLDivElement>(null)

  function follow(e: React.PointerEvent) {
    const el = card.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Measured on the parent, which never leans.
    const box = e.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
    const y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height))
    el.dataset.live = ""
    el.style.setProperty("--x", `${x * 100}%`)
    el.style.setProperty("--y", `${y * 100}%`)
    el.style.transform = `rotateY(${(x - 0.5) * 2 * lean}deg) rotateX(${(0.5 - y) * 2 * lean}deg)`
  }
  function rest() {
    const el = card.current
    if (!el) return
    delete el.dataset.live
    el.style.transform = ""
  }

  return (
    <div onPointerMove={follow} onPointerDown={follow} onPointerLeave={rest} onPointerCancel={rest} className="touch-pan-y [perspective:900px]">
      <div
        ref={card}
        data-slot="tilt-card"
        className={cn(
          "group/tilt relative rounded-[1.75rem] text-white [transform-style:preserve-3d]",
          "shadow-[0_32px_56px_-28px_rgb(0_0_0/0.6)] transition-transform duration-[900ms] ease-bounce data-live:duration-150 data-live:ease-out motion-reduce:transition-none",
          className,
        )}
        {...props}
      >
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit] bg-neutral-900">
          <div className="absolute inset-0 [&>img]:size-full [&>img]:object-cover">{backdrop}</div>
          <div className="ui-foil absolute inset-0 opacity-40 transition-opacity duration-500 group-data-live/tilt:opacity-100" />
          <div className="absolute inset-0 opacity-0 transition-opacity duration-500 [background:radial-gradient(circle_at_var(--x,50%)_var(--y,50%),rgb(255_255_255/0.4),transparent_55%)] group-data-live/tilt:opacity-100" />
          <div className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)]" />
        </div>
        <div className="relative h-full [transform-style:preserve-3d]">{children}</div>
      </div>
    </div>
  )
}

/** Floats its content above the card. Use a few different heights. */
export function TiltLayer({ height = 40, className, style, ...props }: React.ComponentProps<"div"> & { height?: number }) {
  return <div data-slot="tilt-layer" style={{ transform: `translateZ(${height}px)`, ...style }} className={className} {...props} />
}
