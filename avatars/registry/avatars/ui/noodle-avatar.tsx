"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { chooser, clamp, mix, smooth, spring, tau, useAvatar, type AvatarProps, type Scene } from "@/registry/avatars/hooks/use-avatar"

/** The ground, the noodle, its pattern, a third colour for what it wears, and the dark in its eyes. */
const coats = [
  ["#ffd12e", "#ff4f2e", "#ffb4d2", "#1f49ff"],
  ["#1f49ff", "#ffcf33", "#ff6a3d", "#ff9ed0"],
  ["#ff8cc4", "#1c8a5c", "#c9f24b", "#ff4f2e"],
  ["#0f6b4d", "#ff9ed0", "#ff4f2e", "#ffcf33"],
  ["#ff6236", "#fff0d8", "#1f49ff", "#ffcf33"],
  ["#c9f24b", "#7a4dff", "#ff8cc4", "#ff4f2e"],
  ["#9fd8ff", "#ff4f2e", "#ffcf33", "#12825a"],
  ["#5b2bd9", "#c9f24b", "#12825a", "#ff8cc4"],
  ["#fff0d8", "#1f49ff", "#9fd8ff", "#ff4f2e"],
  ["#241a3a", "#ff7a3d", "#ffd12e", "#ff8cc4"],
]
const DARK = "#1b1426"
const WHITE = "#fffdf7"
/** The knots it ties. Each is a wheel turning on a wheel: how big and how fast the first is, then the second. */
const knots = [[11, 1, 21.5, 4], [11.5, 1, 21, 3], [13, 1, 19.5, 2], [11, 1, 21.5, -3], [11, 1, 21.5, -2], [10.5, 1, 22, 5]]
const patterns = ["rings", "dots", "split", "spikes", "wide", "chevrons"] as const
const wears = ["feelers", "horns", "sprout", "ears", "crest", "bow", "cap", "curl"] as const

function scene(name: string): Scene {
  const { next, from } = chooser(name, "noodle")
  const [ground, skin, mark, extra] = from(coats)
  const [r1, v1, r2, v2] = from(knots)
  const pattern = from(patterns)
  const wear = from(wears)
  const eyes = from([1, 2, 2, 2, 3] as const)
  const mouth = Math.floor(next() * 4)
  const shift = next() * tau
  const way = next() < 0.5 ? -1 : 1
  const girth = 14 + next() * 3
  /** Parts of 100 in a second, the same in every bend. */
  const pace = 34 + next() * 10
  let s = next() * tau
  let bite = 0

  const place = (at: number, near: number): [number, number] => {
    // The whole knot turns slowly, so it never takes quite the same way twice.
    const size = mix(1, 0.88, near)
    const [a, b] = [at * v1 + at * 0.07 + shift, at * v2 + at * 0.07 + shift]
    return [50 + way * (Math.cos(a) * r1 + Math.cos(b) * r2) * size, 51 + (Math.sin(a) * r1 + Math.sin(b) * r2) * size]
  }
  /** How far it gets for each bit of the way. */
  const speed = (at: number) => {
    const [a, b] = [place(at, 0), place(at + 0.01, 0)]
    return Math.max(6, Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.01)
  }

  return ({ c, t, dt, age, tap, look, near, px, calm }) => {
    const small = px < 0.7
    if (!calm) s += ((dt * pace) / speed(s)) * (1 + near * 0.9 + (tap < 1 ? 2.2 * (1 - tap) : 0))
    const thick = girth * (small ? 1.3 : 1)
    const gap = small ? 3.6 : 2.5
    const count = Math.round(((small ? 190 : 232) * smooth(0, 1.4, age)) / gap)

    // The body goes exactly where the head has been. Walk back along its way in even steps.
    const x: number[] = []
    const y: number[] = []
    let at = s
    let [px0, py0] = place(at, near)
    let left = 0
    x.push(px0)
    y.push(py0)
    for (let i = 0; i < 1600 && x.length <= count; i++) {
      at -= 0.011
      const [px1, py1] = place(at, near)
      const far = Math.hypot(px1 - px0, py1 - py0)
      left += far
      if (left >= gap) {
        left -= gap
        const back = far ? left / far : 0
        x.push(px1 + (px0 - px1) * back)
        y.push(py1 + (py0 - py1) * back)
      }
      ;[px0, py0] = [px1, py1]
    }
    const n = x.length
    // Every few seconds it swallows something, and the lump travels down.
    const gulp = tap < 2 ? tap * 95 : ((t % 5.5) - 0.6) * 62
    const half = (i: number) => {
      const body = thick / 2 * (1 - 0.62 * smooth(0.45, 1, i / Math.max(1, count)))
      const lump = gulp > 0 ? Math.exp(-(((i * gap - gulp) / 9) ** 2)) * 0.34 : 0
      return body * (1 + lump + Math.sin(i * gap * 0.12 - t * 5) * 0.025)
    }
    const nx: number[] = []
    const ny: number[] = []
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)]
      const far = Math.hypot(x[b] - x[a], y[b] - y[a]) || 1
      nx.push(-(y[b] - y[a]) / far)
      ny.push((x[b] - x[a]) / far)
    }
    /** How sharp the bend is, and to which side. */
    const bend = x.map((_, i) => {
      const [a, b] = [Math.max(0, i - 2), Math.min(n - 1, i + 2)]
      return b > a ? (nx[a] * ny[b] - ny[a] * nx[b]) / ((b - a) * gap) : 0
    })
    /** On the inside of a bend a wide tube would fold over itself, so it stops at the middle of the bend. */
    const reach = (i: number, h: number) => (h * bend[i] > 0.92 ? 0.92 / bend[i] : h)
    /** A stretch of the tube, from one side to the other: -1 to 1 is all of it. */
    const tube = (i0: number, i1: number, from: number, to: number, more = 0) => {
      c.beginPath()
      for (let i = i0; i <= i1; i++) {
        const h = reach(i, half(i) * to + more)
        c.lineTo(x[i] + nx[i] * h, y[i] + ny[i] * h)
      }
      for (let i = i1; i >= i0; i--) {
        const h = reach(i, half(i) * from - more)
        c.lineTo(x[i] + nx[i] * h, y[i] + ny[i] * h)
      }
      c.closePath()
      c.fill()
    }

    // What lies lower is drawn first. Its height swings as it goes, so it dives under itself and comes up again.
    const run = pattern === "dots" ? 5 : 3
    const parts = Array.from({ length: Math.ceil((n - 1) / run) }, (_, k) => k)
    const high = (k: number) => Math.cos((k * run * gap) / 21) * (1 + k * 0.012) - (k * run * gap) / 150
    parts.sort((a, b) => high(a) - high(b))
    const tail = n - 1
    if (n > 3) {
      c.fillStyle = skin
      c.beginPath()
      c.arc(x[tail], y[tail], half(tail), 0, tau)
      c.fill()
    }
    for (const k of parts) {
      const i0 = Math.max(0, k * run - 1)
      const i1 = Math.min(tail, (k + 1) * run + 1)
      if (i1 - i0 < 1) continue
      // A rim in the colour of the ground, so that it reads as over and under.
      c.fillStyle = ground
      tube(Math.max(0, k * run), Math.min(tail, (k + 1) * run), -1, 1, small ? 3 : 2.4)
      if (pattern === "spikes") {
        c.fillStyle = mark
        const i = k * run + 1
        if (i < tail) {
          const h = half(i)
          c.beginPath()
          c.moveTo(x[i - 1] + nx[i - 1] * h * 0.8, y[i - 1] + ny[i - 1] * h * 0.8)
          c.lineTo(x[i] + nx[i] * h * 1.75, y[i] + ny[i] * h * 1.75)
          const q = Math.min(tail, i + 1)
          c.lineTo(x[q] + nx[q] * h * 0.8, y[q] + ny[q] * h * 0.8)
          c.fill()
        }
      }
      c.fillStyle = (pattern === "rings" && k % 2) || (pattern === "wide" && k % 8 > 3) ? mark : skin
      tube(i0, i1, pattern === "split" ? -0.1 : -1, 1)
      c.fillStyle = mark
      if (pattern === "split") tube(i0, i1, -1, 0)
      if (pattern === "dots" && k * run + 2 < tail) {
        const i = k * run + 2
        c.beginPath()
        c.arc((x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2, Math.min(half(i) * 0.6, gap * 1.45), 0, tau)
        c.fill()
      }
      if (pattern === "chevrons" && k * run + 3 <= tail) {
        const i = k * run + 2
        const [h, a, b] = [half(i), i - 1, i + 1]
        c.beginPath()
        c.moveTo(x[a] + nx[a] * h, y[a] + ny[a] * h)
        c.lineTo(x[b], y[b])
        c.lineTo(x[a] - nx[a] * h, y[a] - ny[a] * h)
        c.lineTo(x[a - 1] - nx[a - 1] * h, y[a - 1] - ny[a - 1] * h)
        c.lineTo(x[i], y[i])
        c.lineTo(x[a - 1] + nx[a - 1] * h, y[a - 1] + ny[a - 1] * h)
        c.fill()
      }
      // Wet light along one side.
      if (!small && k % 5 !== 0) {
        c.fillStyle = "rgb(255 255 255 / 0.32)"
        const sign = nx[i0] * -0.6 + ny[i0] * -0.8 > 0 ? 1 : -1
        tube(i0, i1, sign > 0 ? 0.46 : -0.68, sign > 0 ? 0.68 : -0.46)
      }
    }

    // The head, always on top and always the right way up.
    const [hx, hy] = place(s, near)
    const [ax, ay] = place(s + 0.05, near)
    const ahead = Math.hypot(ax - hx, ay - hy) || 1
    const [vx, vy] = [(ax - hx) / ahead, (ay - hy) / ahead]
    const r = thick * 0.92 * (1 + near * 0.18) * smooth(0, 0.4, age)
    bite += ((near > 0.4 || tap < 0.7 ? 1 : 0) - bite) * Math.min(1, dt * 12)
    c.save()
    c.translate(hx, hy)
    c.rotate(vx * 0.28 + Math.sin(t * 2.1) * 0.05)
    const squash = spring(clamp(tap / 0.7))
    c.scale((1 + Math.abs(vx) * 0.05) * mix(1.25, 1, squash), (1 + Math.abs(vy) * 0.05) * mix(0.75, 1, squash))
    const u = r / 15
    c.scale(u, u)
    const round = (color: string, px: number, py: number, rx: number, ry = rx, turn = 0) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(px, py, rx, ry, turn, 0, tau)
      c.fill()
    }
    const lag = -vx * 3 + Math.sin(t * 3.4) * 0.8
    c.lineCap = c.lineJoin = "round"
    if (wear === "feelers") for (const k of [-1, 1]) {
      c.strokeStyle = skin
      c.lineWidth = 2.8
      c.beginPath()
      c.moveTo(k * 5, -10)
      c.quadraticCurveTo(k * 6, -19, k * 9 + lag, -23)
      c.stroke()
      round(extra, k * 9 + lag, -23.6, 3.6)
    }
    if (wear === "horns") for (const k of [-1, 1]) {
      c.fillStyle = extra
      c.beginPath()
      c.moveTo(k * 3.4, -11)
      c.quadraticCurveTo(k * 7, -17, k * 13, -21)
      c.quadraticCurveTo(k * 15, -13, k * 11.4, -6)
      c.fill()
    }
    if (wear === "sprout") {
      c.strokeStyle = extra
      c.lineWidth = 2.8
      c.beginPath()
      c.moveTo(0, -12)
      c.quadraticCurveTo(0, -18, lag * 0.6, -21)
      c.stroke()
      round(extra, lag * 0.6 - 5.4, -23, 6, 3.4, 0.5)
      round(extra, lag * 0.6 + 5.4, -23.4, 6, 3.4, -0.5)
    }
    if (wear === "ears") for (const k of [-1, 1]) {
      round(skin, k * 8 + lag * 0.3, -16, 4.6, 9.6, k * 0.28 - lag * 0.03)
      round(mark, k * 8 + lag * 0.3, -16, 2.3, 6.4, k * 0.28 - lag * 0.03)
    }
    if (wear === "crest") for (let i = 0; i < 4; i++) round(extra, -8 + i * 5.4 + lag * 0.4, -13.6 - Math.sin((i / 3) * Math.PI) * 4, 4.2, 6.6, -0.5 + i * 0.33)
    if (wear === "curl") {
      c.strokeStyle = extra
      c.lineWidth = 3.4
      c.beginPath()
      c.moveTo(0, -12)
      c.bezierCurveTo(-2, -24, 12 + lag, -25, 9 + lag, -18)
      c.bezierCurveTo(7 + lag, -14, 2 + lag, -17, 5 + lag, -20)
      c.stroke()
    }
    round(ground, 0, 0, 17.4, 16.6)
    round(skin, 0, 0, 15.4, 14.6)
    if (wear === "cap") {
      c.fillStyle = extra
      c.beginPath()
      c.ellipse(0, -5.6, 13.6, 11, 0, Math.PI, tau)
      c.fill()
      c.beginPath()
      c.roundRect(-3 + look.x * 3, -8, 20, 4.4, 2.2)
      c.fill()
      round(WHITE, 0, -16.6, 2.2)
    }
    if (!small) round("rgb(255 255 255 / 0.36)", -8.4, wear === "cap" ? -12 : -8.6, 3.4, 1.9, -0.7)
    const open = calm ? 1 : 1 - Math.max(0, 1 - Math.abs(((t + shift) % 3.9) - 3.7) / 0.1) * 0.92
    const spots = eyes === 1 ? [[0, -1.6, 7.4]] : eyes === 2 ? [[-6, -1.6, 5.4], [6, -1.6, 5.4]] : [[-8.2, -0.6, 4], [0, -3.4, 4.6], [8.2, -0.6, 4]]
    for (const [ex, ey, er] of spots) {
      const [ox, oy] = [ex + look.x * 1.8, ey + look.y * 1.4]
      round(WHITE, ox, oy, er, er * open)
      if (open > 0.4) {
        round(DARK, ox + look.x * er * 0.42, oy + look.y * er * 0.42, er * 0.56, er * 0.56 * open)
        round(WHITE, ox + look.x * er * 0.42 - er * 0.2, oy + look.y * er * 0.42 - er * 0.22, er * 0.17)
      }
    }
    const [mx, my] = [look.x * 2, 7.4 + look.y * 1.4]
    if (bite > 0.08 || mouth === 0) {
      const wide = mouth === 0 ? Math.max(0.55, bite) : bite
      c.save()
      c.beginPath()
      c.ellipse(mx, my - 1, 5.6, 6.4 * wide, 0, 0, Math.PI)
      c.clip()
      c.fillStyle = DARK
      c.fillRect(-20, 0, 40, 20)
      round("#ff5f7a", mx, my + 5 * wide, 4, 3)
      c.restore()
    } else {
      c.strokeStyle = DARK
      c.lineWidth = 2
      c.beginPath()
      if (mouth === 1) c.moveTo(mx - 4, my), c.quadraticCurveTo(mx, my + 4, mx + 4, my)
      if (mouth === 2) c.moveTo(mx - 4.4, my), c.quadraticCurveTo(mx - 2.2, my + 3.4, mx, my), c.quadraticCurveTo(mx + 2.2, my + 3.4, mx + 4.4, my)
      if (mouth === 3) c.moveTo(mx - 3, my + 1.4), c.lineTo(mx + 4, my)
      c.stroke()
      if (mouth === 3) {
        c.fillStyle = WHITE
        c.fillRect(mx - 0.6, my + 0.8, 2.6, 2.8)
      }
    }
    if (wear === "bow") {
      c.save()
      c.translate(8, -12.6)
      c.rotate(0.35 + lag * 0.05)
      for (const k of [-1, 1]) {
        c.fillStyle = extra
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(k * 9, -5.6)
        c.quadraticCurveTo(k * 11, 0, k * 9, 5.6)
        c.fill()
      }
      round(WHITE, 0, 0, 2.5)
      c.restore()
    }
    c.restore()
  }
}

export type NoodleAvatarProps = AvatarProps

/** A creature with a body like a noodle. It slithers through its own knot, over and under itself, and never runs into its tail. */
export function NoodleAvatar({ name, label = name, motion = "always", contained = false, className, style, ...props }: NoodleAvatarProps) {
  const { box, canvas } = useAvatar({ id: name, make: () => scene(name), label, motion, contained })
  const ground = React.useMemo(() => chooser(name, "noodle").from(coats)[0], [name])
  return (
    <span data-slot="noodle-avatar" {...box} style={{ backgroundColor: ground, ...style }} className={cn("relative inline-block size-12 shrink-0 rounded-full align-middle", className)} {...props}>
      <canvas {...canvas} />
    </span>
  )
}
