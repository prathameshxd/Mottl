"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { useDrag } from "@/registry/mobile/hooks/use-drag"

export interface TabBarItem {
  id: string
  label: string
  icon: React.ReactNode
  /** Something new is waiting there. */
  badge?: boolean
}

export interface TabBarProps {
  /** Three to five tabs. */
  tabs: TabBarItem[]
  value: string
  onValueChange: (id: string) => void
  /** Folds down to the current tab, for while people scroll. */
  compact?: boolean
  /** The folded bar was tapped. */
  onExpand?: () => void
  label?: string
  className?: string
}

const move = "duration-[520ms] ease-spring motion-reduce:transition-none"

/** A floating tab bar. The current tab opens to show its name, and the bar folds away while you read. */
export function TabBar({ tabs, value, onValueChange, compact = false, onExpand, label = "Main", className }: TabBarProps) {
  const row = React.useRef<HTMLDivElement>(null)
  const at = Math.max(0, tabs.findIndex((t) => t.id === value))

  // Slide along the bar and the tabs follow the thumb.
  useDrag(row, {
    axis: "x",
    claim: () => !compact,
    move: ({ x }) => {
      const box = row.current!.getBoundingClientRect()
      const next = tabs[Math.max(0, Math.min(tabs.length - 1, Math.floor(((x - box.left) / box.width) * tabs.length)))]
      if (next.id === value) return
      tick()
      onValueChange(next.id)
    },
  })

  return (
    <nav
      data-slot="tab-bar"
      data-compact={compact}
      aria-label={label}
      style={{ "--wide": compact ? "100%" : "7.25rem", "--slot": compact ? "0%" : `calc((100% - 7.25rem) / ${tabs.length - 1})` } as React.CSSProperties}
      className={cn(
        "h-16 touch-pan-y select-none rounded-full bg-popover p-1.5 text-popover-foreground shadow-[0_18px_40px_-14px_rgb(0_0_0/0.45),0_1px_3px_rgb(0_0_0/0.12)] transition-[width] dark:ring-1 dark:ring-white/10",
        move,
        compact ? "w-16" : "w-full",
        className,
      )}
    >
      <div ref={row} className="relative flex h-full">
        <span
          aria-hidden="true"
          style={{ left: `calc(var(--slot) * ${at})`, width: "var(--wide)" }}
          className={cn("absolute inset-y-0 rounded-full bg-primary transition-[left,width]", move)}
        />
        {tabs.map((tab, i) => {
          const on = i === at
          return (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.badge ? `${tab.label}, new` : tab.label}
              aria-current={on ? "page" : undefined}
              onFocus={(e) => compact && e.currentTarget.matches(":focus-visible") && onExpand?.()}
              onClick={() => {
                if (compact) return onExpand?.()
                if (on) return
                tick()
                onValueChange(tab.id)
              }}
              style={{ width: on ? "var(--wide)" : "var(--slot)" }}
              className={cn(
                "group relative flex h-full shrink-0 items-center justify-center overflow-hidden rounded-full text-[15px] font-semibold outline-none transition-[width,color,opacity] focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[1.4rem]",
                move,
                on ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                compact && !on && "opacity-0",
              )}
            >
              <span className="relative shrink-0 transition-transform duration-500 ease-bounce group-active:scale-75 group-active:duration-100 motion-reduce:transition-none">
                {tab.icon}
                {tab.badge && !on ? <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-love ring-2 ring-popover" /> : null}
              </span>
              <span className={cn("grid transition-[grid-template-columns,opacity,margin]", move, on && !compact ? "ml-2 grid-cols-[1fr] opacity-100" : "ml-0 grid-cols-[0fr] opacity-0")}>
                <span className="overflow-hidden whitespace-nowrap">{tab.label}</span>
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
