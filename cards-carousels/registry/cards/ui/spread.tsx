"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface SpreadItem {
  id: string
  title: string
  text?: string
  /** An image or anything else that fills its box. It is drawn once for each fold, so keep it still and light. */
  media: React.ReactNode
}

export interface SpreadProps {
  label: string
  /** Four to six work best. */
  items: SpreadItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

/** Folds in each picture. An even number, so every picture starts on the same side of the paper. */
const FOLDS = 6
/** How wide a folded picture is, next to an open one. */
const SHUT = 0.125
/** How far the folds stand out, as part of a fold's width. */
const LIFT = 0.17

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))

/**
 * One long print, folded like a concertina. Tapping a picture pulls it flat and
 * the slack runs through the rest of the paper. Every fold has its own spring,
 * and each one tugs on the folds beside it.
 */
export function Spread({ label, items, value, onValueChange, className }: SpreadProps) {
  const stage = React.useRef<HTMLDivElement>(null)
  const folds = React.useRef<(HTMLSpanElement | null)[]>([])
  const shades = React.useRef<(HTMLSpanElement | null)[]>([])
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([])
  const captions = React.useRef<(HTMLSpanElement | null)[]>([])
  const wholes = React.useRef<(HTMLSpanElement | null)[]>([])
  const wake = React.useRef(() => {})
  const drag = React.useRef<{ x: number; from: number; at: number; lastX: number; time: number; speed: number; moved: boolean } | null>(null)
  const dragged = React.useRef(false)
  const open = Math.max(0, items.findIndex((i) => i.id === value))
  const aim = React.useRef(open)
  const count = items.length

  React.useLayoutEffect(() => {
    if (!drag.current?.moved) aim.current = open
    wake.current()
  }, [open])

  React.useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const total = count * FOLDS
    // How open each fold is, from 0 to 1, and how fast it is changing.
    const at = new Float32Array(total).fill(calm.matches ? -1 : 0.16)
    const speed = new Float32Array(total)
    const pointer = { x: 0, over: false, pull: 0 }
    let width = 0
    let fold = 0
    let frame = 0
    let last = 0
    let seen = calm.matches

    const target = (i: number) => (seen ? clamp(1 - Math.abs(Math.floor(i / FOLDS) - aim.current)) : 0.16)
    const draw = () => {
      // Every fold's share of the width. Whatever swells takes its room from the open picture.
      const share = Array.from(at, (o) => SHUT + (1 - SHUT) * Math.max(-0.1, o))
      let x = 0
      if (pointer.pull > 0.01)
        for (let i = 0; i < total; i++) {
          const w = share[i] * fold
          const near = Math.exp(-(((x + w / 2 - pointer.x) / (width * 0.05)) ** 2))
          x += w
          share[i] += near * 0.2 * pointer.pull * (1 - clamp(at[i]))
        }
      const fit = width / fold / share.reduce((a, b) => a + b, 0)
      const seenAs = share.map((s) => clamp(s * fit, 0.02))
      x = (width - seenAs.reduce((a, b) => a + b, 0) * fold) / 2
      const depths = seenAs.map((c) => Math.sqrt(1 - c * c))
      // Creases stand out to either side of the middle, where flat paper lies.
      const crease = (i: number) => ((i % 2 ? 1 : -1) * ((depths[i - 1] ?? depths[i]) + (depths[i] ?? depths[i - 1])) * LIFT * fold) / 4 + (LIFT * fold) / 2
      for (let i = 0; i < total; i++) {
        const c = seenAs[i]
        const depth = depths[i]
        const away = i % 2 === 0
        const y = crease(i)
        const rise = (crease(i + 1) - y) / fold
        const f = folds.current[i]
        // A hair wider than it needs to be, so no gap shows at the creases.
        if (f) f.style.transform = `matrix(${c + (i < total - 1 ? 1.5 : 0) / fold}, ${rise}, 0, 1, ${x}, ${y})`
        const s = shades.current[i]
        if (s) s.style.opacity = String(away ? depth * 0.62 : depth * 0.2)
        if (i % FOLDS === 0) {
          const n = i / FOLDS
          let w = 0
          let flat = 0
          for (let j = i; j < i + FOLDS; j++) {
            w += seenAs[j] * fold
            flat += clamp(at[j]) / FOLDS
          }
          const b = buttons.current[n]
          if (b) {
            b.style.left = `${x}px`
            b.style.width = `${w}px`
          }
          const t = captions.current[n]
          if (t) {
            const show = clamp((flat - 0.72) / 0.24)
            t.style.opacity = String(show)
            t.style.transform = `translate(${x}px, ${(1 - show) * 14}px)`
          }
          // Once the paper is flat, the whole picture lies over its folds, so no crease is left.
          const p = wholes.current[n]
          if (p) {
            const still = clamp((w / (fold * FOLDS) - 0.985) / 0.013)
            p.style.opacity = String(still)
            p.style.transform = `translateX(${x}px)`
          }
        }
        x += c * fold
      }
    }
    const loop = (now: number) => {
      const time = Math.min(0.034, (now - last) / 1000)
      last = now
      let busy = false
      const steps = 4
      const dt = time / steps
      for (let k = 0; k < steps; k++)
        for (let i = 0; i < total; i++) {
          // The pull towards where it should be, and the tug of the folds on either side.
          let force = (target(i) - at[i]) * 72 - speed[i] * 10.5
          if (i > 0) force += (at[i - 1] - target(i - 1) - at[i] + target(i)) * 150
          if (i < total - 1) force += (at[i + 1] - target(i + 1) - at[i] + target(i)) * 150
          speed[i] += force * dt
          at[i] += speed[i] * dt
        }
      for (let i = 0; i < total; i++) if (Math.abs(speed[i]) > 0.003 || Math.abs(target(i) - at[i]) > 0.0015) busy = true
      const want = pointer.over && !drag.current?.moved ? 1 : 0
      pointer.pull += (want - pointer.pull) * Math.min(1, time * 11)
      if (Math.abs(want - pointer.pull) > 0.005) busy = true
      draw()
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    wake.current = () => {
      if (calm.matches) {
        for (let i = 0; i < total; i++) at[i] = target(i)
        speed.fill(0)
        return draw()
      }
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }

    const measure = () => {
      width = el.clientWidth
      if (!width) return
      // The width of one picture when it lies flat.
      const flat = width / (1 + (count - 1) * SHUT)
      fold = flat / FOLDS
      el.style.setProperty("--flat", `${flat}px`)
      el.style.setProperty("--rise", `${fold * LIFT}px`)
      draw()
    }
    if (calm.matches) for (let i = 0; i < total; i++) at[i] = target(i)
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    // It arrives folded, and is pulled open the first time it is seen.
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen = true
        watch.disconnect()
        wake.current()
      },
      { threshold: 0.25 },
    )
    watch.observe(el)
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || calm.matches) return
      pointer.x = e.clientX - el.getBoundingClientRect().left
      pointer.over = true
      draw()
      wake.current()
    }
    const leave = () => {
      pointer.over = false
      wake.current()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      watch.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      wake.current = () => {}
    }
  }, [count])

  const go = (to: number) => {
    const next = clamp(to, 0, count - 1)
    aim.current = next
    wake.current()
    if (items[next] && items[next].id !== value) onValueChange(items[next].id)
    return next
  }
  const drop = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    const flick = e.type === "pointerup" && e.timeStamp - d.time < 90 && Math.abs(d.speed) > 0.35 ? -Math.sign(d.speed) * 0.45 : 0
    go(Math.round(aim.current + flick))
  }

  return (
    <div data-slot="spread" className={cn("w-full", className)}>
      <div
        ref={stage}
        role="group"
        aria-label={label}
        className="relative h-[28rem] w-full cursor-grab touch-pan-y select-none [--flat:60%] [--rise:12px] active:cursor-grabbing"
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          dragged.current = false
          if (e.button === 0) drag.current = { x: e.clientX, from: aim.current, at: e.pointerId, lastX: e.clientX, time: e.timeStamp, speed: 0, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.at !== e.pointerId || !stage.current) return
          const far = e.clientX - d.x
          if (!d.moved) {
            if (Math.abs(far) < 7) return
            d.moved = dragged.current = true
            stage.current.setPointerCapture(e.pointerId)
          }
          d.speed = (e.clientX - d.lastX) / Math.max(1, e.timeStamp - d.time)
          d.lastX = e.clientX
          d.time = e.timeStamp
          aim.current = clamp(d.from - far / (stage.current.clientWidth * 0.42), -0.12, count - 0.88)
          wake.current()
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
          if (!step) return
          e.preventDefault()
          buttons.current[go(open + step)]?.focus()
        }}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-[3%] bottom-0 h-6 translate-y-1/3 rounded-[50%] bg-black/35 blur-xl" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-x-clip">
          {items.map((item, n) =>
            Array.from({ length: FOLDS }, (_, j) => {
              const i = n * FOLDS + j
              return (
                <span key={`${item.id}-${j}`} ref={(el) => void (folds.current[i] = el)} className="absolute left-0 top-0 block h-[calc(100%-var(--rise))] w-[calc(var(--flat)/6)] origin-top-left overflow-hidden bg-muted will-change-transform">
                  <span className="absolute inset-y-0 block w-[var(--flat)] [&>img]:size-full [&>img]:object-cover" style={{ left: `calc(var(--flat) / ${-FOLDS} * ${j})` }}>{item.media}</span>
                  <span ref={(el) => void (shades.current[i] = el)} className={cn("absolute inset-0", j % 2 ? "bg-linear-to-r from-white to-white/40" : "bg-linear-to-r from-black/60 to-black")} />
                </span>
              )
            }),
          )}
          {items.map((item, n) => (
            <span key={item.id} ref={(el) => void (wholes.current[n] = el)} className="absolute left-0 top-[calc(var(--rise)/2)] block h-[calc(100%-var(--rise))] w-[var(--flat)] overflow-hidden opacity-0 [&>img]:size-full [&>img]:object-cover">{item.media}</span>
          ))}
          {items.map((item, n) => (
            <span key={item.id} ref={(el) => void (captions.current[n] = el)} className="absolute bottom-[var(--rise)] left-0 flex w-max max-w-[var(--flat)] flex-col p-4 text-left opacity-0 sm:p-6">
              <span className="w-fit rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{item.title}</span>
              {item.text ? <span className="mt-2 text-pretty rounded-2xl bg-white px-4 py-2.5 text-[15px] leading-snug text-neutral-950">{item.text}</span> : null}
            </span>
          ))}
        </span>
        {items.map((item, n) => (
          <button
            key={item.id}
            ref={(el) => void (buttons.current[n] = el)}
            type="button"
            aria-pressed={n === open}
            aria-label={item.title}
            onClick={() => {
              if (dragged.current) dragged.current = false
              else go(n)
            }}
            className="absolute inset-y-0 cursor-[inherit] rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        ))}
      </div>
    </div>
  )
}
