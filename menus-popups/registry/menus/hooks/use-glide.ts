import * as React from "react"

/**
 * One highlight that moves between things. The edge in front leaves first and
 * the one behind catches up, so it stretches on the way like something soft.
 * The highlight has to be absolutely placed in a parent that holds the things.
 */
export function useGlide<T extends HTMLElement = HTMLSpanElement>() {
  const mark = React.useRef<T>(null)
  const last = React.useRef<{ left: number; top: number } | null>(null)

  const glide = React.useCallback((to: HTMLElement | null | undefined, jump = false) => {
    const el = mark.current
    if (!el) return
    const room = el.offsetParent as HTMLElement | null
    if (!to || !room) {
      el.style.opacity = "0"
      last.current = null
      return
    }
    let left = 0
    let top = 0
    for (let at: HTMLElement | null = to; at && at !== room; at = at.offsetParent as HTMLElement | null) {
      left += at.offsetLeft
      top += at.offsetTop
    }
    const from = last.current
    const still = jump || !from || matchMedia("(prefers-reduced-motion: reduce)").matches
    const time = (leads: boolean) => `${leads ? 190 : 400}ms cubic-bezier(0.22, 1, 0.36, 1)`
    el.style.transition = still
      ? "opacity 150ms"
      : `left ${time(left < from.left)}, right ${time(left > from.left)}, top ${time(top < from.top)}, bottom ${time(top > from.top)}, opacity 150ms`
    el.style.left = `${left}px`
    el.style.top = `${top}px`
    el.style.right = `${room.clientWidth - left - to.offsetWidth}px`
    el.style.bottom = `${room.clientHeight - top - to.offsetHeight}px`
    el.style.opacity = "1"
    last.current = { left, top }
  }, [])

  return [mark, glide] as const
}
