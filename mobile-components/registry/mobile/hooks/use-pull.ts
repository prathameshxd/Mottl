import * as React from "react"

import { tick } from "@/registry/mobile/hooks/haptics"
import { useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface PullFrame {
  /** How far down the page is, in pixels. */
  y: number
  /** 0 at rest, 1 when letting go will refresh. */
  part: number
  /** Where the finger is across the screen, from 0 to 1. */
  x: number
  phase: "rest" | "ready" | "busy" | "done"
  /** Milliseconds since it started refreshing. */
  time: number
}

export interface PullOptions {
  onRefresh: () => Promise<unknown>
  /** Draws the moment. It runs on every frame while something moves, without rendering React. */
  paint: (frame: PullFrame) => void
  /** How far to pull before letting go refreshes. */
  ready?: number
  /** Where the page waits while refreshing. */
  hold?: number
  /** Lower swings for longer. */
  damping?: number
}

/** All the parts of a pull to refresh except the looks: the drag, the spring, the waiting and the way back. */
export function usePull(root: React.RefObject<HTMLElement | null>, page: React.RefObject<HTMLElement | null>, { onRefresh, paint, ready = 112, hold = 96, damping = 19 }: PullOptions) {
  const [state, setState] = React.useState<"" | "Refreshing" | "Up to date">("")
  const draw = React.useRef(paint)
  draw.current = paint
  const now = React.useRef<PullFrame>({ y: 0, part: 0, x: 0.5, phase: "rest", time: 0 })
  const alive = React.useRef(true)

  const show = () => {
    // On the way back it may swing past the top. The page stays put, the drawing may use it.
    if (page.current) page.current.style.transform = now.current.y > 0 ? `translateY(${now.current.y}px)` : ""
    draw.current(now.current)
  }
  const spring = useSpring((y) => {
    Object.assign(now.current, { y, part: Math.max(0, Math.min(1, y / ready)) })
    show()
  }, { stiffness: 250, damping })

  React.useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])

  // While it waits, time moves the drawing along.
  React.useEffect(() => {
    if (state !== "Refreshing" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const start = performance.now()
    let frame = requestAnimationFrame(function step(t) {
      now.current.time = Math.max(0, t - start)
      show()
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [state])

  const refresh = async () => {
    if (now.current.phase === "busy") return
    Object.assign(now.current, { phase: "busy", time: 0 })
    setState("Refreshing")
    spring.to(hold)
    try {
      await onRefresh()
    } finally {
      if (alive.current) {
        now.current.phase = "done"
        setState("Up to date")
        tick(16)
        show()
        // Long enough to see that it worked.
        await new Promise((done) => setTimeout(done, 420))
        if (now.current.phase === "done") spring.to(0)
      }
    }
  }

  useDrag(root, {
    axis: "y",
    claim: ({ dy }) => now.current.phase !== "busy" && dy > 0 && page.current!.scrollTop <= 0,
    move: ({ dy, x }) => {
      const box = root.current!.getBoundingClientRect()
      const y = 210 * (1 - Math.exp(-Math.max(0, dy) / 210))
      const phase = y > ready ? "ready" : "rest"
      if (phase === "ready" && now.current.phase !== "ready") tick(12)
      now.current.phase = phase
      now.current.x = Math.max(0, Math.min(1, (x - box.left) / box.width))
      spring.set(y)
    },
    end: () => {
      if (now.current.phase === "ready") void refresh()
      else spring.to(0)
    },
  })

  return { state, busy: state === "Refreshing", refresh }
}
