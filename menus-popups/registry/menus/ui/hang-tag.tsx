"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSpring } from "@/registry/menus/hooks/use-spring"

export interface HangTagProps {
  /** What the thing does, in a word or two. */
  label: string
  /** The key that does the same, or a short extra. */
  note?: string
  /** One button or link. */
  children: React.ReactElement<{ "aria-describedby"?: string }>
  defaultOpen?: boolean
  /** Styles the tag. */
  className?: string
}

// Only one tag hangs at a time, and the next one comes without waiting.
let drop: (() => void) | null = null
let warm = 0

/** A tooltip on a string. It drops, swings, and gets knocked about by your pointer. */
export function HangTag({ label, note, children, defaultOpen = false, className }: HangTagProps) {
  const id = React.useId()
  const tag = React.useRef<HTMLSpanElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const [open, setOpen] = React.useState(defaultOpen)
  const swing = useSpring((angle) => { if (tag.current) tag.current.style.rotate = `${angle}deg` }, { stiffness: 95, damping: 4.2 })
  const close = React.useCallback(() => setOpen(false), [])

  React.useEffect(() => {
    if (defaultOpen) drop = close
    return () => {
      clearTimeout(timer.current)
      if (drop === close) drop = null
    }
  }, [defaultOpen, close])

  function show(wait: number, push: number) {
    clearTimeout(timer.current)
    if (open) return
    timer.current = setTimeout(() => {
      if (drop !== close) drop?.()
      drop = close
      setOpen(true)
      swing.set(push > 0 ? 24 : -24)
      swing.to(0, push)
    }, Date.now() - warm < 400 ? 0 : wait)
  }
  function hide() {
    clearTimeout(timer.current)
    if (open) warm = Date.now()
    close()
  }

  return (
    <span
      data-slot="hang-tag"
      onPointerEnter={(e) => e.pointerType !== "touch" && show(260, e.movementX * 18 || 60)}
      onPointerLeave={hide}
      onPointerMove={(e) => open && swing.to(0, Math.max(-420, Math.min(420, swing.speed - e.movementX * 14)))}
      onFocus={(e) => e.target.matches(":focus-visible") && show(0, 90)}
      onBlur={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
      className="relative inline-flex"
    >
      {React.cloneElement(children, { "aria-describedby": id })}
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-full z-50 origin-top motion-reduce:transition-none",
          open ? "transition-[scale,opacity] duration-[420ms] ease-bounce" : "scale-y-0 opacity-0 transition-[scale,opacity] duration-150 ease-in",
        )}
      >
        <span ref={tag} className="absolute left-0 top-0 block origin-top will-change-transform">
          <svg aria-hidden="true" viewBox="0 0 16 34" className="absolute -left-2 -top-1.5 h-[34px] w-4 overflow-visible" fill="none" stroke="#7d5a34" strokeWidth="1.4" strokeLinecap="round"><path d="M8 0C5.5 9 6 18 7 27M8 0C10.5 9 10 18 9 27" /></svg>
          <span
            id={id}
            role="tooltip"
            className={cn("absolute top-[17px] flex w-max -translate-x-1/2 flex-col items-center bg-[#e3bd86] px-4 pb-2 pt-[21px] text-[15px] font-semibold leading-tight tracking-[-0.01em] text-[#2e1c08] [clip-path:polygon(13px_0,calc(100%-13px)_0,100%_13px,100%_100%,0_100%,0_13px)]", className)}
          >
            <span aria-hidden="true" className="absolute inset-0 opacity-45 mix-blend-soft-light ui-grain" />
            {/* The eyelet the string goes through. */}
            <span aria-hidden="true" className="absolute left-1/2 top-[5px] size-3 -translate-x-1/2 rounded-full border-[2.5px] border-[#b0803f] bg-[#5b3d1a]" />
            <span className="relative">{label}</span>
            {note ? <span className="relative mt-0.5 text-[13px] font-medium opacity-70">{note}</span> : null}
          </span>
        </span>
      </span>
    </span>
  )
}
