"use client"

import * as React from "react"
import { Undo2 } from "lucide-react"

import { cn } from "@/lib/utils"

export interface RewindMoment {
  id: string
  /** What the agent had just done. */
  label: string
  /** For example "11:04". */
  time: string
  /** How much happened, from 0 to 1. Sets the height of the column. */
  weight: number
}

export interface RewindProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Oldest first. */
  moments: RewindMoment[]
  /** Called when they choose to go back. Moments after this one should be undone. */
  onRewind?: (id: string) => void
}

const ROWS = 9

/** A run you can scrub through, then return to any moment of. */
export function Rewind({ moments, onRewind, className, ...props }: RewindProps) {
  const last = moments.length - 1
  const [picked, setPicked] = React.useState(last)
  const at = Math.min(picked, last)
  const moment = moments[at]
  const undone = last - at

  // Follow new moments as they come in, unless they are looking at an old one.
  const before = React.useRef(last)
  React.useEffect(() => {
    const previous = before.current
    before.current = last
    setPicked((p) => (p >= previous ? last : Math.min(p, last)))
  }, [last])

  if (!moment) return null
  return (
    <div
      data-slot="rewind"
      className={cn("rounded-2xl bg-card p-5 text-sm text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] dark:bg-muted", className)}
      {...props}
    >
      <div className="flex min-h-11 items-center gap-4">
        <p className="min-w-0 flex-1">
          <span className="block truncate font-medium">{moment.label}</span>
          <span className="tabular-nums text-muted-foreground">
            {moment.time}
            {undone ? `, ${undone} ${undone === 1 ? "step" : "steps"} back` : ", now"}
          </span>
        </p>
        <button
          type="button"
          disabled={!undone}
          onClick={() => onRewind?.(moment.id)}
          className={cn(
            "inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg bg-signal-solid px-3.5 font-medium text-signal-foreground outline-none transition-[opacity,scale] duration-300 ease-agent active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:active:scale-100 pointer-coarse:min-h-11",
            !undone && "invisible scale-95 opacity-0",
          )}
        >
          <Undo2 aria-hidden="true" className="size-4" />
          Go back here
        </button>
      </div>
      <div className="relative mt-5 rounded-lg has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-4 has-focus-visible:ring-offset-card">
        <div aria-hidden="true" className="flex items-end justify-between gap-px">
          {moments.map((m, i) => {
            const tall = Math.max(1, Math.round(m.weight * ROWS))
            return (
              <span key={m.id} className={cn("flex flex-1 flex-col items-center gap-[3px]", i === at && undone > 0 && "text-signal")}>
                {Array.from({ length: ROWS }, (_, row) => {
                  const on = ROWS - row <= tall
                  return (
                    <span
                      key={row}
                      className={cn(
                        "aspect-square w-full max-w-2 rounded-full bg-current transition-[opacity,scale] duration-200 ease-agent",
                        i > at ? (on ? "scale-75 opacity-20" : "scale-0 opacity-0") : on || (i === at && undone > 0) ? "opacity-100" : "scale-[0.4] opacity-20",
                      )}
                    />
                  )
                })}
              </span>
            )
          })}
        </div>
        <input
          type="range"
          min={0}
          max={last}
          value={at}
          onChange={(e) => setPicked(Number(e.target.value))}
          aria-label="Moment in the run"
          aria-valuetext={`${moment.time}, ${moment.label}`}
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
    </div>
  )
}
