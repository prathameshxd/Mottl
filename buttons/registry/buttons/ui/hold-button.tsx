"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface HoldButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  label: string
  /** Shown once it is confirmed. */
  confirmedLabel?: string
  icon?: React.ReactNode
  /** How long to hold, in milliseconds. */
  duration?: number
  destructive?: boolean
  onConfirm?: () => void
}

/**
 * Fills while it is held. Mouse, touch, Space and Enter all hold. Screen
 * readers and voice control, which can't hold, press twice instead.
 */
export function HoldButton({
  label,
  confirmedLabel = "Done",
  icon,
  duration = 1100,
  destructive = false,
  onConfirm,
  className,
  ...props
}: HoldButtonProps) {
  const [stage, setStage] = React.useState<"idle" | "holding" | "hint" | "armed" | "done">("idle")
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const started = React.useRef(0)
  const held = React.useRef(false)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  const confirm = () => {
    clearTimeout(timer.current)
    setStage("done")
    onConfirm?.()
    timer.current = setTimeout(() => setStage("idle"), 2200)
  }
  const start = () => {
    if (stage === "done" || stage === "holding") return
    clearTimeout(timer.current)
    held.current = true
    started.current = performance.now()
    setStage("holding")
    timer.current = setTimeout(confirm, duration)
  }
  const stop = () => {
    if (stage !== "holding") return
    clearTimeout(timer.current)
    const short = performance.now() - started.current < 300
    setStage(short ? "hint" : "idle")
    if (short) timer.current = setTimeout(() => setStage("idle"), 1600)
  }

  const full = stage === "holding" || stage === "done"
  const text = stage === "done" ? confirmedLabel : stage === "hint" ? "Keep holding" : stage === "armed" ? "Press again" : label
  const face = (
    <span className="flex items-center justify-center gap-2.5 px-7 [&_svg]:size-5">
      {icon}
      <span className="grid">
        {/* The longest text sets the width, so nothing jumps. */}
        {[label, confirmedLabel, "Keep holding"].map((t) => <span key={t} aria-hidden="true" className="invisible [grid-area:1/1]">{t}</span>)}
        <span key={text} className={cn("text-center [grid-area:1/1]", text !== label && "ui-rise")}>{text}</span>
      </span>
    </span>
  )

  return (
    <button
      type="button"
      data-slot="hold-button"
      data-stage={stage}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return
        e.preventDefault()
        if (!e.repeat) start()
      }}
      onKeyUp={stop}
      onClick={() => {
        // A click with no press before it comes from assistive technology.
        if (held.current) return void (held.current = false)
        if (stage === "armed") return confirm()
        if (stage === "done") return
        setStage("armed")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setStage("idle"), 4000)
      }}
      className={cn(
        "relative isolate inline-flex h-14 shrink-0 touch-manipulation select-none items-center justify-center overflow-hidden rounded-full bg-card text-[17px] font-medium outline-none shadow-[inset_0_0_0_1px_var(--input)] [-webkit-touch-callout:none]",
        "transition-[scale] duration-500 ease-bounce focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        stage === "holding" && "scale-[0.95] duration-1000 ease-out",
        stage === "hint" && "animate-[ui-shake_420ms_ease-out] motion-reduce:animate-none",
        destructive ? "text-destructive" : "text-foreground",
        className,
      )}
      {...props}
    >
      {face}
      {/* The same face in reverse, uncovered from the left. */}
      <span
        aria-hidden="true"
        style={{ clipPath: `inset(0 ${full ? 0 : 100}% 0 0)`, transitionDuration: stage === "holding" ? `${duration}ms` : full ? "0ms" : "350ms" }}
        className={cn(
          "absolute inset-0 grid place-items-center transition-[clip-path]",
          stage === "holding" ? "ease-linear" : "ease-agent",
          destructive ? "bg-destructive-solid text-destructive-foreground" : "bg-primary text-primary-foreground",
        )}
      >
        <span className="ui-dots absolute inset-0 opacity-25 [mask-image:linear-gradient(to_left,#000,transparent_70%)]" />
        <span className="relative">{face}</span>
      </span>
      <span role="status" className="sr-only">{stage === "done" ? confirmedLabel : stage === "armed" ? "Press again to confirm" : ""}</span>
    </button>
  )
}
