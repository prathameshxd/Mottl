"use client"

import * as React from "react"

export const tau = Math.PI * 2
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
export const mix = (a: number, b: number, n: number) => a + (b - a) * n
export const smooth = (from: number, to: number, n: number) => {
  const x = clamp((n - from) / (to - from))
  return x * x * (3 - 2 * x)
}

/** A number on a spring. */
export class Spring {
  speed = 0
  constructor(public now: number, public pull = 120, public drag = 14) {}
  to(goal: number, dt: number) {
    for (let left = dt; left > 0; left -= 0.008) {
      const step = Math.min(left, 0.008)
      this.speed += ((goal - this.now) * this.pull - this.speed * this.drag) * step
      this.now += this.speed * step
    }
    return this.now
  }
}

/** The finger or the mouse over the picture: where it is, from 0 to 1, and how often it has pressed. */
export interface Finger {
  x: number
  y: number
  over: boolean
  tapped: number
}

/**
 * Calls `step` for every frame while the box is on screen. With reduced motion it calls it once, with `calm`,
 * and again when `again`, the size or the theme changes. When `step` returns true, all is at rest and nothing runs
 * until a finger or a new `again` comes.
 */
export function usePicture(box: React.RefObject<HTMLElement | null>, step: (dt: number, finger: Finger, calm: boolean) => boolean | void, again: unknown) {
  const latest = React.useRef(step)
  latest.current = step
  const still = React.useRef(() => {})
  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const quiet = matchMedia("(prefers-reduced-motion: reduce)")
    const finger: Finger = { x: 0.5, y: 0.5, over: false, tapped: 0 }
    let [frame, last, seen] = [0, 0, false]
    const run = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.05)
      last = now
      frame = latest.current(dt, finger, false) ? 0 : requestAnimationFrame(run)
    }
    const wake = () => {
      cancelAnimationFrame(frame)
      frame = 0
      if (!seen) return
      if (quiet.matches) return void latest.current(0.001, finger, true)
      last = performance.now() - 16
      frame = requestAnimationFrame(run)
    }
    still.current = () => {
      if (seen && (quiet.matches || !frame)) wake()
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      Object.assign(finger, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, over: true })
      still.current()
    }
    const leave = () => {
      finger.over = false
      still.current()
    }
    const press = (e: PointerEvent) => {
      move(e)
      finger.tapped++
    }
    const events = { pointermove: move, pointerdown: press, pointerleave: leave, pointercancel: leave }
    for (const [k, f] of Object.entries(events)) el.addEventListener(k, f as EventListener)
    const sight = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting
        wake()
      },
      { rootMargin: "60px" },
    )
    const sizes = new ResizeObserver(() => still.current())
    const theme = new MutationObserver(() => still.current())
    theme.observe(document.documentElement, { attributes: true })
    sight.observe(el)
    sizes.observe(el)
    quiet.addEventListener("change", wake)
    return () => {
      cancelAnimationFrame(frame)
      sight.disconnect()
      sizes.disconnect()
      theme.disconnect()
      quiet.removeEventListener("change", wake)
      for (const [k, f] of Object.entries(events)) el.removeEventListener(k, f as EventListener)
    }
  }, [box])
  React.useEffect(() => still.current(), [again])
}

/** Gives a canvas as many pixels as its box needs, `most` for each CSS pixel. */
export const fit = (c: HTMLCanvasElement, most = 2) => {
  const [w, h] = [c.clientWidth, c.clientHeight]
  const k = Math.min(most, devicePixelRatio || 1)
  const [W, H] = [Math.round(w * k), Math.round(h * k)]
  if (c.width !== W || c.height !== H) Object.assign(c, { width: W, height: H })
  return [w, h, k] as const
}

/** Scales a stage that is drawn at one size to its box. Gives back where the finger is on it. */
export const place = (stage: HTMLElement, box: HTMLElement, wide: number, high: number, finger: Finger) => {
  const [w, h] = [box.clientWidth, box.clientHeight]
  const k = Math.min(w / wide, h / high)
  stage.style.transform = `translate(-50%, -50%) scale(${k})`
  return [((finger.x - 0.5) * w) / k + wide / 2, ((finger.y - 0.5) * h) / k + high / 2] as const
}
