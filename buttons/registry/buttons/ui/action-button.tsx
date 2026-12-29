"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useWidth } from "@/registry/buttons/hooks/use-width"

type Stage = "idle" | "working" | "done" | "failed"

export interface ActionButtonProps extends Omit<React.ComponentProps<"button">, "onClick"> {
  /** Do the work here. A rejected promise shows the failed state. */
  onAction: () => Promise<unknown>
  icon?: React.ReactNode
  doneLabel?: string
  failedLabel?: string
  workingLabel?: string
}

/** One button for the whole job: it shrinks to a ring of dots, then opens again with the result. */
export function ActionButton({
  onAction,
  icon,
  children,
  doneLabel = "Done",
  failedLabel = "Try again",
  workingLabel = "Working",
  className,
  ...props
}: ActionButtonProps) {
  const [stage, setStage] = React.useState<Stage>("idle")
  const [face, width] = useWidth<HTMLSpanElement>()
  const alive = React.useRef(true)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  React.useEffect(() => {
    if (stage !== "done") return
    const t = setTimeout(() => setStage("idle"), 2200)
    return () => clearTimeout(t)
  }, [stage])

  async function run() {
    if (stage === "working" || stage === "done") return
    setStage("working")
    try {
      await onAction()
      if (alive.current) setStage("done")
    } catch {
      if (alive.current) setStage("failed")
    }
  }

  return (
    <button
      type="button"
      data-slot="action-button"
      data-stage={stage}
      aria-busy={stage === "working"}
      onClick={run}
      style={{ width }}
      className={cn(
        "relative inline-flex h-14 shrink-0 select-none items-center justify-center overflow-hidden rounded-full text-[17px] font-medium outline-none",
        "transition-[width,scale,background-color] duration-[600ms] ease-spring active:scale-[0.95] motion-reduce:transition-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40",
        stage === "failed" ? "animate-[ui-shake_420ms_ease-out] bg-destructive-solid text-destructive-foreground motion-reduce:animate-none" : "bg-primary text-primary-foreground",
        className,
      )}
      {...props}
    >
      <span ref={face} className="flex w-max shrink-0 items-center justify-center">
        {stage === "working" ? (
          <span key="working" className="relative size-14 ui-pop">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} aria-hidden="true" style={{ rotate: `${i * 45}deg` }} className="absolute inset-0">
                <span style={{ animationDelay: `${i * 110 - 880}ms` }} className="absolute left-1/2 top-[15px] -ml-[2.5px] size-[5px] animate-[ui-chase_880ms_linear_infinite] rounded-full bg-current" />
              </span>
            ))}
          </span>
        ) : (
          <span key={stage} className={cn("flex items-center gap-2.5 px-7 [&_svg]:size-5", stage !== "idle" && "ui-pop")}>
            {stage === "done" ? <Tick /> : stage === "idle" ? icon : null}
            {stage === "done" ? doneLabel : stage === "failed" ? failedLabel : children}
          </span>
        )}
      </span>
      <span role="status" className="sr-only">{stage === "working" ? workingLabel : stage === "done" ? doneLabel : ""}</span>
    </button>
  )
}

function Tick() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path pathLength={1} strokeDasharray="1" d="m4 12.5 5.2 5.2L20 7" className="animate-[ui-draw_420ms_120ms_var(--ease-agent)_both] motion-reduce:animate-none" />
    </svg>
  )
}
