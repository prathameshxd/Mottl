"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface SpotlightBarItem {
  id: string
  label: string
  icon: React.ReactNode
}

export interface SpotlightBarProps {
  tabs: SpotlightBarItem[]
  value: string
  onValueChange: (id: string) => void
  /** Colour of the light. */
  light?: string
  label?: string
  className?: string
}

/** A dark bar with one lamp. It slides along its rail, flickers on, and the icon under it catches the light. */
export function SpotlightBar({ tabs, value, onValueChange, light = "#ffe3a3", label = "Main", className }: SpotlightBarProps) {
  const at = Math.max(0, tabs.findIndex((t) => t.id === value))
  const beam = React.useRef<HTMLSpanElement>(null)
  const last = React.useRef(at)

  React.useEffect(() => {
    if (last.current === at) return
    // The beam leans back while the lamp travels, then swings to rest.
    const lean = Math.sign(at - last.current) * -16
    last.current = at
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    beam.current?.animate(
      [
        { opacity: 0.25, transform: "skewX(0deg)" },
        { opacity: 0.12, transform: `skewX(${lean}deg)`, offset: 0.3 },
        { opacity: 1, transform: `skewX(${-lean * 0.5}deg)`, offset: 0.55 },
        { opacity: 0.45, offset: 0.62 },
        { opacity: 1, transform: `skewX(${lean * 0.2}deg)`, offset: 0.75 },
        { opacity: 1, transform: "skewX(0deg)" },
      ],
      { duration: 720, easing: "ease-out" },
    )
  }, [at])

  return (
    <nav
      data-slot="spotlight-bar"
      aria-label={label}
      style={{ "--light": light } as React.CSSProperties}
      className={cn("relative h-[4.75rem] w-full select-none overflow-hidden rounded-[1.75rem] bg-[#151515] px-3 text-white shadow-[0_20px_40px_-18px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(255_255_255/0.09)]", className)}
    >
      <div className="relative flex h-full">
        <span
          aria-hidden="true"
          style={{ width: `${100 / tabs.length}%`, transform: `translateX(${at * 100}%)` }}
          className="pointer-events-none absolute inset-y-0 left-0 grid justify-items-center transition-transform duration-[560ms] ease-spring motion-reduce:transition-none"
        >
          <span ref={beam} className="absolute inset-0 origin-top">
            <span className="absolute left-1/2 top-0 h-full w-[4.75rem] -translate-x-1/2 bg-linear-to-b from-(--light) to-transparent opacity-40 blur-[1.5px] [clip-path:polygon(33%_0,67%_0,100%_100%,0_100%)]" />
            <span className="absolute bottom-1.5 left-1/2 h-3 w-14 -translate-x-1/2 rounded-[50%] bg-(--light) opacity-25 blur-[5px]" />
          </span>
          <span className="absolute top-0 h-[5px] w-8 rounded-b-full bg-(--light)" />
        </span>
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            aria-label={tab.label}
            aria-current={i === at ? "page" : undefined}
            onClick={() => {
              if (i === at) return
              tick()
              onValueChange(tab.id)
            }}
            className="group relative grid min-w-0 flex-1 place-items-center outline-none before:absolute before:inset-x-1 before:inset-y-2.5 before:rounded-2xl focus-visible:before:ring-2 focus-visible:before:ring-white [&_svg]:size-[1.6rem]"
          >
            <span className={cn("transition-[color,opacity,translate,scale] duration-500 ease-bounce group-active:scale-75 group-active:duration-100 motion-reduce:transition-none", i === at ? "translate-y-0.5 scale-110 text-(--light) delay-150" : "opacity-55 group-hover:opacity-90")}>{tab.icon}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
