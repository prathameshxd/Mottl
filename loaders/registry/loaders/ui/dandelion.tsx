"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** One for every percent. */
const SEEDS = 100
const HAIRS = 9

function scene(seed: number): Scene {
  const next = random(seed)
  let life = 0
  let gust = 0
  const seeds = Array.from({ length: SEEDS }, (_, i) => {
    // Evenly spread over a ball, with the wind coming from the left.
    const y = 1 - ((i + 0.5) / SEEDS) * 2
    const turn = i * 2.39996
    const r = Math.sqrt(1 - y * y)
    return { x: Math.cos(turn) * r, y, z: Math.sin(turn) * r, order: 0, key: next() * 1.5 - Math.cos(turn) * r * 0.8 + y * 0.7, left: Infinity, drift: next(), sway: next() * tau, sx: 0, sy: 0 }
  })
  ;[...seeds].sort((a, b) => a.key - b.key).forEach((s, i) => (s.order = i))
  seeds.sort((a, b) => a.z - b.z)

  return ({ c, w, h, t, dt, p, end, calm }) => {
    life += dt
    const size = Math.min(w, h)
    const ball = size * 0.25
    gust *= Math.exp(-dt * 2.4)
    // The stem bends in the wind, and springs up when the last seed has gone.
    const lean = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3) * 0.015 + gust * 0.1 + (end ? Math.exp(-end * 4) * Math.sin(end * 18) * 0.12 : 0)
    const [fx, fy] = [w / 2 - size * 0.05, h * 1.02]
    const [hx, hy] = [w / 2 - size * 0.02 + lean * size * 0.5, h / 2 - size * 0.1 + Math.abs(lean) * size * 0.06]
    c.lineCap = "round"
    c.strokeStyle = "#0f7a4a"
    c.lineWidth = size * 0.017
    c.beginPath()
    c.moveTo(fx, fy)
    c.quadraticCurveTo(fx + size * 0.02, h / 2 + size * 0.2, hx, hy)
    c.stroke()
    const leaf = (side: number, long: number) => {
      c.beginPath()
      c.moveTo(fx, fy)
      c.quadraticCurveTo(fx + side * long * 0.35, fy - long * 0.75, fx + side * long, fy - long * 0.62 + lean * size * 0.2)
      c.quadraticCurveTo(fx + side * long * 0.62, fy - long * 0.2, fx, fy)
      c.fill()
    }
    c.fillStyle = "#0f7a4a"
    leaf(-1, size * 0.3)
    leaf(1, size * 0.24)

    // It blooms again at the end.
    const bloom = end ? spring(clamp((end - 0.15) / 0.9)) : 0
    if (bloom) for (let ring = 0; ring < 3; ring++) {
      c.fillStyle = ["#ffb300", "#ffcf1f", "#ffe45c"][ring]
      const count = 38 - ring * 8
      const long = ball * bloom * (1.02 - ring * 0.27)
      for (let i = 0; i < count; i++) {
        c.save()
        c.translate(hx, hy)
        c.rotate((i / count) * tau + ring * 0.2 + (1 - bloom) * 0.8)
        c.beginPath()
        c.moveTo(0, -long * 0.05)
        c.lineTo(long * (0.9 + 0.1 * (i % 2)), -long * 0.065)
        c.lineTo(long * (0.87 + 0.1 * (i % 2)), 0)
        c.lineTo(long * (0.9 + 0.1 * (i % 2)), long * 0.065)
        c.lineTo(0, long * 0.05)
        c.fill()
        c.restore()
      }
    }
    if (bloom < 0.5) {
      c.fillStyle = "#0b5c38"
      c.beginPath()
      c.ellipse(hx, hy + size * 0.012, size * 0.034, size * 0.026, lean, 0, tau)
      c.fill()
    }

    const due = Math.floor(p * SEEDS + 0.001)
    const grown = calm ? 1 : spring(clamp(life / 2.4))
    const stalks = new Path2D()
    const fluff = [new Path2D(), new Path2D()]
    const pips = new Path2D()
    for (const s of seeds) {
      if (s.left === Infinity && s.order < due) {
        // Without motion the ones that left are simply gone.
        s.left = calm ? t - 60 : t
        s.sx = hx
        s.sy = hy
        gust = Math.min(1, gust + 0.35)
      }
      const age = s.left === Infinity ? 0 : t - s.left
      let [x, y] = [hx, hy]
      let [dx, dy, dz] = [s.x, s.y, s.z]
      if (age) {
        // It lets go, turns until it hangs under its own parachute, and sails off.
        const go = age * (0.35 + smooth(0, 1.2, age) * 0.65)
        x = s.sx + go * size * (0.2 + s.drift * 0.16)
        y = s.sy - go * size * (0.05 + s.drift * 0.13) + Math.sin(age * 1.7 + s.sway) * size * 0.03 * Math.min(1, age)
        const n = smooth(0, 1.4, age)
        ;[dx, dy, dz] = [mix(dx, Math.sin(age * 1.3 + s.sway) * 0.25, n), mix(dy, -0.95, n), mix(dz, 0.12, n)]
        const long = Math.hypot(dx, dy, dz) || 1
        ;[dx, dy, dz] = [dx / long, dy / long, dz / long]
        if (x > w + ball || y < -ball * 1.5) continue
      }
      const reach = ball * grown
      const [bx, by] = [x + dx * reach * 0.14, y + dy * reach * 0.14]
      const [tx, ty] = [x + dx * reach * 0.8, y + dy * reach * 0.8]
      stalks.moveTo(bx, by)
      stalks.lineTo(tx, ty)
      pips.moveTo(bx, by)
      pips.lineTo(x + dx * reach * 0.27, y + dy * reach * 0.27)
      // The hairs stand in a ring around the end of the stalk.
      const flat = Math.hypot(dx, dy) || 1e-3
      const [ux, uy] = [-dy / flat, dx / flat]
      const [vx, vy] = [(-dx * dz) / flat, (-dy * dz) / flat]
      const path = fluff[dz > -0.1 || age ? 1 : 0]
      for (let k = 0; k < HAIRS; k++) {
        const a = (k / HAIRS) * tau + s.sway
        const [ca, sa] = [Math.cos(a), Math.sin(a)]
        path.moveTo(tx, ty)
        path.lineTo(tx + (dx * 0.42 + ux * ca + vx * sa) * reach * 0.21, ty + (dy * 0.42 + uy * ca + vy * sa) * reach * 0.21)
      }
    }
    const thin = Math.max(0.6, size / 420)
    c.strokeStyle = "#ffffff"
    c.lineWidth = thin
    c.globalAlpha = 0.55
    c.stroke(stalks)
    c.stroke(fluff[0])
    c.globalAlpha = 0.95
    c.stroke(fluff[1])
    c.globalAlpha = 1
    c.strokeStyle = "#8a4a1c"
    c.lineWidth = size * 0.0085
    c.stroke(pips)
  }
}

/** A hundred seeds, one for every percent. They sail off one by one, and at the end it blooms again. */
export function Dandelion({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 12, ending: 1.3, leave: 1.5, still: { t: 1, p: 0.45 } })
  return (
    <div data-slot="dandelion" {...box} className={cn("relative size-72 overflow-hidden rounded-3xl bg-[#3fa9ff]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
