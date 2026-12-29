import * as React from "react"

export interface Spring {
  value: number
  /** Units per second. */
  speed: number
  /** Jumps there, for while a finger is holding it. */
  set: (value: number) => void
  /** Lets go. It swings to the goal, with a push if you give it one. */
  to: (goal: number, push?: number) => void
}

export interface SpringOptions {
  start?: number
  stiffness?: number
  /** Lower swings for longer. */
  damping?: number
}

/** One number on a spring. It paints straight to the page, so React never renders per frame. */
export function useSpring(paint: (value: number, speed: number) => void, { start = 0, stiffness = 260, damping = 20 }: SpringOptions = {}): Spring {
  const draw = React.useRef(paint)
  draw.current = paint
  const frame = React.useRef(0)
  const [spring] = React.useState<Spring>(() => {
    let goal = start
    let last = 0
    const stop = () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
    const tick = (now: number) => {
      const time = Math.min(0.032, (now - last) / 1000)
      last = now
      for (let i = 0; i < 4; i++) {
        self.speed += ((goal - self.value) * stiffness - self.speed * damping) * (time / 4)
        self.value += self.speed * (time / 4)
      }
      const still = Math.abs(goal - self.value) < 0.05 && Math.abs(self.speed) < 1
      if (still) self.set(goal)
      else {
        draw.current(self.value, self.speed)
        frame.current = requestAnimationFrame(tick)
      }
    }
    const self: Spring = {
      value: start,
      speed: 0,
      set(value) {
        stop()
        goal = value
        self.value = value
        self.speed = 0
        draw.current(value, 0)
      },
      to(next, push) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return self.set(next)
        goal = next
        if (push !== undefined) self.speed = push
        if (frame.current) return
        last = performance.now()
        frame.current = requestAnimationFrame(tick)
      },
    }
    return self
  })
  React.useLayoutEffect(() => {
    draw.current(spring.value, 0)
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [spring])
  return spring
}
