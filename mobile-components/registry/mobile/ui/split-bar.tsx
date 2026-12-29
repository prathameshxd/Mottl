"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface SplitBarItem {
  id: string
  label: string
  icon: React.ReactNode
  /** A small number, such as unread messages. */
  count?: number
}

export interface SplitBarProps {
  tabs: SplitBarItem[]
  value: string
  onValueChange: (id: string) => void
  /** Colours of the current piece, as classes. */
  active?: string
  label?: string
  className?: string
}

const ROUND = 32
const TIGHT = 8

/** One solid bar until you touch it. The current tab breaks off, and the pieces beside it round over and close up again. */
export function SplitBar({ tabs, value, onValueChange, active = "bg-primary text-primary-foreground", label = "Main", className }: SplitBarProps) {
  const at = Math.max(0, tabs.findIndex((t) => t.id === value))
  return (
    <nav data-slot="split-bar" aria-label={label} className={cn("flex h-16 w-full select-none drop-shadow-[0_14px_18px_rgb(0_0_0/0.16)]", className)}>
      {tabs.map((tab, i) => {
        const on = i === at
        const left = i === 0 || on || i - 1 === at ? ROUND : TIGHT
        const right = i === tabs.length - 1 || on || i + 1 === at ? ROUND : TIGHT
        return (
          <button
            key={tab.id}
            type="button"
            aria-label={tab.count ? `${tab.label}, ${tab.count} new` : tab.label}
            aria-current={on ? "page" : undefined}
            onClick={() => {
              if (on) return
              tick()
              onValueChange(tab.id)
            }}
            style={{ flexGrow: on ? 2.3 : 1, borderRadius: `${left}px ${right}px ${right}px ${left}px`, marginLeft: i === 0 ? 0 : on || i - 1 === at ? 8 : 2 }}
            className={cn(
              "group relative flex min-w-0 basis-0 items-center justify-center overflow-hidden text-[15px] font-semibold outline-none transition-[flex-grow,border-radius,margin,background-color,color] duration-[520ms] ease-spring focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-6",
              on ? active : "bg-popover text-popover-foreground/70 hover:text-popover-foreground",
            )}
          >
            <span className="relative transition-[rotate,scale] duration-500 ease-bounce group-active:-rotate-12 group-active:scale-75 group-active:duration-100 motion-reduce:transition-none">
              {tab.icon}
              {tab.count && !on ? <span className="absolute -right-2 -top-1.5 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-destructive-solid px-1 text-[11px] font-bold text-destructive-foreground">{tab.count}</span> : null}
            </span>
            <span className={cn("grid transition-[grid-template-columns,opacity,margin] duration-[520ms] ease-spring motion-reduce:transition-none", on ? "ml-2 grid-cols-[1fr] opacity-100" : "ml-0 grid-cols-[0fr] opacity-0")}>
              <span className="overflow-hidden whitespace-nowrap">{tab.label}</span>
            </span>
          </button>
        )
      })}
    </nav>
  )
}
