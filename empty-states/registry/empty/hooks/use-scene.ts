"use client"

import * as React from "react"

/** Everything a scene gets to draw one frame with. 0, 0 is the middle, and 140 by 100 around it always fit. Times are in seconds. */
export interface Moment {
  c: CanvasRenderingContext2D
  t: number
  dt: number
  /** Time since it first showed up. Large when it should not make an entrance. */
  age: number
  /** Time since the last press. Large when there was none. */
  tap: number
  /** The finger or the mouse, in the scene. */
  at: { x: number; y: number }
  /** From 0 to 1: how much attention it gets from a finger or the mouse. */
  near: number
  /** How far the picture goes from the middle, sideways and up or down. Never less than 70 and 50. */
  w: number
  h: number
  /** CSS pixels for each part, so small ones can leave out details. */
  px: number
  /** True for a still picture. */
  calm: boolean
}
export type Scene = (m: Moment) => void

export const tau = Math.PI * 2
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
export const mix = (a: number, b: number, n: number) => a + (b - a) * n
/** 0 before `from`, 1 after `to`, and a soft slope between. */
export const smooth = (from: number, to: number, n: number) => {
  const x = clamp((n - from) / (to - from))
  return x * x * (3 - 2 * x)
}
/** Swings around 0 and dies down. For what goes on after a landing. */
export const ring = (time: number, speed: number, loss: number) => (time <= 0 ? 0 : Math.exp(-time * loss) * Math.sin(time * speed))

/** A number on a spring. */
export class Spring {
  speed = 0
  constructor(public now: number, private pull = 120, private drag = 14) {}
  to(goal: number, dt: number) {
    // In small steps, so that a slow frame can't make it explode.
    for (let left = dt; left > 0; left -= 0.012) {
      const step = Math.min(left, 0.012)
      this.speed += ((goal - this.now) * this.pull - this.speed * this.drag) * step
      this.now += this.speed * step
    }
    return this.now
  }
}

/** The same number each time for the same text. */
export function hash(text: string) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619)
  return (h ^ (h >>> 15)) >>> 0
}

/**
 * Runs a scene on a canvas: its size, its clock, and the finger over it.
 * It rests off screen. With reduced motion it is a still picture, drawn again when `redraw` changes.
 */
export function useScene(make: () => Scene, redraw = "") {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const first = React.useRef(make)
  const again = React.useRef(() => {})

  React.useEffect(() => {
    const el = canvas.current
    const c = el?.getContext("2d")
    const box = el?.parentElement
    if (!el || !c || !box) return
    const scene = first.current()
    const quiet = matchMedia("(prefers-reduced-motion: reduce)")
    const at = { x: -30, y: 10 }
    let [width, height, scale, ratio, frame, last, t, age, tap, over, near, pull] = [0, 0, 1, 1, 0, 0, 0, 0, 99, false, 0, 0]
    let seen = false

    const paint = (dt: number, calm: boolean) => {
      if (!width || !height) return
      const k = scale * ratio
      c.setTransform(k, 0, 0, k, el.width / 2, el.height / 2)
      c.lineCap = c.lineJoin = "round"
      scene({ c, t, dt, age: calm ? 99 : age, tap: calm ? 99 : tap, at, near: calm ? 0 : clamp(near), w: width / scale / 2, h: height / scale / 2, px: scale, calm })
    }
    const step = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.06)
      last = now
      t += dt
      age += dt
      tap += dt
      pull += ((over ? 1 : 0) - near) * 130 * dt - pull * 16 * dt
      near += pull * dt
      paint(dt, false)
      frame = requestAnimationFrame(step)
    }
    const wake = () => {
      cancelAnimationFrame(frame)
      if (!seen) return
      if (quiet.matches) return paint(0.001, true)
      last = performance.now() - 16
      frame = requestAnimationFrame(step)
    }
    again.current = () => {
      if (seen && quiet.matches) paint(0.001, true)
    }
    const size = () => {
      width = box.clientWidth
      height = box.clientHeight
      ratio = Math.min(width * height > 500000 ? 1.5 : 2.5, devicePixelRatio || 1)
      scale = Math.min(width / 140, height / 100)
      el.width = Math.round(width * ratio)
      el.height = Math.round(height * ratio)
      // The canvas is empty now, so put the picture back at once.
      if (seen) paint(0.001, quiet.matches)
    }
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect()
      at.x = (e.clientX - r.left - r.width / 2) / scale
      at.y = (e.clientY - r.top - r.height / 2) / scale
    }
    const enter = () => (over = true)
    const leave = () => (over = false)
    const press = (e: PointerEvent) => {
      move(e)
      tap = 0
    }
    const events = { pointermove: move, pointerenter: enter, pointerleave: leave, pointercancel: leave, pointerdown: press } as const
    for (const [type, run] of Object.entries(events)) box.addEventListener(type, run as EventListener)
    const sizes = new ResizeObserver(size)
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      wake()
    }, { rootMargin: "80px" })
    size()
    sizes.observe(box)
    sight.observe(box)
    quiet.addEventListener("change", wake)
    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      sight.disconnect()
      quiet.removeEventListener("change", wake)
      for (const [type, run] of Object.entries(events)) box.removeEventListener(type, run as EventListener)
    }
  }, [])

  React.useEffect(() => again.current(), [redraw])
  return canvas
}
