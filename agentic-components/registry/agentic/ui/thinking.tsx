"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusMark } from "@/registry/agentic/ui/status-mark"

export interface ThinkingProps extends React.ComponentProps<"div"> {
  /** True while the agent is still reasoning. */
  active?: boolean
  /** Seconds spent, shown once it has finished. */
  seconds?: number
  /** Replaces the built-in line, for example "Comparing calendars". */
  label?: string
  defaultOpen?: boolean
}

function duration(seconds: number) {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))}s`
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`
}

export function Thinking({
  active = false,
  seconds,
  label,
  defaultOpen = false,
  className,
  children,
  ...props
}: ThinkingProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const id = React.useId()
  const text =
    label ?? (active ? "Thinking" : seconds === undefined ? "Thought it through" : `Thought for ${duration(seconds)}`)
  const line = (
    <>
      <StatusMark status={active ? "running" : "done"} label="" className={active ? undefined : "text-muted-foreground"} />
      <span className={cn("truncate", active && "agent-sweep font-medium text-foreground")}>{text}</span>
    </>
  )

  return (
    <div data-slot="thinking" className={cn("text-sm text-muted-foreground", className)} {...props}>
      {children ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            className="group -mx-2 flex min-h-8 max-w-full items-center gap-2.5 rounded-md px-2 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
          >
            {line}
            <ChevronRight
              aria-hidden="true"
              className={cn("size-3.5 shrink-0 transition-transform duration-200 ease-agent", open && "rotate-90")}
            />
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
              <div className="max-w-[65ch] space-y-2 pb-2 pl-7 pt-1 leading-relaxed">{children}</div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex min-h-8 items-center gap-2.5">{line}</div>
      )}
    </div>
  )
}
