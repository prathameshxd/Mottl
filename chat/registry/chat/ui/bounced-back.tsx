"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, isCalm, Spring, stretch, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape, words } from "@/registry/chat/ui/chat-bubble"

export type BouncedStatus = "sending" | "sent" | "failed"

export interface BouncedBackProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The message. */
  children: React.ReactNode
  status: BouncedStatus
  onRetry: () => void
  /** What it says under a message that came back. */
  note?: string
  retryLabel?: string
}

/** A message that shows how far it got. It fills up on its way, and when it can't get through it comes back down, empty. Flick it up to try again. */
export function BouncedBack({ children, status, onRetry, note = "Not sent", retryLabel = "Try again", className, ...props }: BouncedBackProps) {
  const bubble = React.useRef<HTMLDivElement>(null)
  const ink = React.useRef<HTMLDivElement>(null)
  const start = status === "sent" ? 1 : 0
  const s = React.useRef({ y: 0, vy: 0, air: false, turn: new Spring(status === "failed" ? -3.5 : 0, 190, 9), full: new Spring(start, 60, 15), tilt: new Spring(0, 90, 5), hold: new Spring(0, 420, 26), grab: null as { y: number; now: number; last: number; time: number; speed: number; moved: boolean } | null, was: status }).current

  const wake = useClock((dt) => {
    if (s.air) {
      for (let left = dt; left > 0 && s.air; left -= 0.008) {
        const t = Math.min(left, 0.008)
        s.vy += 2100 * t
        s.y += s.vy * t
        if (s.y >= 0 && s.vy > 0) {
          s.y = 0
          s.tilt.speed += s.vy / 14
          if (s.vy < 110) s.air = false
          // It lands on one corner, and that is how it stays.
          if (s.turn.goal === 0) s.turn.speed = -30
          s.turn.goal = -3.5
          s.vy *= -0.36
        }
      }
    }
    const [turn, full, tilt, hold] = [s.turn.step(dt), s.full.step(dt), s.tilt.step(dt), s.hold.step(dt)]
    const el = bubble.current
    if (!el || !ink.current) return true
    const y = s.y + hold
    el.style.transform = `translateY(${y}px) rotate(${turn}deg)`
    // The ink stays level while the bubble turns, and it slops about.
    const slope = clamp(tilt * 1.4 - turn * 1.5, -22, 22) * clamp(full * 4) * clamp((1 - full) * 8)
    const top = (1 - full) * 108 - 4
    ink.current.style.clipPath = `polygon(0 ${top - slope}%, 100% ${top + slope}%, 100% 102%, 0 102%)`
    return !s.air && !s.grab && [s.turn, s.full, s.tilt, s.hold].every((x) => x.resting)
  })

  React.useLayoutEffect(() => {
    const was = s.was
    s.was = status
    if (status === "sending") {
      s.air = false
      s.y = 0
      s.turn.goal = 0
      s.full.goal = 0.72
      s.hold.goal = -9
      if (was !== "sending") s.tilt.speed += 40
    } else if (status === "sent") {
      s.air = false
      s.y = 0
      s.turn.goal = 0
      s.full.goal = 1
      s.hold.goal = 0
    } else {
      s.full.goal = 0
      if (was === "sending" && !isCalm()) {
        // It starts from where it hangs, goes up, and doesn't get through.
        s.y = s.hold.now
        s.hold.set(0)
        s.vy = -430
        s.air = true
        s.tilt.speed += 60
      } else {
        s.hold.goal = 0
        s.turn.goal = -3.5
      }
    }
    wake()
  }, [status, s, wake])

  const failed = status === "failed"
  const release = (e: React.PointerEvent) => {
    const g = s.grab
    if (!g) return
    s.grab = null
    s.hold.goal = 0
    if (e.type === "pointerup" && (!g.moved || g.speed < -0.35 || s.hold.now < -38)) onRetry()
    wake()
  }
  return (
    <div data-slot="bounced-back" data-status={status} className={cn("flex w-full flex-col items-end", className)} {...props}>
      <div
        ref={bubble}
        onPointerDown={(e) => {
          if (!failed || e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          s.grab = { y: e.clientY, now: s.hold.now, last: e.clientY, time: performance.now(), speed: 0, moved: false }
        }}
        onPointerMove={(e) => {
          const g = s.grab
          if (!g) return
          const time = performance.now()
          g.speed = g.speed * 0.5 + ((e.clientY - g.last) / Math.max(1, time - g.time)) * 0.5
          g.last = e.clientY
          g.time = time
          const by = e.clientY - g.y
          if (Math.abs(by) > 5) g.moved = true
          s.hold.set(by < 0 ? stretch(g.now + by, 130) : stretch(by, 16))
          wake()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className={cn("relative w-fit max-w-[82%] origin-top-right select-none", shape(true), words, "text-foreground shadow-[inset_0_0_0_2px_currentColor]", failed && "cursor-grab touch-none active:cursor-grabbing")}
      >
        {children}
        <div ref={ink} aria-hidden="true" className={cn("absolute inset-0", fill(true), shape(true), words)} style={{ clipPath: start ? undefined : "inset(100% 0 0 0)" }}>{children}</div>
      </div>
      <div className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-agent motion-reduce:transition-none", failed ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <div className="flex items-center overflow-hidden text-[15px]" inert={!failed}>
          <span className="pt-2 text-muted-foreground">{note}</span>
          <button type="button" onClick={onRetry} className={cn("-mr-1 h-11 rounded-lg px-2 pt-2 font-semibold underline decoration-2 underline-offset-4", ring, "focus-visible:ring-inset focus-visible:ring-offset-0")}>{retryLabel}</button>
        </div>
      </div>
      <span role="status" className="sr-only">{status === "sending" ? "Sending" : failed ? note : "Sent"}</span>
    </div>
  )
}
