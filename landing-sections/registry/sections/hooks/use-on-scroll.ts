"use client"

import * as React from "react"

/**
 * Calls back with the element's place on the screen, once per frame, whenever
 * anything scrolls or changes size. It rests while the element is far away.
 */
export function useOnScroll(ref: React.RefObject<HTMLElement | null>, onScroll: (box: DOMRect, height: number) => void) {
  const latest = React.useRef(onScroll)
  React.useLayoutEffect(() => void (latest.current = onScroll))
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    let near = true
    const read = () => {
      frame = 0
      latest.current(el.getBoundingClientRect(), innerHeight)
    }
    const ask = () => {
      if (near && !frame) frame = requestAnimationFrame(read)
    }
    read()
    const watch = new IntersectionObserver(([e]) => {
      near = e.isIntersecting
      // One last call, so nothing stops halfway.
      if (!frame) frame = requestAnimationFrame(read)
    }, { rootMargin: "25% 0px" })
    watch.observe(el)
    const sized = new ResizeObserver(ask)
    sized.observe(el)
    // Capturing hears every scroller, not only the page.
    addEventListener("scroll", ask, { passive: true, capture: true })
    addEventListener("resize", ask)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      sized.disconnect()
      removeEventListener("scroll", ask, { capture: true })
      removeEventListener("resize", ask)
    }
  }, [ref])
}
