"use client"

import * as React from "react"
import { Mic } from "lucide-react"

import { cn } from "@/lib/utils"

export type VoiceState = "idle" | "listening" | "processing"

export interface VoiceButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  state?: VoiceState
  /** Loudness from 0 to 1. Pair with useMicLevel, or your own audio source. */
  level?: number
  size?: "sm" | "lg"
}

const labels: Record<VoiceState, string> = {
  idle: "Start talking",
  listening: "Stop listening",
  processing: "Working out what you said",
}
const weights = [0.45, 0.8, 1, 0.7, 0.4]
const rows = [2, 1, 0, 1, 2]

export function VoiceButton({
  state = "idle",
  level = 0,
  size = "sm",
  disabled,
  className,
  ...props
}: VoiceButtonProps) {
  const loud = Math.min(1, Math.max(0, level))
  const listening = state === "listening"
  const lg = size === "lg"
  return (
    <button
      type="button"
      data-slot="voice-button"
      data-state={state}
      aria-label={labels[state]}
      disabled={disabled || state === "processing"}
      className={cn(
        "relative isolate grid shrink-0 place-items-center rounded-full outline-none transition-[background-color,color,scale] duration-200 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:active:scale-100",
        lg ? "size-16" : "size-9 pointer-coarse:size-11",
        listening
          ? "bg-signal-solid text-signal-foreground"
          : lg
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        state === "processing" && "bg-muted text-foreground hover:bg-muted",
        disabled && "pointer-events-none opacity-40",
        className,
      )}
      {...props}
    >
      {/* The ring grows with the voice, so people can see they are heard. */}
      <span
        aria-hidden="true"
        style={{ transform: `scale(${listening ? 1.06 + loud * 0.4 : 1})` }}
        className={cn(
          "absolute inset-0 -z-10 rounded-full bg-signal transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none",
          listening ? "opacity-15" : "opacity-0",
        )}
      />
      <Mic
        aria-hidden="true"
        className={cn(
          "[grid-area:1/1] transition-[opacity,scale] duration-200 ease-agent",
          lg ? "size-6" : "size-[18px]",
          state === "idle" ? "scale-100 opacity-100" : "scale-75 opacity-0",
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center [grid-area:1/1] transition-opacity duration-200",
          lg ? "gap-[3px]" : "gap-0.5",
          state === "idle" && "opacity-0",
        )}
      >
        {weights.map((w, i) => (
          <span key={i} className={cn("flex flex-col", lg ? "gap-[3px]" : "gap-0.5")}>
            {rows.map((away, j) => {
              const on = away === 0 || (listening && loud * w * 3.2 > away)
              return (
                <span
                  key={j}
                  style={{ animationDelay: `${i * 120}ms` }}
                  className={cn(
                    "rounded-full bg-current transition-[opacity,scale] duration-100",
                    lg ? "size-1" : "size-0.5",
                    on ? "scale-100 opacity-100" : "scale-50 opacity-25",
                    state === "processing" && away === 0 && "animate-pulse motion-reduce:animate-none",
                  )}
                />
              )
            })}
          </span>
        ))}
      </span>
    </button>
  )
}
