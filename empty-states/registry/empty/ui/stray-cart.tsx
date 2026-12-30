"use client"

import { blob, knee, line, oval, poly, put } from "@/registry/empty/hooks/shapes"
import { clamp, mix, ring, smooth, Spring, tau, type Scene } from "@/registry/empty/hooks/use-scene"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

type C = CanvasRenderingContext2D
const [ink, cream, red, gold, grass, blade] = ["#1d1233", "#fff3dc", "#f4432a", "#ffc42e", "#12a862", "#0b8a4e"]

interface Pose {
  /** Where the hind legs are, and how high the ground is there. */
  x: number
  floor: number
  /** 0 with its head up, 1 with its nose in the grass. */
  graze: number
  /** The gate at the front, open from 0 to 1. */
  mouth: number
  /** How far up it is in a jump, and how much it kicks. */
  hop: number
  kick: number
  walk: number
  tag: number
  tail: number
  /** Grass that still sticks out of its mouth. */
  meal: number
  sway: number
}

/** A shopping cart that has been outside for so long that it eats grass. */
function cart(c: C, p: Pose, far = false) {
  const wire = far ? "#0b8a4e" : red
  const shade = far ? "#0b8a4e" : "#b8231a"
  const leg = far ? "#0b8a4e" : ink
  const y = p.floor - 30 + p.graze * 3 - p.hop
  const pitch = -p.graze * 0.4 + p.kick * 0.3
  const [cos, sin] = [Math.cos(pitch), Math.sin(pitch)]
  const at = (a: number, b: number) => [p.x + a * cos - b * sin, y + a * sin + b * cos] as const

  const limb = (a: number, side: number, front: boolean) => {
    const [hx, hy] = at(a, 2)
    const step = Math.sin(p.walk * tau + (front ? 0 : 2.2) + (side > 0 ? Math.PI : 0))
    const splay = front ? p.graze * 13 * side : side * 1.5
    const air = clamp(p.hop / 8)
    // In the grass it stands like a giraffe that drinks.
    const fx = hx + splay + (front ? -1 : 2) + step * 5 * (p.walk % 1 ? 1 : 0) + air * (front ? -9 : 11 + p.kick * 13)
    const fy = p.floor - 3.4 - p.hop * 1.05 - Math.max(0, step) * 4 * (p.walk % 1 ? 1 : 0) - (front ? 0 : p.kick * 13)
    const [kx, ky] = knee(hx, hy, fx, fy, front ? mix(28, Math.hypot(fx - hx, fy - hy) * 1.03, clamp(p.graze * 1.6)) : 28, front ? -1 : 1)
    line(c, side < 0 ? (far ? leg : "#4b3a78") : leg, 2.9, [hx, hy, kx, ky, fx, fy], false)
    oval(c, side < 0 ? (far ? leg : "#4b3a78") : leg, fx, fy, 4.1)
    if (!far) oval(c, cream, fx, fy, 1.5)
  }
  limb(-19, -1, true)
  limb(17, -1, false)

  // The chain with the coin is its tail.
  const [tx, ty] = at(37, -35)
  const swing = p.tail
  const chain = [tx, ty, tx + 5 + swing * 2, ty + 6, tx + 6 + swing * 7, ty + 13, tx + 5 + swing * 13, ty + 20 - Math.abs(swing) * 4]
  line(c, leg, 1.5, chain)
  if (!far) {
    oval(c, "#e79a12", chain[6] + 0.7, chain[7] + 2.7, 4)
    oval(c, gold, chain[6], chain[7] + 2, 4)
    oval(c, "#e79a12", chain[6], chain[7] + 2, 1.5)
  }

  put(c, p.x, y, pitch, 1, () => {
    const sway = p.sway
    // Corners of the basket: low at the back, low at the front, high at the front, high at the back.
    const [a, b, d, e] = [[24, 0], [-25, 0], [-34 + sway, -24], [30 + sway, -29]]
    c.fillStyle = far ? "transparent" : "rgb(255 243 220 / 0.5)"
    poly(c, c.fillStyle as string, [...a, ...b, ...d, ...e])
    // The far rim, seen through the wires.
    line(c, shade, 1.8, [d[0] + 5, d[1] - 4.5, e[0] - 1, e[1] - 3.5], false)
    line(c, shade, 1.8, [d[0], d[1], d[0] + 5, d[1] - 4.5], false)
    for (let i = 1; i < 9; i++) {
      const n = i / 9
      line(c, wire, 1.25, [mix(b[0], a[0], n), 0, mix(d[0], e[0], n), mix(d[1], e[1], n)], false)
    }
    for (const n of [0.26, 0.52, 0.77]) line(c, wire, 1.25, [mix(b[0], d[0], n), mix(b[1], d[1], n), mix(a[0], e[0], n), mix(a[1], e[1], n)], false)
    line(c, wire, 3, [...a, ...e, 37, -35], false)
    line(c, wire, 3, [...b, ...a], false)
    line(c, wire, 3, [...d, ...e], false)
    line(c, leg, 4.2, [33, -36.5, 41, -33.8], false)
    // The gate is its mouth. It hangs from the top.
    const open = p.mouth * 0.5
    put(c, d[0], d[1], open, 1, () => {
      const [mx, my] = [b[0] - d[0], b[1] - d[1]]
      if (p.meal > 0.03) for (let i = 0; i < 6; i++) line(c, i % 2 ? grass : blade, 1.9, [mx - 1, my - 3 + i * 0.6, mx - (5 + i) * p.meal, my - 5 + i * 2.4, mx - (9 + (i % 3) * 3) * p.meal, my - 4 + i * 3.6 * p.meal], true)
      line(c, wire, 3.4, [0, 0, mx, my], false)
      line(c, wire, 3.4, [mx, my, mx + 6, my + 0.6], false)
    })
    // Its ear tag still says what it cost.
    if (!far) put(c, d[0] + 6, d[1] - 1.5, p.tag, 1, () => {
      line(c, ink, 1, [0, 0, 0, 4], false)
      poly(c, gold, [0, 2.6, 4.6, 6.4, 4.6, 16, -4.6, 16, -4.6, 6.4])
      oval(c, ink, 0, 6.6, 1)
      line(c, ink, 1.1, [-2.2, 10.2, 2.2, 10.2], false)
      line(c, ink, 1.1, [-2.2, 12.9, 0.8, 12.9], false)
    })
  })
  limb(-21, 1, true)
  limb(20, 1, false)
  return at
}

/** The bird that rides along, as birds do on cattle. */
function rider(c: C, x: number, y: number, t: number, fly: number, turn: number) {
  const flap = Math.sin(t * 34) * fly
  put(c, x, y, 0, 1, () => {
    if (fly < 0.5) for (const f of [-1.2, 1.4]) line(c, ink, 0.9, [f, -3, f, 0.6], false)
    c.scale(turn, 1)
    blob(c, cream, [-7, -4, -2, -10.5, 5, -9, 6, -4, 1, -2.4, -9, -3.4])
    oval(c, cream, 4.6, -11, 3.6)
    poly(c, "#ff8f1f", [7.4, -12.6, 13, -10.6, 7.4, -9.6])
    oval(c, ink, 5.6, -11.6, 0.85)
    if (fly > 0.02) blob(c, "#ffffff", [-3, -7, -7, -9 - flap * 11, 1, -8 - flap * 12, 3, -6])
    else blob(c, "#e9d3b0", [-6, -5, -1, -8.6, 3, -6, -2, -4])
  })
}

function scene(): Scene {
  const [graze, tag, tail, sway] = [new Spring(1, 38, 9.5), new Spring(0, 90, 3.6), new Spring(0, 60, 5), new Spring(0, 160, 7)]
  let [clock, x, goal, meal, steps, alert, last] = [0, 12, 12, 0, 0, 0, 1]
  let was = 0
  const birdAt = { x: 0, y: -60 }

  const hill = (c: C, color: string, y: number, high: number, from: number, wide: number, w: number) => {
    c.beginPath()
    c.moveTo(-w, 60)
    for (let i = -w; i <= w + 8; i += 8) c.lineTo(i, y - Math.cos(((i - from) / wide) * tau) * high)
    c.lineTo(w, 60)
    c.fillStyle = color
    c.fill()
  }

  return (m) => {
    const { c, t, dt, w, h } = m
    const fright = m.tap
    if (fright < was) [goal, clock] = [goal > 11 ? 3 : 15, 5.6]
    was = fright
    clock += dt
    alert = mix(alert, m.near > 0.4 ? 1 : 0, 1 - Math.exp(-dt * 5))
    // Eats, lifts its head and chews, walks on a little, and eats again.
    const beat = clock % 9
    if (beat < dt && m.near < 0.4) goal = goal > 11 ? 4 : 14
    const eating = beat < 5 && alert < 0.5 && fright > 2.6
    const down = m.calm ? 1 : graze.to(eating ? 1 : 0, dt)
    const chewing = !eating && meal > 0
    if (eating && down > 0.9) meal = Math.min(1, meal + dt * 0.5)
    // Caught in the act, it stops chewing for a moment.
    const frozen = alert > 0.4 && t % 6 < 2.4
    if (chewing && !frozen) meal = Math.max(0, meal - dt * 0.24)
    const jaw = m.calm ? 0.5 : eating ? (down > 0.8 ? 0.5 + Math.sin(t * 7) * 0.5 : 0.2) : chewing && !frozen ? 0.18 + Math.sin(t * 11) * 0.18 : 0.04

    const before = x
    if (down < 0.3 || fright < 1.2) x += clamp(goal - x, -1, 1) * dt * (fright < 1.2 ? 26 : 7)
    const moving = Math.abs(x - before) > 0.02
    steps = moving ? steps + dt * (fright < 1.2 ? 3 : 1) + 0.0001 : Math.round(steps)
    // Three jumps, and the back goes higher than the front.
    const j = fright / 0.42
    const hop = fright < 1.26 && !m.calm ? Math.abs(Math.sin(j * Math.PI)) * (17 - Math.floor(j) * 4.5) : 0
    const kick = fright < 1.26 && !m.calm ? Math.sin(clamp(j % 1) * Math.PI) * (j < 1 ? 0.5 : 1) : 0
    if (last > 0 && hop <= 0.5 && fright < 1.3) sway.speed += 40
    last = hop
    const nudge = Math.sin(t * 6.8) * jaw * 0.06
    tag.to(-(down - 0.2) * -0.42 + kick * 0.8 + nudge * 3, dt)
    tail.to(Math.sin(t * 2.1) > 0.55 ? Math.sin(t * 9) * 0.95 : 0.1, dt)
    sway.to(chewing && !frozen ? Math.sin(t * 11) * 0.7 : 0, dt)

    c.fillStyle = "#ffe26b"
    c.fillRect(-w, -h, w * 2, h * 2)
    oval(c, "#fff3dc", 40, -29, 12)
    hill(c, "#bfe35a", -2, 7, -28, 190, w)
    // The rest of the herd.
    for (const [bx, by, s, o] of [[-46, -5, 0.2, 0], [-30, -5.5, 0.17, 3], [58, 3.5, 0.22, 5]]) {
      const g = m.calm ? 1 : smooth(-0.3, 0.3, Math.sin(t * 0.5 + o))
      put(c, bx, by, 0, s, () => cart(c, { x: 0, floor: 0, graze: g, mouth: 0.2, hop: 0, kick: 0, walk: 0, tag: 0, tail: Math.sin(t * 3 + o) * 0.5, meal: 0, sway: 0 }, true))
    }
    hill(c, "#5fcf5d", 14, 4, 60, 230, w)
    c.fillStyle = grass
    c.fillRect(-w, 24, w * 2, h)

    const tuft = (gx: number, gy: number, s: number, color: string, eaten = 0) => {
      for (let i = -2; i <= 2; i++) {
        const lean = i * 2.1 + Math.sin(t * 1.6 + gx * 0.1 + i) * 0.9
        const high = (10 - Math.abs(i) * 2) * s * (1 - eaten)
        line(c, color, 2, [gx + i * 1.3, gy, gx + i * 1.3 + lean * 0.3, gy - high * 0.6, gx + i * 1.3 + lean, gy - high], true)
      }
    }
    for (let i = Math.ceil(-w / 26); i <= w / 26; i++) tuft(i * 26 + 6, 27, 0.75, "#2fbd62")

    oval(c, blade, x - 3, 39.5, 34, 3.2)
    const at = cart(c, { x, floor: 39 + (down * 0.2), graze: down, mouth: jaw, hop, kick, walk: moving ? (steps % 1) || 0.01 : 0, tag: m.calm ? 0.35 : tag.now, tail: m.calm ? 0.3 : tail.now, meal: m.calm ? 0.9 : Math.max(meal, 0), sway: sway.now })
    // Grass in front of its feet.
    const mouthAt = x - 40
    for (const [gx, s] of [[-58, 1], [-49, 1.3], [-39, 1.35], [-29, 1.15], [-18, 0.9], [34, 0.8], [54, 1.2], [63, 1]]) tuft(gx, 43.5, s, blade, Math.abs(gx - mouthAt) < 8 ? meal * 0.55 : 0)
    for (let gx = 84; gx < w + 10; gx += 15 + ((gx * 7) % 11)) for (const s of [-1, 1]) tuft(gx * s, 43.5 + (gx % 3), 0.8 + ((gx * 13) % 5) / 9, blade)

    // The bird leaves when things get wild, goes round once, and comes back.
    const [px, py] = at(22, -30)
    const gone = m.calm ? 0 : fright < 0.12 ? 0 : fright < 3.4 ? 1 : 0
    const round = clamp((fright - 0.12) / 3.28)
    const goalX = gone ? px + Math.sin(round * tau) * 34 : px
    const goalY = gone ? py - Math.sin(round * Math.PI) * 17 : py
    if (m.calm || t < 0.1) Object.assign(birdAt, { x: goalX, y: goalY })
    const pull = 1 - Math.exp(-dt * (gone ? 9 : 24))
    const vx = goalX - birdAt.x
    birdAt.x += vx * pull
    birdAt.y += (goalY - birdAt.y) * pull
    const look = Math.sin(t * 0.7) > -0.2 ? -1 : 1
    rider(c, birdAt.x, birdAt.y + ring(fright - 3.4, 12, 6) * 2, t, gone, gone ? (vx > 0 ? 1 : -1) : m.near > 0.4 ? (m.at.x > birdAt.x ? 1 : -1) : look)
    if (gone && fright < 1.4) for (let i = 0; i < 3; i++) put(c, px + 8 + i * 5 + Math.sin(fright * 5 + i) * 4, py - 6 + fright * 24 + i * 3, fright * 3 + i, 1, () => oval(c, cream, 0, 0, 3 * (1 - fright / 1.4), 1.1))
  }
}

/** An empty cart: it has gone wild, and lives on grass now. */
export function StrayCart(props: EmptyStateProps) {
  return <EmptyState make={scene} alt="An empty shopping cart that eats grass in a field" colors={{ top: "#ffe26b", ground: grass, words: ink }} {...props} />
}
