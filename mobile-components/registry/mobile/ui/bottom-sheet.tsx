"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { rubber, useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface BottomSheetProps {
  /** Which stop it rests at, counted from the lowest. Null means closed. */
  point: number | null
  onPointChange: (point: number | null) => void
  /** The stops, as parts of the screen height, lowest first. */
  points?: number[]
  title: string
  /** Stays put while the rest scrolls. Shows the title if you leave it out. */
  header?: React.ReactNode
  children: React.ReactNode
  /** Dims the page and holds the focus, for when the sheet needs an answer. */
  modal?: boolean
  /** Can it be dragged away completely? */
  closable?: boolean
  /** It fills the nearest positioned parent. Pass "fixed" to cover the whole screen. */
  className?: string
}

/** A sheet with stops. Flick it and it lands where you threw it. At the top, its content scrolls. */
export function BottomSheet({ point, onPointChange, points = [0.3, 0.6, 0.92], title, header, children, modal = false, closable = true, className }: BottomSheetProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const scrim = React.useRef<HTMLDivElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const tall = React.useRef(0)
  const start = React.useRef(0)
  const back = React.useRef<HTMLElement | null>(null)
  const id = React.useId()
  const open = point !== null
  const last = points.length - 1
  const top = points[last]
  const full = point === last
  const now = React.useRef({ point, points })
  now.current = { point, points }

  const rest = (at: number | null) => (at === null ? top * tall.current + 40 : (top - points[at]) * tall.current)

  const slide = useSpring((y) => {
    if (!panel.current || !root.current) return
    const { point, points } = now.current
    const room = points[points.length - 1] * tall.current
    panel.current.style.transform = `translateY(${y}px)`
    if (scrim.current) scrim.current.style.opacity = String(Math.max(0, Math.min(1, 1.4 * (1 - y / (room || 1)))))
    root.current.style.visibility = point === null && y >= room ? "hidden" : ""
  }, { start: 3000, stiffness: 300, damping: 30 })

  React.useLayoutEffect(() => {
    const measure = () => {
      tall.current = root.current!.offsetHeight
      slide.set(rest(now.current.point))
    }
    measure()
    const watch = new ResizeObserver(() => root.current!.offsetHeight !== tall.current && measure())
    watch.observe(root.current!)
    return () => watch.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide])

  React.useEffect(() => {
    slide.to(rest(point))
    if (point !== last && scroller.current) scroller.current.scrollTop = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point, last, slide])

  React.useEffect(() => {
    if (!modal || !open) return
    back.current = document.activeElement as HTMLElement | null
    panel.current?.focus({ preventScroll: true })
    return () => back.current?.focus({ preventScroll: true })
  }, [modal, open])

  useDrag(panel, {
    axis: "y",
    claim: ({ dy, target }) => {
      const list = scroller.current!
      // At the top stop the list scrolls first. Pulling down from its start moves the sheet.
      if (full && list.contains(target) && (dy < 0 || list.scrollTop > 0)) return false
      start.current = slide.value
    },
    move: ({ dy }) => {
      const y = start.current + dy
      const low = closable ? Infinity : rest(0)
      slide.set(y < 0 ? rubber(y, 40) : y > low ? low + rubber(y - low, 40) : y)
    },
    end: ({ vy }) => {
      const aim = slide.value + vy * 0.16
      const stops: (number | null)[] = [...points.map((_, i) => i), ...(closable ? [null] : [])]
      const next = stops.reduce((a, b) => (Math.abs(rest(b) - aim) < Math.abs(rest(a) - aim) ? b : a))
      if (next !== point) {
        tick()
        onPointChange(next)
      }
      slide.to(rest(next), vy)
    },
  })

  return (
    <div ref={root} data-slot="bottom-sheet" data-point={point ?? "closed"} inert={!open} className={cn("pointer-events-none absolute inset-0 z-40 overflow-hidden", className)}>
      {modal ? <div ref={scrim} onClick={() => closable && onPointChange(null)} className="pointer-events-auto absolute inset-0 bg-black/50" /> : null}
      <div
        ref={panel}
        role="dialog"
        aria-modal={modal || undefined}
        aria-labelledby={id}
        tabIndex={-1}
        style={{ height: `${top * 100}%` }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && (closable || point)) {
            e.stopPropagation()
            onPointChange(closable ? null : 0)
          }
          if (e.key !== "Tab" || !modal) return
          const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, select, textarea, [tabindex='0']")]
          const end = e.shiftKey ? stops[0] : stops.at(-1)
          if (document.activeElement !== end && document.activeElement !== e.currentTarget) return
          e.preventDefault()
          ;(e.shiftKey ? stops.at(-1) : stops[0])?.focus()
        }}
        className="pointer-events-auto absolute inset-x-0 bottom-0 flex cursor-grab select-none flex-col rounded-t-[2rem] bg-popover text-popover-foreground shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.35)] outline-none active:cursor-grabbing after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-popover"
      >
        <button
          type="button"
          aria-label={full ? "Make the sheet smaller" : "Make the sheet bigger"}
          onClick={() => onPointChange(full ? 0 : (point ?? 0) + 1)}
          className="group mx-auto grid h-7 w-24 shrink-0 place-items-center rounded-full outline-none"
        >
          <span className="h-[5px] w-10 rounded-full bg-current opacity-20 transition-[width,opacity] duration-500 ease-spring group-hover:w-14 group-hover:opacity-40 group-focus-visible:opacity-100 group-focus-visible:ring-2 group-focus-visible:ring-ring motion-reduce:transition-none" />
        </button>
        <div className="shrink-0 px-5 pb-3">
          {header ? <><h2 id={id} className="sr-only">{title}</h2>{header}</> : <h2 id={id} className="text-2xl font-semibold tracking-[-0.03em]">{title}</h2>}
        </div>
        <div ref={scroller} className={cn("min-h-0 flex-1 px-5 pb-[max(2rem,env(safe-area-inset-bottom))]", full ? "overflow-y-auto [scrollbar-width:none]" : "overflow-hidden")}>
          {children}
        </div>
      </div>
    </div>
  )
}
