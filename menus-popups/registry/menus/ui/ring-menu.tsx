"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface RingMenuItem {
  id: string
  label: string
  icon: React.ReactNode
  danger?: boolean
}

export interface RingMenuProps {
  /** Four to eight. The first sits at the top and the rest go round clockwise. */
  items: RingMenuItem[]
  /** Gets the choice, and what was under the pointer when the menu opened. */
  onPick: (id: string, target: Element) => void
  /** Runs as it opens. Return false to leave this spot alone. */
  onOpen?: (target: Element) => boolean | void
  label: string
  /** The area it works on. */
  children: React.ReactNode
  /** Opens it once in the middle, to show that it is there. */
  defaultOpen?: boolean
  className?: string
}

const OUT = 112
const IN = 46
const HOLD = 380

const point = (r: number, angle: number) => `${(Math.sin(angle) * r).toFixed(2)} ${(-Math.cos(angle) * r).toFixed(2)}`
/** One slice, with an even gap on both sides. */
function slice(count: number, inner: number, outer: number) {
  const half = Math.PI / count
  const gap = 3
  const a = half - gap / outer
  const b = half - gap / inner
  return `M${point(inner, -b)}L${point(outer, -a)}A${outer} ${outer} 0 0 1 ${point(outer, a)}L${point(inner, b)}A${inner} ${inner} 0 0 0 ${point(inner, -b)}Z`
}

/** A right click menu in a circle. Choices are directions, so your hand learns them: press, flick, let go. */
export function RingMenu({ items, onPick, onOpen, label, children, defaultOpen, className }: RingMenuProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const ring = React.useRef<HTMLDivElement>(null)
  const target = React.useRef<Element | null>(null)
  const [at, setAt] = React.useState<{ x: number; y: number; id: number } | null>(null)
  const [hot, setHot] = React.useState(-1)
  const live = React.useRef({ at, hot })
  live.current = { at, hot }
  const turn = (Math.PI * 2) / items.length

  const show = React.useCallback((x: number, y: number, on: Element) => {
    if (onOpen?.(on) === false) return false
    const el = root.current!
    const edge = OUT + 14
    target.current = on
    setHot(-1)
    setAt({ x: Math.max(edge, Math.min(el.clientWidth - edge, x)), y: Math.max(edge, Math.min(el.clientHeight - edge, y)), id: Date.now() })
    return true
  }, [onOpen])
  const hide = () => setAt(null)
  function choose(i: number) {
    const item = items[i]
    const on = target.current
    hide()
    root.current?.focus({ preventScroll: true })
    if (item && on) onPick(item.id, on)
  }
  /** Which slice a spot on the screen points at. */
  function aim(e: { clientX: number; clientY: number }) {
    const box = root.current!.getBoundingClientRect()
    const dx = e.clientX - box.left - live.current.at!.x
    const dy = e.clientY - box.top - live.current.at!.y
    if (Math.hypot(dx, dy) < IN * 0.7) return -1
    return Math.round((Math.atan2(dx, -dy) + Math.PI * 2) / turn) % items.length
  }

  function press(e: React.PointerEvent) {
    const from = e.nativeEvent
    const on = e.target as Element
    if (ring.current?.contains(on)) return
    if (live.current.at) hide()
    const touch = from.pointerType === "touch"
    if (!touch && from.button !== 2) return
    let moved = false
    let opened = false
    const open = () => {
      const box = root.current!.getBoundingClientRect()
      opened = show(from.clientX - box.left, from.clientY - box.top, on)
    }
    const timer = touch ? setTimeout(open, HOLD) : undefined
    if (!touch) open()
    const move = (m: PointerEvent) => {
      if (Math.hypot(m.clientX - from.clientX, m.clientY - from.clientY) < 9) return
      if (!opened) return stop()
      moved = true
      if (live.current.at) setHot(aim(m))
    }
    const stop = () => {
      clearTimeout(timer)
      removeEventListener("pointermove", move)
      removeEventListener("pointerup", up)
      removeEventListener("pointercancel", stop)
    }
    // A flick chooses on release. A plain click leaves the ring open.
    const up = (u: PointerEvent) => {
      stop()
      if (opened && moved && live.current.at) {
        const i = aim(u)
        if (i >= 0) choose(i)
      }
    }
    addEventListener("pointermove", move)
    addEventListener("pointerup", up)
    addEventListener("pointercancel", stop)
  }

  React.useEffect(() => {
    const el = root.current!
    if (defaultOpen) show(el.clientWidth / 2, el.clientHeight / 2, el)
    const hold = (e: TouchEvent) => live.current.at && e.cancelable && e.preventDefault()
    el.addEventListener("touchmove", hold, { passive: false })
    return () => el.removeEventListener("touchmove", hold)
    // Only once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  React.useEffect(() => {
    if (!at) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setAt(null)
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [at])

  return (
    <div
      ref={root}
      data-slot="ring-menu"
      role="application"
      aria-label={label}
      aria-roledescription="area with a menu"
      tabIndex={0}
      onPointerDown={press}
      onContextMenu={(e) => {
        e.preventDefault()
        // The menu key on a keyboard has no pointer, so it opens on what is focused.
        if (e.button === 2 || live.current.at) return
        const box = root.current!.getBoundingClientRect()
        const on = (e.target as Element).getBoundingClientRect()
        if (show(on.left + on.width / 2 - box.left, on.top + on.height / 2 - box.top, e.target as Element)) setHot(0)
      }}
      onKeyDown={(e) => {
        const by = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 0
        if (at && by) setHot((hot + by + items.length + (hot < 0 && by < 0 ? 1 : 0)) % items.length)
        else if (at && (e.key === "Enter" || e.key === " ")) choose(hot)
        else if (at && e.key === "Escape") hide()
        else if (!at && e.key === "Enter") {
          const box = root.current!.getBoundingClientRect()
          const on = (e.target as Element).getBoundingClientRect()
          if (show(on.left + on.width / 2 - box.left, on.top + on.height / 2 - box.top, e.target as Element)) setHot(0)
        } else return
        e.preventDefault()
      }}
      className={cn("relative select-none outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", className)}
    >
      {children}
      {at ? (
        <div
          key={at.id}
          ref={ring}
          role="menu"
          aria-label={label}
          onPointerMove={(e) => setHot(aim(e))}
          onPointerLeave={() => setHot(-1)}
          onClick={(e) => { const i = aim(e); i < 0 ? hide() : choose(i) }}
          style={{ left: at.x, top: at.y }}
          className="absolute z-40 size-0 cursor-pointer"
        >
          <svg aria-hidden="true" viewBox="-140 -140 280 280" className="absolute -left-[140px] -top-[140px] size-[280px] overflow-visible [filter:drop-shadow(0_18px_24px_rgb(0_0_0/0.28))]">
            <circle r={IN + 2} className="fill-popover" />
            {items.map((item, i) => (
              <g key={item.id} transform={`rotate(${(i * 360) / items.length})`}>
                <g className="ui-pop" style={{ animationDelay: `${i * 22}ms`, transformOrigin: "0 0" }}>
                  <path
                    d={slice(items.length, IN, OUT)}
                    strokeWidth="6"
                    strokeLinejoin="round"
                    className={cn("transition-[translate,scale,fill,stroke] duration-[380ms] ease-bounce motion-reduce:transition-none", hot === i ? (item.danger ? "-translate-y-[9px] scale-[1.03] fill-destructive-solid stroke-destructive-solid" : "-translate-y-[9px] scale-[1.03] fill-primary stroke-primary") : "fill-popover stroke-popover")}
                  />
                </g>
              </g>
            ))}
          </svg>
          {items.map((item, i) => {
            const r = (IN + OUT) / 2 + (hot === i ? 11 : 0)
            return (
              <span
                key={item.id}
                role="menuitem"
                aria-label={item.label}
                className={cn("pointer-events-none absolute -ml-3 -mt-3 grid size-6 place-items-center transition-[translate,color,scale] duration-[380ms] ease-bounce motion-reduce:transition-none [&_svg]:size-[22px]", hot === i ? "scale-115 text-primary-foreground" : "text-popover-foreground")}
                style={{ translate: `${Math.sin(i * turn) * r}px ${-Math.cos(i * turn) * r}px` }}
              >
                <span className="ui-pop" style={{ animationDelay: `${60 + i * 22}ms` }}>{item.icon}</span>
              </span>
            )
          })}
          <span aria-live="polite" className="pointer-events-none absolute -left-11 -top-11 grid size-22 place-items-center text-center">
            <span key={hot} className={cn("max-w-[4.4rem] text-[13px] font-semibold leading-tight text-popover-foreground", hot >= 0 && "ui-pop")}>{items[hot]?.label ?? <span className="block size-2 rounded-full bg-primary" />}</span>
          </span>
        </div>
      ) : null}
    </div>
  )
}
