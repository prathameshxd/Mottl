"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface LiquidSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: React.ReactNode
  /** It fills the nearest positioned parent. Pass "fixed" to cover the whole screen. */
  className?: string
}

const ROOM = 90
const ROUND = 30

/** A sheet poured out of something thick. Its edge follows your thumb and slops back when you let go. */
export function LiquidSheet({ open, onOpenChange, title, children, className }: LiquidSheetProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const scrim = React.useRef<HTMLDivElement>(null)
  const path = React.useRef<SVGPathElement>(null)
  const grip = React.useRef<HTMLSpanElement>(null)
  const size = React.useRef({ w: 1, h: 1 })
  const thumb = React.useRef(0.5)
  const hold = React.useRef<{ y: number; at: number; time: number; speed: number } | null>(null)
  const back = React.useRef<HTMLElement | null>(null)
  const seen = React.useRef(false)
  const shown = React.useRef(open)
  shown.current = open
  const id = React.useId()

  const edge = useSpring((bend) => {
    const { w, h } = size.current
    let line = `M0 ${ROOM + ROUND}Q0 ${ROOM} ${ROUND} ${ROOM}`
    for (let i = 1; i < 28; i++) {
      const t = i / 28
      const near = Math.exp(-(((t - thumb.current) / 0.3) ** 2)) * Math.sin(Math.PI * t) ** 0.7
      line += `L${(ROUND + (w - ROUND * 2) * t).toFixed(1)} ${(ROOM + bend * near).toFixed(1)}`
    }
    path.current?.setAttribute("d", `${line}L${w - ROUND} ${ROOM}Q${w} ${ROOM} ${w} ${ROOM + ROUND}V${h + ROOM * 3}H0Z`)
    if (grip.current) grip.current.style.transform = `translateY(${bend * 0.8}px) scaleX(${1 + Math.abs(bend) / 90})`
  }, { stiffness: 210, damping: 9 })

  const slide = useSpring((y) => {
    if (panel.current) panel.current.style.transform = `translateY(${y}px)`
    if (scrim.current) scrim.current.style.opacity = String(Math.max(0, Math.min(1, 1 - y / size.current.h)))
    if (root.current) root.current.style.visibility = !shown.current && y >= size.current.h ? "hidden" : ""
  }, { start: 2000, stiffness: 230, damping: 25 })

  React.useLayoutEffect(() => {
    const box = panel.current!
    const measure = () => {
      size.current = { w: box.offsetWidth, h: box.offsetHeight }
      edge.set(0)
      if (!box.closest("[data-open=true]")) slide.set(size.current.h + ROOM)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    return () => watch.disconnect()
  }, [edge, slide])

  React.useEffect(() => {
    if (!open && !seen.current) return
    seen.current = true
    if (open) {
      back.current = document.activeElement as HTMLElement | null
      thumb.current = 0.5
      root.current!.style.visibility = ""
      edge.set(46)
      edge.to(0, -300)
      slide.to(0)
      panel.current?.focus({ preventScroll: true })
    } else {
      slide.to(size.current.h + ROOM)
      edge.to(0, -500)
      if (panel.current?.contains(document.activeElement)) back.current?.focus({ preventScroll: true })
    }
  }, [open, edge, slide])

  function release() {
    const from = hold.current
    if (!from) return
    hold.current = null
    if (slide.value > size.current.h * 0.4 || from.speed > 700) onOpenChange(false)
    else {
      slide.to(0)
      edge.to(0)
    }
  }

  return (
    <div ref={root} data-slot="liquid-sheet" data-open={open} inert={!open} className={cn("absolute inset-0 z-50 overflow-hidden", className)}>
      <div ref={scrim} onClick={() => onOpenChange(false)} className="absolute inset-0 bg-black/45" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation()
            onOpenChange(false)
          }
          if (e.key !== "Tab") return
          const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, select, textarea, [tabindex='0']")]
          const end = e.shiftKey ? stops[0] : stops.at(-1)
          if (stops.length && document.activeElement !== end && document.activeElement !== e.currentTarget) return
          e.preventDefault()
          ;(e.shiftKey ? stops.at(-1) : stops[0])?.focus()
        }}
        className="absolute inset-x-0 bottom-0 text-popover-foreground outline-none"
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-[calc(100%+15rem)] w-full overflow-visible text-popover" style={{ top: -ROOM }}>
          <path ref={path} fill="currentColor" />
        </svg>
        <div
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            hold.current = { y: e.clientY - slide.value, at: e.clientY, time: e.timeStamp, speed: 0 }
          }}
          onPointerMove={(e) => {
            const from = hold.current
            if (!from) return
            const box = e.currentTarget.getBoundingClientRect()
            const pull = e.clientY - from.y
            thumb.current = Math.max(0.12, Math.min(0.88, (e.clientX - box.left) / box.width))
            from.speed = ((e.clientY - from.at) / Math.max(1, e.timeStamp - from.time)) * 1000
            from.at = e.clientY
            from.time = e.timeStamp
            // The edge gives first, then the rest of the sheet comes along.
            slide.set(pull > 0 ? pull * 0.86 : 0)
            edge.set(pull > 0 ? 44 * (1 - Math.exp(-pull / 60)) : -78 * (1 - Math.exp(pull / 120)))
          }}
          onPointerUp={release}
          onPointerCancel={release}
          className="relative cursor-grab touch-none select-none px-6 pb-4 pt-14 active:cursor-grabbing"
        >
          <span ref={grip} aria-hidden="true" className="absolute left-1/2 top-3 -ml-5 h-1.5 w-10 rounded-full bg-current opacity-25" />
          <h2 id={id} className="text-2xl font-semibold tracking-[-0.03em]">{title}</h2>
        </div>
        <div className="relative px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  )
}
