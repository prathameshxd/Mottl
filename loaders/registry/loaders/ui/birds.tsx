"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const FLOCK = 26
const WIRES = 5
const LEAVE = 1.9

/** Sitting, looking right, with the feet at 0, 0. */
const sitting = "M.6-.8L.42-.87C.36-1.05.08-1.07 0-.86C-.08-.68-.3-.56-.36-.26L-.6.34L-.42.4L-.24.03C.1.14.44-.08.46-.42C.47-.56.42-.64.45-.72Z"

function scene(seed: number): Scene {
  const next = random(seed)
  const body = new Path2D(sitting)
  let last = -1
  // The seats, read from left to right like a tune. They fill up in no order at all.
  const birds = Array.from({ length: FLOCK }, (_, i) => {
    last = (last + 1 + Math.floor(next() * (WIRES - 1))) % WIRES
    return {
      at: (i + 0.5 + (next() - 0.5) * 0.5) / FLOCK, wire: last, size: mix(0.85, 1.15, next()), from: next() < 0.5 ? -1 : 1, high: next(), beat: next() * 6,
      order: next(), came: -1, landed: false, red: false, x: 0, y: 0, look: next() < 0.5 ? -1 : 1, turns: next() * 9, scared: 0,
    }
  })
  birds[Math.floor(next() * FLOCK)].red = true
  ;[...birds].sort((a, b) => a.order - b.order).forEach((bird, i) => (bird.order = i / FLOCK))
  const wires = Array.from({ length: WIRES }, () => ({ y: 0, speed: 0, x: 0.5 }))

  return ({ c, w, h, t, dt, p, end, out, touch, calm }) => {
    const unit = Math.min(h * 0.094, w * 0.042)
    const space = Math.min(h * 0.115, unit * 1.5)
    const gone = Math.max(end, out * LEAVE)
    for (const wire of wires) {
      wire.speed += (-wire.y * 210 - wire.speed * 5) * dt
      wire.y += wire.speed * dt
    }
    const wireAt = (n: number, x: number) => {
      const { y, x: pull } = wires[n]
      const base = h * 0.55 + (n - (WIRES - 1) / 2) * space
      const bump = x < pull ? x / pull : (1 - x) / (1 - pull)
      return base + Math.sin(x * Math.PI) * h * 0.045 + y * smooth(0, 1, bump) * unit
    }
    // The sun goes down as it goes on.
    c.fillStyle = "#fff0b8"
    c.beginPath()
    c.arc(w * 0.5, h * mix(0.42, 0.66, p) + gone * h * 0.03, Math.min(w, h) * 0.3, 0, Math.PI * 2)
    c.fill()
    const dark = "#241a12"
    c.strokeStyle = dark
    c.lineWidth = Math.max(1, unit * 0.085)
    for (let n = 0; n < WIRES; n++) {
      c.beginPath()
      for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * w, wireAt(n, i / 40))
      c.stroke()
    }

    for (const bird of birds) {
      if (bird.came < 0 && p * 1.02 > bird.order + 0.012 && !gone) bird.came = calm ? t - 9 : t
      if (bird.came < 0) continue
      const age = (t - bird.came) / 1.25
      const seat = { x: (0.05 + bird.at * 0.9) * w, y: wireAt(bird.wire, 0.05 + bird.at * 0.9) }
      const size = unit * bird.size
      let flap = 0
      let look = bird.look
      const start = gone ? gone - Math.abs(bird.at - 0.5) * 0.5 - bird.high * 0.14 : -1
      if (start > 0) {
        // Off they go, all at once, and up over the edge.
        if (dt) {
          const push = Math.min(1, start * 2.6)
          bird.x += dt * w * (0.16 + 0.5 * start) * push * (0.8 + bird.high * 0.5)
          bird.y -= dt * h * (0.55 + 0.75 * start + 0.12 * Math.sin(start * 7 + bird.beat)) * push * (0.8 + bird.high * 0.4)
        }
        flap = 1
        look = 1
      } else if (age < 1) {
        const n = 1 - (1 - age) ** 2.2
        bird.x = mix(bird.from < 0 ? -size * 2 : w + size * 2, seat.x, n)
        bird.y = mix(h * bird.high * 0.5 - size, seat.y, n) - Math.sin(n * Math.PI) * h * 0.05 + Math.sin(n * n * Math.PI) * -size * 1.1
        flap = 1
        look = -bird.from
      } else {
        if (!bird.landed) {
          bird.landed = true
          const wire = wires[bird.wire]
          wire.x = clamp(0.05 + bird.at * 0.9, 0.12, 0.88)
          wire.speed += 9
        }
        bird.x = seat.x
        bird.y = seat.y
        // They look round, shuffle and hop, each in its own time.
        const mood = Math.sin(t * 0.9 + bird.turns) + Math.sin(t * 0.37 + bird.turns * 2)
        look = mood > 0.4 ? bird.look : mood < -0.5 ? -bird.look : bird.look
        if (touch.on && Math.hypot(touch.x - bird.x, touch.y - bird.y) < unit * 2.4) bird.scared = Math.min(1, bird.scared + dt * 5)
        else bird.scared = Math.max(0, bird.scared - dt * 1.6)
        if (bird.scared) {
          bird.y -= smooth(0, 1, bird.scared) * unit * 1.9
          flap = 1
        } else bird.y -= Math.max(0, Math.sin(t * 1.7 + bird.beat * 3) - 0.985) * unit * 14
      }

      c.fillStyle = bird.red ? "#e0321c" : dark
      c.save()
      c.translate(bird.x, bird.y)
      c.scale(size * look, size)
      if (!flap) c.fill(body)
      else {
        const wing = Math.sin(t * 21 + bird.beat)
        c.translate(0, -0.45)
        c.rotate(start > 0 ? -0.42 : age > 0.75 ? -0.5 : 0.08)
        c.beginPath()
        c.moveTo(0.72, 0)
        c.quadraticCurveTo(0.52, -0.2, 0.3, -0.16)
        c.quadraticCurveTo(-0.2, -0.2, -0.85, -0.06)
        c.lineTo(-0.9, 0.12)
        c.quadraticCurveTo(-0.1, 0.24, 0.34, 0.14)
        c.quadraticCurveTo(0.54, 0.12, 0.72, 0)
        c.fill()
        for (const [far, back] of [[1, 0], [0.86, 0.14]]) {
          const up = -wing * far
          c.beginPath()
          c.moveTo(0.28 + back, -0.05)
          c.quadraticCurveTo(0.16 + back, up * 0.75, -0.3 + back, up * 1.15)
          c.quadraticCurveTo(-0.12 + back, up * 0.4, -0.28 + back, 0.02)
          c.fill()
        }
      }
      c.restore()
    }
  }
}

/** Birds come to sit on five wires, like notes on a page. When it's ready they all take off at once. */
export function Birds({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 12, ending: 1.7, leave: LEAVE, still: { t: 9, p: 0.8 } })
  return (
    <div data-slot="birds" {...box} className={cn("relative h-64 w-full overflow-hidden rounded-3xl bg-[#ffb52e]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
