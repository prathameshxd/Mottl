import * as React from "react"

/** The size of an element in pixels, kept up to date. */
export function useSize<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize((s) => (s.width === el.clientWidth && s.height === el.clientHeight ? s : { width: el.clientWidth, height: el.clientHeight }))
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [ref])
  return size
}

/** Turns true the first time a good part of the element is on screen, so charts draw when someone is looking. */
export function useSeen<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [seen, setSeen] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.3 })
    watch.observe(el)
    return () => watch.disconnect()
  }, [ref, seen])
  return seen
}
