"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface DarkroomItem {
  id: string
  title: string
  /** An image or anything else that fills its box. */
  media: React.ReactNode
}

export interface DarkroomProps {
  label: string
  /** Five or more work best. */
  items: DarkroomItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

const wrap = (n: number, by: number) => ((n % by) + by) % by

/**
 * Wet prints pegged to a line, under a red safelight. Pull the line and they
 * swing. The one in the middle is seen in daylight.
 */
export function Darkroom({ label, items, value, onValueChange, className }: DarkroomProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const wire = React.useRef<SVGPathElement>(null)
  const prints = React.useRef<(HTMLDivElement | null)[]>([])
  const count = items.length
  // Repeated, so the line has no end on a wide screen.
  const copies = Math.max(2, Math.ceil(10 / count))
  const total = count * copies
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const turn = React.useRef(at)
  const engine = React.useRef({ go: () => {}, hold: (_dx: number) => {}, let: (_vx: number): number => 0 })

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let gap = 250
    let width = 0
    let place = turn.current * gap
    let speed = 0
    let grip: number | null = null
    let start = 0
    let frame = 0
    let last = 0
    let bob = 0
    let bobbing = 0
    const swing = new Float32Array(total)
    const swinging = new Float32Array(total)

    // The wire hangs lowest in the middle.
    const sag = (x: number) => 34 + (1 - ((x / (width / 2 + 120)) ** 2)) * (46 + bob)
    const draw = () => {
      let d = ""
      for (let x = -width / 2 - 20; x <= width / 2 + 20; x += 24) d += `${d ? "L" : "M"}${(x + width / 2).toFixed(1)} ${sag(x).toFixed(1)}`
      wire.current?.setAttribute("d", d)
      for (let i = 0; i < total; i++) {
        const print = prints.current[i]
        if (!print) continue
        const x = wrap(i * gap - place + (total * gap) / 2, total * gap) - (total * gap) / 2
        const seen = Math.abs(x) < width / 2 + gap
        print.style.visibility = seen ? "visible" : "hidden"
        if (!seen) continue
        const near = Math.max(0, 1 - Math.abs(x) / (gap * 0.8))
        const slope = (Math.atan2(sag(x + 4) - sag(x - 4), 8) * 180) / Math.PI
        print.style.transform = `translate(${x}px, ${sag(x)}px) rotate(${swing[i] + slope * 0.35}deg) scale(${1 + near * near * 0.13})`
        print.style.zIndex = String(Math.round(near * 10))
        print.style.setProperty("--day", String(near * near * (3 - 2 * near)))
      }
    }
    const loop = (now: number) => {
      const time = Math.min(0.034, (now - last) / 1000)
      last = now
      const steps = 4
      const dt = time / steps
      let busy = grip !== null
      for (let k = 0; k < steps; k++) {
        const before = speed
        if (grip !== null) speed += ((start - grip - place) * 26 - speed) * Math.min(1, dt * 22)
        else speed += ((turn.current * gap - place) * 62 - speed * 10.5) * dt
        place += speed * dt
        const push = (speed - before) / dt
        bobbing += ((Math.min(16, Math.abs(speed) / 90) - bob) * 180 - bobbing * 9) * dt
        bob += bobbing * dt
        for (let i = 0; i < total; i++) {
          // Each print is a pendulum. When the line speeds up, it lags behind.
          const heavy = 1 + ((i * 37) % 10) / 24
          swinging[i] += (-swing[i] * 58 * heavy - swinging[i] * 1.9 + push * 0.075 * heavy) * dt
          swing[i] = Math.max(-38, Math.min(38, swing[i] + swinging[i] * dt))
          if (Math.abs(swing[i]) > 0.06 || Math.abs(swinging[i]) > 0.6) busy = true
        }
      }
      if (Math.abs(speed) > 0.5 || Math.abs(bobbing) > 0.3) busy = true
      draw()
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (calm.matches && grip === null) {
        place = turn.current * gap
        speed = 0
        swing.fill(0)
        return draw()
      }
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    engine.current = {
      go: wake,
      hold(dx) {
        if (grip === null) start = place
        grip = dx
        wake()
      },
      let(vx) {
        grip = null
        speed = -vx
        // Worked out first: with reduced motion, waking puts the line straight back in place.
        const next = Math.round((place - vx * 0.2) / gap)
        wake()
        return next
      },
    }
    const measure = () => {
      width = el.clientWidth
      if (!width) return
      const next = Math.min(262, Math.max(196, width * 0.56))
      place = (place / gap) * next
      gap = next
      el.style.setProperty("--print", `${gap * 0.8}px`)
      draw()
    }
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    // A hand brushing past moves the prints it touches.
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons || calm.matches) return
      const box = el.getBoundingClientRect()
      const px = e.clientX - box.left - width / 2
      const py = e.clientY - box.top
      for (let i = 0; i < total; i++) {
        const x = wrap(i * gap - place + (total * gap) / 2, total * gap) - (total * gap) / 2
        if (Math.abs(px - x) < gap * 0.4 && py > 60 && py < 400) swinging[i] -= Math.max(-14, Math.min(14, e.movementX)) * (py / 240)
      }
      wake()
    }
    el.addEventListener("pointermove", move)
    // They are still swinging when you first see them.
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        if (calm.matches) return
        for (let i = 0; i < total; i++) swinging[i] = (i % 2 ? 1 : -1) * (34 + ((i * 29) % 22))
        wake()
      },
      { threshold: 0.3 },
    )
    watch.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      watch.disconnect()
      el.removeEventListener("pointermove", move)
    }
  }, [total])

  React.useEffect(() => {
    const by = Math.round(wrap(at - turn.current + count / 2, count) - count / 2)
    if (by) {
      turn.current += by
      engine.current.go()
    }
  }, [at, count])

  const go = (to: number) => {
    turn.current = to
    engine.current.go()
    const next = items[wrap(to, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }
  useDrag(root, {
    axis: "x",
    move: (d) => engine.current.hold(d.dx),
    end: (d) => go(engine.current.let(d.vx)),
  })

  return (
    <div
      ref={root}
      data-slot="darkroom"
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
        if (k) go(turn.current + Math.round(wrap(Number(k) - turn.current + total / 2, total) - total / 2))
      }}
      className={cn(
        "relative isolate h-[31rem] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] bg-[#1c0302] outline-none [--print:200px] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "bg-[radial-gradient(ellipse_70%_90%_at_50%_0%,#8f1408,#4a0a05_45%,#1c0302_85%)]",
        className,
      )}
    >
      <svg aria-hidden="true" className="absolute inset-0 size-full"><path ref={wire} fill="none" stroke="#160201" strokeWidth="3" /></svg>
      <div aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} ref={(el) => void (prints.current[i] = el)} data-print={i} className="absolute left-1/2 top-0 w-[var(--print)] origin-top will-change-transform" style={{ marginLeft: "calc(var(--print) / -2)" }}>
            <div className="relative mt-3 bg-[#f6f1e8] p-[6%] pb-0 shadow-[0_24px_34px_-16px_rgb(0_0_0/0.75)]">
              <div className="aspect-[4/5] overflow-hidden bg-neutral-900 [&>img]:size-full [&>img]:object-cover">{items[i % count].media}</div>
              <p className="truncate py-[6%] text-[15px] font-medium leading-6 text-neutral-900">{items[i % count].title}</p>
              {/* The red light, which leaves as the print reaches the middle. */}
              <div className="absolute inset-0 bg-[#e02a12] mix-blend-multiply" style={{ opacity: "calc(1 - var(--day, 0))" }} />
              <div className="absolute inset-0 bg-[#2a0302]" style={{ opacity: "calc(0.42 - var(--day, 0) * 0.42)" }} />
            </div>
            <div className="absolute left-1/2 top-[-9px] h-[42px] w-[13px] -translate-x-1/2 rounded-[3px] bg-linear-to-r from-[#e2b980] via-[#cf9f60] to-[#9a6d36] shadow-[0_3px_5px_rgb(0_0_0/0.45)]">
              <span className="absolute inset-x-0 top-[14px] h-[3px] bg-[#6d6a66]" />
              <span className="absolute bottom-0 left-1/2 h-[22px] w-px bg-black/35" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
