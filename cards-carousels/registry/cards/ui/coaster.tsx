"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface CoasterItem {
  id: string
  title: string
  /** An image or anything else that fills its box. Tall pictures work best. */
  media: React.ReactNode
}

export interface CoasterProps {
  label: string
  /** Seven or more work best. */
  items: CoasterItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

/** Cars in the loop, and where the track starts and ends, counted in cars from the one in front. */
const LOOP = 5
const START = -3.4
const END = LOOP + 4.4
/** The spring works in hundredths of a car. */
const UNIT = 100
const wrap = (n: number, by: number) => ((n % by) + by) % by

/** A point on the track. The loop drifts away from you, so the way out passes behind the way in. */
function rail(u: number, r: number) {
  const speed = (2 * Math.PI) / LOOP
  let x: number
  let y: number
  let z: number
  if (u < 0) {
    // The drop into the station.
    x = u * speed
    y = 1 - 0.95 * (1 - Math.cos(Math.max(-Math.PI, u * 0.95)))
    z = u * u * 0.16
  } else if (u <= LOOP) {
    const turn = u * speed
    x = Math.sin(turn)
    y = Math.cos(turn)
    z = u * 0.62
  } else {
    const out = u - LOOP
    x = out * speed
    y = 1 - 0.5 * (1 - Math.cos(out * 1.1))
    z = LOOP * 0.62 + out * 0.62
  }
  const near = 5 / (5 + z)
  return { x: x * r * near, y: y * r * near, near, z }
}

/** Big cards that ride a roller coaster. Change the picture and the whole train goes round the loop. */
export function Coaster({ label, items, value, onValueChange, className }: CoasterProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLCanvasElement>(null)
  const cars = React.useRef<(HTMLDivElement | null)[]>([])
  const count = items.length
  const slots = count * Math.ceil((END - START + 1) / count)
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const turn = React.useRef(at)
  const from = React.useRef(0)
  const radius = React.useRef(200)

  const spring = useSpring(
    (hundredths, speed) => {
      const place = hundredths / UNIT
      const r = radius.current
      const [back, ahead] = [rail(-0.02, r), rail(0.02, r)]
      const level = (-Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180) / Math.PI
      const rush = Math.max(-1, Math.min(1, speed / UNIT / 9))
      cars.current.forEach((el, k) => {
        if (!el) return
        const u = wrap(k - place - START, slots) + START
        const gone = u > END
        el.style.visibility = gone ? "hidden" : "visible"
        if (gone) return
        const p = rail(u, r)
        const a = rail(u - 0.02, r)
        const b = rail(u + 0.02, r)
        // The car in front is bigger than the rest.
        const front = Math.max(0, 1 - Math.abs(u) / 0.85)
        const size = p.near * (0.6 + 0.4 * front * front * (3 - 2 * front))
        const lean = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + level * front
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scale(${size.toFixed(3)}) skewX(${(rush * 9).toFixed(2)}deg)`
        el.style.zIndex = String(1000 - Math.round(p.z * 100))
        el.style.setProperty("--far", (Math.min(1, p.z / 6) * 0.42).toFixed(3))
      })
    },
    { start: at * UNIT, stiffness: 30, damping: 8.2 },
  )

  // The track only has to be drawn when the size changes.
  React.useLayoutEffect(() => {
    const el = root.current
    const canvas = track.current
    const pen = canvas?.getContext("2d")
    if (!el || !canvas || !pen) return
    const lay = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const r = Math.min(h * 0.29, w * 0.36)
      radius.current = r
      el.style.setProperty("--car", `${r * 1.2}px`)
      const sharp = Math.min(2, devicePixelRatio)
      canvas.width = w * sharp
      canvas.height = h * sharp
      pen.setTransform(sharp, 0, 0, sharp, (w / 2) * sharp, h * 0.39 * sharp)
      pen.lineCap = "round"
      const ground = h
      const ties = 0.09
      const side = (u: number, by: number) => {
        const p = rail(u, r)
        const a = rail(u - 0.02, r)
        const b = rail(u + 0.02, r)
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const out = by * r * 0.075 * p.near
        return [p.x - ((b.y - a.y) / long) * out, p.y + ((b.x - a.x) / long) * out, p.near] as const
      }
      // Posts first, then the track from the far end to the near one.
      pen.strokeStyle = "rgb(255 255 255 / 0.75)"
      for (let u = START; u <= END; u += 0.5) {
        if (u > 0.8 && u < LOOP - 0.8) continue
        const [x, y, near] = side(u, 0)
        pen.lineWidth = r * 0.022 * near
        pen.beginPath()
        pen.moveTo(x, y)
        pen.lineTo(x, ground)
        pen.stroke()
      }
      for (let u = END; u > START; u -= ties) {
        const [ax, ay, near] = side(u, -1)
        const [bx, by] = side(u, 1)
        pen.strokeStyle = "#fff"
        pen.lineWidth = r * 0.024 * near
        pen.beginPath()
        pen.moveTo(ax, ay)
        pen.lineTo(bx, by)
        pen.stroke()
        pen.strokeStyle = "#e5321b"
        pen.lineWidth = r * 0.036 * near
        for (const edge of [-1, 1]) {
          pen.beginPath()
          for (let k = 0; k <= 3; k++) {
            const [x, y] = side(u - (ties * k) / 3, edge)
            if (k) pen.lineTo(x, y)
            else pen.moveTo(x, y)
          }
          pen.stroke()
        }
      }
      spring.set(turn.current * UNIT)
    }
    lay()
    const sized = new ResizeObserver(lay)
    sized.observe(el)
    return () => sized.disconnect()
  }, [spring])

  React.useEffect(() => {
    const by = Math.round(wrap(at - turn.current + count / 2, count) - count / 2)
    if (!by) return
    turn.current += by
    spring.to(turn.current * UNIT)
  }, [at, count, spring])

  // The train arrives the first time it is seen.
  React.useEffect(() => {
    const el = root.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        spring.set((turn.current - 5) * UNIT)
        spring.to(turn.current * UNIT, 300)
      },
      { threshold: 0.35 },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [spring])

  const go = (to: number, push?: number) => {
    turn.current = to
    spring.to(to * UNIT, push)
    const next = items[wrap(to, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }
  const perPixel = () => UNIT / (radius.current * 1.25)
  useDrag(root, {
    axis: "x",
    claim: () => void (from.current = spring.value),
    move: (d) => spring.set(from.current - d.dx * perPixel()),
    end: (d) => {
      const push = -d.vx * perPixel()
      go(Math.round((spring.value + push * 0.35) / UNIT), push)
    },
  })

  return (
    <div
      ref={root}
      data-slot="coaster"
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
        const k = (e.target as Element).closest<HTMLElement>("[data-car]")?.dataset.car
        if (!k) return
        const ahead = Math.round(wrap(Number(k) - turn.current - START, slots) + START)
        go(turn.current + (ahead || 1))
      }}
      className={cn(
        "relative isolate h-[33rem] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[2rem] bg-[linear-gradient(#58b4f5,#bfe6ff_72%,#eaf7ff)] outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-[42rem]",
        className,
      )}
    >
      <canvas ref={track} aria-hidden="true" className="absolute inset-0 size-full" />
      <div aria-hidden="true" className="absolute left-1/2 top-[39%]">
        {Array.from({ length: slots }, (_, k) => (
          <div
            key={k}
            ref={(el) => void (cars.current[k] = el)}
            data-car={k}
            className="absolute -left-[calc(var(--car)/2)] -top-[calc(var(--car)*0.625)] aspect-[4/5] w-(--car) cursor-pointer overflow-hidden rounded-[calc(var(--car)*0.075)] bg-white shadow-[0_18px_30px_-16px_rgb(0_30_70/0.6)] will-change-transform [&>img]:size-full [&>img]:object-cover"
          >
            {items[k % count].media}
            <div className="absolute inset-0 bg-[#9bd3fb]" style={{ opacity: "var(--far, 0)" }} />
          </div>
        ))}
      </div>
      <span key={items[at]?.id} aria-hidden="true" className="ui-rise pointer-events-none absolute inset-x-0 bottom-5 z-10 text-center"><span className="rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{items[at]?.title}</span></span>
    </div>
  )
}
