"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface HelixItem {
  id: string
  title: string
  /** An image or anything else that fills its box. It is drawn once for each strip, so keep it still and light. */
  media: React.ReactNode
}

export interface HelixProps {
  label: string
  /** Eight or more work best. */
  items: HelixItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

/** Prints in one full turn, and strips in each print. The strips follow the curve. */
const ROUND = 7
const STRIPS = 5
const STEP = 360 / ROUND
/** Prints drawn above and below the one in front. */
const REACH = 9
const wrap = (n: number, by: number) => ((n % by) + by) % by

/** Curved prints on a spiral that never ends. Spin it and it climbs like a screw. */
export function Helix({ label, items, value, onValueChange, className }: HelixProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const screw = React.useRef<HTMLDivElement>(null)
  const prints = React.useRef<(HTMLDivElement | null)[]>([])
  const count = items.length
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const turn = React.useRef(at)
  const from = React.useRef(0)
  const total = count + REACH * 2

  // Measured in degrees.
  const spring = useSpring(
    (deg) => {
      const place = deg / STEP
      // After one full set of pictures the spiral looks the same, so it starts again unseen.
      const near = wrap(place, count)
      if (screw.current) screw.current.style.transform = `translateY(calc(var(--rise) * ${-near})) rotateY(${-near * STEP}deg)`
      prints.current.forEach((el, k) => {
        if (!el) return
        const off = k - REACH - near
        const facing = Math.cos((off * STEP * Math.PI) / 180)
        el.style.visibility = Math.abs(off) > REACH ? "hidden" : "visible"
        el.style.setProperty("--shade", String(Math.min(0.5, (1 - facing) * 0.27).toFixed(3)))
      })
    },
    { start: at * STEP, stiffness: 95, damping: 15 },
  )

  React.useEffect(() => {
    const by = Math.round(wrap(at - turn.current + count / 2, count) - count / 2)
    if (!by) return
    turn.current += by
    spring.to(turn.current * STEP)
  }, [at, count, spring])

  // It winds into place the first time it is seen.
  React.useEffect(() => {
    const el = root.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        spring.set(turn.current * STEP - 300)
        spring.to(turn.current * STEP, 200)
      },
      { threshold: 0.3 },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [spring])

  const go = (to: number) => {
    turn.current = to
    spring.to(to * STEP)
    const next = items[wrap(to, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }
  useDrag(root, {
    axis: "x",
    claim: () => void (from.current = spring.value),
    move: (d) => spring.set(from.current - d.dx * 0.34),
    end: (d) => {
      const push = -d.vx * 0.34
      turn.current = Math.round((spring.value + push * 0.28) / STEP)
      spring.to(turn.current * STEP, push)
      const next = items[wrap(turn.current, count)]
      if (next && next.id !== value) onValueChange(next.id)
    },
  })

  return (
    <div
      ref={root}
      data-slot="helix"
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
        const k = (e.target as Element).closest<HTMLElement>("[data-print]")?.dataset.print
        if (k) go(turn.current + Number(k) - REACH - wrap(turn.current, count))
      }}
      className={cn(
        "relative isolate h-[36rem] sm:h-[42rem] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] outline-none [--r:10rem] [--rise:4.3rem] [perspective:1100px] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:[--r:19rem] sm:[--rise:5rem]",
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 [mask-image:linear-gradient(transparent,#000_14%,#000_86%,transparent)] [perspective:1100px]">
        <div className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]" style={{ transform: "translateZ(calc(var(--r) * -1)) rotateZ(-7deg) rotateX(-5deg)" }}>
          <div ref={screw} className="will-change-transform [transform-style:preserve-3d]">
            {Array.from({ length: total }, (_, k) => {
              const n = k - REACH
              const item = items[wrap(n, count)]
              return (
                <div key={k} ref={(el) => void (prints.current[k] = el)} data-print={k} className="cursor-pointer [transform-style:preserve-3d]">
                  {Array.from({ length: STRIPS }, (_, s) => {
                    // Prints cover most of their share of the turn, and leave a gap.
                    const part = (STEP * 0.88) / STRIPS
                    const angle = n * STEP + (s - (STRIPS - 1) / 2) * part
                    const wide = `(var(--r) * ${(2 * Math.tan((part * Math.PI) / 360)).toFixed(4)})`
                    return (
                      <span
                        key={s}
                        className={cn("absolute block h-[calc(var(--r)*0.96)] overflow-hidden bg-neutral-800", s === 0 && "rounded-l-[10px]", s === STRIPS - 1 && "rounded-r-[10px]")}
                        style={{
                          width: `calc(${wide} + 0.8px)`,
                          marginLeft: `calc(${wide} / -2)`,
                          marginTop: "calc(var(--r) * -0.48)",
                          transform: `translateY(calc(var(--rise) * ${n})) rotateY(${angle}deg) translateZ(var(--r))`,
                        }}
                      >
                        <span className="absolute inset-y-0 block [&>img]:size-full [&>img]:object-cover" style={{ width: `calc(${wide} * ${STRIPS})`, left: `calc(${wide} * ${-s})` }}>{item.media}</span>
                        <span className="absolute inset-0 bg-black" style={{ opacity: "var(--shade, 0)" }} />
                      </span>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <span key={items[at]?.id} aria-hidden="true" className="ui-rise pointer-events-none absolute inset-x-0 bottom-6 text-center"><span className="rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{items[at]?.title}</span></span>
    </div>
  )
}
