"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface DripTab {
  id: string
  label: string
  icon: React.ReactNode
}

export interface DripTabsProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  tabs: DripTab[]
  value: string
  onValueChange: (id: string) => void
}

const TALL = 72
const DROP = 25

/** A drop of ink marks the tab. It stretches, thins and snaps on its way, or follows your thumb. */
export function DripTabs({ tabs, value, onValueChange, className, ...props }: DripTabsProps) {
  const bar = React.useRef<HTMLElement>(null)
  const path = React.useRef<SVGPathElement>(null)
  const ends = React.useRef({ head: 0, tail: 0 })
  const hold = React.useRef<{ x: number; moved: boolean } | null>(null)
  const quiet = React.useRef(false)
  const [over, setOver] = React.useState<number | null>(null)
  const at = Math.max(0, tabs.findIndex((t) => t.id === value))
  const lit = over ?? at
  const middle = (i: number) => ((bar.current?.clientWidth ?? 0) / tabs.length) * (i + 0.5)

  function draw() {
    const { head, tail } = ends.current
    const far = Math.abs(head - tail)
    const way = Math.min(1, far / (DROP * 5))
    const small = DROP * (1 - way * 0.62)
    const neck = Math.max(0, small * (1 - way * 1.25))
    const mid = head + (tail - head) * 0.55
    const y = TALL / 2
    const turn = head >= tail ? 1 : 0
    path.current?.setAttribute(
      "d",
      `M${tail} ${y - small}C${mid} ${y - neck} ${mid} ${y - neck} ${head} ${y - DROP}A${DROP} ${DROP} 0 0 ${turn} ${head} ${y + DROP}C${mid} ${y + neck} ${mid} ${y + neck} ${tail} ${y + small}A${small} ${small} 0 0 ${turn} ${tail} ${y - small}Z`,
    )
  }
  const head = useSpring((x) => { ends.current.head = x; draw() }, { stiffness: 420, damping: 27 })
  const tail = useSpring((x) => { ends.current.tail = x; draw() }, { stiffness: 150, damping: 17 })

  const place = React.useRef(at)
  place.current = at
  React.useLayoutEffect(() => {
    const watch = new ResizeObserver(() => {
      head.set(middle(place.current))
      tail.set(middle(place.current))
    })
    watch.observe(bar.current!)
    return () => watch.disconnect()
  }, [head, tail, tabs.length])
  React.useEffect(() => {
    head.to(middle(at))
    tail.to(middle(at))
  }, [at, head, tail])

  function release() {
    const from = hold.current
    hold.current = null
    if (!from?.moved) return
    quiet.current = true
    setTimeout(() => (quiet.current = false))
    setOver(null)
    const next = over ?? at
    head.to(middle(next))
    tail.to(middle(next))
    if (next !== at) onValueChange(tabs[next].id)
  }

  return (
    <nav
      ref={bar}
      data-slot="drip-tabs"
      onPointerDown={(e) => {
        if (e.button === 0) hold.current = { x: e.clientX, moved: false }
      }}
      onPointerMove={(e) => {
        const from = hold.current
        if (!from) return
        if (!from.moved && Math.abs(e.clientX - from.x) < 8) return
        if (!from.moved) e.currentTarget.setPointerCapture(e.pointerId)
        from.moved = true
        const box = e.currentTarget.getBoundingClientRect()
        const x = Math.max(DROP + 6, Math.min(box.width - DROP - 6, e.clientX - box.left))
        head.to(x)
        tail.to(x)
        const next = Math.min(tabs.length - 1, Math.floor((x / box.width) * tabs.length))
        if (next !== lit) navigator.vibrate?.(6)
        setOver(next)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      className={cn("relative flex w-full touch-pan-y select-none rounded-full bg-card shadow-[0_18px_40px_-20px_rgb(0_0_0/0.5)] ring-1 ring-border", className)}
      style={{ height: TALL }}
      {...props}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-primary"><path ref={path} fill="currentColor" /></svg>
      {tabs.map((tab, i) => (
        <button
          key={tab.id}
          type="button"
          aria-label={tab.label}
          aria-current={i === at ? "page" : undefined}
          onClick={() => !quiet.current && onValueChange(tab.id)}
          className={cn(
            "relative grid min-w-0 flex-1 place-items-center rounded-full outline-none transition-[color,scale] duration-300 ease-spring focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-6",
            i === lit ? "scale-110 text-primary-foreground" : "text-muted-foreground",
          )}
        >
          {tab.icon}
        </button>
      ))}
    </nav>
  )
}
