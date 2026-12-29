import * as React from "react"

export interface ScrubOptions {
  count: number
  /** Which point is nearest to this many pixels from the left. */
  indexAt: (x: number) => number
  /** What a screen reader says for a point. */
  describe: (index: number) => string
  label: string
  /** Lets a mouse press and drag to hold on to a second point. */
  measure?: boolean
}

/** Reading a chart by pointer, finger or arrow keys. Spread `bind` on the plot. */
export function useScrub({ count, indexAt, describe, label, measure }: ScrubOptions) {
  const [at, setAt] = React.useState<number | null>(null)
  const [from, setFrom] = React.useState<number | null>(null)
  const clear = () => {
    setAt(null)
    setFrom(null)
  }
  const read = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return Math.min(count - 1, Math.max(0, indexAt(((e.clientX - box.left) / box.width) * e.currentTarget.clientWidth)))
  }
  const safe = at === null ? null : Math.min(at, count - 1)
  const bind = {
    tabIndex: 0,
    role: "slider",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": Math.max(0, count - 1),
    "aria-valuenow": safe ?? count - 1,
    "aria-valuetext": count ? describe(safe ?? count - 1) : undefined,
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => setAt(read(e)),
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      setAt(read(e))
      if (!measure || e.pointerType !== "mouse" || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      setFrom(read(e))
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => (e.pointerType === "mouse" ? setFrom(null) : clear()),
    onPointerCancel: clear,
    onPointerLeave: clear,
    onBlur: clear,
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      const here = safe ?? count - 1
      const next = { ArrowLeft: here - 1, ArrowDown: here - 1, ArrowRight: here + 1, ArrowUp: here + 1, PageDown: here - 7, PageUp: here + 7, Home: 0, End: count - 1 }[e.key]
      if (e.key === "Escape") return clear()
      if (next === undefined) return
      e.preventDefault()
      setAt(Math.min(count - 1, Math.max(0, next)))
    },
  } satisfies React.HTMLAttributes<HTMLElement>
  return { at: safe, from: from === null || from === safe ? null : from, bind }
}
