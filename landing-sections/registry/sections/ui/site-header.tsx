"use client"

import * as React from "react"
import { Menu, X } from "lucide-react"

import { useOnScroll } from "@/registry/sections/hooks/use-on-scroll"
import { cn } from "@/lib/utils"

export interface SiteHeaderLink {
  label: string
  /** "#rooms" follows the part of the page with that id. Any other address works too. */
  href: string
}

export interface SiteHeaderProps {
  brand: React.ReactNode
  links: SiteHeaderLink[]
  /** One button or link. */
  action?: React.ReactNode
  /** What scrolls, when it isn't the page itself. */
  scroller?: React.RefObject<HTMLElement | null>
  className?: string
}

const PAD = 8
const GAP = 12
const ease = "transition-[translate,opacity,clip-path] duration-[650ms] ease-spring motion-reduce:transition-none"

/**
 * At the top it is a plain, full width bar. Scroll down and the ends gather into
 * a pill that names the part you are in. Point at it, or scroll up, and the
 * links come back. Put it first inside whatever scrolls.
 */
export function SiteHeader({ brand, links, action, scroller, className }: SiteHeaderProps) {
  const root = React.useRef<HTMLElement>(null)
  const brandBox = React.useRef<HTMLDivElement>(null)
  const actionBox = React.useRef<HTMLDivElement>(null)
  const full = React.useRef<HTMLUListElement>(null)
  const small = React.useRef<HTMLButtonElement>(null)
  const ring = React.useRef<SVGCircleElement>(null)
  const last = React.useRef(0)
  const [top, setTop] = React.useState(true)
  const [down, setDown] = React.useState(false)
  const [over, setOver] = React.useState(false)
  const [menu, setMenu] = React.useState(false)
  const [here, setHere] = React.useState(-1)
  const [spot, setSpot] = React.useState<{ x: number; w: number } | null>(null)
  const [size, setSize] = React.useState({ all: 0, brand: 0, action: 0, full: 0, small: 0 })
  const id = React.useId()

  React.useLayoutEffect(() => {
    const read = () =>
      setSize({
        all: root.current!.clientWidth,
        brand: brandBox.current!.offsetWidth,
        action: actionBox.current?.offsetWidth ?? 0,
        full: full.current!.offsetWidth,
        small: small.current!.offsetWidth,
      })
    read()
    const sized = new ResizeObserver(read)
    for (const el of [root, brandBox, actionBox, full, small]) if (el.current) sized.observe(el.current)
    return () => sized.disconnect()
  }, [])

  useOnScroll(root, () => {
    const el = scroller?.current ?? document.documentElement
    const y = el.scrollTop
    setTop(y < 24)
    if (Math.abs(y - last.current) > 8) {
      setDown(y > last.current)
      last.current = y
    }
    ring.current?.style.setProperty("stroke-dashoffset", String(1 - Math.min(1, y / Math.max(1, el.scrollHeight - el.clientHeight))))
    const from = scroller?.current?.getBoundingClientRect().top ?? 0
    let now = -1
    links.forEach((l, i) => {
      const part = l.href.length > 1 && l.href.startsWith("#") ? document.getElementById(l.href.slice(1)) : null
      if (part && part.getBoundingClientRect().top - from < el.clientHeight * 0.45) now = i
    })
    setHere(now)
  })

  React.useEffect(() => {
    if (!menu) return
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setMenu(false)
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setMenu(false)
      small.current?.focus()
    }
    addEventListener("pointerdown", away)
    addEventListener("keydown", esc)
    return () => {
      removeEventListener("pointerdown", away)
      removeEventListener("keydown", esc)
    }
  }, [menu])

  const narrow = size.all > 0 && size.all < size.brand + size.action + size.full + 80
  const open = !narrow && (top || !down || over)
  const middle = open ? size.full : size.small
  const pill = Math.min(size.all - 16, PAD * 2 + size.brand + middle + size.action + GAP * 2)
  const side = top ? 0 : Math.max(0, (size.all - pill) / 2)
  const shift = narrow && top ? 0 : (size.brand - size.action) / 2
  const mark = spot ?? null
  const label = here < 0 ? "Menu" : links[here].label

  return (
    <header ref={root} className={cn("sticky top-0 z-40 h-0 w-full text-foreground", className)}>
      <div
        className="relative h-16"
        onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)}
        onPointerLeave={() => { setOver(false); setSpot(null) }}
        onFocus={(e) => e.target.matches(":focus-visible") && setOver(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      >
        <div
          aria-hidden="true"
          style={{ clipPath: `inset(6px ${side}px round ${top ? 0 : 26}px)`, opacity: top ? 0 : 1 }}
          className={cn("absolute inset-0 bg-card", ease)}
        />
        <div ref={brandBox} style={{ translate: top ? 0 : side + PAD - 8 }} className={cn("absolute inset-y-0 left-2 flex items-center px-3 font-semibold", ease)}>{brand}</div>

        <nav aria-label="Main" className={cn("absolute inset-y-0 left-1/2 flex items-center", ease)} style={{ translate: `calc(-50% + ${shift}px)`, opacity: open ? 1 : 0, visibility: open ? undefined : "hidden" }}>
          <ul ref={full} onPointerLeave={() => setSpot(null)} className="relative flex">
            <span aria-hidden="true" style={{ translate: mark?.x ?? 0, width: mark?.w ?? 0, opacity: mark ? 1 : 0 }} className="absolute inset-y-0 left-0 rounded-full bg-foreground/8 transition-[translate,opacity] duration-300 ease-agent motion-reduce:transition-none" />
            {links.map((l, i) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={here === i ? "location" : undefined}
                  onPointerEnter={(e) => setSpot({ x: e.currentTarget.offsetLeft, w: e.currentTarget.offsetWidth })}
                  className="relative flex h-10 items-center whitespace-nowrap rounded-full px-4 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {l.label}
                  <span aria-hidden="true" className={cn("absolute inset-x-4 bottom-1.5 h-0.5 origin-left rounded-full bg-current transition-[scale] duration-500 ease-agent motion-reduce:transition-none", here === i ? "scale-x-100" : "scale-x-0")} />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={cn("absolute inset-y-0 left-1/2 flex items-center", ease)} style={{ translate: `calc(-50% + ${shift}px)`, opacity: open ? 0 : 1, visibility: open ? "hidden" : undefined }}>
          <button
            ref={small}
            type="button"
            aria-expanded={menu}
            aria-controls={`${id}-menu`}
            aria-label={`${menu ? "Close" : "Open"} the menu${here < 0 ? "" : `. You are at ${label}`}`}
            onClick={() => (narrow ? setMenu(!menu) : setOver(true))}
            className="flex h-11 items-center gap-2.5 whitespace-nowrap rounded-full px-3.5 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {here < 0 ? (
              menu ? <X aria-hidden="true" className="size-4.5" /> : <Menu aria-hidden="true" className="size-4.5" />
            ) : null}
            <svg aria-hidden="true" viewBox="0 0 20 20" className={cn("size-4.5 -rotate-90", here < 0 && "hidden")}>
              <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.16" />
              <circle ref={ring} cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="4" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
            </svg>
            <span key={label} className="ui-rise">{label}</span>
          </button>
        </div>

        <div ref={actionBox} style={{ translate: top ? 0 : -(side + PAD - 8) }} className={cn("absolute inset-y-0 right-2 flex items-center", ease)}>{action}</div>
      </div>

      <div
        id={`${id}-menu`}
        inert={!menu}
        style={{ clipPath: menu ? "inset(0 0 0 0 round 28px)" : "inset(0 30% 100% 30% round 28px)", opacity: menu ? 1 : 0 }}
        className="absolute inset-x-2 top-[4.25rem] bg-card p-2 transition-[clip-path,opacity] duration-500 ease-agent motion-reduce:transition-none"
      >
        <ul>
          {links.map((l, i) => (
            <li key={l.href}>
              <a href={l.href} onClick={() => setMenu(false)} aria-current={here === i ? "location" : undefined} className="flex min-h-14 items-center rounded-[1.25rem] px-4 text-2xl font-semibold tracking-[-0.03em] outline-none aria-[current]:bg-muted focus-visible:ring-2 focus-visible:ring-ring">{l.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
