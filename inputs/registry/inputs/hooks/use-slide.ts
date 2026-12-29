import * as React from "react"

export interface Slide {
  /** Where the pointer is inside the element, from 0 to 1. */
  x: number
  y: number
  /** True for the first point of a new touch. */
  first: boolean
}

/**
 * Follows a finger or mouse across an element, with 0 to 1 for where it is.
 * A finger that moves up or down is left alone, so the page still scrolls.
 * Pair it with the class "touch-pan-y", or pass "both" and use "touch-none".
 */
export function useSlide(onSlide: (slide: Slide) => void, onEnd?: () => void, axis: "x" | "both" = "x") {
  const from = React.useRef<{ x: number; y: number; held: boolean } | null>(null)
  const report = (e: React.PointerEvent<HTMLElement>, first: boolean) => {
    const b = e.currentTarget.getBoundingClientRect()
    const part = (at: number, size: number) => Math.max(0, Math.min(1, at / size))
    onSlide({ x: part(e.clientX - b.left, b.width), y: part(e.clientY - b.top, b.height), first })
  }
  const hold = (e: React.PointerEvent<HTMLElement>) => {
    from.current!.held = true
    e.currentTarget.setPointerCapture(e.pointerId)
    report(e, true)
  }
  return {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      if (e.button !== 0) return
      from.current = { x: e.clientX, y: e.clientY, held: false }
      if (e.pointerType !== "touch" || axis === "both") hold(e)
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const start = from.current
      if (!start) return
      if (start.held) return report(e, false)
      const across = Math.abs(e.clientX - start.x)
      if (across > 4 && across > Math.abs(e.clientY - start.y)) hold(e)
    },
    onPointerUp(e: React.PointerEvent<HTMLElement>) {
      if (!from.current) return
      if (!from.current.held) report(e, true)
      from.current = null
      onEnd?.()
    },
    onPointerCancel() {
      if (from.current?.held) onEnd?.()
      from.current = null
    },
  }
}

/** What a slider should do with a key: the new value, or null when the key isn't for it. */
export function slideKey(e: React.KeyboardEvent, value: number, { min, max, step, big = step * 10 }: { min: number; max: number; step: number; big?: number }) {
  const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }[e.key]
  const next = e.key === "Home" ? min : e.key === "End" ? max : by === undefined ? null : value + by
  if (next === null) return null
  e.preventDefault()
  return Math.max(min, Math.min(max, next))
}
