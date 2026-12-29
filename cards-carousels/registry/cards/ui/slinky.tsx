"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface SlinkyItem {
  id: string
  title: string
  /** An image or anything else that fills its box. Tall pictures work best. */
  media: React.ReactNode
}

export interface SlinkyProps {
  label: string
  items: SlinkyItem[]
  value: string
  onValueChange: (id: string) => void
  /** The colours of the spring, from its two ends to its middle. */
  colours?: string[]
  className?: string
}

const COILS = 26
/** How far behind the first coil the last one is, as a share of the step. */
const LAG = 0.62
/** The spring works in hundredths of a step. */
const UNIT = 100
const wrap = (n: number, by: number) => ((n % by) + by) % by
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/**
 * A spring toy with a picture on each end. It walks end over end, and lands
 * with the next picture facing up.
 */
export function Slinky({ label, items, value, onValueChange, colours = ["#ff4b1f", "#ff7eb6", "#7a5cff", "#1f6bff"], className }: SlinkyProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const world = React.useRef<HTMLDivElement>(null)
  const floor = React.useRef<HTMLDivElement>(null)
  const shades = React.useRef<(HTMLDivElement | null)[]>([])
  const coils = React.useRef<(HTMLDivElement | null)[]>([])
  const tops = React.useRef<(HTMLDivElement | null)[]>([])
  const unders = React.useRef<(HTMLDivElement | null)[]>([])
  const count = items.length
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const turn = React.useRef(at)
  const from = React.useRef(0)
  const card = React.useRef(300)

  const spring = useSpring(
    (hundredths) => {
      const w = card.current
      const stride = w * 1.12
      const gap = w * 0.011
      const place = hundredths / UNIT
      const step = Math.floor(place + 1e-6)
      const t = Math.max(0, place - step)
      const high = (COILS - 1) * gap
      let middle = 0
      let landed = 0
      coils.current.forEach((el, k) => {
        if (!el) return
        // The top coil leaves first.
        const late = (COILS - 1 - k) / (COILS - 1)
        const over = ease((t * (1 + LAG) - late * LAG) / 1)
        middle += over / COILS
        if (over > 0.5) landed += 1 / COILS
        const swing = over * Math.PI
        const x = stride / 2 - (stride / 2) * Math.cos(swing) + (k * gap - high / 2) * Math.sin(swing)
        const z = high / 2 + (stride / 2) * Math.sin(swing) + (k * gap - high / 2) * Math.cos(swing)
        el.style.transform = `translate3d(${x.toFixed(2)}px, 0, ${(z + 1).toFixed(2)}px) rotateY(${(over * 180).toFixed(2)}deg)`
      })
      const busy = Math.sin(Math.min(1, t) * Math.PI)
      if (world.current) world.current.style.transform = `translateY(${(busy * w * 0.3).toFixed(1)}px) scale(${(1 - busy * 0.24).toFixed(3)}) rotateX(${(24 + busy * 27).toFixed(2)}deg) rotateZ(${(-9 + busy * 3).toFixed(2)}deg) translateX(${(-middle * stride).toFixed(2)}px)`
      // The floor is endless: it slides back one stride for every step.
      if (floor.current) floor.current.style.backgroundPositionX = `${(-(wrap(step, 2) * stride) % (w * 0.28)).toFixed(2)}px`
      if (shades.current[0]) shades.current[0].style.opacity = String((1 - landed) ** 0.6)
      if (shades.current[1]) {
        shades.current[1].style.opacity = String(landed ** 0.6)
        shades.current[1].style.transform = `translateX(${stride}px)`
      }
      const up = wrap(step, count)
      const next = wrap(step + 1, count)
      tops.current.forEach((el, k) => el && (el.style.visibility = k === up ? "visible" : "hidden"))
      unders.current.forEach((el, k) => el && (el.style.visibility = k === next && t > 0 ? "visible" : "hidden"))
    },
    { start: at * UNIT, stiffness: 26, damping: 8.4 },
  )

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => {
      if (!el.clientWidth) return
      card.current = Math.min(el.clientWidth * 0.54, el.clientHeight * 0.5)
      el.style.setProperty("--card", `${card.current}px`)
      spring.set(turn.current * UNIT)
    }
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    return () => sized.disconnect()
  }, [spring])

  React.useEffect(() => {
    const by = Math.round(wrap(at - turn.current + count / 2, count) - count / 2)
    if (!by) return
    turn.current += by
    spring.to(turn.current * UNIT)
  }, [at, count, spring])

  const go = (to: number, push?: number) => {
    turn.current = to
    spring.to(to * UNIT, push)
    const next = items[wrap(to, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }
  const perPixel = () => UNIT / (card.current * 1.3)
  useDrag(root, {
    axis: "x",
    claim: () => void (from.current = spring.value),
    move: (d) => spring.set(from.current - d.dx * perPixel()),
    end: (d) => {
      const push = -d.vx * perPixel()
      const goal = Math.round((spring.value + push * 0.3) / UNIT)
      const start = Math.round(from.current / UNIT)
      go(Math.max(start - 2, Math.min(start + 2, goal)), Math.max(-500, Math.min(500, push)))
    },
  })

  const colour = (k: number) => {
    // The same from both ends, so that it can turn over unseen.
    const along = (Math.min(k, COILS - 1 - k) / ((COILS - 1) / 2)) * (colours.length - 1)
    const i = Math.min(colours.length - 2, Math.floor(along))
    return colours.length < 2 ? colours[0] : `color-mix(in oklch, ${colours[i + 1]} ${Math.round((along - i) * 100)}%, ${colours[i]})`
  }
  const face = "absolute inset-0 overflow-hidden rounded-[inherit] [backface-visibility:hidden] [&>div>img]:size-full [&>div>img]:object-cover"

  return (
    <div
      ref={root}
      data-slot="slinky"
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
        const box = e.currentTarget.getBoundingClientRect()
        go(turn.current + (e.clientX < box.left + box.width * 0.3 ? -1 : 1))
      }}
      className={cn(
        "relative isolate h-[31rem] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] bg-[#ffd02e] outline-none [perspective:1500px] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-[42rem]",
        className,
      )}
    >
      <div ref={world} aria-hidden="true" className="absolute left-1/2 top-[47%] will-change-transform [transform-style:preserve-3d]">
        <div ref={floor} className="absolute -left-[250rem] -top-[125rem] h-[250rem] w-[500rem] bg-[radial-gradient(circle,rgb(150_90_0/0.34)_0_calc(var(--card)*0.011),transparent_calc(var(--card)*0.013))] [background-size:calc(var(--card)*0.28)_calc(var(--card)*0.28)]" />
        {[0, 1].map((k) => (
          <div key={k} ref={(el) => void (shades.current[k] = el)} className="absolute -left-[calc(var(--card)*0.5)] -top-[calc(var(--card)*0.58)] h-[calc(var(--card)*1.25)] w-(--card)">
            <div className="absolute inset-0 translate-x-[3%] translate-y-[5%] rounded-[12%] bg-[#8a4b00]/55 blur-[22px]" />
          </div>
        ))}
        {Array.from({ length: COILS }, (_, k) => (
          <div key={k} ref={(el) => void (coils.current[k] = el)} className="absolute -left-[calc(var(--card)/2)] -top-[calc(var(--card)*0.625)] aspect-[4/5] w-(--card) rounded-[calc(var(--card)*0.1)] [transform-style:preserve-3d]">
            <div className="absolute inset-0 rounded-[inherit]" style={{ border: `calc(var(--card) * 0.045) solid ${colour(k)}`, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.12), 0 0 0 0.5px rgb(0 0 0 / 0.18)" }} />
            {k === COILS - 1 ? (
              <div className={face} style={{ transform: "translateZ(1px)" }}>
                {items.map((item, i) => <div key={item.id} ref={(el) => void (tops.current[i] = el)} className="absolute inset-0">{item.media}</div>)}
              </div>
            ) : null}
            {k === 0 ? (
              <div className={face} style={{ transform: "rotateY(180deg) translateZ(1px)" }}>
                {items.map((item, i) => <div key={item.id} ref={(el) => void (unders.current[i] = el)} className="absolute inset-0">{item.media}</div>)}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <span key={items[at]?.id} aria-hidden="true" className="ui-rise pointer-events-none absolute inset-x-0 bottom-5 z-10 text-center"><span className="rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{items[at]?.title}</span></span>
    </div>
  )
}
