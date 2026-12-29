"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface JuggleItem {
  id: string
  title: string
  /** An image or anything else that fills its box. Tall pictures work best. */
  media: React.ReactNode
}

export interface JuggleProps {
  label: string
  /** Five to nine work best. */
  items: JuggleItem[]
  value: string
  onValueChange: (id: string) => void
  /** Seconds for a card to go there and back. */
  pace?: number
  className?: string
}

const wrap = (n: number, by: number) => ((n % by) + by) % by
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * One card is held and the rest are in the air, always. Throw the one you
 * have and the next drops into its place. Time slows down when you point.
 */
export function Juggle({ label, items, value, onValueChange, pace = 7, className }: JuggleProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const cards = React.useRef<(HTMLDivElement | null)[]>([])
  const count = items.length
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const engine = React.useRef({ held: at, pull: [0, 0], push: [0, 0], still: false, wake: () => {} })

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const e = engine.current
    // For each card: how much it is held, from 0 to 1, and how far a throw has carried it off its path.
    const hold = Array.from({ length: count }, (_, i) => (i === e.held ? 1 : 0)) as number[]
    const holding = new Array<number>(count).fill(0)
    const off = Array.from({ length: count }, () => [0, 0, 0, 0])
    let clock = 0.4
    let pace2 = 1
    let slow = false
    let seen = false
    let frame = 0
    let last = 0
    let w = 0
    let h = 0

    /** Where a free card is. Up from the inside of one hand, over, and down to the outside of the other. */
    const flight = (u: number) => {
      const half = u < 0.5 ? 1 : -1
      const t = wrap(u * 2, 1)
      const wide = Math.min(w * 0.38, h * 0.72)
      const air = 0.8
      if (t < air) {
        const p = t / air
        return { x: half * mix(-wide * 0.62, wide, p), y: h * 0.67 - h * 1.9 * p * (1 - p), lean: half * mix(-20, 24, p), tip: half * mix(-34, 34, p) }
      }
      const p = (t - air) / (1 - air)
      const soft = p * p * (3 - 2 * p)
      return { x: half * mix(wide, wide * 0.62, soft), y: h * 0.67 + Math.sin(p * Math.PI) * h * 0.07, lean: half * mix(24, 20, soft), tip: half * mix(34, 34, soft) }
    }
    const draw = () => {
      for (let i = 0; i < count; i++) {
        const card = cards.current[i]
        if (!card) continue
        const f = flight(wrap(clock + i / count, 1))
        const k = hold[i]
        const near = Math.max(0, Math.min(1, k))
        // A caught card swoops up before it settles.
        const x = mix(f.x, 0, k) + off[i][0]
        const y = mix(f.y, h * 0.575, k) + off[i][1]
        const scale = mix(0.54, 1, k)
        card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(f.lean * (1 - near) + off[i][0] * 0.06).toFixed(2)}deg) rotateY(${(f.tip * (1 - near)).toFixed(2)}deg) scale(${scale.toFixed(3)})`
        card.style.zIndex = String(i === e.held ? 100 : Math.round(near * 60) + 10 + i)
        card.style.setProperty("--dim", ((1 - near) * 0.12).toFixed(3))
      }
    }
    const loop = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000)
      last = now
      pace2 += ((slow || e.still ? 0 : 1) - pace2) * Math.min(1, dt * 7)
      clock += (dt / pace) * pace2
      for (let i = 0; i < count; i++) {
        const mine = i === e.held
        holding[i] += ((Number(mine) - hold[i]) * 95 - holding[i] * 14.5) * dt
        hold[i] += holding[i] * dt
        const o = off[i]
        if (mine && (e.pull[0] || e.pull[1])) {
          o[0] = e.pull[0]
          o[1] = e.pull[1]
          o[2] = o[3] = 0
        } else
          for (const a of [0, 1]) {
            o[a + 2] += (-o[a] * 60 - o[a + 2] * 11) * dt
            o[a] += o[a + 2] * dt
          }
      }
      draw()
      frame = seen ? requestAnimationFrame(loop) : 0
    }
    e.wake = () => {
      if (calm.matches) {
        hold.forEach((_, i) => {
          hold[i] = Number(i === e.held)
          off[i] = i === e.held ? [e.pull[0], e.pull[1], 0, 0] : [0, 0, 0, 0]
        })
        draw()
      } else if (seen && !frame) {
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }
      if (e.push[0] || e.push[1]) {
        const o = off[e.held]
        o[2] = e.push[0]
        o[3] = e.push[1]
        e.push = [0, 0]
      }
    }
    const measure = () => {
      w = el.clientWidth
      h = el.clientHeight
      if (!w) return
      el.style.setProperty("--card", `${Math.min(w * 0.6, h * 0.46)}px`)
      draw()
    }
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      e.wake()
    })
    watch.observe(el)
    const point = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return
      const card = (ev.target as Element).closest<HTMLElement>("[data-card]")
      slow = !!card && Number(card.dataset.card) !== e.held
    }
    const leave = () => void (slow = false)
    el.addEventListener("pointermove", point)
    el.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      watch.disconnect()
      el.removeEventListener("pointermove", point)
      el.removeEventListener("pointerleave", leave)
    }
  }, [count, pace])

  React.useLayoutEffect(() => {
    engine.current.held = at
    engine.current.wake()
  }, [at])

  const go = (to: number) => {
    const next = items[wrap(to, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }
  useDrag(root, {
    axis: "x",
    move: (d) => {
      engine.current.pull = [d.dx, d.dy * 0.6]
      engine.current.wake()
    },
    end: (d) => {
      const e = engine.current
      e.pull = [0, 0]
      const far = d.dx + d.vx * 0.15
      if (Math.abs(far) < 60) return e.wake()
      e.push = [Math.max(-1800, Math.min(1800, d.vx)), Math.max(-1800, Math.min(1800, d.vy)) - 900]
      e.wake()
      go(at + (far < 0 ? 1 : -1))
    },
  })

  return (
    <div
      ref={root}
      data-slot="juggle"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={at + 1}
      aria-valuetext={`${items[at]?.title}, ${at + 1} of ${count}`}
      onKeyDown={(e) => {
        if (e.key === " ") {
          // Space stops the juggling, and starts it again.
          e.preventDefault()
          engine.current.still = !engine.current.still
          return
        }
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
        if (!by) return
        e.preventDefault()
        go(at + by)
      }}
      onClick={(e) => {
        const k = (e.target as Element).closest<HTMLElement>("[data-card]")?.dataset.card
        if (k) go(Number(k) === at ? at + 1 : Number(k))
      }}
      className={cn(
        "relative isolate h-[33rem] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] bg-[#ff5f9e] outline-none [perspective:1400px] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-[42rem]",
        className,
      )}
    >
      {items.map((item, i) => (
        <div
          key={item.id}
          ref={(el) => void (cards.current[i] = el)}
          data-card={i}
          aria-hidden="true"
          className="absolute -top-[calc(var(--card)*0.625)] left-[calc(50%-var(--card)/2)] aspect-[4/5] w-(--card) cursor-pointer overflow-hidden rounded-[calc(var(--card)*0.085)] bg-white shadow-[0_30px_50px_-24px_rgb(90_0_40/0.7)] will-change-transform [&>img]:size-full [&>img]:object-cover"
        >
          {item.media}
          <div className="absolute inset-0 bg-[#ff5f9e]" style={{ opacity: "var(--dim, 0)" }} />
        </div>
      ))}
      <span key={items[at]?.id} aria-hidden="true" className="ui-rise pointer-events-none absolute inset-x-0 bottom-5 z-[200] text-center"><span className="rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{items[at]?.title}</span></span>
    </div>
  )
}
