"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { rubber, useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface LevelSliderProps {
  /** From 0 to 100. */
  value: number
  onValueChange: (value: number) => void
  label: string
  icon?: React.ReactNode
  /** Said by screen readers instead of the plain number. */
  valueText?: string
  /** Colours of the filled part and the icon on it, as classes. */
  fill?: string
  className?: string
}

/** A big slider you can work without looking. Drag from anywhere on it. Push past the end and it stretches. */
export function LevelSlider({ value, onValueChange, label, icon, valueText, fill = "bg-primary text-primary-foreground", className }: LevelSliderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const level = React.useRef<HTMLSpanElement>(null)
  const still = React.useRef<HTMLSpanElement>(null)
  const start = React.useRef(0)
  const held = React.useRef(false)
  const sent = React.useRef(value)

  const rise = useSpring((v) => {
    if (!level.current || !still.current) return
    level.current.style.transform = `translateY(${100 - v}%)`
    still.current.style.transform = `translateY(${v - 100}%)`
  }, { start: value, stiffness: 260, damping: 22 })

  const give = useSpring((v) => {
    if (!root.current) return
    const most = Math.abs(v) / 240
    root.current.style.transformOrigin = v > 0 ? "50% 100%" : "50% 0%"
    root.current.style.transform = v ? `scale(${1 - most * 0.55}, ${1 + most})` : ""
  }, { stiffness: 420, damping: 15 })

  React.useEffect(() => {
    if (!held.current) rise.to(value)
    sent.current = value
  }, [value, rise])

  function send(next: number) {
    const v = Math.round(Math.max(0, Math.min(100, next)))
    if (v === sent.current) return
    if (v === 0 || v === 100) tick(14)
    else if (Math.floor(v / 10) !== Math.floor(sent.current / 10)) tick(4)
    sent.current = v
    onValueChange(v)
  }

  useDrag(root, {
    axis: "y",
    claim: () => {
      held.current = true
      start.current = rise.value
    },
    move: ({ dy }) => {
      const to = start.current - (dy / root.current!.offsetHeight) * 100
      const v = Math.max(0, Math.min(100, to))
      rise.set(v)
      give.set(rubber((to - v) * 2, 34))
      send(v)
    },
    end: () => {
      held.current = false
      give.to(0)
    },
  })

  const mark = "absolute inset-x-0 bottom-6 grid place-items-center [&_svg]:size-7"
  return (
    <div
      ref={root}
      data-slot="level-slider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={valueText ?? `${value}%`}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        send(((box.bottom - e.clientY) / box.height) * 100)
      }}
      onKeyDown={(e) => {
        const by = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100 }[e.key]
        if (!by) return
        e.preventDefault()
        send(value + by)
        if (value + by > 100 || value + by < 0) { give.set(Math.sign(by) * 10); give.to(0) }
      }}
      className={cn("relative h-72 w-28 cursor-grab touch-none select-none overflow-hidden rounded-[2.25rem] bg-muted outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", className)}
    >
      <span aria-hidden="true" className={mark}>{icon}</span>
      {/* The same icon again, seen only where the fill covers it. */}
      <span ref={level} aria-hidden="true" className={cn("absolute inset-0 overflow-hidden", fill)}>
        <span ref={still} className="absolute inset-0"><span className={mark}>{icon}</span></span>
      </span>
    </div>
  )
}
