"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { useGlide } from "@/registry/menus/hooks/use-glide"

export interface SiteMenuItem {
  id: string
  label: string
  /** For plain links. */
  href?: string
  onSelect?: () => void
  /** What opens under it. Give it its own width. */
  panel?: React.ReactNode
}

export interface SiteMenuProps {
  items: SiteMenuItem[]
  label?: string
  defaultOpen?: string
  className?: string
}

/** The menu at the top of a website. One panel travels between the links and changes its shape to fit each one. */
export function SiteMenu({ items, label = "Main", defaultOpen = "", className }: SiteMenuProps) {
  const id = React.useId()
  const root = React.useRef<HTMLElement>(null)
  const surface = React.useRef<HTMLDivElement>(null)
  const links = React.useRef(new Map<string, HTMLElement>())
  const panels = React.useRef(new Map<string, HTMLDivElement>())
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const placed = React.useRef(false)
  const [mark, glide] = useGlide()
  const [open, setOpen] = React.useState(defaultOpen)
  // Stays on the last one while it closes, so the panel doesn't go blank.
  const [seen, setSeen] = React.useState(defaultOpen)
  const now = items.findIndex((i) => i.id === seen)

  const place = React.useCallback((still: boolean) => {
    const box = surface.current
    const from = links.current.get(seen)
    const to = panels.current.get(seen)
    if (!box || !from || !to || !root.current) return
    // It stays inside the nearest positioned parent.
    const room = root.current.offsetParent as HTMLElement | null
    const left = root.current.offsetLeft
    const wide = room?.clientWidth ?? innerWidth
    const w = to.offsetWidth
    const x = Math.max(12 - left, Math.min(from.offsetLeft + from.offsetWidth / 2 - w / 2, wide - 12 - w - left))
    if (still) box.style.transitionProperty = "opacity, scale, translate"
    box.style.width = `${w}px`
    box.style.height = `${to.offsetHeight}px`
    box.style.transform = `translateX(${x}px)`
    box.style.transformOrigin = `${from.offsetLeft + from.offsetWidth / 2 - x}px top`
    if (still) {
      void box.offsetWidth
      box.style.transitionProperty = ""
    }
  }, [seen])

  React.useLayoutEffect(() => {
    place(!placed.current)
    placed.current = Boolean(open)
    glide(open ? links.current.get(open) : null)
  }, [open, place, glide])
  React.useEffect(() => {
    const watch = new ResizeObserver(() => place(true))
    const room = root.current?.offsetParent
    if (room) watch.observe(room)
    panels.current.forEach((p) => watch.observe(p))
    return () => watch.disconnect()
  }, [place])
  React.useEffect(() => () => clearTimeout(timer.current), [])
  React.useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen("")
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  function to(next: string, wait = 0) {
    clearTimeout(timer.current)
    const set = () => {
      setOpen(next)
      if (next) setSeen(next)
    }
    if (wait) timer.current = setTimeout(set, wait)
    else set()
  }

  return (
    <nav
      ref={root}
      data-slot="site-menu"
      aria-label={label}
      onPointerLeave={(e) => e.pointerType === "mouse" && to("", 220)}
      onKeyDown={(e) => {
        if (!open) return
        const from = links.current.get(open)
        const inside = [...(panels.current.get(open)?.querySelectorAll<HTMLElement>("a, button, input") ?? [])]
        const now = document.activeElement
        if (e.key === "Escape") {
          from?.focus()
          to("")
        } else if (now === from && inside.length && (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey))) inside[0].focus()
        // The panel sits at the end of the page order, so Tab goes in and out of it by hand.
        else if (now === inside[0] && e.key === "Tab" && e.shiftKey) from?.focus()
        else if (now === inside.at(-1) && e.key === "Tab" && !e.shiftKey) {
          const next = links.current.get(items[items.findIndex((i) => i.id === open) + 1]?.id)
          to("")
          if (!next) return
          next.focus()
        } else return
        e.preventDefault()
        e.stopPropagation()
      }}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && to("")}
      className={cn("relative z-40", className)}
    >
      <ul className="flex items-center">
        <span ref={mark} aria-hidden="true" className="absolute rounded-full bg-current/12 opacity-0" />
        {items.map((item) => {
          const look = "relative flex h-11 items-center gap-1 rounded-full px-4 font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current"
          const ref = (el: HTMLElement | null) => void (el ? links.current.set(item.id, el) : links.current.delete(item.id))
          return (
            <li key={item.id}>
              {item.panel ? (
                <button
                  ref={ref}
                  type="button"
                  aria-expanded={open === item.id}
                  aria-controls={`${id}-${item.id}`}
                  // A pause before the first one opens. After that, they follow the pointer.
                  onPointerEnter={(e) => e.pointerType === "mouse" && to(item.id, open ? 60 : 110)}
                  onClick={(e) => (open === item.id && e.detail === 0 ? to("") : to(open === item.id && (e.nativeEvent as PointerEvent).pointerType !== "mouse" ? "" : item.id))}
                  className={look}
                >
                  {item.label}
                  <ChevronDown aria-hidden="true" className={cn("size-4 opacity-60 transition-transform duration-500 ease-bounce motion-reduce:transition-none", open === item.id && "-rotate-180")} />
                </button>
              ) : (
                <a ref={ref} href={item.href} onClick={(e) => { if (!item.href) e.preventDefault(); item.onSelect?.() }} onPointerEnter={(e) => e.pointerType === "mouse" && to("", 60)} className={look}>{item.label}</a>
              )}
            </li>
          )
        })}
      </ul>
      <div className="absolute left-0 top-full pt-3">
        <div
          ref={surface}
          inert={!open}
          className={cn(
            "relative overflow-hidden rounded-[1.6rem] bg-popover text-popover-foreground shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55)] motion-reduce:transition-none",
            open ? "transition-[transform,width,height,opacity,scale,translate] duration-[460ms] ease-agent" : "pointer-events-none -translate-y-2 scale-[0.95] opacity-0 transition-[opacity,scale,translate] duration-200 ease-in",
          )}
        >
          {items.map((item, i) =>
            item.panel ? (
              <div
                key={item.id}
                id={`${id}-${item.id}`}
                ref={(el) => void (el ? panels.current.set(item.id, el) : panels.current.delete(item.id))}
                role="group"
                aria-label={item.label}
                inert={seen !== item.id}
                onPointerEnter={() => clearTimeout(timer.current)}
                className={cn(
                  "absolute left-0 top-0 w-max transition-[translate,opacity,filter] ease-agent motion-reduce:transition-none",
                  seen === item.id ? "opacity-100 duration-[460ms]" : cn("opacity-0 blur-[4px] duration-[260ms]", i < now ? "-translate-x-24" : "translate-x-24"),
                )}
              >
                {item.panel}
              </div>
            ) : null,
          )}
        </div>
      </div>
    </nav>
  )
}
