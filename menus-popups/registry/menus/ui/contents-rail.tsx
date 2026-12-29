"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface RailSection {
  /** The id of the heading it goes to. */
  id: string
  label: string
}

export interface ContentsRailProps {
  sections: RailSection[]
  /** The box that scrolls. The page itself if you leave it out. */
  scroller?: React.RefObject<HTMLElement | null>
  /** How many lines it has. */
  lines?: number
  label?: string
  className?: string
}

/** A table of contents the shape of a ruler. Its lines lean towards your pointer, and you can drag along it to read ahead. */
export function ContentsRail({ sections, scroller, lines = 44, label = "On this page", className }: ContentsRailProps) {
  const root = React.useRef<HTMLElement>(null)
  const ticks = React.useRef<(HTMLSpanElement | null)[]>([])
  const names = React.useRef(new Map<string, HTMLAnchorElement>())
  const motion = React.useRef({ y: 0, to: 0, power: 0, on: 0, frame: 0, progress: 0 })
  const [spots, setSpots] = React.useState<Record<string, number>>({})
  const [here, setHere] = React.useState(sections[0]?.id)
  const held = React.useRef(false)

  const box = React.useCallback(() => scroller?.current ?? document.documentElement, [scroller])
  const paint = React.useRef(() => {})
  React.useLayoutEffect(() => {
    const el = root.current!
    const s = box()
    const m = motion.current
    const listen: HTMLElement | Window = scroller?.current ?? window
    const measure = () => {
      const top = scroller?.current ? s.getBoundingClientRect().top : 0
      const most = Math.max(1, s.scrollHeight - s.clientHeight)
      const next: Record<string, number> = {}
      for (const one of sections) {
        const head = document.getElementById(one.id)
        if (head) next[one.id] = Math.min(1, Math.max(0, (head.getBoundingClientRect().top - top + s.scrollTop - 28) / most))
      }
      setSpots(next)
    }
    const draw = () => {
      m.y += (m.to - m.y) * 0.28
      m.power += (m.on - m.power) * 0.2
      const still = Math.abs(m.to - m.y) < 0.2 && Math.abs(m.on - m.power) < 0.005
      if (still) Object.assign(m, { y: m.to, power: m.on })
      const tall = el.clientHeight
      ticks.current.forEach((t, i) => {
        if (!t) return
        const at = i / (lines - 1)
        const near = Math.exp(-((at * tall - m.y) ** 2) / 1500) * m.power
        const now = Math.exp(-(((at - m.progress) * lines) ** 2) / 1.4)
        const main = t.dataset.main ? 0.46 : 0.24
        t.style.transform = `scaleX(${Math.min(1, main + near * 0.56 + now * 0.5)})`
        t.style.opacity = `${Math.min(1, (t.dataset.main ? 0.7 : 0.3) + near * 0.4 + now)}`
        t.style.backgroundColor = now > 0.4 ? "var(--primary)" : ""
      })
      m.frame = still ? 0 : requestAnimationFrame(draw)
    }
    paint.current = () => {
      if (!m.frame) m.frame = requestAnimationFrame(draw)
    }
    const scrolled = () => {
      const most = Math.max(1, s.scrollHeight - s.clientHeight)
      m.progress = s.scrollTop / most
      paint.current()
    }
    measure()
    scrolled()
    const watch = new ResizeObserver(() => { measure(); scrolled() })
    watch.observe(s)
    if (s.firstElementChild) watch.observe(s.firstElementChild)
    listen.addEventListener("scroll", scrolled, { passive: true })
    return () => {
      watch.disconnect()
      listen.removeEventListener("scroll", scrolled)
      cancelAnimationFrame(m.frame)
      m.frame = 0
    }
  }, [sections, scroller, lines, box])

  // The heading you passed last.
  React.useEffect(() => {
    const s = box()
    const listen: HTMLElement | Window = scroller?.current ?? window
    const find = () => {
      const at = s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight) + 0.004
      setHere([...sections].reverse().find((one) => (spots[one.id] ?? 1) <= at)?.id ?? sections[0]?.id)
    }
    find()
    listen.addEventListener("scroll", find, { passive: true })
    return () => listen.removeEventListener("scroll", find)
  }, [spots, sections, scroller, box])

  const jump = (at: number, smooth: boolean) => {
    const s = box()
    s.scrollTo({ top: at * (s.scrollHeight - s.clientHeight), behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" })
  }
  function point(e: React.PointerEvent) {
    const b = root.current!.getBoundingClientRect()
    const m = motion.current
    m.to = Math.max(0, Math.min(b.height, e.clientY - b.top))
    if (!m.on) m.y = m.to
    m.on = 1
    paint.current()
    // The name closest to the pointer steps forward.
    let best = ""
    let gap = 26
    for (const [id, at] of Object.entries(spots)) {
      const d = Math.abs(at * b.height - m.to)
      if (d < gap) { gap = d; best = id }
    }
    names.current.forEach((el, id) => el.toggleAttribute("data-near", id === best))
    if (held.current) jump(m.to / b.height, false)
  }
  const mains = new Set(sections.map((s) => Math.round((spots[s.id] ?? -1) * (lines - 1))))

  return (
    <nav
      ref={root}
      data-slot="contents-rail"
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button || (e.target as Element).closest("a")) return
        held.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        point(e)
      }}
      onPointerMove={point}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
      onPointerLeave={() => {
        if (held.current) return
        motion.current.on = 0
        names.current.forEach((el) => el.removeAttribute("data-near"))
        paint.current()
      }}
      className={cn("group/rail relative h-72 w-14 cursor-ns-resize touch-none select-none", className)}
    >
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-end justify-between">
        {Array.from({ length: lines }, (_, i) => <span key={i} ref={(el) => void (ticks.current[i] = el)} data-main={mains.has(i) || undefined} className="h-[2px] w-full origin-right rounded-full bg-foreground" />)}
      </div>
      <ul>
        {sections.map((s) => (
          <li key={s.id}>
            <a
              ref={(el) => void (el ? names.current.set(s.id, el) : names.current.delete(s.id))}
              href={`#${s.id}`}
              aria-current={here === s.id ? "location" : undefined}
              onClick={(e) => { e.preventDefault(); jump(spots[s.id] ?? 0, true) }}
              style={{ top: `${(spots[s.id] ?? 0) * 100}%` }}
              className="absolute right-full mr-2.5 origin-right -translate-y-1/2 translate-x-3 scale-90 whitespace-nowrap rounded-full px-3 py-1.5 text-[15px] font-medium text-foreground opacity-0 outline-none transition-[opacity,translate,scale,background-color,color] duration-300 ease-bounce focus-visible:translate-x-0 focus-visible:scale-100 focus-visible:bg-foreground focus-visible:text-background focus-visible:opacity-100 data-near:translate-x-0 data-near:scale-100 data-near:bg-foreground data-near:text-background data-near:opacity-100 motion-reduce:transition-none"
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
