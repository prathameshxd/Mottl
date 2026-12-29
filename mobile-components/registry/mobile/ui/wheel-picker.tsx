"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { useDrag } from "@/registry/mobile/hooks/use-drag"

export interface WheelPickerProps {
  options: string[]
  value: string
  onValueChange: (value: string) => void
  label: string
  className?: string
}

const ROW = 48
const TURN = 23
const ROUND = ROW / ((TURN * Math.PI) / 180)

/** A drum you spin. It uses the phone's own scrolling, so it has the right weight, and stops on a choice. */
export function WheelPicker({ options, value, onValueChange, label, className }: WheelPickerProps) {
  const drum = React.useRef<HTMLDivElement>(null)
  const at = React.useRef(-1)
  const from = React.useRef(0)
  const quiet = React.useRef(true)
  const id = React.useId()
  const picked = Math.max(0, options.indexOf(value))

  const paint = React.useCallback(() => {
    const el = drum.current
    if (!el) return
    const now = el.scrollTop / ROW
    for (let i = 0; i < el.children.length; i++) {
      const away = i - now
      const row = el.children[i].firstElementChild as HTMLElement
      if (Math.abs(away) > 4) {
        row.style.opacity = "0"
        continue
      }
      const turn = (away * TURN * Math.PI) / 180
      const seen = Math.max(0, Math.cos(turn))
      row.style.transform = `translateY(${ROUND * Math.sin(turn) - away * ROW}px) perspective(600px) rotateX(${-away * TURN}deg) scale(${Math.abs(away) < 1 ? 1.18 - Math.abs(away) * 0.18 : 1})`
      row.style.opacity = String(Math.abs(away) < 0.5 ? 1 : 0.62 * seen ** 1.4)
    }
  }, [])

  const go = React.useCallback((i: number, smooth = true) => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    drum.current?.scrollTo({ top: i * ROW, behavior: smooth && !calm ? "smooth" : "instant" })
  }, [])

  React.useLayoutEffect(() => {
    if (at.current !== picked) {
      const first = at.current < 0
      at.current = picked
      go(picked, !first)
    }
    paint()
  }, [picked, go, paint])

  // Phones drag it by scrolling. This gives a mouse the same.
  useDrag(drum, {
    axis: "y",
    claim: ({ touch }) => {
      if (touch) return false
      from.current = drum.current!.scrollTop
      drum.current!.style.scrollSnapType = "none"
    },
    move: ({ dy }) => void (drum.current!.scrollTop = from.current - dy),
    end: ({ vy }) => {
      const el = drum.current!
      go(Math.max(0, Math.min(options.length - 1, Math.round((el.scrollTop - vy * 0.16) / ROW))))
      setTimeout(() => (el.style.scrollSnapType = ""), 500)
    },
  })

  return (
    <div
      ref={drum}
      data-slot="wheel-picker"
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${picked}`}
      onPointerDown={() => (quiet.current = false)}
      onWheel={() => (quiet.current = false)}
      onScroll={(e) => {
        paint()
        const next = Math.max(0, Math.min(options.length - 1, Math.round(e.currentTarget.scrollTop / ROW)))
        if (next === at.current || quiet.current) return
        at.current = next
        tick(5)
        onValueChange(options[next])
      }}
      onKeyDown={(e) => {
        const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5, Home: -options.length, End: options.length }[e.key]
        if (!step) return
        e.preventDefault()
        quiet.current = true
        onValueChange(options[Math.max(0, Math.min(options.length - 1, picked + step))])
      }}
      style={{ height: ROW * 5, paddingBlock: ROW * 2 }}
      className={cn("relative min-w-16 cursor-grab snap-y snap-mandatory select-none overflow-y-scroll overscroll-contain rounded-2xl outline-none [scrollbar-width:none] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-current", className)}
    >
      {options.map((o, i) => (
        <div key={o} id={`${id}-${i}`} role="option" aria-selected={i === picked} onClick={() => { quiet.current = false; go(i) }} style={{ height: ROW }} className="snap-center">
          <span className="grid h-full place-items-center whitespace-nowrap text-[1.7rem] font-semibold tabular-nums tracking-[-0.02em] will-change-transform">{o}</span>
        </div>
      ))}
    </div>
  )
}

/** Sets wheels side by side, with one band across the choice. */
export function WheelPickerGroup({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div role="group" className={cn("relative flex justify-center gap-1", className)} {...props}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-14 -translate-y-1/2 rounded-[1.25rem] bg-current/10" />
      {children}
    </div>
  )
}
