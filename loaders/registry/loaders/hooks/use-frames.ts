"use client"

import * as React from "react"

/** Draws one frame. Times are in seconds. Return true when nothing moves any more: it then rests until the next render. */
type Draw = (t: number, dt: number, calm: boolean) => boolean | void

/**
 * Calls `draw` once per frame while the element can be seen. With reduced motion it is called
 * once per render, and `calm` is true: draw the end state then, without a way to it.
 */
export function useFrames(ref: React.RefObject<Element | null>, draw: Draw) {
  const live = React.useRef(draw)
  const wake = React.useRef(() => {})
  live.current = draw
  React.useLayoutEffect(() => wake.current())
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const quiet = matchMedia("(prefers-reduced-motion: reduce)")
    let [frame, last, time, seen] = [0, 0, 0, false]
    const step = (now: number) => {
      const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 1 / 60
      last = now
      time += dt
      frame = live.current(time, dt, false) ? 0 : requestAnimationFrame(step)
    }
    wake.current = () => {
      if (quiet.matches) live.current(0, 1, true)
      else if (seen && !frame) {
        last = 0
        frame = requestAnimationFrame(step)
      }
    }
    wake.current()
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const change = () => {
      stop()
      wake.current()
    }
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      change()
    })
    sight.observe(el)
    quiet.addEventListener("change", change)
    return () => {
      stop()
      wake.current = () => {}
      sight.disconnect()
      quiet.removeEventListener("change", change)
    }
  }, [ref])
}

/** A number on a spring. Give it a goal each frame and it swings there. */
export class Spring {
  x: number
  v = 0
  private pull: number
  private drag: number
  constructor(x: number, pull = 260, drag = 18) {
    this.x = x
    this.pull = pull
    this.drag = drag
  }
  to(goal: number, dt: number) {
    // Small steps, because a stiff spring blows up on a slow frame.
    for (let left = dt; left > 0; left -= 1 / 120) {
      const d = Math.min(left, 1 / 120)
      this.v += ((goal - this.x) * this.pull - this.v * this.drag) * d
      this.x += this.v * d
    }
    return this.x
  }
  set(x: number) {
    this.v = 0
    return (this.x = x)
  }
  /** Whether it has come to rest there. */
  at(goal: number) {
    return Math.abs(this.x - goal) < 0.002 && Math.abs(this.v) < 0.02
  }
}
