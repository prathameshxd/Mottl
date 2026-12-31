"use client"

import * as React from "react"

export interface AvatarProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Whose avatar it is. The same name always gets the same face. An email or an id works too. */
  name: string
  /** For screen readers. It is the name by itself. Pass "" when the name is written beside it. */
  label?: string
  /** When it moves. "hover" also means a press, or focus on the link or button around it. */
  motion?: "always" | "hover" | "never"
  /** Keeps everything inside the frame. Otherwise some of them reach out over the top. */
  contained?: boolean
}

/** Everything a scene gets to draw one frame with. It draws in a square of 100 by 100, and times are in seconds. */
export interface Moment {
  c: CanvasRenderingContext2D
  t: number
  dt: number
  /** Time since it first showed up. Large when it should not make an entrance. */
  age: number
  /** Time since the last press. Large when there was none. */
  tap: number
  /** Where it looks, from -1 to 1. */
  look: { x: number; y: number }
  /** From 0 to 1: how much attention it gets from a finger or the mouse. */
  near: number
  /** CSS pixels for each of the 100 parts, so small ones can leave out details. */
  px: number
  /** The same in real pixels of the screen. Phones have two or three for each CSS pixel. */
  dots: number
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
/** Lands a little too far and comes back. */
export const spring = (n: number) => (n <= 0 ? 0 : n >= 1 ? 1 : 1 - Math.exp(-6 * n) * Math.cos(9 * n) * (1 - n))

/** A number from a text. Names that differ by one letter get numbers that are nothing alike. */
export function hash(text: string) {
  let h = 2166136261
  for (const c of text.trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}
/** The same numbers each time for the same seed. */
export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296
}
/** Picks from lists for one name. `salt` keeps the sets apart, so a name isn't the third one in all of them. */
export function chooser(name: string, salt: string) {
  const next = random(hash(`${salt} ${name}`))
  return { next, from: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)] }
}

/* One clock and one pointer for every avatar on the page, however many there are. */
const running = new Set<(now: number) => void>()
let frame = 0
/** What drawing them may take of each frame, in milliseconds. The rest is for the app around them. */
const SHARE = 5
const beat = (now: number) => {
  // They take turns. With too many for one frame, those that wait go first in the next, so a crowd slows down evenly.
  const from = performance.now()
  for (const step of [...running]) {
    step(now)
    // To the back of the queue, unless it was done.
    if (running.delete(step)) running.add(step)
    if (performance.now() - from > SHARE) break
  }
  frame = running.size ? requestAnimationFrame(beat) : 0
}
const start = (step: (now: number) => void) => {
  running.add(step)
  frame ||= requestAnimationFrame(beat)
}
const pointer = { x: 0, y: 0, at: -1e9 }
let watchers = 0
const track = (e: PointerEvent) => Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() })
function watch() {
  if (!watchers++) for (const type of ["pointermove", "pointerdown"] as const) addEventListener(type, track, { passive: true })
  return () => {
    if (!--watchers) for (const type of ["pointermove", "pointerdown"] as const) removeEventListener(type, track)
  }
}

interface Options {
  /** What it is drawn from. A new text makes a new scene. */
  id: string
  make: () => Scene
  label: string
  motion: "always" | "hover" | "never"
  contained: boolean
  /** The moment shown when nothing moves. */
  still?: number
}

/** The room around the frame that a scene may reach into, on each side. */
const ROOM = 0.3

/**
 * Runs a scene on a canvas behind a frame: its size, its clock, its attention, and what it looks at.
 * Small ones draw 30 times a second, all of them rest off screen, and with reduced motion they are still.
 */
export function useAvatar({ id, make, label, motion, contained, still = 1.4 }: Options) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const latest = React.useRef(make)
  latest.current = make

  React.useEffect(() => {
    const el = canvas.current
    const c = el?.getContext("2d")
    const box = el?.parentElement
    if (!el || !c || !box) return
    // In a link or a button, all of it wakes the avatar.
    const zone = box.closest<HTMLElement>("a,button,label,[role=button]") ?? box
    const quiet = matchMedia("(prefers-reduced-motion: reduce)")
    const scene = latest.current()
    const offset = (hash(id) % 997) / 50
    const look = { x: 0, y: 0 }
    const goal = { x: 0, y: 0 }
    let [size, ratio, seen, over, near, pull] = [0, 1, false, false, 0, 0]
    let [t, age, tap, last, drawn, glance] = [0, motion === "always" ? 0 : 99, 99, 0, 0, 0]
    let painted = false
    let frameShape = new Path2D()

    const paint = (dt: number, calm: boolean) => {
      if (!size) return
      painted = true
      const scale = (size * ratio) / 100
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, el.width, el.height)
      c.setTransform(scale, 0, 0, scale, el.width / 2 - 50 * scale, el.height / 2 - 50 * scale)
      c.save()
      c.clip(frameShape)
      scene({ c, t: calm ? still + offset : t + offset, dt, age: calm ? 99 : age, tap: calm ? 99 : tap, look: calm ? { x: 0, y: 0 } : look, near: calm ? 0 : clamp(near), px: size / 100, dots: scale, calm })
      c.restore()
    }
    const step = (now: number) => {
      const small = size < 64
      if (small && now - last < 26) return
      const dt = Math.min(0.08, Math.max(0.001, (now - last) / 1000))
      last = now
      t += dt
      age += dt
      tap += dt
      // A light spring, so that attention arrives with a little bounce.
      pull += ((over ? 1 : 0) - near) * 130 * dt - pull * 15 * dt
      near += pull * dt
      if (now - pointer.at < 2500) {
        if (pointer.at !== drawn) {
          drawn = pointer.at
          const r = box.getBoundingClientRect()
          const [x, y] = [pointer.x - r.left - r.width / 2, pointer.y - r.top - r.height / 2]
          const far = Math.max(r.width * 0.7, Math.hypot(x, y))
          Object.assign(goal, { x: x / far, y: y / far })
        }
      } else if (t > glance) {
        // Nobody is around, so it looks about by itself.
        glance = t + 0.9 + Math.random() * 2.6
        const rest = Math.random() < 0.4
        Object.assign(goal, rest ? { x: 0, y: 0 } : { x: Math.random() * 1.6 - 0.8, y: Math.random() - 0.5 })
      }
      const ease = 1 - Math.exp(-dt * 11)
      look.x += (goal.x - look.x) * ease
      look.y += (goal.y - look.y) * ease
      paint(dt, false)
      if (motion === "hover" && !over && Math.abs(near) < 0.004 && tap > 2.5) running.delete(step)
    }
    /** One picture, when it is its turn. */
    const once = () => {
      running.delete(once)
      paint(0.001, motion === "never" || quiet.matches)
    }
    const wake = () => {
      running.delete(step)
      if (!seen) return
      if (motion === "never" || quiet.matches || (motion === "hover" && !over && tap > 2.5)) return start(once)
      last = performance.now() - 16
      start(step)
    }
    const enter = () => {
      over = true
      wake()
    }
    const leave = () => {
      over = zone.matches(":focus-visible")
    }
    const press = () => {
      tap = 0
      wake()
    }
    const shape = () => {
      size = Math.min(box.clientWidth, box.clientHeight)
      ratio = Math.min(size > 200 ? 2 : 3, devicePixelRatio || 1)
      el.width = el.height = Math.round(size * (1 + ROOM * 2) * ratio)
      const css = getComputedStyle(box)
      const round = (value: string) => Math.min(50, value.endsWith("%") ? parseFloat(value) : (parseFloat(value) / size) * 100 || 0)
      frameShape = new Path2D()
      frameShape.roundRect(0, 0, 100, 100, [css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius].map(round))
      if (!contained) frameShape.rect(-ROOM * 100, -ROOM * 100, 100 + ROOM * 200, 50 + ROOM * 100)
      // The canvas is empty now. If there was a picture, put it back at once.
      if (painted) once()
      else wake()
    }

    const sizes = new ResizeObserver(shape)
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen) wake()
      else {
        running.delete(step)
        running.delete(once)
      }
    }, { rootMargin: "40px" })
    const unwatch = watch()
    shape()
    sizes.observe(box)
    sight.observe(box)
    quiet.addEventListener("change", wake)
    const events = { pointerenter: enter, pointerleave: leave, pointercancel: leave, pointerdown: press, focusin: enter, focusout: leave }
    for (const [type, run] of Object.entries(events)) zone.addEventListener(type, run)
    return () => {
      running.delete(step)
      running.delete(once)
      unwatch()
      sizes.disconnect()
      sight.disconnect()
      quiet.removeEventListener("change", wake)
      for (const [type, run] of Object.entries(events)) zone.removeEventListener(type, run)
    }
  }, [id, motion, contained, still])

  return {
    box: label ? ({ role: "img", "aria-label": label } as const) : ({ "aria-hidden": true } as const),
    canvas: { ref: canvas, "aria-hidden": true, style: { left: `${-ROOM * 100}%`, top: `${-ROOM * 100}%`, width: `${100 + ROOM * 200}%`, height: `${100 + ROOM * 200}%` }, className: "pointer-events-none absolute max-w-none" } as const,
  }
}
