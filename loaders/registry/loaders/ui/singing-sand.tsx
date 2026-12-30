"use client"

import { cn } from "@/lib/utils"
import { mix, random, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const GRAINS = 3400
/** The notes, from low to high. Each makes the plate bend in its own way, and sand only rests where it doesn't move. */
const notes = [[1, 2, -1], [1, 3, 1], [2, 3, -1], [1, 4, -1], [2, 4, 1], [3, 4, -1], [2, 5, 1], [3, 5, -1], [1, 6, 1], [4, 5, 1], [3, 6, -1], [4, 6, 1], [5, 6, -1], [3, 7, 1]]
const tick = [[0.27, 0.53], [0.43, 0.68], [0.74, 0.34]]

/** How far the plate swings at x, y, from -1 to 1. */
const bend = ([n, m, sign]: number[], x: number, y: number) => {
  const [a, b] = [n * Math.PI, m * Math.PI]
  return (Math.cos(a * x) * Math.cos(b * y) + sign * Math.cos(b * x) * Math.cos(a * y)) / 2
}
/** Every grain has its own place in the tick, spread evenly over the line. */
const inTick = (i: number) => {
  const n = (i * 0.618034) % 1
  const [[ax, ay], [bx, by]] = n < 0.32 ? [tick[0], tick[1]] : [tick[1], tick[2]]
  const along = n < 0.32 ? n / 0.32 : (n - 0.32) / 0.68
  const side = (((Math.sin(i * 12.9898) * 43758.5453) % 1) * 0.5) * 0.08
  const long = Math.hypot(bx - ax, by - ay)
  return [mix(ax, bx, along) - ((by - ay) / long) * side, mix(ay, by, along) + ((bx - ax) / long) * side]
}

function scene(seed: number): Scene {
  const next = random(seed)
  const x = Float32Array.from({ length: GRAINS }, next)
  const y = Float32Array.from({ length: GRAINS }, next)
  let at = 0
  let changed = 0
  let taps = -1
  let ready = false

  const shake = (note: number[], time: number, kick: number, home: boolean) => {
    const hop = Math.sqrt(time * 60)
    for (let i = 0; i < GRAINS; i++) {
      if (home) {
        const [tx, ty] = inTick(i)
        const far = Math.hypot(tx - x[i], ty - y[i])
        const pull = 1 - Math.exp(-time * (4 + (i % 9)))
        x[i] += (tx - x[i]) * pull + (next() - 0.5) * 0.1 * far * hop
        y[i] += (ty - y[i]) * pull + (next() - 0.5) * 0.1 * far * hop
        continue
      }
      const here = bend(note, x[i], y[i])
      const e = 0.004
      const gx = (bend(note, x[i] + e, y[i]) - here) / e
      const gy = (bend(note, x[i], y[i] + e) - here) / e
      const size = Math.hypot(gx, gy) + 1.5
      const swing = Math.abs(here)
      // Thrown up where the plate swings, and always landing a little nearer to where it is still.
      const slide = Math.min(swing / size, 0.012) * 0.7 * hop * Math.sign(here)
      const jump = (swing * 0.034 + 0.0045 + kick * 0.05) * hop
      x[i] += (-gx / size) * slide + (next() - 0.5) * jump
      y[i] += (-gy / size) * slide + (next() - 0.5) * jump
      if (x[i] < 0.02 || x[i] > 0.98) x[i] = mix(0.02, 0.98, next())
      if (y[i] < 0.02 || y[i] > 0.98) y[i] = mix(0.02, 0.98, next())
    }
  }

  return ({ c, w, h, t, dt, p, known, end, touch, calm }) => {
    if (taps < 0) taps = touch.taps
    if (!changed) changed = t
    // A longer wait climbs the scale. With progress, the pattern gets finer as it goes.
    if (known) {
      const due = Math.min(notes.length - 1, Math.floor(p * notes.length))
      if (due !== at) [at, changed] = [due, t]
    } else if (t - changed > 2.8) [at, changed] = [(at + 1) % notes.length, t]
    if (touch.taps !== taps) {
      taps = touch.taps
      ;[at, changed] = [(at + 3) % notes.length, t]
    }
    if (!ready) for (let i = 0; i < (calm ? 160 : 8); i++) shake(notes[at], 1 / 60, 0, end > 0)
    ready = true
    // A new note first throws everything up.
    shake(notes[at], dt, Math.exp(-(t - changed) * 9), end > 0)

    const size = Math.min(w, h)
    const [left, top] = [(w - size) / 2, (h - size) / 2]
    const loud = end ? Math.exp(-end * 4) : 0.35 + 0.65 * Math.exp(-(t - changed) * 1.6)
    // The plate hums: thin lines run out from the middle, stronger with every new note.
    c.strokeStyle = "#ffffff"
    c.lineWidth = 1
    for (let i = 0; i < 4; i++) {
      const n = (t * 0.9 + i / 4) % 1
      c.globalAlpha = 0.16 * (1 - n) * loud
      c.beginPath()
      c.roundRect(w / 2 - (size * n) / 2, h / 2 - (size * n) / 2, size * n, size * n, size * n * (0.5 - 0.36 * n))
      c.stroke()
    }
    c.globalAlpha = 1
    c.fillStyle = "#ffd447"
    const grain = Math.max(1, size / 200)
    const room = size * 0.05
    const field = size - room * 2
    for (let i = 0; i < GRAINS; i++) {
      const lift = end ? 0 : Math.abs(bend(notes[at], x[i], y[i])) * loud * size * 0.018 * ((i % 7) / 7)
      c.fillRect(left + room + x[i] * field, top + room + y[i] * field - lift, grain, grain)
    }
  }
}

/** Sand on a plate that hums. Every note throws it into another pattern, the way Chladni found in 1787. Tap for a new note. */
export function SingingSand({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.2, still: { t: 2, p: 0.5 } })
  return (
    <div data-slot="singing-sand" {...box} className={cn("relative size-64 rounded-[12%] bg-[#3a1d8a]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
