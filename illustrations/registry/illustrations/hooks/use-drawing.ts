import * as React from "react"

/* ---- Numbers ---- */

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 before `a`, 1 after `b`, and smooth in between. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Chance that comes out the same every time. */
export function dice(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const spot = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Soft hills between 0 and 1. */
export function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  let [u, v] = [x - i, y - j]
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  return mix(mix(spot(i, j), spot(i + 1, j), u), mix(spot(i, j + 1), spot(i + 1, j + 1), u), v)
}
/** The same with smaller hills on top, `n` sizes of them. */
export function clouds(x: number, y: number, n = 4) {
  let [sum, all, a] = [0, 0, 0.5]
  for (let i = 0; i < n; i++) {
    sum += a * noise(x, y)
    all += a
    a /= 2
    x = x * 2.03 + 17
    y = y * 2.03 + 5
  }
  return sum / all
}

/* ---- The canvas ---- */

/** Where the finger or mouse is, in the picture's own pixels, and how fast it goes in pixels a second. */
export interface Hand {
  x: number
  y: number
  vx: number
  vy: number
  near: boolean
  down: boolean
  /** When it last moved. */ moved: number
}
export interface Picture {
  /** Called for every frame while the picture is on screen. `dt` and `now` are in seconds. */
  frame: (dt: number, now: number, hand: Hand) => void
  tap?: (hand: Hand) => void
}
export interface Plan<T> {
  /** Height for a width of 1. */
  shape: number
  /** The most pixels it is drawn across. */
  wide: number
  /** Works the picture out. It may `yield` often, so the page never has to wait for it. */
  grow: (W: number, H: number) => Generator<void, T>
  start: (grown: T, canvas: CanvasRenderingContext2D, W: number, H: number) => Picture
}

/**
 * Draws on the canvas inside `box`: gets ready in short turns once it is near the screen, then runs while it is on it.
 * `plan` has to be the same object on every render. The size is settled once, and after that the canvas is only scaled.
 */
export function useDrawing<T>(box: React.RefObject<HTMLElement | null>, plan: Plan<T>) {
  const picture = React.useRef<Picture | null>(null)
  React.useEffect(() => {
    const at = box.current!
    const canvas = at.querySelector("canvas")!
    const W = Math.round(Math.min(plan.wide, Math.max(plan.wide * 0.9, at.clientWidth * (devicePixelRatio || 1))))
    const H = Math.round(W * plan.shape)
    canvas.width = W
    canvas.height = H
    const c = canvas.getContext("2d")!
    const hand: Hand = { x: W / 2, y: H / 2, vx: 0, vy: 0, near: false, down: false, moved: -1e9 }
    const growing = plan.grow(W, H)
    let [raf, before, seen, from] = [0, 0, false, [0, 0]]

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      const [x, y, now] = [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H, performance.now()]
      const dt = Math.max(0.008, (now - hand.moved) / 1000)
      const follows = hand.near && dt < 0.2
      hand.vx = follows ? mix(hand.vx, (x - hand.x) / dt, 0.5) : 0
      hand.vy = follows ? mix(hand.vy, (y - hand.y) / dt, 0.5) : 0
      hand.x = x
      hand.y = y
      hand.moved = now
      hand.near = true
    }
    const on: Partial<Record<keyof HTMLElementEventMap, (e: PointerEvent) => void>> = {
      pointerdown: (e) => {
        if (e.button) return
        canvas.setPointerCapture(e.pointerId)
        move(e)
        hand.down = true
        from = [hand.x, hand.y]
      },
      pointermove: (e) => {
        if (e.pointerType === "mouse" || hand.down) move(e)
      },
      pointerup: (e) => {
        if (hand.down && Math.hypot(hand.x - from[0], hand.y - from[1]) < W * 0.02) picture.current?.tap?.(hand)
        hand.down = false
        if (e.pointerType !== "mouse") hand.near = false
      },
      pointercancel: () => {
        hand.down = hand.near = false
      },
      pointerleave: () => {
        if (!hand.down) hand.near = false
      },
    }
    for (const [name, what] of Object.entries(on)) canvas.addEventListener(name, what as EventListener)

    const tick = (now: number) => {
      raf = 0
      if (!seen) return
      if (picture.current) {
        if (performance.now() - hand.moved > 60) hand.vx = hand.vy = 0
        picture.current.frame(clamp((now - before) / 1000, 0.001, 0.04), now / 1000, hand)
      } else {
        const start = performance.now()
        let turn = growing.next()
        while (!turn.done && performance.now() - start < 9) turn = growing.next()
        if (turn.done) {
          picture.current = plan.start(turn.value, c, W, H)
          canvas.style.opacity = "1"
        }
      }
      before = now
      raf = requestAnimationFrame(tick)
    }
    const watch = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting
        if (seen && !raf) raf = requestAnimationFrame(tick)
      },
      { rootMargin: "120px" },
    )
    watch.observe(at)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(raf)
      for (const [name, what] of Object.entries(on)) canvas.removeEventListener(name, what as EventListener)
      picture.current = null
    }
  }, [box, plan])
  return picture
}

/** Whether someone asked their device for less motion. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
