"use client"

import * as React from "react"
import { ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusMark } from "@/registry/agentic/ui/status-mark"

export interface SlideToApproveProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What happens at the end of the slide: "Slide to pay ₹2,400". */
  label: string
  approvedLabel?: string
  destructive?: boolean
  onApprove?: () => void
}

/**
 * A deliberate yes. Tapping the track does nothing: the handle has to travel.
 * Keyboard, switch and screen reader users press the handle twice instead.
 */
export function SlideToApprove({
  label,
  approvedLabel = "Approved",
  destructive = false,
  onApprove,
  className,
  ...props
}: SlideToApproveProps) {
  const track = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<number | null>(null)
  const moved = React.useRef(false)
  const [at, setAt] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const [armed, setArmed] = React.useState(false)
  const [done, setDone] = React.useState(false)

  React.useEffect(() => {
    if (!armed || done) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed, done])

  function finish() {
    if (done) return
    setAt(1)
    setDone(true)
    onApprove?.()
  }
  function release() {
    if (drag.current === null) return
    drag.current = null
    setDragging(false)
    if (at > 0.94) finish()
    else setAt(0)
  }

  const glide = dragging ? "none" : undefined
  // The handle is 48px wide, with 4px around it.
  const left = `calc(${at} * (100% - 3.5rem))`

  return (
    <div
      ref={track}
      data-slot="slide-to-approve"
      data-done={done}
      className={cn(
        "relative isolate h-14 w-full select-none overflow-hidden rounded-full transition-colors duration-500",
        destructive ? "bg-destructive-solid text-destructive-foreground" : "bg-signal-solid text-signal-foreground",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        style={{ clipPath: `inset(0 calc(${1 - at} * (100% - 3.5rem)) 0 0)`, transition: glide }}
        className="agent-dots absolute inset-0 -z-10 opacity-70 transition-[clip-path] duration-500 ease-agent"
      />
      <span
        role="status"
        style={{ opacity: done ? 1 : Math.max(0, 1 - at * 1.8) }}
        className="absolute inset-y-0 left-16 right-6 flex items-center justify-center text-center text-[15px] font-medium"
      >
        <span className={cn("truncate rounded-full px-2.5", done && (destructive ? "agent-rise bg-destructive-solid" : "agent-rise bg-signal-solid"))}>
          {done ? approvedLabel : armed ? "Press again to confirm" : label}
        </span>
      </span>
      <button
        type="button"
        aria-label={armed ? `Confirm: ${label}` : `${label}. Press twice to confirm.`}
        aria-disabled={done}
        style={{ left, transition: glide }}
        onPointerDown={(e) => {
          moved.current = false
          if (done || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = e.clientX
          setDragging(true)
        }}
        onPointerMove={(e) => {
          if (drag.current === null || !track.current) return
          const distance = e.clientX - drag.current
          if (Math.abs(distance) > 4) moved.current = true
          setAt(Math.min(1, Math.max(0, distance / (track.current.clientWidth - 56))))
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={() => {
          if (done || moved.current) return
          if (armed) finish()
          else setArmed(true)
        }}
        className={cn(
          "absolute top-0 m-1 grid size-12 touch-none place-items-center rounded-full bg-white text-neutral-950 shadow-[0_2px_8px_rgb(0_0_0/0.25)] outline-none transition-[left] duration-500 ease-agent focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-reduce:transition-none",
          done ? "cursor-default" : "cursor-grab active:cursor-grabbing",
        )}
      >
        <ArrowRight aria-hidden="true" className={cn("size-5 transition-[opacity,scale] duration-200 [grid-area:1/1]", done && "scale-50 opacity-0")} />
        <StatusMark
          status={done ? "done" : "queued"}
          label=""
          className={cn("size-6 text-current transition-opacity duration-200 [grid-area:1/1]", !done && "opacity-0")}
        />
      </button>
    </div>
  )
}
