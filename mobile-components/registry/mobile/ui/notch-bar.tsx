"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface NotchBarItem {
  id: string
  label: string
  icon: React.ReactNode
}

export interface NotchBarProps {
  /** Three to five tabs. */
  tabs: NotchBarItem[]
  value: string
  onValueChange: (id: string) => void
  /** Colours of the ball, as classes. */
  ball?: string
  label?: string
  className?: string
}

const TALL = 72
const EDGE = 32
const HALF = 47

/** A bar that makes room. The current tab floats in a notch, ducks under the bar, and comes up somewhere else. */
export function NotchBar({ tabs, value, onValueChange, ball = "bg-primary text-primary-foreground", label = "Main", className }: NotchBarProps) {
  const root = React.useRef<HTMLElement>(null)
  const shape = React.useRef<SVGPathElement>(null)
  const float = React.useRef<HTMLSpanElement>(null)
  const wide = React.useRef(0)
  const at = Math.max(0, tabs.findIndex((t) => t.id === value))
  const now = React.useRef(at)
  now.current = at
  const centre = (i: number) => EDGE + ((wide.current - EDGE * 2) / tabs.length) * (i + 0.5)

  const slide = useSpring((x, speed) => {
    const w = wide.current
    if (!w || !shape.current || !float.current) return
    // The faster it goes, the deeper the ball ducks and the flatter the notch.
    const up = 1 - Math.min(1, Math.abs(speed) / 620)
    const deep = 38 * up
    const from = Math.max(6, x - HALF)
    const to = Math.min(w - 6, x + HALF)
    const left = Math.min(24, from)
    const right = Math.min(24, w - to)
    shape.current.setAttribute(
      "d",
      `M0 ${left}Q0 0 ${left} 0H${from}C${from + 20} 0 ${x - 31} ${deep} ${x} ${deep}S${to - 20} 0 ${to} 0H${w - right}Q${w} 0 ${w} ${right}V${TALL - 24}Q${w} ${TALL} ${w - 24} ${TALL}H24Q0 ${TALL} 0 ${TALL - 24}Z`,
    )
    float.current.style.transform = `translate(${x - 27}px, ${-29 + (1 - up) * 50}px) scale(${0.8 + up * 0.2})`
  }, { stiffness: 210, damping: 21 })

  React.useLayoutEffect(() => {
    const measure = () => {
      wide.current = root.current!.offsetWidth
      slide.set(centre(now.current))
    }
    measure()
    const watch = new ResizeObserver(() => root.current!.offsetWidth !== wide.current && measure())
    watch.observe(root.current!)
    return () => watch.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide, tabs.length])

  React.useEffect(() => {
    slide.to(centre(at))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, slide])

  return (
    <nav ref={root} data-slot="notch-bar" aria-label={label} style={{ height: TALL }} className={cn("relative w-full select-none text-popover-foreground", className)}>
      <span ref={float} aria-hidden="true" className={cn("absolute left-0 top-0 grid size-[54px] place-items-center rounded-full [&_svg]:size-6", ball)}>
        <span key={value} className="ui-pop">{tabs[at].icon}</span>
      </span>
      <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible text-popover drop-shadow-[0_16px_20px_rgb(0_0_0/0.18)]"><path ref={shape} fill="currentColor" /></svg>
      <div className="absolute inset-y-0 flex" style={{ insetInline: EDGE }}>
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            aria-current={i === at ? "page" : undefined}
            onClick={() => {
              if (i === at) return
              tick()
              onValueChange(tab.id)
            }}
            className="group relative flex min-w-0 flex-1 flex-col items-center justify-end pb-3 text-[13px] font-semibold outline-none before:absolute before:inset-1 before:rounded-2xl focus-visible:before:ring-2 focus-visible:before:ring-ring [&_svg]:size-6"
          >
            <span className={cn("absolute top-1/2 -translate-y-1/2 transition-[opacity,scale] duration-300 ease-agent group-active:scale-75 motion-reduce:transition-none", i === at ? "scale-50 opacity-0" : "opacity-65 group-hover:opacity-100")}>{tab.icon}</span>
            <span className={cn("transition-[opacity,translate] duration-300 ease-agent motion-reduce:transition-none", i === at ? "opacity-100 delay-150" : "translate-y-2 opacity-0")}>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
