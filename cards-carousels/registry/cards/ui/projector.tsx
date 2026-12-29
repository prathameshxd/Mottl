"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface ProjectorItem {
  id: string
  title: string
  /** An image or anything else that fills its box. Wide pictures work best. It is also drawn small, on its slide. */
  media: React.ReactNode
}

export interface ProjectorProps {
  label: string
  items: ProjectorItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

/** The tray's radius in pixels. Most of it stays out of sight below. */
const RADIUS = 420
const wrap = (n: number, by: number) => ((n % by) + by) % by

/**
 * A slide projector. Turn the tray and the slide in the gate lifts into the
 * light. The lens hunts for focus, as they always did.
 */
export function Projector({ label, items, value, onValueChange, className }: ProjectorProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const tray = React.useRef<HTMLDivElement>(null)
  const beam = React.useRef<HTMLDivElement>(null)
  const slides = React.useRef<(HTMLDivElement | null)[]>([])
  const pictures = React.useRef<(HTMLDivElement | null)[]>([])
  const count = items.length
  // The pictures repeat until the tray is full, so it turns for ever.
  const slots = count * Math.max(1, Math.round(24 / count))
  const step = 360 / slots
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const turn = React.useRef(at)
  const shown = React.useRef(-1)
  const from = React.useRef(0)

  const spring = useSpring(
    (deg) => {
      const place = deg / step
      const near = Math.round(place)
      const off = place - near
      if (tray.current) tray.current.style.transform = `rotate(${-deg}deg)`
      slides.current.forEach((el, k) => {
        if (!el) return
        const away = Math.abs(wrap(k - place + slots / 2, slots) - slots / 2)
        const up = Math.max(0, 1 - away / 0.45)
        el.style.setProperty("--up", String(up * up * (3 - 2 * up)))
      })
      const lit = Math.max(0, 1 - Math.abs(off) * 3.4)
      const now = wrap(near, count)
      pictures.current.forEach((el, k) => {
        if (!el) return
        el.style.opacity = k === now ? String(lit) : "0"
        el.style.transform = `translateX(${-off * 70}%)`
      })
      if (beam.current) beam.current.style.opacity = String(0.35 + lit * 0.65)
      if (shown.current !== now) {
        if (shown.current >= 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches)
          pictures.current[now]?.animate(
            [
              { filter: "blur(22px) brightness(1.7)" },
              { filter: "blur(0px) brightness(1.05)", offset: 0.5, easing: "ease-in-out" },
              { filter: "blur(5px) brightness(1)", offset: 0.72, easing: "ease-in-out" },
              { filter: "blur(0px) brightness(1)" },
            ],
            { duration: 1000, easing: "ease-out" },
          )
        shown.current = now
      }
    },
    { start: at * step, stiffness: 210, damping: 19 },
  )

  React.useEffect(() => {
    // The short way round.
    const by = wrap(at - turn.current + count / 2, count) - count / 2
    if (!by) return
    turn.current += Math.round(by)
    spring.to(turn.current * step)
  }, [at, count, spring, step])

  const go = (to: number) => {
    turn.current = to
    spring.to(to * step)
    const next = items[wrap(to, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }

  const perPixel = 180 / (Math.PI * RADIUS)
  useDrag(root, {
    axis: "x",
    claim: () => void (from.current = spring.value),
    move: (d) => spring.set(from.current - d.dx * perPixel),
    end: (d) => go(Math.round((spring.value - d.vx * perPixel * 0.16) / step)),
  })

  return (
    <div ref={root} data-slot="projector" className={cn("relative isolate w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] bg-[#0b0a09] text-[#f5efe4] active:cursor-grabbing", className)}>
      <div className="relative z-10 mx-auto w-[min(100%-2rem,38rem)] pt-6 sm:pt-10">
        {/* The light that spills onto the wall. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-full scale-[1.35] bg-[radial-gradient(closest-side,rgb(255_236_205/0.2),transparent)]" />
        <div className="relative aspect-[3/2] overflow-hidden rounded-[6px] bg-[#f3e8d4]/[0.09] shadow-[0_0_70px_-6px_rgb(255_232_198/0.34)]">
          {items.map((item, k) => (
            <div key={item.id} ref={(el) => void (pictures.current[k] = el)} aria-hidden="true" className="absolute inset-0 opacity-0 [&>img]:size-full [&>img]:object-cover">
              {item.media}
            </div>
          ))}
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(closest-corner,transparent_55%,rgb(20_10_0/0.4))] mix-blend-multiply" />
        </div>
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={at + 1}
        aria-valuetext={`${items[at]?.title}, ${at + 1} of ${count}`}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
          if (!by) return
          e.preventDefault()
          go(turn.current + by)
        }}
        onClick={(e) => {
          const k = (e.target as Element).closest<HTMLElement>("[data-slide]")?.dataset.slide
          if (k) go(turn.current + Math.round(wrap(Number(k) - turn.current + slots / 2, slots) - slots / 2))
        }}
        className="group relative -mt-2 h-[15.5rem] outline-none"
      >
        <div ref={beam} aria-hidden="true" className="absolute left-1/2 top-0 h-[5.5rem] w-[min(100%-2rem,38rem)] -translate-x-1/2 bg-linear-to-t from-[#ffeccd]/55 to-[#ffeccd]/5 blur-[3px] [clip-path:polygon(0_0,100%_0,calc(50%+26px)_100%,calc(50%-26px)_100%)]" />
        <div ref={tray} aria-hidden="true" className="absolute left-1/2 top-[6.5rem] will-change-transform" style={{ width: RADIUS * 2, height: RADIUS * 2, marginLeft: -RADIUS }}>
          {Array.from({ length: slots }, (_, k) => (
            <div key={k} className="absolute inset-0" style={{ transform: `rotate(${k * step}deg)` }}>
              <div
                ref={(el) => void (slides.current[k] = el)}
                data-slide={k}
                className="absolute left-1/2 top-0 -ml-[37px] h-[74px] w-[74px] cursor-pointer rounded-[5px] bg-[#ece5d6] p-[11px_7px] shadow-[0_1px_0_#fff_inset,0_3px_10px_rgb(0_0_0/0.6)]"
                style={{ transform: "translateY(calc(-30px - var(--up, 0) * 27px))" }}
              >
                <div className="relative size-full overflow-hidden rounded-[2px] bg-black [&>img]:size-full [&>img]:object-cover">
                  {items[k % count].media}
                  <div className="absolute inset-0 bg-black/60" style={{ opacity: "calc(1 - var(--up, 0))" }} />
                </div>
              </div>
            </div>
          ))}
          <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(closest-side,#2b2927_0,#1d1b1a_78%,#262422_90%,#383532_97%,#131211_100%)] shadow-[inset_0_2px_0_rgb(255_255_255/0.16),0_-10px_24px_-8px_rgb(0_0_0/0.8)]">
            {/* One rib for every slot. */}
            <div className="absolute inset-0 rounded-full opacity-70 [mask-image:radial-gradient(closest-side,transparent_91%,#000_91.5%)]" style={{ background: `repeating-conic-gradient(from ${-step / 8}deg, #0a0909 0 ${step / 8}deg, transparent 0 ${step / 4}deg)` }} />
            {Array.from({ length: slots }, (_, k) => (
              <span key={k} className="absolute left-1/2 top-[46px] -ml-6 w-12 text-center font-mono text-[13px] text-[#f5efe4]/75" style={{ transform: `rotate(${k * step}deg)`, transformOrigin: `50% ${RADIUS - 46}px` }}>
                {(k % count) + 1}
              </span>
            ))}
          </div>
        </div>
        {/* The gate, where the light goes through. */}
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[6.15rem] h-[13px] w-[104px] -translate-x-1/2 rounded-full bg-linear-to-b from-[#5c5752] to-[#26231f] shadow-[0_4px_10px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.25)] group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#0b0a09]" />
        <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-lg font-medium">{items[at]?.title}</p>
      </div>
    </div>
  )
}
