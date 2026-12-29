"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, colour, ink, sum } from "@/registry/charts/hooks/chart-math"
import { useSize } from "@/registry/charts/hooks/use-size"

export interface Bubble {
  id: string
  label: string
  value: number
  group: string
}
export interface BubblesProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  data: Bubble[]
  format?: (value: number) => string
  /** A colour for a group. Others take the next chart colour. */
  colors?: Record<string, string>
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  held: boolean
}

/** Amounts as real things: they bump, roll and can be thrown. Sort them and they walk to their own corner. */
export function Bubbles({ label, data, format = (n) => n.toLocaleString("en"), colors = {}, className, ...props }: BubblesProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const { width, height } = useSize(box)
  const [apart, setApart] = React.useState(false)
  const [picked, setPicked] = React.useState<string | null>(null)
  const balls = React.useRef(new Map<string, Ball>())
  const nodes = React.useRef(new Map<string, HTMLButtonElement>())
  const wake = React.useRef(() => {})
  const thrown = React.useRef(false)
  const id = React.useId()
  const groups = [...new Set(data.map((d) => d.group))]
  const tone = (g: string) => colors[g] ?? colour(groups.indexOf(g))

  // Sizes fill a fixed share of the room, so there is always space to move.
  const scale = Math.sqrt((width * height * 0.46) / (Math.PI * sum(data.map((d) => d.value)) || 1))
  const radius = (v: number) => Math.min(Math.sqrt(v) * scale, Math.min(width, height) * 0.3)
  const across = width < 520 ? Math.min(2, groups.length) : groups.length
  const down = Math.ceil(groups.length / across)
  const home = (g: string) => {
    if (!apart) return { x: width / 2, y: height / 2 }
    const i = groups.indexOf(g)
    return { x: ((i % across) + 0.5) * (width / across), y: (Math.floor(i / across) + 0.5) * (height / down) + 10 }
  }
  const setup = { width, height, home, radius, data }
  const latest = React.useRef(setup)
  latest.current = setup

  React.useEffect(() => {
    if (!width) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    let quiet = 0
    let last = 0
    const { data, radius } = latest.current
    data.forEach((d, i) => {
      const old = balls.current.get(d.id)
      const r = radius(d.value)
      if (old) old.r = r
      else balls.current.set(d.id, { x: width / 2 + Math.cos(i * 2.4) * width * 0.45, y: height / 2 + Math.sin(i * 2.4) * height * 0.45, vx: 0, vy: 0, r, held: false })
    })
    const place = () => {
      for (const [id, b] of balls.current) {
        const el = nodes.current.get(id)
        if (el) el.style.transform = `translate(${(b.x - b.r).toFixed(2)}px, ${(b.y - b.r).toFixed(2)}px)`
      }
    }
    const step = (time: number) => {
      const { width, height, home, data } = latest.current
      const list = data.map((d) => ({ b: balls.current.get(d.id)!, h: home(d.group) }))
      let most = 0
      for (const { b, h } of list) {
        if (b.held) continue
        b.vx = (b.vx + (h.x - b.x) * 22 * time) * Math.exp(-time * 2.6)
        b.vy = (b.vy + (h.y - b.y) * 22 * time) * Math.exp(-time * 2.6)
        b.x += b.vx * time
        b.y += b.vy * time
      }
      for (let round = 0; round < 5; round++) {
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const [a, b] = [list[i].b, list[j].b]
            const [dx, dy] = [b.x - a.x, b.y - a.y]
            const far = Math.hypot(dx, dy) || 0.01
            const deep = a.r + b.r + 4 - far
            if (deep <= 0) continue
            const [nx, ny] = [dx / far, dy / far]
            // Big ones push small ones, not the other way round.
            const [ma, mb] = [a.held ? 1e6 : a.r ** 2, b.held ? 1e6 : b.r ** 2]
            const [ka, kb] = [mb / (ma + mb), ma / (ma + mb)]
            a.x -= nx * deep * ka
            a.y -= ny * deep * ka
            b.x += nx * deep * kb
            b.y += ny * deep * kb
            const hit = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
            if (hit < 0) {
              a.vx += nx * hit * ka * 1.15
              a.vy += ny * hit * ka * 1.15
              b.vx -= nx * hit * kb * 1.15
              b.vy -= ny * hit * kb * 1.15
            }
          }
        }
        for (const { b } of list) {
          if (b.x < b.r || b.x > width - b.r) b.vx *= -0.5
          if (b.y < b.r || b.y > height - b.r) b.vy *= -0.5
          b.x = clamp(b.x, b.r, Math.max(b.r, width - b.r))
          b.y = clamp(b.y, b.r, Math.max(b.r, height - b.r))
        }
      }
      for (const { b } of list) most = Math.max(most, b.held ? 99 : Math.hypot(b.vx, b.vy))
      return most
    }
    const run = (now: number) => {
      const time = Math.min(0.024, last ? (now - last) / 1000 : 0.016)
      last = now
      const most = step(time)
      place()
      // Falls asleep once everything has settled.
      quiet = most < 7 ? quiet + 1 : 0
      frame = quiet < 40 ? requestAnimationFrame(run) : 0
    }
    wake.current = () => {
      quiet = 0
      if (calm) {
        for (let i = 0; i < 400; i++) step(0.016)
        return place()
      }
      if (!frame) {
        last = 0
        frame = requestAnimationFrame(run)
      }
    }
    wake.current()
    return () => cancelAnimationFrame(frame)
  }, [width, height, data])

  React.useEffect(() => wake.current(), [apart])

  const chosen = data.find((d) => d.id === picked)
  const all = sum(data.map((d) => d.value))
  const grab = (e: React.PointerEvent<HTMLButtonElement>, d: Bubble) => {
    if (e.button !== 0) return
    const el = e.currentTarget
    const b = balls.current.get(d.id)!
    const start = { x: e.clientX - b.x, y: e.clientY - b.y }
    let trail = [{ x: e.clientX, y: e.clientY, time: e.timeStamp }]
    el.setPointerCapture(e.pointerId)
    b.held = true
    thrown.current = false
    const from = { x: e.clientX, y: e.clientY }
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 5) thrown.current = true
      const { width, height } = latest.current
      b.x = clamp(e.clientX - start.x, b.r, width - b.r)
      b.y = clamp(e.clientY - start.y, b.r, height - b.r)
      trail = [...trail.filter((p) => e.timeStamp - p.time < 80), { x: e.clientX, y: e.clientY, time: e.timeStamp }]
      wake.current()
    }
    const drop = (e: PointerEvent) => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", drop)
      el.removeEventListener("pointercancel", drop)
      const time = Math.max(16, e.timeStamp - trail[0].time) / 1000
      b.held = false
      b.vx = clamp((e.clientX - trail[0].x) / time, -2600, 2600)
      b.vy = clamp((e.clientY - trail[0].y) / time, -2600, 2600)
      wake.current()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", drop)
    el.addEventListener("pointercancel", drop)
    wake.current()
  }

  return (
    <div data-slot="bubbles" role="group" aria-label={label} className={cn("flex min-w-0 flex-col", className)} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div aria-live="polite">
          <p className="text-[15px] font-medium opacity-75">{chosen ? `${chosen.label}, ${chosen.group.toLowerCase()}` : label}</p>
          <p className="mt-1 text-4xl font-semibold leading-none tracking-[-0.04em]">{format(chosen?.value ?? all)}</p>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full text-[15px] font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-4 has-focus-visible:ring-offset-transparent">
          Sort by kind
          <input id={id} type="checkbox" role="switch" className="peer sr-only" checked={apart} onChange={(e) => setApart(e.target.checked)} />
          <span aria-hidden="true" className="flex h-7 w-12 rounded-full bg-current/20 p-1 transition-colors duration-300 peer-checked:bg-current/90 peer-checked:[&>span]:translate-x-5"><span className="size-5 rounded-full bg-card transition-transform duration-500 ease-spring motion-reduce:transition-none" /></span>
        </label>
      </div>
      <div ref={box} className="relative mt-4 min-h-96 flex-1 touch-pan-y">
        {width ? data.map((d) => {
          const r = radius(d.value)
          const type = clamp(r / 3.4, 12, 24)
          return (
            <button
              key={d.id}
              ref={(el) => void (el ? nodes.current.set(d.id, el) : nodes.current.delete(d.id))}
              type="button"
              aria-pressed={picked === d.id}
              aria-label={`${d.label}, ${d.group}, ${format(d.value)}`}
              onPointerDown={(e) => grab(e, d)}
              onClick={(e) => {
                // Letting go after a throw is not a tap. A key press always is.
                if (thrown.current && e.detail) return
                setPicked(picked === d.id ? null : d.id)
              }}
              className="group absolute left-0 top-0 cursor-grab touch-none select-none rounded-full outline-none will-change-transform active:cursor-grabbing"
              style={{ width: r * 2, height: r * 2 }}
            >
              <span className={cn("grid size-full place-content-center rounded-full text-center transition-[scale,opacity] duration-500 ease-spring group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-card motion-reduce:transition-none", chosen && picked !== d.id && "opacity-40")} style={{ background: tone(d.group), color: ink(tone(d.group)) }}>
                {d.label.length * type * 0.56 < r * 1.85 ? <span className="block whitespace-nowrap font-semibold leading-tight" style={{ fontSize: type }}>{d.label}</span> : null}
                {r > 40 ? <span className="block tabular-nums opacity-90" style={{ fontSize: clamp(r / 4.6, 12, 18) }}>{format(d.value)}</span> : null}
              </span>
            </button>
          )
        }) : null}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
        {groups.map((g) => (
          <li key={g} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-full" style={{ background: tone(g) }} />
            {g}
            <span className="tabular-nums opacity-70">{format(sum(data.filter((d) => d.group === g).map((d) => d.value)))}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
