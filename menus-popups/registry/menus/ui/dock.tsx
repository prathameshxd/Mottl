"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface DockItem {
  id: string
  label: string
  /** Fills a rounded square. Draw it large, it is scaled to fit. */
  icon: React.ReactNode
  /** A dot under it, for things that are open. */
  active?: boolean
  badge?: number
  onSelect?: () => void
}

export interface DockProps {
  items: DockItem[]
  label?: string
  /** Icon size at rest, in pixels. It gets smaller when there is no room. */
  size?: number
  /** Icon size right under the pointer. */
  grow?: number
  className?: string
}

const GAP = 10
const PAD = 12
const REACH = 92

/** A dock with a soft shelf. The shelf itself swells under your pointer and carries the icons up. */
export function Dock({ items, label = "Dock", size = 54, grow = 88, className }: DockProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const shelf = React.useRef<SVGPathElement>(null)
  const spots = React.useRef<(HTMLButtonElement | null)[]>([])
  const motion = React.useRef({ x: 0, vx: 0, to: 0, power: 0, vp: 0, on: 0, base: size, frame: 0, last: 0 })
  const [hot, setHot] = React.useState(-1)

  const run = React.useRef(() => {})
  React.useLayoutEffect(() => {
    const m = motion.current
    const el = root.current!
    const n = items.length
    const draw = () => {
      const more = (grow / size) * m.base - m.base
      const bump = (x: number) => Math.exp(-((x - m.x) ** 2) / (2 * (REACH * 0.62) ** 2)) * m.power
      const rest = m.base * n + GAP * (n - 1)
      // Sizes come from where each one sits at rest, so nothing slips away from the pointer.
      const sizes = Array.from({ length: n }, (_, i) => m.base + more * bump(i * (m.base + GAP) + m.base / 2 - rest / 2))
      const wide = sizes.reduce((a, b) => a + b, 0) + GAP * (n - 1)
      const lean = (wide - rest) * Math.max(-0.5, Math.min(0.5, m.x / Math.max(1, rest)))
      let x = -wide / 2 - lean
      const left = x - PAD
      const right = left + wide + PAD * 2
      const tall = m.base + PAD * 2
      const lift = (at: number) => {
        // Flat at both ends, so the corners keep their shape.
        const end = Math.max(0, Math.min(1, (at - left - 20) / 46)) * Math.max(0, Math.min(1, (right - 20 - at) / 46))
        return more * 0.95 * bump(at + lean) * end * end * (3 - 2 * end)
      }
      sizes.forEach((s, i) => {
        const b = spots.current[i]
        const middle = x + s / 2
        if (b) {
          b.style.transform = `translate(${middle - size / 2}px, ${-PAD - lift(middle) * 0.6}px) scale(${s / size})`
          b.style.setProperty("--up", `${-size * (s / size) - PAD - lift(middle) * 0.6 - 12}px`)
        }
        x += s + GAP
      })
      const r = Math.min(26, tall / 2)
      const top: string[] = []
      for (let at = left + r; at <= right - r; at += 6) top.push(`${at.toFixed(1)} ${(-tall - lift(at)).toFixed(2)}`)
      shelf.current?.setAttribute("d", `M${left} ${-r}V${-tall + r}Q${left} ${-tall} ${left + r} ${-tall}L${top.join("L")}L${right - r} ${-tall}Q${right} ${-tall} ${right} ${-tall + r}V${-r}Q${right} 0 ${right - r} 0H${left + r}Q${left} 0 ${left} ${-r}Z`)
    }
    const step = (now: number) => {
      const t = Math.min(0.032, (now - m.last) / 1000)
      m.last = now
      for (let i = 0; i < 3; i++) {
        m.vx += ((m.to - m.x) * 520 - m.vx * 34) * (t / 3)
        m.x += m.vx * (t / 3)
        m.vp += ((m.on - m.power) * 330 - m.vp * 21) * (t / 3)
        m.power += m.vp * (t / 3)
      }
      const still = Math.abs(m.to - m.x) < 0.1 && Math.abs(m.vx) < 1 && Math.abs(m.on - m.power) < 0.002 && Math.abs(m.vp) < 0.01
      if (still) Object.assign(m, { x: m.to, power: m.on, vx: 0, vp: 0 })
      draw()
      m.frame = still ? 0 : requestAnimationFrame(step)
    }
    run.current = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        Object.assign(m, { x: m.to, power: 0 })
        return draw()
      }
      if (m.frame) return
      m.last = performance.now()
      m.frame = requestAnimationFrame(step)
    }
    const fit = () => {
      m.base = Math.min(size, (el.clientWidth - PAD * 2 - GAP * (n - 1)) / n)
      el.style.height = `${m.base + PAD * 2}px`
      draw()
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(m.frame)
      m.frame = 0
    }
  }, [items.length, size, grow])

  function point(x: number) {
    const m = motion.current
    const box = root.current!.getBoundingClientRect()
    const rest = m.base * items.length + GAP * (items.length - 1)
    m.to = Math.max(-rest / 2, Math.min(rest / 2, x - box.left - box.width / 2))
    // Coming in from outside, it rises where the pointer is.
    if (!m.on && m.power < 0.05) m.x = m.to
    m.on = 1
    setHot(Math.max(0, Math.min(items.length - 1, Math.floor((m.to + rest / 2 + GAP / 2) / (m.base + GAP)))))
    run.current()
  }
  function rest() {
    motion.current.on = 0
    setHot(-1)
    run.current()
  }

  return (
    <div
      ref={root}
      data-slot="dock"
      role="toolbar"
      aria-label={label}
      onPointerMove={(e) => point(e.clientX)}
      onPointerDown={(e) => point(e.clientX)}
      onPointerLeave={rest}
      onPointerUp={(e) => e.pointerType === "touch" && setTimeout(rest, 500)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && rest()}
      onKeyDown={(e) => {
        const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        const at = spots.current.indexOf(document.activeElement as HTMLButtonElement)
        if (!by || at < 0) return
        e.preventDefault()
        spots.current[(at + by + items.length) % items.length]?.focus()
      }}
      className={cn("relative w-full touch-pan-y select-none", className)}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 size-px overflow-visible [filter:drop-shadow(0_18px_22px_rgb(0_0_0/0.3))]"><path ref={shelf} className="fill-popover/75 stroke-popover" strokeWidth="1" transform="translate(0 1)" /></svg>
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => void (spots.current[i] = el)}
          type="button"
          tabIndex={i === Math.max(0, hot) ? 0 : -1}
          aria-label={item.badge ? `${item.label}, ${item.badge} new` : item.label}
          onFocus={(e) => {
            if (!e.target.matches(":focus-visible")) return
            const m = motion.current
            const box = root.current!.getBoundingClientRect()
            point(box.left + box.width / 2 + (i - (items.length - 1) / 2) * (m.base + GAP))
          }}
          onClick={(e) => {
            item.onSelect?.()
            if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
            e.currentTarget.firstElementChild?.animate(
              [{ transform: "none" }, { transform: "scale(1.12, 0.84)", offset: 0.14 }, { transform: "translateY(-34%) scale(0.96, 1.06)", offset: 0.42, easing: "ease-in" }, { transform: "scale(1.1, 0.88)", offset: 0.68 }, { transform: "none" }],
              { duration: 620, easing: "ease-out" },
            )
          }}
          style={{ width: size, height: size }}
          className="group absolute bottom-0 left-1/2 origin-bottom outline-none will-change-transform"
        >
          <span className="relative block size-full origin-bottom">
            <span className="block size-full overflow-hidden rounded-[27%] shadow-[0_3px_7px_-2px_rgb(0_0_0/0.4)] group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2">{item.icon}</span>
            {item.badge ? <span aria-hidden="true" className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-destructive-solid px-1 text-[11px] font-bold text-destructive-foreground">{item.badge}</span> : null}
          </span>
          <span aria-hidden="true" className={cn("absolute -bottom-[8px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-popover-foreground/70 transition-[scale] duration-500 ease-bounce", !item.active && "scale-0")} />
          <span
            aria-hidden="true"
            className={cn("absolute bottom-full left-1/2 mb-2.5 origin-bottom -translate-x-1/2 whitespace-nowrap rounded-full bg-popover px-2.5 py-1 text-[10px] font-semibold text-popover-foreground shadow-[0_8px_18px_-8px_rgb(0_0_0/0.5)] transition-[scale,opacity,translate] motion-reduce:transition-none", hot === i ? "duration-[380ms] ease-bounce" : "translate-y-2 scale-50 opacity-0 duration-100")}
          >
            {item.label}
          </span>
        </button>
      ))}
    </div>
  )
}
