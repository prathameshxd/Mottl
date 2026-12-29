import * as React from "react"

export interface Drag {
  /** How far it has moved, in pixels. */
  dx: number
  dy: number
  /** Pixels per second. */
  vx: number
  vy: number
  /** Where the finger is on the screen. */
  x: number
  y: number
  /** What was under the finger when it landed. */
  target: Element
  touch: boolean
}

export interface DragOptions {
  axis: "x" | "y" | "both"
  /** Runs once, when the finger first moves along the axis. Return false to leave it to the browser, for example to scroll. */
  claim?: (drag: Drag) => boolean | void
  move: (drag: Drag) => void
  end?: (drag: Drag) => void
}

/** A drag that shares the finger with scrolling: it only takes over once the direction is clear. */
export function useDrag(ref: React.RefObject<HTMLElement | null>, options: DragOptions) {
  const latest = React.useRef(options)
  latest.current = options

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    let from: { x: number; y: number; target: Element; touch: boolean } | null = null
    let trail: { x: number; y: number; time: number }[] = []
    let held = false

    const read = (x: number, y: number): Drag => {
      const now = performance.now()
      trail = [...trail.filter((p) => now - p.time < 90), { x, y, time: now }]
      const first = trail[0]
      const time = Math.max(16, now - first.time) / 1000
      return { dx: x - from!.x, dy: y - from!.y, vx: (x - first.x) / time, vy: (y - first.y) / time, x, y, target: from!.target, touch: from!.touch }
    }
    const down = (x: number, y: number, target: EventTarget | null, touch: boolean) => {
      if (!(target instanceof Element) || target.closest("input, textarea, select")) return
      from = { x, y, target, touch }
      trail = [{ x, y, time: performance.now() }]
      held = false
    }
    const move = (x: number, y: number, e: Event) => {
      if (!from) return
      const drag = read(x, y)
      if (!held) {
        const across = Math.abs(drag.dx)
        const along = Math.abs(drag.dy)
        if (Math.max(across, along) < 4) return
        const { axis, claim } = latest.current
        const mine = axis === "both" || (axis === "x" ? across > along : along >= across)
        if (e.defaultPrevented || !mine || claim?.(drag) === false) {
          from = null
          return
        }
        held = true
      }
      if (e.cancelable) e.preventDefault()
      latest.current.move(drag)
    }
    const up = () => {
      const last = trail.at(-1)
      if (from && held && last) {
        latest.current.end?.(read(last.x, last.y))
        // Letting go of a drag is not a tap on what is underneath.
        const stop = (e: Event) => { e.stopPropagation(); e.preventDefault() }
        window.addEventListener("click", stop, { capture: true, once: true })
        setTimeout(() => window.removeEventListener("click", stop, true), 30)
      }
      from = null
      held = false
    }

    const pointerMove = (e: PointerEvent) => move(e.clientX, e.clientY, e)
    const pointerUp = () => {
      window.removeEventListener("pointermove", pointerMove)
      window.removeEventListener("pointerup", pointerUp)
      window.removeEventListener("pointercancel", pointerUp)
      up()
    }
    const pointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return
      down(e.clientX, e.clientY, e.target, false)
      window.addEventListener("pointermove", pointerMove)
      window.addEventListener("pointerup", pointerUp)
      window.addEventListener("pointercancel", pointerUp)
    }
    const touchStart = (e: TouchEvent) => (e.touches.length === 1 ? down(e.touches[0].clientX, e.touches[0].clientY, e.target, true) : up())
    const touchMove = (e: TouchEvent) => e.touches.length === 1 && move(e.touches[0].clientX, e.touches[0].clientY, e)

    el.addEventListener("pointerdown", pointerDown)
    el.addEventListener("touchstart", touchStart, { passive: true })
    el.addEventListener("touchmove", touchMove, { passive: false })
    el.addEventListener("touchend", up)
    el.addEventListener("touchcancel", up)
    return () => {
      pointerUp()
      el.removeEventListener("pointerdown", pointerDown)
      el.removeEventListener("touchstart", touchStart)
      el.removeEventListener("touchmove", touchMove)
      el.removeEventListener("touchend", up)
      el.removeEventListener("touchcancel", up)
    }
  }, [ref])
}

/** Past the end it still moves, but less and less. */
export const rubber = (past: number, most = 80) => Math.sign(past) * most * (1 - Math.exp(-Math.abs(past) / (most * 2)))
