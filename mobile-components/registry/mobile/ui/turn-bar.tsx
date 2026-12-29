"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface TurnBarItem {
  id: string
  label: string
  icon: React.ReactNode
  /** Colours of its other side, as classes. */
  className?: string
}

export interface TurnBarProps {
  tabs: TurnBarItem[]
  value: string
  onValueChange: (id: string) => void
  label?: string
  className?: string
}

const SIDE = 60

/** A row of blocks. The one you tap rolls over to show its name on a side with its own colour. */
export function TurnBar({ tabs, value, onValueChange, label = "Main", className }: TurnBarProps) {
  const face = "absolute inset-0 grid place-items-center rounded-2xl [backface-visibility:hidden]"
  return (
    <nav data-slot="turn-bar" aria-label={label} className={cn("flex w-full select-none gap-1.5 rounded-[1.6rem] bg-popover p-1.5 text-popover-foreground shadow-[0_18px_36px_-18px_rgb(0_0_0/0.45)]", className)}>
      {tabs.map((tab) => {
        const on = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            aria-label={tab.label}
            aria-current={on ? "page" : undefined}
            onClick={() => {
              if (on) return
              tick(12)
              onValueChange(tab.id)
            }}
            style={{ height: SIDE, perspective: 420 }}
            className={cn("group relative min-w-0 basis-0 rounded-2xl outline-none transition-[flex-grow] duration-[620ms] ease-spring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover motion-reduce:transition-none", on ? "grow-[1.7]" : "grow")}
          >
            <span aria-hidden="true" style={{ transform: `translateZ(${-SIDE / 2}px) rotateX(${on ? -90 : 0}deg)` }} className="absolute inset-0 transition-transform duration-[620ms] ease-spring [transform-style:preserve-3d] motion-reduce:transition-none">
              <span style={{ transform: `translateZ(${SIDE / 2}px)` }} className={cn(face, "bg-muted dark:bg-accent [&_svg]:size-6")}><span className="transition-[scale] duration-500 ease-bounce group-hover:scale-110 group-active:scale-75 motion-reduce:transition-none">{tab.icon}</span></span>
              <span style={{ transform: `rotateX(90deg) translateZ(${SIDE / 2}px)` }} className={cn(face, "whitespace-nowrap text-[15px] font-bold tracking-[-0.01em]", tab.className ?? "bg-primary text-primary-foreground")}>{tab.label}</span>
            </span>
          </button>
        )
      })}
    </nav>
  )
}
