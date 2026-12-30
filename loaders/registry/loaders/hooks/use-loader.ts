"use client"

import * as React from "react"

export interface LoaderProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** From 0 to 1. Leave it out when you don't know how long it will take. */
  progress?: number
  /** True once everything is there. The loader then plays its ending. */
  done?: boolean
  /** What is loading, for screen readers. */
  label?: string
  /** Called when the ending has played: the moment to show what was loading. */
  onFinished?: () => void
}

/** Everything a scene gets to draw one frame with. Sizes are in CSS pixels, times in seconds. */
export interface Moment {
  c: CanvasRenderingContext2D
  w: number
  h: number
  /** Time since it started, and since the last frame. */
  t: number
  dt: number
  /** How far it is, from 0 to 1, without jumps. Without `progress` it runs by itself, once per loop. */
  p: number
  /** Whether `progress` was given. */
  known: boolean
  /** Time since it was done. 0 while loading. */
  end: number
  /** From 0 to 1 while a loop clears away for the next one. */
  out: number
  /** The text colour, the font, its weight, and whether the text is light. */
  ink: string
  font: string
  weight: string
  dark: boolean
  /** True when motion is reduced: one still picture, as it looks after a while. */
  calm: boolean
  /** Where a finger or mouse is, and how far it moved since the last frame. */
  touch: { x: number; y: number; dx: number; dy: number; on: boolean; taps: number }
}
export type Scene = (m: Moment) => void

interface Options {
  /** Seconds for one round when the length is unknown. 0 for scenes that never start over. */
  loop?: number
  /** Seconds the ending takes. */
  ending?: number
  /** Seconds to clear away between two rounds. */
  leave?: number
  /** The moment shown when motion is reduced. */
  still?: { t: number; p: number }
}

export const tau = Math.PI * 2
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
export const mix = (a: number, b: number, n: number) => a + (b - a) * n
/** 0 before `from`, 1 after `to`, and a soft slope between. */
export const smooth = (from: number, to: number, n: number) => {
  const x = clamp((n - from) / (to - from))
  return x * x * (3 - 2 * x)
}
/** Lands a little too far and comes back. */
export const spring = (n: number) => (n <= 0 ? 0 : n >= 1 ? 1 : 1 - Math.exp(-6 * n) * Math.cos(9 * n) * (1 - n))
/** The same numbers each time for the same seed. */
export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296
}

/**
 * Runs a scene on a canvas: its size, its clock, the way to 100, the ending, and the loop when nobody knows how long.
 * It rests off screen, and shows a still picture when motion is reduced.
 */
export function useLoader(make: (seed: number) => Scene, { progress, done = false, label = "Loading", onFinished }: Pick<LoaderProps, "progress" | "done" | "label" | "onFinished">, options: Options = {}) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const live = React.useRef({ progress, done, onFinished })
  const wake = React.useRef(() => {})
  live.current = { progress, done, onFinished }
  React.useEffect(() => wake.current(), [progress, done])

  const { loop = 0, ending = 1.2, leave = 0.7 } = options
  const still = options.still ?? { t: 2, p: 0.6 }
  React.useEffect(() => {
    const el = canvas.current
    const c = el?.getContext("2d")
    if (!el || !c) return
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)")
    const touch = { x: -1e4, y: -1e4, dx: 0, dy: 0, on: false, taps: 0 }
    let seed = Math.floor(Math.random() * 1e6)
    let scene = make(seed)
    let [w, h, ratio] = [0, 0, 1]
    let [t, p, end, out] = [0, 0, 0, 0]
    let was = live.current.done
    let told = false
    let [frame, last] = [0, 0]
    /** Whether it is on screen. Not known until the browser has looked. */
    let seen: boolean | undefined
    let look = { ink: "", font: "", weight: "", dark: false }

    const again = (at = 0) => {
      scene = make(++seed)
      ;[p, end, out] = [at, 0, 0]
      told = false
    }
    // Going back from done to not done starts a new round.
    const sync = () => {
      if (was && !live.current.done) again()
      was = live.current.done
    }
    const tell = () => {
      if (told) return
      told = true
      live.current.onFinished?.()
    }
    const style = () => {
      const { color, fontFamily, fontWeight } = getComputedStyle(el)
      if (color === look.ink) return
      // The colour can be written in any way, so look at one pixel of it.
      const one = document.createElement("canvas")
      one.width = one.height = 1
      const pen = one.getContext("2d", { willReadFrequently: true })!
      pen.fillStyle = color
      pen.fillRect(0, 0, 1, 1)
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data
      look = { ink: color, font: fontFamily, weight: fontWeight, dark: r * 0.3 + g * 0.6 + b * 0.1 > 128 }
    }
    const paint = (m: Partial<Moment> = {}) => {
      if (!w || !h) return
      style()
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.clearRect(0, 0, w, h)
      c.save()
      scene({ c, w, h, t, dt: 0, p, known: live.current.progress !== undefined, end, out, touch, calm: quiet.matches, ...look, ...m })
      c.restore()
      touch.dx = touch.dy = 0
    }
    const step = (now: number) => {
      const { progress, done } = live.current
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      t += dt
      sync()
      const known = progress !== undefined
      if (done) {
        out = Math.max(0, out - dt / 0.3)
        p = Math.min(1, p + Math.max((1 - p) * 7, 0.7) * dt)
        if (p === 1) end += dt
      } else if (known) {
        const goal = clamp(progress)
        // Far back means that something new is loading.
        if (goal < p - 0.3) again(goal)
        p += (goal - p) * (1 - Math.exp(-dt * 7))
        if (Math.abs(goal - p) < 0.0005) p = goal
      } else if (loop) {
        if (p < 1) p = Math.min(1, p + dt / loop)
        else if ((out += dt / leave) >= 1) again()
      }
      paint({ dt })
      if (end >= ending) tell()
      frame = seen && end < ending + 1.5 ? requestAnimationFrame(step) : 0
    }
    // No movement: one picture for each value, and a slow change of light while the length is unknown.
    const rest = (now: number) => {
      const { progress, done } = live.current
      const known = progress !== undefined
      sync()
      if (known && !done && clamp(progress) < p - 0.3) again()
      p = done ? 1 : known ? clamp(progress) : still.p
      end = done ? ending : 0
      t = still.t
      paint({ out: 0 })
      if (done) tell()
      el.style.opacity = known || done ? "" : String(0.8 + 0.2 * Math.cos(now / 700))
      frame = seen && !known && !done ? requestAnimationFrame(rest) : 0
    }
    wake.current = () => {
      if (seen === false) {
        // Nobody is looking, so there is no ending to wait for.
        sync()
        if (was) tell()
      }
      if (frame || !seen) return
      last = performance.now()
      frame = requestAnimationFrame(quiet.matches ? rest : step)
    }
    const change = () => {
      cancelAnimationFrame(frame)
      frame = 0
      el.style.opacity = ""
      again(p)
      wake.current()
    }

    const size = new ResizeObserver(() => {
      ratio = Math.min(2, window.devicePixelRatio || 1)
      w = el.clientWidth
      h = el.clientHeight
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
      paint()
    })
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (!seen) {
        cancelAnimationFrame(frame)
        frame = 0
      }
      wake.current()
    })
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      const x = ((e.clientX - box.left) / box.width) * w
      const y = ((e.clientY - box.top) / box.height) * h
      if (touch.on) {
        touch.dx += x - touch.x
        touch.dy += y - touch.y
      }
      Object.assign(touch, { x, y, on: true })
      if (e.type === "pointerdown") touch.taps++
    }
    const away = () => Object.assign(touch, { x: -1e4, y: -1e4, on: false })
    size.observe(el)
    sight.observe(el)
    quiet.addEventListener("change", change)
    el.addEventListener("pointerdown", move)
    el.addEventListener("pointermove", move)
    for (const type of ["pointerleave", "pointercancel"]) el.addEventListener(type, away)
    return () => {
      cancelAnimationFrame(frame)
      wake.current = () => {}
      size.disconnect()
      sight.disconnect()
      quiet.removeEventListener("change", change)
      el.removeEventListener("pointerdown", move)
      el.removeEventListener("pointermove", move)
      for (const type of ["pointerleave", "pointercancel"]) el.removeEventListener(type, away)
    }
    // The options are fixed numbers of each component, so they never change.
  }, [make])

  const now = done ? 100 : progress === undefined ? undefined : Math.round(clamp(progress) * 100)
  return {
    box: { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": now, "aria-valuetext": done ? "Done" : undefined } as const,
    canvas: { ref: canvas, "aria-hidden": true, className: "absolute inset-0 size-full" } as const,
  }
}
