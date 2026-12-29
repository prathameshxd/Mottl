"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusMark, type AgentStatus } from "@/registry/agentic/ui/status-mark"

export interface ToolCallProps extends Omit<React.ComponentProps<"div">, "title"> {
  status: AgentStatus
  /** What the agent is doing, in plain words: "Read calendar". */
  title: string
  /** What it is acting on: a file, a query, an address. */
  target?: string
  /** A short result at the end of the row: "14 events", "1.2s". */
  meta?: React.ReactNode
  defaultOpen?: boolean
}

export function ToolCall({
  status,
  title,
  target,
  meta,
  defaultOpen = false,
  className,
  children,
  ...props
}: ToolCallProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const id = React.useId()
  const row = (
    <>
      <StatusMark status={status} />
      <span className="flex min-w-0 flex-col @sm:flex-row @sm:items-baseline @sm:gap-2">
        <span className="truncate font-medium text-foreground @sm:shrink-0">{title}</span>
        {target ? <span className="truncate text-muted-foreground">{target}</span> : null}
      </span>
      <span
        aria-hidden="true"
        className={cn("h-[15px] min-w-0 flex-1 text-foreground", status === "running" && "agent-dots agent-dots-moving")}
      />
      {meta ? (
        <span className={cn("shrink-0 text-[13px] tabular-nums", status === "failed" ? "text-destructive" : "text-muted-foreground")}>
          {meta}
        </span>
      ) : null}
    </>
  )
  const layout = "flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-sm"

  return (
    <div data-slot="tool-call" data-status={status} className={cn("@container min-w-0", className)} {...props}>
      {children ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            className={cn(
              layout,
              "outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            )}
          >
            {row}
            <ChevronDown
              aria-hidden="true"
              className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-agent", open && "rotate-180")}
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
            <div className="min-w-0 overflow-hidden">
              <div className="pb-3.5 pl-[2.875rem] pr-4 text-[13px] leading-relaxed text-muted-foreground">{children}</div>
            </div>
          </div>
        </>
      ) : (
        <div className={layout}>{row}</div>
      )}
    </div>
  )
}

/** Holds several calls as one object, divided by hairlines. */
export function ToolCallList({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="tool-call-list"
      className={cn("divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_32px_-20px_rgb(0_0_0/0.16)]", className)}
      {...props}
    />
  )
}
