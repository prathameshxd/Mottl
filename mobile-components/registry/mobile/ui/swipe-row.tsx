"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { rubber, useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface SwipeAction {
  label: string
  icon: React.ReactNode
  onAct: () => void
  /** Its colours, as classes. */
  className?: string
  /** The row leaves the list, so it slides out before onAct runs. */
  removes?: boolean
}

export interface SwipeRowProps {
  children: React.ReactNode
  /** Shown when you swipe right. */
  leading?: SwipeAction
  /** Shown when you swipe left. A long swipe runs the last one. */
  trailing?: SwipeAction[]
  className?: string
}

const WIDE = 76

/** A list row with actions behind it. Swipe a little to see them, or all the way to run the main one. */
export function SwipeRow({ children, leading, trailing = [], className }: SwipeRowProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const front = React.useRef<HTMLDivElement>(null)
  const left = React.useRef<HTMLDivElement>(null)
  const right = React.useRef<HTMLDivElement>(null)
  const start = React.useRef(0)
  const over = React.useRef(false)
  const open = -WIDE * trailing.length

  const slide = useSpring((x) => {
    if (!front.current) return
    front.current.style.transform = x ? `translateX(${x}px)` : ""
    if (left.current) left.current.style.width = `${Math.max(0, x)}px`
    if (right.current) right.current.style.width = `${Math.max(0, -x)}px`
  }, { stiffness: 340, damping: 30 })

  // One row open at a time: a press anywhere else closes this one.
  React.useEffect(() => {
    const away = (e: PointerEvent) => slide.value && !root.current?.contains(e.target as Node) && slide.to(0)
    document.addEventListener("pointerdown", away)
    return () => document.removeEventListener("pointerdown", away)
  }, [slide])

  function arm(on: boolean) {
    if (over.current === on) return
    over.current = on
    root.current?.toggleAttribute("data-armed", on)
    tick(12)
  }

  function run(action: SwipeAction, way: number, push?: number) {
    root.current?.removeAttribute("data-armed")
    over.current = false
    if (!action.removes) {
      slide.to(0, push)
      return action.onAct()
    }
    const el = root.current!
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return action.onAct()
    slide.to(way * el.offsetWidth, push)
    el.animate([{ height: `${el.offsetHeight}px` }, { height: `${el.offsetHeight}px`, offset: 0.35 }, { height: "0px" }], { duration: 420, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)", fill: "forwards" }).finished.then(action.onAct, () => {})
  }

  useDrag(root, {
    axis: "x",
    claim: ({ dx }) => {
      if (!slide.value && (dx > 0 ? !leading : !trailing.length)) return false
      start.current = slide.value
    },
    move: ({ dx }) => {
      const x = start.current + dx
      const wide = root.current!.offsetWidth
      const stuck = x > 0 ? !leading : !trailing.length
      slide.set(stuck ? rubber(x, 24) : x)
      arm(!stuck && Math.abs(x) > wide * 0.56)
    },
    end: ({ vx }) => {
      const x = slide.value
      const main = x > 0 ? leading : trailing.at(-1)
      if (over.current && main) return run(main, Math.sign(x), vx)
      slide.to(x + vx * 0.12 < open / 2 ? open : 0, vx)
    },
  })

  const button = (action: SwipeAction, main: boolean, side: "left" | "right") => (
    <button
      key={action.label}
      type="button"
      onClick={() => run(action, side === "left" ? 1 : -1)}
      className={cn(
        "flex min-w-0 basis-0 flex-col items-center justify-center gap-1 overflow-hidden text-[13px] font-medium outline-none transition-[flex-grow] duration-300 ease-agent focus-visible:underline motion-reduce:transition-none [&_svg]:size-[1.35rem]",
        main ? "grow group-data-armed/row:[&>span]:scale-115" : "grow group-data-armed/row:grow-0",
        action.className ?? "bg-primary text-primary-foreground",
      )}
    >
      <span className="flex flex-col items-center gap-1 whitespace-nowrap transition-transform duration-500 ease-bounce motion-reduce:transition-none">{action.icon}{action.label}</span>
    </button>
  )

  return (
    <div
      ref={root}
      data-slot="swipe-row"
      onFocus={(e) => {
        // Reached with the keyboard, the actions come out by themselves.
        if (!e.target.matches(":focus-visible")) return
        if (right.current?.contains(e.target)) slide.to(open)
        else if (left.current?.contains(e.target)) slide.to(WIDE)
      }}
      onBlur={(e) => !front.current?.contains(e.target) && !root.current?.contains(e.relatedTarget) && slide.to(0)}
      className={cn("group/row relative touch-pan-y select-none overflow-hidden", className)}
    >
      {leading ? <div ref={left} className="absolute inset-y-0 left-0 flex w-0 overflow-hidden">{button(leading, true, "left")}</div> : null}
      {trailing.length ? <div ref={right} className="absolute inset-y-0 right-0 flex w-0 overflow-hidden">{trailing.map((a, i) => button(a, i === trailing.length - 1, "right"))}</div> : null}
      <div ref={front} className="relative bg-background">{children}</div>
    </div>
  )
}
