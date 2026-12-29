"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface Marble {
  id: string
  label: string
  /** Any CSS colour, worn while it is picked. Keep dark text readable on it. */
  colour?: string
}

export interface MarblesProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  items: Marble[]
  value: string[]
  onValueChange: (value: string[]) => void
  label?: string
}

interface Body { x: number; y: number; px: number; py: number; r: number; to: number; lean: number }

/** Choices with weight. They drop in, roll when the phone tilts, and swell when you pick them. */
export function Marbles({ items, value, onValueChange, label = "Choices", className, ...props }: MarblesProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const marks = React.useRef<(HTMLButtonElement | null)[]>([])
  const world = React.useRef<{ bodies: Body[]; wake: () => void; ask: () => void; gx: number; gy: number } | null>(null)
  const hold = React.useRef<{ i: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null)
  const quiet = React.useRef(false)
  const picked = React.useRef(value)
  picked.current = value
  const names = items.map((i) => i.label).join("|")

  const radius = (i: number) => (25 + items[i].label.length * 2.5) * (picked.current.includes(items[i].id) ? 1.24 : 1)

  React.useEffect(() => {
    const root = box.current!
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = root.clientWidth
    let h = root.clientHeight
    const bodies: Body[] = items.map((_, i) => {
      const r = radius(i)
      const x = r + ((i * 97) % Math.max(1, w - r * 2))
      const y = -r - i * 58
      return { x, y, px: x, py: y, r, to: r, lean: 0 }
    })
    let frame = 0
    let still = 0
    const paint = () => bodies.forEach((b, i) => {
      const el = marks.current[i]
      if (!el) return
      el.style.width = el.style.height = `${b.r * 2}px`
      el.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px) rotate(${b.lean}deg)`
    })
    const step = () => {
      let most = 0
      for (let n = 0; n < 3; n++) {
        bodies.forEach((b, i) => {
          b.r += (b.to - b.r) * 0.09
          if (hold.current?.i === i && hold.current.moved) return
          const vx = (b.x - b.px) * 0.994
          const vy = (b.y - b.py) * 0.994
          b.px = b.x
          b.py = b.y
          b.x += vx + world.current!.gx * 0.2
          b.y += vy + world.current!.gy * 0.2
        })
        for (let k = 0; k < 5; k++) {
          for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i]
            const b = bodies[j]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const far = Math.hypot(dx, dy) || 0.01
            const over = a.r + b.r + 2 - far
            if (over <= 0) continue
            const share = (a.r * a.r) / (a.r * a.r + b.r * b.r)
            const x = (dx / far) * over * 0.5
            const y = (dy / far) * over * 0.5
            a.x -= x * 2 * (1 - share)
            a.y -= y * 2 * (1 - share)
            b.x += x * 2 * share
            b.y += y * 2 * share
          }
          for (const b of bodies) {
            // Walls give back a little of the speed.
            if (b.x < b.r) { const v = b.px - b.x; b.x = b.r; b.px = b.x - v * 0.35 }
            if (b.x > w - b.r) { const v = b.px - b.x; b.x = w - b.r; b.px = b.x - v * 0.35 }
            if (b.y > h - b.r) { const v = b.py - b.y; b.y = h - b.r; b.py = b.y - v * 0.35; b.px += (b.x - b.px) * 0.05 }
          }
        }
      }
      for (const b of bodies) {
        const vx = b.x - b.px
        most = Math.max(most, Math.abs(vx), Math.abs(b.y - b.py), Math.abs(b.to - b.r) * 0.1)
        b.lean = Math.max(-28, Math.min(28, (b.lean + vx * 5) * 0.93))
      }
      return most
    }
    const tick = () => {
      still = step() < 0.06 && !hold.current ? still + 1 : 0
      paint()
      frame = still > 50 ? 0 : requestAnimationFrame(tick)
    }
    const wake = () => {
      still = 0
      if (!calm) return void (frame ||= requestAnimationFrame(tick))
      for (let i = 0; i < 500; i++) step()
      bodies.forEach((b) => (b.lean = 0))
      paint()
    }
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || calm || !world.current) return
      const gx = Math.sin((Math.max(-60, Math.min(60, e.gamma)) * Math.PI) / 180) * 1.3
      const gy = Math.max(0.25, Math.sin((Math.max(0, Math.min(90, e.beta)) * Math.PI) / 180) * 1.1)
      if (Math.abs(gx - world.current.gx) + Math.abs(gy - world.current.gy) < 0.06) return
      Object.assign(world.current, { gx, gy })
      wake()
    }
    let asked = false
    world.current = {
      bodies, wake, gx: 0, gy: 1,
      // iPhones only share their tilt after a tap and a yes.
      ask() {
        const motion = (window as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
        if (asked) return
        asked = true
        motion?.requestPermission?.().catch(() => {})
      },
    }
    addEventListener("deviceorientation", tilt)
    const size = new ResizeObserver(() => {
      w = root.clientWidth
      h = root.clientHeight
      wake()
    })
    paint()
    // They wait outside until someone is there to see them fall.
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      size.observe(root)
    }, { threshold: 0.3 })
    seen.observe(root)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      size.disconnect()
      removeEventListener("deviceorientation", tilt)
    }
  }, [names])

  React.useEffect(() => {
    world.current?.bodies.forEach((b, i) => (b.to = radius(i)))
    if (world.current && world.current.bodies.some((b) => b.y > 0)) world.current.wake()
  }, [value, names])

  function release() {
    if (hold.current?.moved) {
      quiet.current = true
      setTimeout(() => (quiet.current = false))
    }
    hold.current = null
    world.current?.wake()
  }

  return (
    <div ref={box} data-slot="marbles" role="group" aria-label={label} className={cn("relative h-96 w-full select-none overflow-hidden", className)} {...props}>
      {items.map((item, i) => {
        const on = value.includes(item.id)
        return (
          <button
            key={item.id}
            ref={(el) => { marks.current[i] = el }}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (quiet.current) return
              world.current?.ask()
              onValueChange(on ? value.filter((v) => v !== item.id) : [...value, item.id])
              navigator.vibrate?.(8)
            }}
            onPointerDown={(e) => {
              const b = world.current?.bodies[i]
              if (!b || e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              hold.current = { i, dx: b.x - e.clientX, dy: b.y - e.clientY, x: e.clientX, y: e.clientY, moved: false }
            }}
            onPointerMove={(e) => {
              const from = hold.current
              const b = world.current?.bodies[i]
              if (!from || !b) return
              if (!from.moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 7) return
              from.moved = true
              // The last bit of travel stays in it as speed, so it can be thrown.
              const x = e.clientX + from.dx
              const y = e.clientY + from.dy
              b.px = x - Math.max(-9, Math.min(9, (x - b.x) * 0.4))
              b.py = y - Math.max(-9, Math.min(9, (y - b.y) * 0.4))
              b.x = x
              b.y = y
              world.current?.wake()
            }}
            onPointerUp={release}
            onPointerCancel={release}
            style={on ? { backgroundColor: item.colour ?? "var(--primary)", color: item.colour ? "#0c0c0b" : "var(--primary-foreground)" } : undefined}
            className="absolute left-0 top-0 grid touch-none cursor-grab place-items-center rounded-full bg-card text-[15px] font-semibold text-card-foreground outline-none ring-1 ring-inset ring-border transition-colors duration-300 active:cursor-grabbing focus-visible:ring-4 focus-visible:ring-ring dark:bg-accent"
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
