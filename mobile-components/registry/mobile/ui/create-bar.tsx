"use client"

import * as React from "react"
import { Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface CreateBarItem {
  id: string
  label: string
  icon: React.ReactNode
}
export interface CreateBarAction {
  label: string
  icon: React.ReactNode
  onSelect: () => void
  /** Its colours, as classes. */
  className?: string
}

export interface CreateBarProps {
  /** An even number of tabs. Half sit on each side of the button. */
  tabs: CreateBarItem[]
  value: string
  onValueChange: (id: string) => void
  /** Two to four things people can make. */
  actions: CreateBarAction[]
  open: boolean
  onOpenChange: (open: boolean) => void
  createLabel?: string
  label?: string
  className?: string
}

const TALL = 104

/** Tabs with one big button between them. Press it and the bar itself swells to hold what you can make. */
export function CreateBar({ tabs, value, onValueChange, actions, open, onOpenChange, createLabel = "Create", label = "Main", className }: CreateBarProps) {
  const root = React.useRef<HTMLElement>(null)
  const plus = React.useRef<HTMLButtonElement>(null)
  const tray = React.useRef<HTMLDivElement>(null)
  const half = Math.ceil(tabs.length / 2)

  React.useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && onOpenChange(false)
    document.addEventListener("pointerdown", away)
    return () => document.removeEventListener("pointerdown", away)
  }, [open, onOpenChange])

  const tab = (t: CreateBarItem) => {
    const on = t.id === value
    return (
      <button
        key={t.id}
        type="button"
        aria-label={t.label}
        aria-current={on ? "page" : undefined}
        onClick={() => {
          onOpenChange(false)
          if (on) return
          tick()
          onValueChange(t.id)
        }}
        className="group relative grid h-full min-w-0 flex-1 place-items-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-6"
      >
        <span className={cn("transition-[translate,scale,opacity] duration-500 ease-bounce group-active:scale-75 group-active:duration-100 motion-reduce:transition-none", on ? "-translate-y-1" : "opacity-55 group-hover:opacity-100")}>{t.icon}</span>
        <span aria-hidden="true" className={cn("absolute bottom-3 size-1.5 rounded-full bg-current transition-[scale] duration-500 ease-bounce motion-reduce:transition-none", on ? "scale-100" : "scale-0")} />
      </button>
    )
  }

  return (
    <nav
      ref={root}
      data-slot="create-bar"
      data-open={open}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return
        e.stopPropagation()
        onOpenChange(false)
        plus.current?.focus()
      }}
      className={cn("w-full select-none rounded-[2.1rem] bg-popover text-popover-foreground shadow-[0_24px_44px_-20px_rgb(0_0_0/0.5)]", className)}
    >
      <div ref={tray} inert={!open} style={{ height: open ? TALL : 0 }} className="overflow-hidden transition-[height] duration-[560ms] ease-spring motion-reduce:transition-none">
        <div role="group" aria-label={createLabel} style={{ height: TALL }} className="flex gap-2 p-2.5 pb-0">
          {actions.map((a, i) => (
            <button
              key={a.label}
              type="button"
              onClick={() => {
                tick(12)
                onOpenChange(false)
                plus.current?.focus({ preventScroll: true })
                a.onSelect()
              }}
              style={{ transitionDelay: open ? `${60 + i * 45}ms` : "0ms" }}
              className={cn(
                "flex min-w-0 flex-1 flex-col justify-between rounded-[1.6rem] p-3.5 text-left text-[15px] font-semibold outline-none transition-[translate,scale,opacity] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-6",
                a.className ?? "bg-muted dark:bg-accent",
                open ? "" : "translate-y-10 scale-75 opacity-0",
              )}
            >
              {a.icon}
              <span className="truncate">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex h-[4.25rem] items-center px-2">
        {tabs.slice(0, half).map(tab)}
        <button
          ref={plus}
          type="button"
          aria-label={open ? "Close" : createLabel}
          aria-expanded={open}
          onClick={() => {
            tick(12)
            onOpenChange(!open)
          }}
          className="mx-1.5 grid size-[3.25rem] shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.82] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover motion-reduce:transition-none"
        >
          <Plus aria-hidden="true" className={cn("size-6 transition-transform duration-[560ms] ease-bounce motion-reduce:transition-none", open && "rotate-[135deg]")} strokeWidth={2.4} />
        </button>
        {tabs.slice(half).map(tab)}
      </div>
    </nav>
  )
}
