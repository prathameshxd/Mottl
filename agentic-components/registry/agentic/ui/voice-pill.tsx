"use client"

import * as React from "react"
import { Check, Mic, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Morph } from "@/registry/agentic/ui/morph"

export type VoicePillState = "closed" | "listening" | "working"

export interface VoicePillProps {
  state: VoicePillState
  /** Loudness from 0 to 1. Pair with useMicLevel, or your own audio source. */
  level?: number
  /** The words heard so far. */
  transcript?: string
  label?: string
  onOpen: () => void
  onCancel: () => void
  /** They finished speaking. */
  onDone: () => void
  className?: string
}

const BARS = 41

export function VoicePill({
  state,
  level = 0,
  transcript = "",
  label = "Speak",
  onOpen,
  onCancel,
  onDone,
  className,
}: VoicePillProps) {
  const open = state !== "closed"
  const [bars, setBars] = React.useState<number[]>(() => Array(BARS).fill(0))
  const [seconds, setSeconds] = React.useState(0)
  const loud = React.useRef(level)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const done = React.useRef<HTMLButtonElement>(null)
  const wasOpen = React.useRef(open)

  React.useEffect(() => {
    loud.current = level
  }, [level])

  React.useEffect(() => {
    if (state !== "listening") return
    setSeconds(0)
    setBars(Array(BARS).fill(0))
    const wave = setInterval(() => setBars((b) => [...b.slice(1), Math.min(1, Math.max(0, loud.current))]), 70)
    const clock = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => {
      clearInterval(wave)
      clearInterval(clock)
    }
  }, [state])

  // Focus follows the shape: into the panel, then back to the pill.
  React.useEffect(() => {
    if (wasOpen.current === open) return
    wasOpen.current = open
    ;(open ? done : trigger).current?.focus({ preventScroll: true })
  }, [open])

  const round =
    "grid size-12 shrink-0 place-items-center rounded-full outline-none transition-[scale,background-color] duration-500 ease-bounce hover:scale-105 active:scale-90 active:duration-100 focus-visible:ring-2 focus-visible:ring-current motion-reduce:transition-none"

  return (
    <Morph
      open={open}
      openWidth={400}
      className={className}
      role="group"
      aria-label="Voice"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return
        e.stopPropagation()
        onCancel()
      }}
      closed={
        <button
          ref={trigger}
          type="button"
          onClick={onOpen}
          className="group flex h-14 items-center gap-2.5 rounded-[1.75rem] pl-5 pr-6 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Mic aria-hidden="true" className="size-5 transition-transform duration-500 ease-bounce group-hover:-rotate-12 group-hover:scale-110 motion-reduce:transition-none" />
          {label}
        </button>
      }
    >
      <div className="flex flex-col p-4">
        {/* Shows the end of what was said, so new words are always in view. */}
        <div className="flex h-[4.5rem] flex-col justify-end overflow-hidden px-2 [mask-image:linear-gradient(transparent,#000_1.25rem)]">
          <p aria-live="off" className="text-pretty text-center text-xl font-medium leading-7">
            {transcript
              ? transcript.split(" ").map((word, i) => (
                  <React.Fragment key={i}>
                    <span className="agent-word">{word}</span>{" "}
                  </React.Fragment>
                ))
              : <span className="opacity-70">I’m listening</span>}
          </p>
        </div>
        <div aria-hidden="true" className="my-3 flex h-16 items-center justify-between px-2 [mask-image:linear-gradient(90deg,transparent,#000_18%,#000_82%,transparent)]">
          {bars.map((_, i) => {
            // Newest sound in the middle, travelling out to both sides.
            const away = Math.abs(i - (BARS - 1) / 2)
            const value = bars[BARS - 1 - away * 2] ?? 0
            return (
              <span
                key={i}
                style={
                  state === "working"
                    ? { animationDelay: `${away * 60}ms` }
                    : { height: 4 + value * 56 }
                }
                className={cn(
                  "w-1 rounded-full bg-current transition-[height] duration-150 ease-out motion-reduce:transition-none",
                  state === "working" && "h-1 animate-[agent-hum_1s_ease-in-out_infinite] motion-reduce:animate-none",
                )}
              />
            )
          })}
        </div>
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Cancel" onClick={onCancel} className={cn(round, "bg-current/12")}>
            <X aria-hidden="true" className="size-5" />
          </button>
          <span role="status" className="text-sm tabular-nums">
            {state === "working" ? "Working it out" : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}
          </span>
          <button
            ref={done}
            type="button"
            aria-label="Done"
            aria-disabled={state === "working"}
            onClick={() => state === "listening" && onDone()}
            className={cn(round, "bg-primary-foreground text-primary focus-visible:ring-offset-2 focus-visible:ring-offset-primary focus-visible:ring-primary-foreground", state === "working" && "scale-90 opacity-50")}
          >
            <Check aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>
    </Morph>
  )
}
