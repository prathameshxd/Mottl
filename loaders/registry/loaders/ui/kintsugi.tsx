"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

type Point = [number, number]
const BOX: Point[] = [[-0.62, -0.42], [0.62, -0.42], [0.62, 0.46], [-0.62, 0.46]]
const DETAIL = 420

/** A crack is never straight. Both sides of it get the same bends, because they come from its two ends. */
function crack(a: Point, b: Point) {
  const swap = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])
  const [from, to] = swap ? [b, a] : [a, b]
  const next = random(Math.round((from[0] * 7 + from[1] * 13 + to[0] * 29 + to[1] * 31) * 1000))
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const parts = Math.max(2, Math.round(long / 0.045))
  const line: Point[] = Array.from({ length: parts + 1 }, (_, i) => {
    const off = i && i < parts ? (next() - 0.5) * 0.034 : 0
    return [mix(from[0], to[0], i / parts) - ((to[1] - from[1]) / long) * off, mix(from[1], to[1], i / parts) + ((to[0] - from[0]) / long) * off]
  })
  return swap ? line.reverse() : line
}

/** Breaks the box into pieces: each takes the ground that is nearest to its own middle. */
function shatter() {
  const middles: Point[] = [[0.02, 0.3], [-0.24, 0.16], [0.27, 0.13], [0.03, 0.07], [-0.47, -0.1], [0.49, -0.13], [-0.19, -0.1], [0.2, -0.14], [-0.33, -0.33], [0.03, -0.3], [0.37, -0.34]]
  const seams: { line: Point[]; a: number; b: number }[] = []
  const pieces = middles.map((m, i) => {
    let shape: { at: Point; side: number }[] = BOX.map((at) => ({ at, side: -1 }))
    middles.forEach((o, j) => {
      if (j === i) return
      const far = ([x, y]: Point) => (x - (m[0] + o[0]) / 2) * (o[0] - m[0]) + (y - (m[1] + o[1]) / 2) * (o[1] - m[1])
      const cut: typeof shape = []
      shape.forEach((corner, k) => {
        const after = shape[(k + 1) % shape.length]
        const [f, g] = [far(corner.at), far(after.at)]
        if (f <= 0) cut.push(corner)
        if (f <= 0 !== g <= 0) {
          const n = f / (f - g)
          cut.push({ at: [mix(corner.at[0], after.at[0], n), mix(corner.at[1], after.at[1], n)], side: f <= 0 ? j : corner.side })
        }
      })
      shape = cut
    })
    const path = new Path2D()
    shape.forEach(({ at, side }, k) => {
      const line = crack(at, shape[(k + 1) % shape.length].at)
      line.forEach(([x, y], n) => (k || n ? path.lineTo(x, y) : path.moveTo(x, y)))
      if (side > i) seams.push({ line, a: i, b: side })
    })
    path.closePath()
    return { path, x: m[0], y: m[1] }
  })
  return { pieces, seams }
}

/** The outline of the bowl. */
const outline = () => {
  const path = new Path2D()
  path.moveTo(-0.5, -0.2)
  path.bezierCurveTo(-0.49, 0.1, -0.3, 0.27, -0.15, 0.3)
  path.lineTo(-0.17, 0.37)
  path.bezierCurveTo(-0.08, 0.4, 0.08, 0.4, 0.17, 0.37)
  path.lineTo(0.15, 0.3)
  path.bezierCurveTo(0.3, 0.27, 0.49, 0.1, 0.5, -0.2)
  path.bezierCurveTo(0.5, -0.35, -0.5, -0.35, -0.5, -0.2)
  path.closePath()
  return path
}

function scene(): Scene {
  const { pieces, seams } = shatter()
  const edge = outline()
  // The whole bowl, painted once. Every piece shows its own part of it.
  const bowl = document.createElement("canvas")
  bowl.width = bowl.height = DETAIL
  const pen = bowl.getContext("2d")!
  pen.scale(DETAIL / 1.24, DETAIL / 1.24)
  pen.translate(0.62, 0.62)
  pen.clip(edge)
  pen.fillStyle = "#2740b8"
  pen.fillRect(-1, -1, 2, 2)
  pen.fillStyle = "#1b2e8f"
  pen.beginPath()
  pen.ellipse(0.24, -0.02, 0.42, 0.62, 0.35, 0, tau)
  pen.fill()
  pen.fillStyle = "#2740b8"
  pen.beginPath()
  pen.ellipse(-0.06, -0.12, 0.45, 0.5, 0.2, 0, tau)
  pen.fill()
  // Waves in white, painted by hand.
  pen.strokeStyle = "#eef2ff"
  for (let row = 0; row < 3; row++) for (let i = -6; i <= 6; i++) {
    const turn = (i + (row % 2) / 2) * 0.235
    if (Math.abs(turn) > 1.5) continue
    const wide = 0.485 - row * 0.03
    const [x, y] = [Math.sin(turn) * wide, 0.02 + row * 0.062 + Math.cos(turn) * 0.095]
    for (const r of [0.062, 0.04, 0.018]) {
      pen.lineWidth = 0.0085
      pen.beginPath()
      pen.ellipse(x, y, r * Math.max(0.16, Math.cos(turn)), r, 0, Math.PI, tau)
      pen.stroke()
    }
  }
  pen.fillStyle = "#14206b"
  pen.beginPath()
  pen.ellipse(0, -0.2, 0.47, 0.088, 0, 0, tau)
  pen.fill()
  pen.fillStyle = "#1c2f96"
  pen.beginPath()
  pen.ellipse(0, -0.165, 0.4, 0.05, 0, 0, tau)
  pen.fill()
  pen.strokeStyle = "#eef2ff"
  pen.lineWidth = 0.014
  pen.beginPath()
  pen.ellipse(0, -0.2, 0.488, 0.102, 0, 0, tau)
  pen.stroke()
  pen.strokeStyle = "rgb(255 255 255 / 0.55)"
  pen.lineWidth = 0.022
  pen.lineCap = "round"
  pen.beginPath()
  pen.moveTo(-0.435, -0.03)
  pen.quadraticCurveTo(-0.4, 0.1, -0.31, 0.18)
  pen.stroke()

  const last = pieces.length
  /** From 0 to 1: how far a piece is on its way home. */
  const home = (i: number, p: number) => smooth(0, 1, clamp((p * 1.12 - (i / last) * 0.84) / 0.16))

  return ({ c, w, h, t, p, end, out }) => {
    const size = Math.min(w / 1.45, h / 1.24)
    const apart = smooth(0, 1, out)
    const land = end ? Math.sin(clamp(end / 0.5) * Math.PI) * 0.03 : 0
    c.translate(w / 2, h / 2 + size * 0.02)
    c.scale(size, size)
    c.fillStyle = "rgb(120 20 50 / 0.2)"
    c.beginPath()
    c.ellipse(0, 0.4, 0.3 * (0.6 + 0.4 * Math.min(1, p * 1.3)) * (1 - apart * 0.5), 0.032, 0, 0, tau)
    c.fill()
    c.translate(0, -land)
    pieces.forEach((piece, i) => {
      const n = home(i, p) * (1 - apart)
      const loose = 1 - n
      const [fx, fy] = [piece.x * 0.33 + Math.sin(i * 5.1) * 0.05, piece.y * 0.34 - 0.03 + Math.sin(i * 2.7) * 0.05]
      const float = Math.sin(t * 1.1 + i * 1.9) * 0.012
      c.save()
      c.translate(piece.x + fx * loose, piece.y + (fy + float) * loose)
      c.rotate(loose * (Math.sin(i * 3.7) * 0.42 + Math.sin(t * 0.7 + i) * 0.04))
      const small = 1 - loose * 0.14
      c.scale(small, small)
      c.translate(-piece.x, -piece.y)
      c.clip(piece.path)
      c.drawImage(bowl, -0.62, -0.62, 1.24, 1.24)
      // The broken side of the clay shows while a piece is loose.
      if (loose > 0.01) {
        c.clip(edge)
        c.globalAlpha = loose
        c.strokeStyle = "#f3d9c4"
        c.lineWidth = 0.02
        c.stroke(piece.path)
      }
      c.restore()
    })
    // Gold runs into a crack as soon as both of its sides are there.
    c.save()
    c.clip(edge)
    c.lineCap = c.lineJoin = "round"
    const glint = mix(-0.9, 1.1, smooth(0.25, 1.25, end))
    const gold = c.createLinearGradient(-0.5, -0.4, 0.5, 0.4)
    for (let i = 0; i <= 6; i++) gold.addColorStop(i / 6, ["#ffe48a", "#f0ac1f", "#ffd65c", "#e39a12", "#fff0ae", "#f0ac1f", "#ffd65c"][i])
    const tips: Point[] = []
    for (const { line, a, b } of seams) {
      const both = Math.min(home(a, p), home(b, p))
      const start = (Math.max(a, b) / last) * 0.84 + 0.15
      const n = end ? 1 : both < 1 ? 0 : clamp((p * 1.12 - start) / 0.13)
      if (!n || apart > 0.3) continue
      const upTo = n * (line.length - 1)
      c.beginPath()
      for (let i = 0; i <= Math.floor(upTo); i++) c.lineTo(line[i][0], line[i][1])
      const i = Math.floor(upTo)
      const tip: Point = i < line.length - 1 ? [mix(line[i][0], line[i + 1][0], upTo - i), mix(line[i][1], line[i + 1][1], upTo - i)] : line[i]
      c.lineTo(tip[0], tip[1])
      c.globalAlpha = 1 - apart * 3
      c.strokeStyle = "#a8650a"
      c.lineWidth = 0.021
      c.stroke()
      c.strokeStyle = gold
      c.lineWidth = 0.0145
      c.stroke()
      if (n < 1) tips.push(tip)
    }
    c.globalAlpha = 1
    for (const [x, y] of tips) {
      c.fillStyle = "#fff6cf"
      c.beginPath()
      c.arc(x, y, 0.017, 0, tau)
      c.fill()
    }
    if (end) {
      // Light runs over the glaze.
      c.globalAlpha = 0.5
      c.fillStyle = "#ffffff"
      c.beginPath()
      for (const [x, y] of [[glint, -0.5], [glint + 0.13, -0.5], [glint - 0.2, 0.5], [glint - 0.33, 0.5]]) c.lineTo(x, y)
      c.fill()
    }
    c.restore()
    if (end) {
      const s = spring(clamp((end - 0.7) / 0.5)) * smooth(1.35, 1, end) * 0.075
      c.fillStyle = "#ffffff"
      c.translate(0.36, -0.24)
      c.beginPath()
      c.moveTo(0, -s * 1.4)
      for (const [x, y] of [[s, 0], [0, s * 1.4], [-s, 0], [0, -s * 1.4]]) c.quadraticCurveTo(0, 0, x, y)
      c.fill()
    }
  }
}

/** A broken bowl comes back together, and gold fills the cracks. Made for repairing, restoring and trying again. */
export function Kintsugi({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 9, ending: 1.4, leave: 0.6, still: { t: 1, p: 0.62 } })
  return (
    <div data-slot="kintsugi" {...box} className={cn("relative size-72 rounded-3xl bg-[#ffb3c4]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
