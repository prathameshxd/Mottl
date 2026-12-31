"use client"

import * as React from "react"

export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
export const mix = (a: number, b: number, n: number) => a + (b - a) * n
/** Follows a finger past the end of its way, but less and less. */
export const stretch = (n: number, most: number) => (n / (Math.abs(n) + most)) * most

/** A number on a spring. */
export class Spring {
  speed = 0
  goal: number
  constructor(public now: number, public pull = 320, public drag = 26) {
    this.goal = now
  }
  /** Moves on by `dt` seconds. */
  step(dt: number) {
    for (let left = dt; left > 0; left -= 0.008) {
      const t = Math.min(left, 0.008)
      this.speed += ((this.goal - this.now) * this.pull - this.speed * this.drag) * t
      this.now += this.speed * t
    }
    if (this.resting) {
      this.now = this.goal
      this.speed = 0
    }
    return this.now
  }
  set(n: number) {
    this.now = this.goal = n
    this.speed = 0
  }
  get resting() {
    return Math.abs(this.goal - this.now) < 0.004 && Math.abs(this.speed) < 0.04
  }
}

export const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Gives back a function that starts the clock. `step` then runs for every frame until it returns true, so nothing
 * runs while all is at rest. With reduced motion it runs once and gets three seconds in one go: every spring
 * is at its goal straight away.
 */
export function useClock(step: (dt: number) => boolean | void) {
  const latest = React.useRef(step)
  const frame = React.useRef(0)
  React.useLayoutEffect(() => {
    latest.current = step
  })
  React.useEffect(() => () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])
  return React.useCallback(() => {
    if (frame.current) return
    if (isCalm()) return void latest.current(3)
    let last = performance.now() - 16
    const run = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.05)
      last = now
      frame.current = requestAnimationFrame(run)
      if (latest.current(dt)) {
        cancelAnimationFrame(frame.current)
        frame.current = 0
      }
    }
    frame.current = requestAnimationFrame(run)
  }, [])
}
