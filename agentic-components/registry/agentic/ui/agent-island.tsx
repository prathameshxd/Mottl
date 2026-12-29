"use client"

import * as React from "react"
import { ChevronUp } from "lucide-react"

import { cn } from "@/lib/utils"
import { Morph } from "@/registry/agentic/ui/morph"
import { StatusMark, type AgentStatus } from "@/registry/agentic/ui/status-mark"

export interface AgentIslandProps {
  status: AgentStatus
  /** One short line: "Booking your train". */
  title: string
  /** A small fact at the end: "2 of 4", "0:12". */
  meta?: string
  /** What shows once it's open. */
  children: React.ReactNode
  defaultOpen?: boolean
  className?: string
}

/** Place it at the top or bottom of the screen, so work stays visible anywhere in the app. */
export function AgentIsland({ status, title, meta, children, defaultOpen = false, className }: AgentIslandProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const root = React.useRef<HTMLDivElement>(null)
  const pill = React.useRef<HTMLButtonElement>(null)
  const fold = React.useRef<HTMLButtonElement>(null)
  const id = React.useId()

  function toggle(next: boolean) {
    setOpen(next)
    // Wait for the other side to stop being inert.
    requestAnimationFrame(() => (next ? fold : pill).current?.focus({ preventScroll: true }))
  }

  React.useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  const mark = <StatusMark status={status} label="" className="text-current" />

  return (
    <div ref={root} data-slot="agent-island" className={cn("w-full", className)}>
      <Morph
        open={open}
        openWidth={380}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !open) return
          e.stopPropagation()
          toggle(false)
        }}
        closed={
          <button
            ref={pill}
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => toggle(true)}
            className="flex h-12 max-w-full items-center gap-3 rounded-[1.5rem] pl-4 pr-5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {mark}
            {/* A new key lets each new line rise into place. */}
            <span key={title} className="agent-rise min-w-0 truncate">{title}</span>
            {meta ? <span className="shrink-0 whitespace-nowrap tabular-nums opacity-75">{meta}</span> : null}
          </button>
        }
      >
        <div id={id} className="p-5 text-sm">
          <div className="flex items-center gap-3">
            {mark}
            <p className="min-w-0 flex-1 text-base font-semibold">{title}</p>
            <button
              ref={fold}
              type="button"
              aria-label="Fold away"
              onClick={() => toggle(false)}
              className="-m-1.5 grid size-9 shrink-0 place-items-center rounded-full bg-current/12 outline-none transition-[scale] duration-500 ease-bounce hover:scale-105 active:scale-90 active:duration-100 focus-visible:ring-2 focus-visible:ring-current motion-reduce:transition-none pointer-coarse:size-11"
            >
              <ChevronUp aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="mt-4">{children}</div>
        </div>
      </Morph>
      <span role="status" className="sr-only">{title}</span>
    </div>
  )
}
