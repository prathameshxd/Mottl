"use client"

import * as React from "react"

import { Spring, useGlass, write } from "@/registry/lab/hooks/use-glass"
import { cn } from "@/lib/utils"

export interface MercuryButtonProps {
  /** What it does, such as "Delete project". */
  children: string
  /** The two answers it splits into. */
  no?: string
  yes?: string
  /** Shown for a moment after yes. */
  done?: string
  onConfirm: () => void
  disabled?: boolean
  className?: string
}

const PAD = 40
const GAP = 26

/** Liquid metal. Press it and it pulls apart into two drops, no and yes, then flows back together. */
export function MercuryButton({ children, no = "Keep", yes = "Delete", done = "Deleted", onConfirm, disabled, className }: MercuryButtonProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const first = React.useRef<HTMLButtonElement>(null)
  const safe = React.useRef<HTMLButtonElement>(null)
  const [step, setStep] = React.useState<"ask" | "choose" | "done">("ask")
  const back = React.useRef(false)
  const [s] = React.useState(() => ({ open: new Spring(0, 120, 11), press: new Spring(0, 420, 15), x: new Spring(0, 150, 13), y: new Spring(0, 150, 13), ink: new Spring(0, 260, 32), age: 9, at: [0, 0], still: false, side: 0 }))
  const size = () => ({ w: root.current?.offsetWidth ?? 240, h: root.current?.offsetHeight ?? 64 })
  const { canvas, state, wake, repaint } = useGlass({
    ink: (c) => {
      const { w } = size()
      const x = (w + GAP) / 4 
      const k = Math.min(1, Math.max(0, s.ink.value))
      c.globalAlpha = Math.max(0, 1 - k * 2.2)
      write(c, root.current, step === "done" ? done : children, 0, 0, "#101114")
      c.globalAlpha = Math.max(0, k * 2 - 1)
      write(c, root.current, no, -x, 0, "#101114")
      write(c, root.current, yes, x, 0, "#c3121f")
    },
    frame: (dt, reduced) => {
      const moving = [s.open, s.press, s.x, s.y, s.ink].map((o) => o.step(dt, reduced)).some(Boolean)
      s.age += dt
      const { w, h } = size()
      const o = s.open.value
      const p = s.press.value
      // Two drops that start on top of each other.
      const half = (w - GAP) / 2
      const wide = w + (half - w) * Math.min(1.08, Math.max(0, o))
      const x = ((w + GAP) / 4) * o
      const tall = h - 4 - Math.sin(Math.min(1, Math.max(0, o)) * Math.PI) * 9
      const drop = (side: number) => {
        const on = o < 0.5 || s.side === side ? p : 0
        return { x: x * side, y: 0, z: 22 - on * 6, width: wide + on * 6, height: tall + on * 3, depth: 38 - on * 9, round: 999, dome: 0.5 }
      }
      return {
        moving: moving || (!reduced && s.age < 1.4),
        metal: 1,
        blend: 34,
        lean: [s.y.value * 0.2, s.x.value * 0.13, 0],
        shapes: [drop(-1), drop(1)],
        ripple: reduced ? undefined : { x: s.at[0], y: s.at[1], high: 1.5, age: s.age },
        shadow: 0.55,
      }
    },
  })
  React.useEffect(() => {
    s.open.to = s.ink.to = step === "choose" ? 1 : 0
    let raf = 0
    const fade = () => {
      repaint()
      if (s.ink.value !== s.ink.to) raf = requestAnimationFrame(fade)
    }
    fade()
    if (step === "choose") safe.current?.focus({ preventScroll: true })
    else if (back.current) first.current?.focus({ preventScroll: true })
    back.current = false
    const t = step === "done" ? setTimeout(() => setStep("ask"), 1900) : undefined
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t)
    }
  }, [step, s, repaint])

  const touch = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect()
    return [e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY]
  }
  const answer = (to: "ask" | "done") => {
    back.current = true
    if (to === "done") onConfirm()
    setStep(to)
  }
  const look = "absolute inset-y-0 rounded-full outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-current"
  const hide = state !== "failed" && "text-transparent"
  return (
    <div
      ref={root}
      data-slot="mercury-button"
      data-state={state}
      className={cn("relative inline-block h-16 min-w-64 select-none text-lg font-semibold tracking-[-0.01em]", disabled && "pointer-events-none opacity-45", className)}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return
        const { w, h } = size()
        const [x, y] = touch(e)
        s.x.to = (x / w) * 2
        s.y.to = (-y / h) * 2
        wake()
      }}
      onPointerDown={(e) => {
        s.at = touch(e)
        s.age = 0
        s.side = Math.sign(s.at[0]) || 1
        s.press.to = 1
        wake()
      }}
      onPointerUp={() => {
        s.press.to = 0
        wake()
      }}
      onPointerCancel={() => {
        s.press.to = 0
        wake()
      }}
      onPointerLeave={() => {
        s.x.to = s.y.to = s.press.to = 0
        wake()
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && step === "choose") answer("ask")
      }}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ inset: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)` }} />
      {step === "choose" ? (
        <div role="group" aria-label={children}>
          <button ref={safe} type="button" onClick={() => answer("ask")} className={cn(look, "left-0 w-[calc(50%-13px)]", hide)}>{no}</button>
          <button type="button" onClick={() => answer("done")} className={cn(look, "right-0 w-[calc(50%-13px)]", hide)}>{yes}</button>
        </div>
      ) : (
        <button ref={first} type="button" disabled={disabled} aria-disabled={step === "done"} onClick={() => step === "ask" && setStep("choose")} className={cn(look, "inset-x-0 w-full", hide)}>
          {step === "done" ? done : children}
        </button>
      )}
      <span role="status" className="sr-only">{step === "done" ? done : ""}</span>
    </div>
  )
}
