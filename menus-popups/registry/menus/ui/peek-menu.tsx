"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface PeekMenuItem {
  id: string
  label: string
  /** The page it leads to, or a picture of it. It shows on the small page while people look. */
  preview: React.ReactNode
}

export interface PeekMenuProps {
  items: PeekMenuItem[]
  /** Which one people are on. */
  value: string
  onValueChange: (id: string) => void
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The page itself. */
  children: React.ReactNode
  /** Small things under the links: an address, social links. */
  footer?: React.ReactNode
  /** Fills the nearest positioned parent. */
  className?: string
}

/** A whole-page menu. The page steps back to a small sheet, and turns into whichever page you point at. */
export function PeekMenu({ items, value, onValueChange, open, onOpenChange, children, footer, className }: PeekMenuProps) {
  const id = React.useId()
  const first = React.useRef<HTMLButtonElement>(null)
  const toggle = React.useRef<HTMLButtonElement>(null)
  // The one on top, and the one it covers.
  const [look, setLook] = React.useState({ hot: "", was: "" })
  const peek = (next: string) => setLook((l) => (l.hot === next ? l : { hot: next, was: l.hot }))

  function set(next: boolean) {
    onOpenChange(next)
    if (next) requestAnimationFrame(() => first.current?.focus({ preventScroll: true }))
    else toggle.current?.focus({ preventScroll: true })
  }
  function pick(next: string) {
    peek(next === value ? "" : next)
    onValueChange(next)
    set(false)
  }
  // Once it is full size again, the page is the real one.
  React.useEffect(() => {
    if (open) return
    const t = setTimeout(() => setLook({ hot: "", was: "" }), 800)
    return () => clearTimeout(t)
  }, [open])

  return (
    <div
      data-slot="peek-menu"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return
        e.stopPropagation()
        set(false)
      }}
      className={cn("@container absolute inset-0 overflow-hidden bg-primary text-primary-foreground", className)}
    >
      <nav id={id} aria-label="Pages" inert={!open} className="absolute inset-0 flex flex-col justify-between p-6 @2xl:p-10">
        <ul onPointerLeave={() => peek("")} className="group/list flex w-fit flex-col pt-1">
          {items.map((item, i) => (
            <li key={item.id} className="overflow-hidden pr-[0.7em] py-[0.06em] text-[clamp(2.7rem,9cqw,5.6rem)] leading-[1.02]">
              <button
                ref={i === 0 ? first : undefined}
                type="button"
                aria-current={item.id === value ? "page" : undefined}
                onPointerEnter={() => peek(item.id === value ? "" : item.id)}
                onFocus={() => peek(item.id === value ? "" : item.id)}
                onClick={() => pick(item.id)}
                style={{ transitionDelay: open ? `${90 + i * 45}ms` : "0ms" }}
                className={cn("group/link relative block text-left font-semibold tracking-[-0.055em] outline-none transition-transform ease-agent motion-reduce:transition-none", open ? "duration-700" : "translate-y-[110%] duration-300")}
              >
                <span className="flex items-center transition-[translate,opacity] duration-500 ease-spring group-hover/list:opacity-35 group-focus-within/list:opacity-35 group-hover/link:translate-x-[0.42em] group-hover/link:opacity-100! group-focus-visible/link:translate-x-[0.42em] group-focus-visible/link:opacity-100! motion-reduce:transition-none">
                  <span aria-hidden="true" className="absolute right-full mr-[0.16em] size-[0.24em] scale-0 rounded-full bg-current transition-[scale] duration-500 ease-bounce group-hover/link:scale-100 group-focus-visible/link:scale-100" />
                  {item.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className={cn("max-w-[46%] transition-opacity duration-500", open ? "opacity-100 delay-300" : "opacity-0")}>{footer}</div>
      </nav>
      <div
        className={cn(
          "absolute inset-0 origin-center overflow-hidden bg-background text-foreground shadow-[0_60px_100px_-30px_rgb(0_0_0/0.65)] transition-[transform,border-radius] duration-[850ms] ease-spring motion-reduce:transition-none",
          open && "rounded-[2.6rem] [transform:translate(16%,21%)_rotate(7deg)_scale(0.56)] @2xl:[transform:translate(24%,9%)_rotate(6deg)_scale(0.6)]",
        )}
      >
        <div inert={open} className="size-full overflow-y-auto overscroll-contain [scrollbar-width:none]">{children}</div>
        {items.map((item) => (
          <div
            key={item.id}
            aria-hidden="true"
            inert
            className={cn(
              "pointer-events-none absolute inset-0 overflow-hidden bg-background ease-agent motion-reduce:transition-none",
              look.hot === item.id ? "z-20 transition-[clip-path] duration-[620ms] [clip-path:inset(0)]" : look.was === item.id && look.hot ? "z-10 [clip-path:inset(0)]" : look.was === item.id ? "z-20 transition-[clip-path] duration-500 [clip-path:inset(0_0_100%_0)]" : "[clip-path:inset(100%_0_0_0)]",
            )}
          >
            {item.preview}
          </div>
        ))}
        {open ? <button type="button" tabIndex={-1} aria-label="Back to the page" onClick={() => set(false)} className="absolute inset-0 z-30 cursor-pointer" /> : null}
      </div>
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => set(!open)}
        className={cn("absolute right-4 top-4 z-40 flex h-12 items-center gap-3 rounded-full pl-5 pr-4 font-semibold outline-none transition-[background-color,color,scale] duration-500 ease-spring active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 @2xl:right-6 @2xl:top-6 motion-reduce:transition-none", open ? "bg-background text-foreground" : "bg-foreground text-background")}
      >
        {open ? "Close" : "Menu"}
        <span aria-hidden="true" className="relative block size-5">
          {[-1, 1].map((s) => <span key={s} className="absolute inset-x-0 top-1/2 -mt-px h-0.5 rounded-full bg-current transition-transform duration-500 ease-bounce motion-reduce:transition-none" style={{ transform: open ? `rotate(${s * 45}deg)` : `translateY(${s * 3.5}px)` }} />)}
        </span>
      </button>
    </div>
  )
}
