"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusMark, type AgentStatus } from "@/registry/agentic/ui/status-mark"

export interface PlanStep {
  id: string
  title: string
  status: AgentStatus
  /** A short line under the step: a result, or why it failed. */
  note?: string
}

export interface PlanProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: string
  steps: PlanStep[]
  defaultOpen?: boolean
  /** Buttons under the steps, for example "Start" and "Change plan". */
  footer?: React.ReactNode
}

const tones: Record<AgentStatus, string> = {
  queued: "text-foreground",
  running: "text-foreground",
  waiting: "text-signal",
  done: "text-foreground",
  failed: "text-destructive",
}

export function Plan({ title, steps, defaultOpen = true, footer, className, ...props }: PlanProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const id = React.useId()
  const done = steps.filter((s) => s.status === "done").length
  const current = steps.find((s) => s.status === "running" || s.status === "waiting" || s.status === "failed")

  return (
    <section
      data-slot="plan"
      aria-labelledby={`${id}-title`}
      className={cn("overflow-hidden rounded-2xl border border-border bg-card text-sm shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_32px_-20px_rgb(0_0_0/0.16)]", className)}
      {...props}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="block w-full px-4 pb-3.5 pt-3 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="flex min-h-6 items-center gap-3">
        <span className="flex min-w-0 flex-1 items-baseline gap-2">
          <span id={`${id}-title`} className="truncate font-medium">{title}</span>
          {!open && current ? <span className="truncate text-muted-foreground">{current.title}</span> : null}
        </span>
        <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
          {done} of {steps.length}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-agent", open && "rotate-180")}
        />
        </span>
        <span aria-hidden="true" className="mt-2.5 flex gap-[5px]">
          {steps.map((s) => (
            <span key={s.id} className="relative h-[15px] flex-1">
              <span className="agent-dots absolute inset-0 text-input" />
              <span
                className={cn(
                  "agent-dots absolute inset-0 transition-[clip-path,color] duration-700 ease-agent motion-reduce:transition-none",
                  tones[s.status],
                  s.status === "queued" ? "[clip-path:inset(0_100%_0_0)]" : "[clip-path:inset(0)]",
                  s.status === "running" && "agent-dots-moving",
                )}
              />
            </span>
          ))}
        </span>
      </button>
      <div
        id={id}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-agent motion-reduce:transition-none",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <ol className="px-4 pb-3">
            {steps.map((step) => (
              <li
                key={step.id}
                aria-current={step === current ? "step" : undefined}
                className="flex gap-3 py-1.5"
              >
                <StatusMark status={step.status} className="mt-0.5" />
                <div className="min-w-0">
                  <p
                    className={cn(
                      "transition-colors duration-300",
                      step === current ? "font-medium text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {step.title}
                  </p>
                  {step.note ? (
                    <p className={cn("text-[13px]", step.status === "failed" ? "text-destructive" : "text-muted-foreground")}>
                      {step.note}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          {footer ? <div className="flex flex-wrap gap-2 px-4 pb-4 pt-1">{footer}</div> : null}
        </div>
      </div>
    </section>
  )
}
