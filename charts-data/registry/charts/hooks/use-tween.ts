import * as React from "react"

export const glide = (t: number) => 1 - (1 - t) ** 4
/** Goes a little too far, then settles. */
export const spring = (t: number) => (t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(9 * t))

/** The same shape with another number of points. */
function refit(list: number[], count: number) {
  if (list.length === count || !list.length) return list.length ? list : Array<number>(count).fill(0)
  return Array.from({ length: count }, (_, i) => {
    const at = count > 1 ? (i / (count - 1)) * (list.length - 1) : 0
    const low = Math.floor(at)
    return list[low] + ((list[low + 1] ?? list[low]) - list[low]) * (at - low)
  })
}

export interface TweenOptions {
  /** Where the first move starts. */
  from?: number[]
  ms?: number
  ease?: (t: number) => number
  /** How much later the last number starts than the first, as a share of the time. */
  stagger?: number
}

/** Moves a list of numbers to a new list. If the goal changes on the way, it carries on from where it is. */
export function useTween(goal: number[], { from, ms = 700, ease = glide, stagger = 0 }: TweenOptions = {}) {
  const [now, setNow] = React.useState(from ?? goal)
  const at = React.useRef(now)
  const options = React.useRef({ ms, ease, stagger })
  options.current = { ms, ease, stagger }
  const key = goal.join()

  React.useEffect(() => {
    const start = refit(at.current, goal.length)
    const put = (list: number[]) => {
      at.current = list
      setNow(list)
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return put(goal)
    if (start.every((n, i) => n === goal[i])) return
    const { ms, ease, stagger } = options.current
    const began = performance.now()
    let frame = requestAnimationFrame(function step(time) {
      const t = Math.max(0, (time - began) / ms)
      put(goal.map((g, i) => {
        const own = Math.min(1, Math.max(0, t * (1 + stagger) - (stagger * i) / goal.length))
        return own === 1 ? g : start[i] + (g - start[i]) * ease(own)
      }))
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return refit(now, goal.length)
}
