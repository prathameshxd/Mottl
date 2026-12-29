"use client"

import * as React from "react"
import { ChevronsLeftRight } from "lucide-react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface BeforeAfterProps {
  label: string
  before: React.ReactNode
  after: React.ReactNode
  beforeText?: string
  afterText?: string
  className?: string
}

/** Two versions of one picture. The edge between them is loose, so it leans and swings as you pull it. */
export function BeforeAfter({ label, before, after, beforeText = "Before", afterText = "After", className }: BeforeAfterProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const top = React.useRef<HTMLDivElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  const [at, setAt] = React.useState(50)
  const from = React.useRef(0)
  const now = React.useRef({ x: 500, lean: 0 })

  const draw = () => {
    const el = root.current
    if (!el || !top.current || !bar.current) return
    const { x, lean } = now.current
    const w = el.clientWidth
    const h = el.clientHeight
    const middle = (x / 1000) * w
    // How far the top and the bottom are from the middle.
    const off = Math.tan((lean * Math.PI) / 180) * (h / 2)
    top.current.style.clipPath = `polygon(-1px -1px, ${middle + off}px -1px, ${middle - off}px ${h + 1}px, -1px ${h + 1}px)`
    bar.current.style.transform = `translateX(${middle}px) rotate(${lean}deg)`
  }
  // Out of a thousand, so the spring has something to work with.
  const place = useSpring((x) => { now.current.x = x; draw() }, { start: 500, stiffness: 170, damping: 17 })
  const lean = useSpring((deg) => { now.current.lean = deg; draw() }, { stiffness: 120, damping: 7 })

  React.useEffect(() => {
    const el = root.current!
    const sized = new ResizeObserver(draw)
    sized.observe(el)
    // It shows that it moves, once.
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      watch.disconnect()
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
      place.to(500, 2200)
      lean.to(0, 90)
    }, { threshold: 0.6 })
    watch.observe(el)
    return () => {
      sized.disconnect()
      watch.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const go = (to: number) => {
    const next = Math.min(100, Math.max(0, to))
    lean.to(0, (next * 10 - place.value) * 0.35)
    place.to(next * 10)
    setAt(Math.round(next))
  }
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
  useDrag(root, {
    axis: "x",
    claim: () => void (from.current = place.value),
    move: (d) => {
      place.set(Math.min(1000, Math.max(0, from.current + (d.dx / root.current!.clientWidth) * 1000)))
      if (!calm()) lean.to(Math.max(-24, Math.min(24, d.vx * 0.018)))
      setAt(Math.round(place.value / 10))
    },
    end: () => lean.to(0),
  })
  const tag = "absolute bottom-4 rounded-full bg-neutral-950 px-4 py-2 font-medium text-white"

  return (
    <div
      ref={root}
      data-slot="before-after"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={at}
      aria-valuetext={`${at}% ${beforeText.toLowerCase()}`}
      onKeyDown={(e) => {
        const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key]
        if (!by) return
        e.preventDefault()
        go(at + by)
      }}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        go(((e.clientX - box.left) / box.width) * 100)
      }}
      className={cn("group relative isolate aspect-[4/3] w-full cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[1.75rem] bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", className)}
    >
      <div className="absolute inset-0 [&>img]:size-full [&>img]:object-cover">{after}<span className={cn(tag, "right-4")}>{afterText}</span></div>
      <div ref={top} className="absolute inset-0 [&>img]:size-full [&>img]:object-cover">{before}<span className={cn(tag, "left-4")}>{beforeText}</span></div>
      <div ref={bar} aria-hidden="true" className="absolute inset-y-0 left-0 w-0">
        <span className="absolute -inset-y-1/4 -left-[2px] w-1 bg-white shadow-[0_0_10px_rgb(0_0_0/0.35)]" />
        <span className="absolute left-0 top-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-white text-neutral-950 shadow-[0_6px_18px_-4px_rgb(0_0_0/0.5)] transition-[scale] duration-500 ease-bounce group-hover:scale-110 group-active:scale-90 motion-reduce:transition-none"><ChevronsLeftRight className="size-6" /></span>
      </div>
    </div>
  )
}
