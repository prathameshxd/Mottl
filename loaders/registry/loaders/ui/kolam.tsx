"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const powders = ["#ffcf33", "#ff4f7b", "#1fb8a6", "#ff8a1f"]

/**
 * One line that goes round every dot and ends where it began. It runs like a ball on a billiard table, always at 45
 * degrees, and meets every part of the table when the two sides share no divisor.
 */
function trace(across: number, down: number) {
  const line: number[][] = []
  let [x, y, dx, dy] = [0.5, 0, 0.5, 0.5]
  const steps = 4 * across * down
  for (let i = 0; i < steps; i++) {
    const [fx, fy] = [x, y]
    const [ax, ay] = [dx, dy]
    x += dx
    y += dy
    const [wx, wy] = [x < 0.01 || x > across - 0.01, y < 0.01 || y > down - 0.01]
    if (wx) dx = -dx
    if (wy) dy = -dy
    // Outside, the line swings wide around the last dot. Everywhere else it runs straight on.
    const from = line.length ? line[line.length - 1] : [fx, fy - 0.16, 0.5, 0]
    const to = [wx ? x + Math.sign(x - 0.1) * 0.16 : x, wy ? y + Math.sign(y - 0.1) * 0.16 : y, wx ? 0 : ax, wy ? 0 : ay]
    const [x0, y0, ux, uy] = i ? [from[0], from[1], from[2], from[3]] : [fx, fy - 0.16, 0.5, 0]
    const middle = [(fx + x) / 2, (fy + y) / 2]
    const away = middle.map((v) => (v - Math.floor(v) - 0.5) * 2.83)
    const walled = fx < 0.01 || fy < 0.01 || fx > across - 0.01 || fy > down - 0.01
    for (let k = 1; k <= 10; k++) {
      const n = k / 10
      const m = 1 - n
      const a = wx || wy || walled ? 0.58 : 1 / 3
      const point = (q: number, uq: number, z: number, uz: number) => m * m * m * q + 3 * m * m * n * (q + uq * a) + 3 * m * n * n * (z - uz * a) + n * n * n * z
      // It bends out around the dot it passes. The dots lie left and right in turn, so the line sways like a wave.
      const sway = Math.sin(Math.PI * n) * 0.13 * (wx || wy ? m : 1) * (walled ? n : 1)
      line.push([point(x0, ux, to[0], to[2]) + away[0] * sway, point(y0, uy, to[1], to[3]) + away[1] * sway, to[2], to[3]])
    }
  }
  return line
}
const small = trace(2, 3)
const large = trace(4, 5)

function scene(seed: number): Scene {
  const next = random(seed)
  const grains = Array.from({ length: 700 }, () => [next(), next(), next()])
  return ({ c, w, h, t, p, end, out, ink }) => {
    const size = Math.min(w, h)
    // At the size of a word it is a plain line. With room, it is powder on the ground.
    const tiny = size < 72
    const [line, across, down] = tiny ? [small, 2, 3] : [large, 4, 5]
    const unit = size / ((across + down) * 0.7071 + (tiny ? 0.5 : 1.1))
    const at = (x: number, y: number) => {
      const [a, b] = [x - across / 2, y - down / 2]
      return [w / 2 + (a - b) * 0.7071 * unit, h / 2 + (a + b) * 0.7071 * unit]
    }
    const chalk = tiny ? ink : "#fffaf0"
    const width = tiny ? Math.max(1.25, unit * 0.17) : unit * 0.115
    const gone = smooth(0, 1, out)
    c.globalAlpha = 1 - gone

    // Colour spreads through the petals around the dots once the line has closed.
    if (!tiny && end) {
      c.save()
      c.beginPath()
      for (const [x, y] of line) c.lineTo(...(at(x, y) as [number, number]))
      c.clip("evenodd")
      // The outer petals reach further, so they go under the others.
      for (const rim of [true, false]) for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
        if (rim !== (!x || !y || x === across - 1 || y === down - 1)) continue
        const out = (n: number, last: number) => (n === 0 ? -0.14 : n === last ? 0.14 : 0)
        const [cx, cy] = at(x + 0.5 + out(x, across - 1), y + 0.5 + out(y, down - 1))
        const far = Math.hypot(x + 0.5 - across / 2, y + 0.5 - down / 2)
        const r = smooth(0, 0.45, end - far * 0.17) * unit * (rim ? 0.6 : 0.52)
        if (r <= 0) continue
        c.fillStyle = powders[Math.round(Math.abs(x + 0.5 - across / 2) + Math.abs(y + 0.5 - down / 2)) % powders.length]
        c.beginPath()
        c.arc(cx, cy, r, 0, tau)
        c.fill()
      }
      c.restore()
    }
    // The dots come first, from the middle out.
    const start = tiny ? 0 : 0.1
    c.fillStyle = chalk
    for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
      const [cx, cy] = at(x + 0.5, y + 0.5)
      const order = Math.hypot(x + 0.5 - across / 2, y + 0.5 - down / 2) / Math.hypot(across / 2, down / 2)
      const r = (tiny ? 1 : spring(clamp((p - order * 0.07) / 0.035))) * unit * (tiny ? 0.1 : 0.075)
      if (r <= 0) continue
      c.beginPath()
      c.arc(cx, cy, r, 0, tau)
      c.fill()
    }

    const drawn = clamp((p - start) / (1 - start)) * (line.length - 1)
    const last = Math.floor(drawn)
    c.strokeStyle = chalk
    c.lineWidth = width
    c.lineCap = c.lineJoin = "round"
    // Unknown and tiny: the line runs on for ever, and its tail lifts off behind it.
    c.beginPath()
    for (let i = 0; i <= last; i++) c.lineTo(...(at(line[i][0], line[i][1]) as [number, number]))
    const a = line[last]
    const b = line[Math.min(line.length - 1, last + 1)]
    const tip = at(mix(a[0], b[0], drawn - last), mix(a[1], b[1], drawn - last))
    if (drawn > 0) c.lineTo(tip[0], tip[1])
    if (end || (p === 1 && !out)) c.closePath()
    c.stroke()

    if (tiny) return
    // Loose powder beside the line, and what trickles from the fingers right now.
    c.fillStyle = chalk
    const blow = gone * size * 0.5
    for (const [n, side, kind] of grains) {
      const i = Math.floor(n * (line.length - 1))
      if (i > drawn) continue
      const [x, y] = at(line[i][0], line[i][1])
      const off = (side - 0.5) * width * 2.6
      c.globalAlpha = (0.25 + kind * 0.5) * (1 - gone * gone)
      c.fillRect(x + off + blow * (0.4 + kind), y + (kind - 0.5) * width * 2.6 - blow * side * 0.5, 1.1, 1.1)
    }
    if (p > start && p < 1) for (let i = 0; i < 16; i++) {
      const fall = (t * 2.6 + i / 16) % 1
      const [n, side] = grains[(i * 7 + Math.floor(t * 2.6 + i / 16) * 13) % grains.length]
      c.globalAlpha = 0.9 * fall
      c.fillRect(tip[0] + (n - 0.5) * unit * 0.22, tip[1] - (1 - fall) * unit * 0.8 + side * 2, 1.4, 1.4)
    }
  }
}

/** One line of rice powder that finds its way round every dot and closes. The size of a word it is a plain line in the text colour. */
export function Kolam({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 9, ending: 1.5, leave: 0.8, still: { t: 1, p: 0.7 } })
  return (
    <div data-slot="kolam" {...box} className={cn("relative size-64", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
