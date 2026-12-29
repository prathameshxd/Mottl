import * as React from "react"

import { cn } from "@/lib/utils"

export type AgentStatus = "queued" | "running" | "waiting" | "done" | "failed"

const labels: Record<AgentStatus, string> = {
  queued: "Queued",
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
}

const tone: Record<AgentStatus, string> = {
  queued: "text-muted-foreground",
  running: "text-foreground",
  waiting: "text-signal",
  done: "text-positive",
  failed: "text-destructive",
}

// Each state is a picture on the same five by five display.
const pictures: Record<AgentStatus, string> = {
  queued: "..... ..... #.#.# ..... .....",
  running: ".###. #...# #...# #...# .###.",
  waiting: "..#.. .###. ##### .###. ..#..",
  done: "....# ...## #.##. ###.. .#...",
  failed: "#...# .#.#. ..#.. .#.#. #...#",
}

const dots = Array.from({ length: 25 }, (_, i) => {
  const x = (i % 5) - 2
  const y = Math.floor(i / 5) - 2
  return { x, y, i, away: Math.hypot(x, y), turn: (Math.atan2(y, x) / (Math.PI * 2) + 1.25) % 1 }
})

export interface StatusMarkProps extends Omit<React.ComponentProps<"span">, "children"> {
  status: AgentStatus
  /** Read out by screen readers. Pass an empty string when text nearby says it. */
  label?: string
}

/** A tiny dot display. The dots stay put and light up, so every change is a movement. */
export function StatusMark({ status, label = labels[status], className, ...props }: StatusMarkProps) {
  const picture = pictures[status].replaceAll(" ", "")
  return (
    <span
      data-slot="status-mark"
      data-status={status}
      className={cn("inline-flex size-[18px] shrink-0 transition-colors duration-300", tone[status], className)}
      {...props}
    >
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="size-full">
        {dots.map(({ x, y, i, away, turn }) => {
          const on = picture[i] === "#"
          const moving = on && status === "running"
          return (
            <circle
              key={i}
              cx={10 + x * 4}
              cy={10 + y * 4}
              r="1.75"
              style={{
                transitionDelay: `${away * 45}ms`,
                animationDelay: moving ? `${(turn - 1) * 1100}ms` : `${away * 90}ms`,
              }}
              className={cn(
                "origin-center [transform-box:fill-box] transition-[opacity,scale] duration-300 ease-agent",
                on ? "scale-100 opacity-100" : "scale-[0.55] opacity-[0.18]",
                moving && "animate-[agent-chase_1.1s_linear_infinite]",
                on && status === "waiting" && "animate-[agent-beat_1.6s_ease-in-out_infinite]",
                "motion-reduce:animate-none motion-reduce:transition-none",
              )}
            />
          )
        })}
      </svg>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  )
}
