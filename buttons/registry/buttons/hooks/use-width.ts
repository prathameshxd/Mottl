import * as React from "react"

/** Follows an element's natural width, so its parent can spring to it. */
export function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [width, setWidth] = React.useState<number>()
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // Zero means it is hidden, such as inside a closed dialog.
    const measure = () => setWidth(el.offsetWidth || undefined)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return [ref, width] as const
}
