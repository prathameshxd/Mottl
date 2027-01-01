"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface GeodeProps extends Omit<React.ComponentProps<"div">, "color"> {
  /** What is inside, such as a reward. Keep it short, since it stands between the crystals. */
  children: React.ReactNode
  /** The colour of the crystals, as hex. */
  color?: string
  /** Already opened, so it starts without its front. */
  opened?: boolean
  onOpen?: () => void
  /** What the rock is called for a keyboard or a screen reader. */
  label?: string
}

const W = 400
const H = 440
/** Dots to a unit in the stone and the crystals. */
const S = 1.5
const PW = W * S
const PH = H * S
const MID = { x: 200, y: 208 }
const ROCK = 172
const PIECES = 15
const FLOOR = 396

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const bump = (t: number, at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2))
const surface = (w: number, h: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  return canvas.getContext("2d")!
}
type Colour = [number, number, number]
const rgb = (hex: string): Colour => {
  const n = parseInt(hex.replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3"), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

/** The same numbers every time, so every geode is cut from one good stone. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const grid = new Float32Array(65536)
for (let i = 0, next = dice(7331); i < grid.length; i++) grid[i] = next()
function noise(x: number, y: number) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  let [u, v] = [x - ix, y - iy]
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const [x0, x1, r0, r1] = [ix & 255, (ix + 1) & 255, (iy & 255) << 8, ((iy + 1) & 255) << 8]
  return (grid[r0 + x0] * (1 - u) + grid[r0 + x1] * u) * (1 - v) + (grid[r1 + x0] * (1 - u) + grid[r1 + x1] * u) * v
}
const cloud = (x: number, y: number) => noise(x, y) * 0.53 + noise(x * 2.1 + 9, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 5) * 0.2
/** Noise round a circle, so it meets itself. */
const about = (a: number, size: number, by: number) => noise(Math.cos(a) * size + by, Math.sin(a) * size + by) - 0.5
const round = (a: number) => 1 + 0.035 * Math.sin(a * 2 + 0.7) + 0.026 * Math.sin(a * 3 + 2.1) + 0.012 * Math.sin(a * 5 + 0.4) + about(a, 5, 20) * 0.035
/** How far out the stone goes, and its mouth once the front is off, in every direction. */
const outline = (a: number) => ROCK * round(a) * (1 - 0.07 * Math.sin(a) ** 2) + about(a, 9, 90) * 5 + about(a, 31, 90) * 1.6
const mouth = (a: number) => ROCK * 0.79 * round(a) * (1 + about(a, 5, 140) * 0.09 + about(a, 17, 140) * 0.035) * (1 - 0.06 * Math.sin(a) ** 2)

interface Stone {
  rock: ImageData
  /** Which piece of the front each dot belongs to. 255 is the part that stays. */
  piece: Uint8Array
  seeds: [number, number][]
  /** Dots between two pieces, with the two: where it can crack. */
  seams: Int32Array
  /** Every dot you can see inside, and what is there. */
  inside: Uint32Array
  base: Uint8Array
  lean: Int8Array
  gloss: Uint8Array
  glow: Uint8Array
  tips: [number, number, number, number, number][]
}
const cut = new Map<string, Stone>()

/** Grows the whole stone. It stops to breathe often, so the page never waits for it. */
function* growStone(color: string): Generator<undefined, Stone> {
  const done = cut.get(color)
  if (done) return done
  const next = dice(90210)
  const size = PW * PH
  const high = new Float32Array(size)
  const far = new Float32Array(size)
  for (let y = 0, i = 0; y < PH; y++) {
    if (y % 24 === 0) yield
    for (let x = 0; x < PW; x++, i++) {
      const [X, Y] = [x / S - MID.x, y / S - MID.y]
      const reach = Math.hypot(X, Y) / outline(Math.atan2(Y, X))
      far[i] = reach
      if (reach > 1.03) continue
      // A lump with knobs on it, pitted and grainy.
      const [u, v] = [X + cloud(X / 30, Y / 30 + 50) * 22, Y + cloud(X / 30 + 70, Y / 30) * 22]
      const knob = (1 - Math.abs(noise(u / 27, v / 27) * 2 - 1)) ** 0.7
      const small = 1 - Math.abs(noise(u / 11 + 30, v / 11) * 2 - 1)
      high[i] = Math.sqrt(Math.max(0, 1 - reach * reach)) * 168 + knob * 13 + small * 5.5 + cloud(X / 5, Y / 5) * 4 + noise(X * 1.1, Y * 1.1) * 1.5 - ease(0.62, 0.8, noise(u / 15 + 80, v / 15 + 9)) * 9
    }
  }
  const rock = new ImageData(PW, PH)
  for (let y = 1, i = PW + 1; y < PH - 1; y++, i += 2) {
    if (y % 24 === 0) yield
    for (let x = 1; x < PW - 1; x++, i++) {
      const a = clamp(((1 - far[i]) * ROCK * S) / 1.6)
      if (!a) continue
      const [X, Y] = [x / S - MID.x, y / S - MID.y]
      const nx = (high[i - 1] - high[i + 1]) * 0.5 * S
      const ny = (high[i - PW] - high[i + PW]) * 0.5 * S
      const k = 1 / Math.hypot(nx, ny, 1)
      // Hollows are darker than what stands out.
      const wide = 7
      const around = (high[Math.max(0, i - wide)] + high[Math.min(size - 1, i + wide)] + high[Math.max(0, i - wide * PW)] + high[Math.min(size - 1, i + wide * PW)]) / 4
      const open = clamp(1 + (high[i] - around) * 0.085, 0.42, 1.22)
      const key = Math.max(0, (nx * -0.5 + ny * -0.66 + 0.56) * k)
      const sky = 0.5 - ny * k * 0.5
      const back = Math.max(0, (nx * 0.8 + ny * 0.35 + 0.1) * k)
      const up = Math.max(0, ny * k)
      const light = (key * 1.08 + sky * 0.24 + up * 0.15 + 0.07) * open
      const stain = ease(0.42, 0.68, cloud(X / 34 + 11, Y / 40 + 3))
      const pale = ease(0.56, 0.74, cloud(X / 17 + 60, Y / 17 + 31)) * 0.55
      const grain = 0.86 + noise(X * 1.6, Y * 1.6) * 0.28
      const o = i * 4
      rock.data[o] = (mix(mix(124, 140, stain), 186, pale) * light * grain + back * 16) * 1.12
      rock.data[o + 1] = (mix(mix(115, 116, stain), 177, pale) * light * grain + back * 19) * 1.12
      rock.data[o + 2] = (mix(mix(107, 93, stain), 163, pale) * light * grain + back * 25) * 1.12
      rock.data[o + 3] = a * 255
    }
  }

  // The front, in pieces with torn edges.
  const seeds: [number, number][] = [[4, -2]]
  for (let ring = 0, n = 1; ring < 2; ring++) {
    const many = ring ? PIECES - 6 : 5
    for (let k = 0; k < many; k++, n++) {
      const a = ((k + next() * 0.5) / many) * Math.PI * 2 + ring
      const r = (ring ? 104 : 54) + (next() - 0.5) * 16
      seeds.push([Math.cos(a) * r, Math.sin(a) * r])
    }
  }
  const piece = new Uint8Array(size).fill(255)
  const list: number[] = []
  for (let y = 0, i = 0; y < PH; y++) {
    if (y % 24 === 0) yield
    for (let x = 0; x < PW; x++, i++) {
      const [X, Y] = [x / S - MID.x, y / S - MID.y]
      if (far[i] > 0.95 || Math.hypot(X, Y) > mouth(Math.atan2(Y, X))) continue
      const [u, v] = [X + (noise(X / 15, Y / 15) - 0.5) * 24 + (noise(X / 4, Y / 4) - 0.5) * 6, Y + (noise(X / 15 + 40, Y / 15) - 0.5) * 24 + (noise(X / 4 + 40, Y / 4) - 0.5) * 6]
      let near = 1e9
      seeds.forEach(([a, b], n) => {
        const d = (u - a) ** 2 + (v - b) ** 2
        if (d < near) {
          near = d
          piece[i] = n
        }
      })
      list.push(i)
    }
  }
  const seams: number[] = []
  for (const i of list) for (const n of [1, PW]) if (piece[i] !== piece[i + n]) seams.push(i, piece[i], piece[i + n])

  const inside = Uint32Array.from(list)
  const base = new Uint8Array(size * 3)
  const lean = new Int8Array(size * 3)
  const gloss = new Uint8Array(size)
  const glow = new Uint8Array(size)
  const deep = new Float32Array(size).fill(-1e9)
  const tint = rgb(color)
  // Between the stone and the crystals it grew in bands.
  const bands: Colour[] = [[92, 74, 62], [156, 138, 122], [226, 220, 212], [150, 158, 170], [236, 234, 232], [112, 122, 142], [214, 218, 226], [176, 184, 200], [240, 240, 244]]
  for (const [n, i] of list.entries()) {
    if (n % 12000 === 0) yield
    const [X, Y] = [(i % PW) / S - MID.x, ((i / PW) | 0) / S - MID.y]
    const a = Math.atan2(Y, X)
    const edge = mouth(a) - Math.hypot(X, Y)
    const at = edge / (25 * (0.72 + 0.6 * noise(Math.cos(a) * 2.4 + 9, Math.sin(a) * 2.4 + 9))) + (noise(X / 5, Y / 5) - 0.5) * 0.07
    const band = clamp(at, 0, 0.999) * (bands.length - 1)
    const [p, q] = [bands[band | 0], bands[(band | 0) + 1]]
    const t = ease(0.3, 0.7, band % 1)
    const shade = 0.66 + 0.34 * ease(0, 9, edge)
    for (let k = 0; k < 3; k++) base[i * 3 + k] = mix(p[k], q[k], t) * shade * (at >= 1 ? 0.3 : 1) * (0.94 + noise(X, Y) * 0.1)
    lean[i * 3] = -Math.cos(a) * 62 + (noise(X / 3, Y / 3) - 0.5) * 24
    lean[i * 3 + 1] = -Math.sin(a) * 62 + (noise(X / 3 + 50, Y / 3) - 0.5) * 24
    lean[i * 3 + 2] = 92
    gloss[i] = 60
  }

  // Six-sided crystals, all growing inwards from the wall of a bowl.
  const tips: Stone["tips"] = []
  const bed = (x: number, y: number) => {
    const r = Math.hypot(x, y) / mouth(Math.atan2(y, x))
    return -96 * Math.sqrt(Math.max(0, 1 - r * r)) - 4
  }
  const face = (a: number[], b: number[], c: number[], ta: number, tb: number, tc: number, tone: number) => {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const long = Math.hypot(nx, ny, nz) || 1
    ;[nx, ny, nz] = [nx / long, ny / long, nz / long]
    if (nz < 0) return
    const area = ux * vy - uy * vx
    if (Math.abs(area) < 1e-6) return
    const [x0, x1] = [Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) + MID.x) * S)), Math.min(PW - 1, Math.ceil((Math.max(a[0], b[0], c[0]) + MID.x) * S))]
    const [y0, y1] = [Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) + MID.y) * S)), Math.min(PH - 1, Math.ceil((Math.max(a[1], b[1], c[1]) + MID.y) * S))]
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = y * PW + x
        if (piece[i] === 255) continue
        const [px, py] = [x / S - MID.x - a[0], y / S - MID.y - a[1]]
        const q = (px * vy - py * vx) / area
        const r = (ux * py - uy * px) / area
        if (q < -0.004 || r < -0.004 || q + r > 1.008) continue
        const z = a[2] + uz * q + vz * r
        if (z <= deep[i]) continue
        deep[i] = z
        const t = ta + (tb - ta) * q + (tc - ta) * r
        // Clear at the tip and full of colour at the root, with flaws that show from inside.
        const [X, Y] = [px + a[0], py + a[1]]
        const flaw = noise((X + nx * 30) / 7 + tone * 90, (Y + ny * 30) / 7) * 0.65 + noise((X - nx * 18) / 2.6, (Y - ny * 18) / 2.6 + tone * 50) * 0.35
        const edge = Math.min(q, r, 1 - q - r)
        const rim = edge < 0.035 ? 0.28 : 0
        const white = clamp(t ** 2.6 * 0.34 + (flaw - 0.56) * 0.75 * t + rim * t, 0, 0.9)
        const dark = mix(0.1, 1, t ** 0.9) * mix(0.72, 1.12, tone) * mix(0.72, 1.2, flaw)
        for (let k = 0; k < 3; k++) base[i * 3 + k] = Math.min(255, mix(tint[k] * dark, 246, white))
        // The lamp is close, so it strikes each dot a little differently.
        lean[i * 3] = clamp(nx + (flaw - 0.5) * 0.2 - X / 420, -1, 1) * 127
        lean[i * 3 + 1] = clamp(ny + (flaw - 0.5) * 0.16 - Y / 420, -1, 1) * 127
        lean[i * 3 + 2] = nz * 127
        gloss[i] = 255 * mix(0.35, 1, t)
        glow[i] = 255 * clamp(Math.exp(-Math.hypot(X, Y) / 78) * 0.9 + 0.06) * (0.12 + 0.88 * (1 - t) ** 1.5)
      }
  }
  // It is calmer in the middle, where the words go.
  const hush = (x: number, y: number) => 1 - 0.62 * Math.exp(-((x / 92) ** 2) - (y / 50) ** 2)
  const taken: [number, number, number][] = []
  for (let tries = 0; tries < 5200; tries++) {
    if (tries % 120 === 0) yield
    const a = next() * Math.PI * 2
    const part = Math.sqrt(next()) * 0.985
    const [x, y] = [Math.cos(a) * mouth(a) * part, Math.sin(a) * mouth(a) * part]
    const big = mix(0.5, 1, part) * (next() ** 2.2 * 0.95 + 0.42)
    const r = 12.5 * big
    if (mouth(a) * (1 - part) < 16 + next() * 9) continue
    if (taken.some(([u, v, s]) => Math.hypot(u - x, v - y) < (s + r) * 0.62)) continue
    taken.push([x, y, r])
    const z = bed(x, y)
    let [dx, dy, dz] = [-x * 0.92 + (next() - 0.5) * 70, -y * 0.92 + (next() - 0.5) * 70, 30 - z * 0.75]
    const long = Math.hypot(dx, dy, dz)
    ;[dx, dy, dz] = [dx / long, dy / long, dz / long]
    const tall = r * mix(2.3, 3.8, next())
    // Two directions across it.
    const flat = Math.hypot(dy, dz)
    const [ax, ay, az] = [0, dz / flat, -dy / flat]
    const [bx, by, bz] = [dy * az - dz * ay, dz * ax - dx * az, dx * ay - dy * ax]
    const spin = next() * 2
    const ring = (at: number, wide: number) =>
      Array.from({ length: 6 }, (_, k) => {
        const g = spin + (k * Math.PI) / 3
        const w = wide * (k % 2 ? 0.86 : 1.06)
        const [c, s] = [Math.cos(g) * w, Math.sin(g) * w]
        return [x + dx * at + ax * c + bx * s, y + dy * at + ay * c + by * s, z + dz * at + az * c + bz * s]
      })
    const shoulder = tall * mix(0.56, 0.74, next())
    const [low, up] = [ring(-5, r), ring(shoulder, r * 0.94)]
    const [jx, jy] = [(next() - 0.5) * r * 0.5, (next() - 0.5) * r * 0.5]
    const tip = [x + dx * tall + ax * jx + bx * jy, y + dy * tall + ay * jx + by * jy, z + dz * tall + az * jx + bz * jy]
    const tone = next()
    const mid = shoulder / tall
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6
      for (const turn of [0, 1]) {
        // Drawn both ways round. The side that faces away is left out.
        const set = (p: number[], q: number[], s: number[], tp: number, tq: number, ts: number) => (turn ? face(p, s, q, tp, ts, tq, tone) : face(p, q, s, tp, tq, ts, tone))
        set(low[k], low[n], up[n], 0, 0, mid)
        set(low[k], up[n], up[k], 0, mid, mid)
        set(up[k], up[n], tip, mid, mid, 1)
      }
    }
    if (big > 0.62) tips.push([tip[0] + MID.x, tip[1] + MID.y, dx, dy, tip[2]])
  }
  // Light gets lost between them.
  const soft = (reach: number, much: number) => {
    for (const i of list) {
      let low = 0
      for (const [u, v] of [[reach, 0], [-reach, 0], [0, reach], [0, -reach]]) {
        const n = i + u + v * PW
        if (n >= 0 && n < size && deep[n] > deep[i]) low += Math.min(30, deep[n] - deep[i])
      }
      const k = 1 - Math.min(0.7, (low / 120) * much)
      for (let c = 0; c < 3; c++) base[i * 3 + c] *= k
    }
  }
  yield
  soft(4, 1.1)
  yield
  soft(11, 0.9)
  yield
  for (const i of list) {
    const k = hush((i % PW) / S - MID.x, ((i / PW) | 0) / S - MID.y)
    for (let c = 0; c < 3; c++) base[i * 3 + c] *= k
    gloss[i] *= k * k
  }
  const stone = { rock, piece, seeds, seams: Int32Array.from(seams), inside, base, lean, gloss, glow, tips: tips.filter(([x, y, , , z]) => deep[Math.round(y * S) * PW + Math.round(x * S)] <= z + 3) }
  cut.set(color, stone)
  return stone
}

interface Shard { x: number; y: number; vx: number; vy: number; turn: number; spin: number; flip: number; roll: number; near: number; pace: number; face: HTMLCanvasElement; side: HTMLCanvasElement; lining: HTMLCanvasElement; w: number; h: number }
interface Chip { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; shape: number[]; tone: number; land: number; rest: boolean }
interface Puff { x: number; y: number; vx: number; vy: number; size: number; age: number; life: number }

/** A plain rock with something in it. Tap until the front falls off, and the crystals inside light up around the reward. */
export function Geode({ children, color = "#0c9c88", opened = false, onOpen, label = "A rock with something inside. Tap to crack it", className, style, ...props }: GeodeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(opened)
  const act = React.useRef({ hit: (_x?: number, _y?: number) => {}, look: (_x: number, _y: number) => {} })
  const tell = React.useRef(onOpen)
  const begun = React.useRef(opened)
  React.useEffect(() => {
    tell.current = onOpen
  })

  React.useEffect(() => {
    const start = (stone: Stone) => {
      const el = root.current!
      const canvas = el.querySelector<HTMLCanvasElement>("canvas")!
      const sharp = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
      canvas.width = W * sharp
      canvas.height = H * sharp
      const view = canvas.getContext("2d")!
      const quiet = calm()
      const { rock, piece, seeds, seams, inside, base, lean, gloss, glow, tips } = stone
      const tint = rgb(color)

      /** The stone with its front, which loses a piece at a time, and the same shape in the colour of a broken edge. */
      const shell = surface(PW, PH)
      const broken = surface(PW, PH)
      const shade = surface(PW / 10, PH / 10)
      const cracks = surface(PW, PH)
      const leak = surface(PW / 6, PH / 6)
      const cave = surface(PW, PH)
      const caveData = cave.createImageData(PW, PH)
      const flare = surface(PW / 12, PH / 12)
      const flareData = flare.createImageData(flare.canvas.width, flare.canvas.height)
      const shine = new Float32Array(flare.canvas.width * flare.canvas.height)
      for (const i of inside) caveData.data[i * 4 + 3] = 255

      /** 0 is whole, 1 is cracked and 2 is gone. */
      const state = new Uint8Array(256)
      if (begun.current) state.fill(2, 0, PIECES)
      let gone = begun.current ? PIECES : 0
      let [hits, frame, last, time] = [0, 0, 0, 0]
      let [shake, sx, sy] = [0, 0, 0]
      let lit = begun.current ? 1 : 0
      let [lx, ly, tx, ty, hand] = [-0.4, -0.5, -0.4, -0.5, 0]
      let [seen, odd] = [false, 0]
      let shards: Shard[] = []
      let chips: Chip[] = []
      let puffs: Puff[] = []

      const stand = () => {
        const copy = new ImageData(new Uint8ClampedArray(rock.data), PW, PH)
        for (const i of inside) if (state[piece[i]] === 2) copy.data[i * 4 + 3] = 0
        shell.putImageData(copy, 0, 0)
        broken.globalCompositeOperation = "source-over"
        broken.clearRect(0, 0, PW, PH)
        broken.drawImage(shell.canvas, 0, 0)
        broken.globalCompositeOperation = "source-in"
        const stone = broken.createLinearGradient(0, PH * 0.1, 0, PH * 0.85)
        stone.addColorStop(0, "#5b4d43")
        stone.addColorStop(1, "#cbbfae")
        broken.fillStyle = stone
        broken.fillRect(0, 0, PW, PH)
        shade.globalCompositeOperation = "source-over"
        shade.clearRect(0, 0, PW, PH)
        shade.drawImage(shell.canvas, 0, 0, shade.canvas.width, shade.canvas.height)
        shade.globalCompositeOperation = "source-in"
        shade.fillStyle = "#07040c"
        shade.fillRect(0, 0, PW, PH)
      }
      const split = () => {
        const image = cracks.createImageData(PW, PH)
        const light = new Float32Array(leak.canvas.width * leak.canvas.height)
        const bright: number[] = []
        const put = (i: number, v: number, a: number) => {
          const o = i * 4
          if (image.data[o + 3] > a && v < 90) return
          image.data[o] = image.data[o + 1] = image.data[o + 2] = v
          image.data[o + 3] = Math.max(image.data[o + 3], a)
        }
        for (let n = 0; n < seams.length; n += 3) {
          const [i, a, b] = [seams[n], seams[n + 1], seams[n + 2]]
          if (state[a] === 2 || state[b] === 2) continue
          const both = (state[a] ? 1 : 0) + (b < 255 && state[b] ? 1 : 0)
          if (!both) continue
          // One side cracked leaves a hairline here and there. Both sides leave a gap.
          if (both === 1 && noise((i % PW) / 16, ((i / PW) | 0) / 16) < 0.4) continue
          const wide = both === 2 ? 1 : 0
          for (let v = -wide; v <= wide; v++) for (let u = -wide; u <= wide; u++) put(i + u + v * PW, 10, both === 2 ? 235 : 190)
          put(i + (wide + 1) * (PW + 1), 255, 60)
          if (both === 2) bright.push(i)
          if (both === 2) light[((((i / PW) | 0) / 6) | 0) * leak.canvas.width + (((i % PW) / 6) | 0)] += 0.11
        }
        // Light comes through where it is open.
        for (const i of bright) for (let k = 0; k < 3; k++) image.data[i * 4 + k] = mix(tint[k], 255, 0.62)
        cracks.putImageData(image, 0, 0)
        const out = leak.createImageData(leak.canvas.width, leak.canvas.height)
        light.forEach((v, i) => {
          for (let k = 0; k < 3; k++) out.data[i * 4 + k] = mix(tint[k], 255, 0.45)
          out.data[i * 4 + 3] = clamp(v) * 235
        })
        leak.putImageData(out, 0, 0)
      }

      // What the faces of the crystals see: a dim room with a soft window and one sharp lamp.
      const room = new Float32Array(512)
      const lamp = new Float32Array(512)
      for (let i = 0; i < 512; i++) {
        const t = i / 255.5 - 1
        room[i] = 0.3 + 0.28 * clamp(t) + 0.55 * bump(t, 0.52, 0.16) + 0.22 * bump(t, -0.35, 0.2)
        lamp[i] = 168 * bump(t, 0.99, 0.035) + 46 * bump(t, 0.72, 0.05)
      }
      const light = () => {
        const out = caveData.data
        const long = Math.hypot(lx, ly, 0.72)
        const [ax, ay, az] = [(lx / long) * 2, (ly / long) * 2, (0.72 / long) * 2]
        const beat = lit * (1 + Math.sin(time * 1.3) * 0.07)
        const [gr, gg, gb] = tint.map((v) => mix(v, 255, 0.34) * beat * 0.62)
        const calmly = 0.62 + lit * 0.5
        shine.fill(0)
        const fw = flare.canvas.width
        for (let n = 0; n < inside.length; n++) {
          const i = inside[n]
          const j = i * 3
          const at = (lean[j] * ax + lean[j + 1] * ay + lean[j + 2] * az + 256) | 0
          const k = room[at > 511 ? 511 : at] * 1.4 * calmly
          const s = (lamp[at > 511 ? 511 : at] * gloss[i] * calmly) / 255
          const g = glow[i] / 255
          const o = i * 4
          out[o] = base[j] * k + s + gr * g
          out[o + 1] = base[j + 1] * k + s + gg * g
          out[o + 2] = base[j + 2] * k + s + gb * g
          if (s > 60) shine[(((i / PW) | 0) / 12 | 0) * fw + (((i % PW) / 12) | 0)] += (s - 60) * 0.007
        }
        cave.putImageData(caveData, 0, 0)
        for (let i = 0; i < shine.length; i++) {
          for (let k = 0; k < 3; k++) flareData.data[i * 4 + k] = mix(tint[k], 255, 0.6)
          flareData.data[i * 4 + 3] = Math.min(190, shine[i] * 62)
        }
        flare.putImageData(flareData, 0, 0)
      }

      const paint = () => {
        view.setTransform(sharp, 0, 0, sharp, 0, 0)
        view.clearRect(0, 0, W, H)
        // Where it stands.
        for (const [wide, tall, a] of [[178, 26, 0.16], [140, 17, 0.2], [96, 10, 0.26]]) {
          view.save()
          view.translate(MID.x + 8, FLOOR - 32)
          view.scale(1, tall / wide)
          const g = view.createRadialGradient(0, 0, 0, 0, 0, wide)
          g.addColorStop(0, `rgba(10,7,14,${a})`)
          g.addColorStop(0.55, `rgba(10,7,14,${a * 0.6})`)
          g.addColorStop(1, "rgba(10,7,14,0)")
          view.fillStyle = g
          view.fillRect(-wide, -wide, wide * 2, wide * 2)
          view.restore()
        }
        for (const c of chips) if (c.rest) chip(c)
        view.save()
        view.translate(sx, sy)
        if (gone) {
          view.drawImage(cave.canvas, 0, 0, W, H)
          view.globalCompositeOperation = "lighter"
          view.drawImage(flare.canvas, 0, 0, W, H)
          view.globalCompositeOperation = "source-over"
          for (const [x, y, dx, dy] of tips) {
            // A tip that faces the lamp flashes.
            const k = bump(dx * lx + dy * ly, 0.42, 0.11) * lit
            if (k < 0.25) continue
            const r = 5 + k * 9
            view.globalCompositeOperation = "lighter"
            const g = view.createRadialGradient(x, y, 0, x, y, r)
            g.addColorStop(0, `rgba(255,255,255,${0.75 * k})`)
            g.addColorStop(0.2, `rgba(255,255,255,${0.2 * k})`)
            g.addColorStop(1, "rgba(255,255,255,0)")
            view.fillStyle = g
            view.fillRect(x - r, y - r, r * 2, r * 2)
            view.globalCompositeOperation = "source-over"
          }
          // The front throws a shadow in, and its broken edge shows how thick it is.
          view.save()
          view.beginPath()
          view.ellipse(MID.x, MID.y, ROCK * 0.84, ROCK * 0.8, 0, 0, 7)
          view.clip()
          if (gone < PIECES) {
            view.globalAlpha = 0.62
            view.drawImage(shade.canvas, 7, 11, W, H)
            view.globalAlpha = 1
            for (const k of [0.95, 0.965, 0.98]) view.drawImage(broken.canvas, MID.x * (1 - k), MID.y * (1 - k), W * k, H * k)
          }
          view.restore()
        }
        view.drawImage(shell.canvas, 0, 0, W, H)
        if (hits && gone < PIECES) {
          view.drawImage(cracks.canvas, 0, 0, W, H)
          view.globalCompositeOperation = "lighter"
          view.globalAlpha = 0.62 + Math.sin(time * 5) * 0.08
          view.drawImage(leak.canvas, 0, 0, W, H)
          view.globalAlpha = 1
          view.globalCompositeOperation = "source-over"
        }
        view.restore()
        for (const s of shards) {
          const [turn, wide] = [Math.cos(s.turn), Math.cos(s.flip)]
          const back = wide < 0
          view.save()
          const k = 1 + s.near * 0.3
          const thin = Math.max(0.08, Math.abs(wide))
          for (let d = 7; d >= 0; d--) {
            const o = (d - 3) * 1.7
            view.setTransform(sharp, 0, 0, sharp, 0, 0)
            view.translate(s.x + Math.sin(s.flip) * o + turn * 0.4, s.y + o * 0.5)
            view.rotate(s.turn)
            view.scale(k * (back ? -thin : thin), k)
            view.drawImage(d ? s.side : back ? s.lining : s.face, -s.w / 2, -s.h / 2, s.w, s.h)
          }
          view.restore()
        }
        for (const c of chips) if (!c.rest) chip(c)
        for (const p of puffs) {
          const t = p.age / p.life
          const r = p.size * (0.5 + t * 1.3)
          const g = view.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
          g.addColorStop(0, `rgba(190,176,160,${0.3 * (1 - t) ** 1.5})`)
          g.addColorStop(1, "rgba(190,176,160,0)")
          view.fillStyle = g
          view.fillRect(p.x - r, p.y - r, r * 2, r * 2)
        }
      }
      const chip = (c: Chip) => {
        view.save()
        view.translate(c.x, c.y)
        if (c.rest) {
          view.fillStyle = "rgba(10,7,14,0.22)"
          view.beginPath()
          view.ellipse(1.5, c.size * 0.5, c.size * 1.15, c.size * 0.4, 0, 0, 7)
          view.fill()
        }
        view.rotate(c.turn)
        const draw = (x: number, y: number, k: number, tone: number) => {
          view.fillStyle = `rgb(${tone * 1.08},${tone * 0.98},${tone * 0.88})`
          view.beginPath()
          c.shape.forEach((r, i) => view.lineTo(x + Math.cos((i / c.shape.length) * 6.283) * r * c.size * k, y + Math.sin((i / c.shape.length) * 6.283) * r * c.size * k * 0.8))
          view.fill()
        }
        draw(0, 0, 1, c.tone * 0.55)
        draw(-c.size * 0.1, -c.size * 0.16, 0.74, c.tone)
        draw(-c.size * 0.18, -c.size * 0.26, 0.4, c.tone * 1.22)
        view.restore()
      }

      const crumbs = (x: number, y: number, many: number, hard: number) => {
        for (let i = 0; i < many; i++) {
          const a = rand(-Math.PI, 0) * 0.9 - 0.15
          const v = rand(60, 300) * hard
          chips.push({ x: x + rand(-9, 9), y: y + rand(-9, 9), vx: Math.cos(a) * v, vy: Math.sin(a) * v, turn: rand(0, 6), spin: rand(-12, 12), size: rand(1.4, 3.4) + rand(0, 1) ** 4 * 5, shape: Array.from({ length: 7 }, () => rand(0.7, 1.15)), tone: rand(92, 158), land: Math.random() < 0.3 ? FLOOR + rand(-8, 32) : H * 2, rest: false })
        }
        for (let i = 0; i < 5; i++) puffs.push({ x: x + rand(-14, 14), y: y + rand(-10, 10), vx: rand(-34, 34), vy: rand(-36, 4), size: rand(18, 44) * hard, age: 0, life: rand(0.6, 1.3) })
      }
      const knock = (n: number, x: number, y: number, hard: number) => {
        // This piece leaves the stone.
        let [x0, y0, x1, y1] = [PW, PH, 0, 0]
        for (const i of inside)
          if (piece[i] === n) {
            const [u, v] = [i % PW, (i / PW) | 0]
            if (u < x0) x0 = u
            if (u > x1) x1 = u
            if (v < y0) y0 = v
            if (v > y1) y1 = v
          }
        const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
        const [face, side, lining] = [surface(w, h), surface(w, h), surface(w, h)]
        const [a, b, c] = [face, side, lining].map((s) => s.createImageData(w, h))
        for (const i of inside)
          if (piece[i] === n) {
            const o = (((i / PW) | 0) - y0) * w * 4 + ((i % PW) - x0) * 4
            for (let k = 0; k < 4; k++) a.data[o + k] = rock.data[i * 4 + k]
            const speck = 0.52 + noise((i % PW) / 3, (i / PW / 3) | 0) * 0.3
            b.data[o] = 186 * speck
            b.data[o + 1] = 172 * speck
            b.data[o + 2] = 160 * speck
            b.data[o + 3] = c.data[o + 3] = 255
            // Its back is lined with the same crystals.
            const light = 0.75 + Math.max(0, lean[i * 3] * -0.5 - lean[i * 3 + 1] * 0.6) / 50
            for (let k = 0; k < 3; k++) c.data[o + k] = base[i * 3 + k] * light
          }
        face.putImageData(a, 0, 0)
        side.putImageData(b, 0, 0)
        lining.putImageData(c, 0, 0)
        state[n] = 2
        gone++
        const [cx, cy] = [(x0 + w / 2) / S, (y0 + h / 2) / S]
        const away = Math.atan2(cy - y, cx - x || 0.01)
        shards.push({ x: cx, y: cy, vx: Math.cos(away) * rand(30, 90) * hard + (cx - MID.x) * 1.1, vy: rand(-210, -90) * hard, turn: 0, spin: rand(-2.6, 2.6), flip: 0, roll: rand(1.8, 4.4) * (Math.random() > 0.5 ? 1 : -1), near: 0, pace: rand(0.7, 1.3), face: face.canvas, side: side.canvas, lining: lining.canvas, w: w / S, h: h / S })
        crumbs(cx, cy, 4, 0.7)
      }
      const finish = () => {
        setOpen(true)
        tell.current?.()
      }
      const burst = (x: number, y: number) => {
        for (let n = 0; n < PIECES; n++) if (state[n] < 2) knock(n, x, y, 1.25)
        crumbs(MID.x, MID.y, 26, 1.3)
        shake = 1.5
        navigator.vibrate?.([30, 40, 60])
        finish()
      }

      act.current = {
        hit: (x, y) => {
          if (gone >= PIECES) return
          const left = seeds.map((_, n) => n).filter((n) => state[n] < 2)
          if (x === undefined || y === undefined) {
            // From the keyboard, the blows land where it is weakest.
            const n = left.sort((a, b) => state[b] - state[a])[0]
            ;[x, y] = [seeds[n][0] + MID.x, seeds[n][1] + MID.y]
          }
          const far = (n: number) => Math.hypot(seeds[n][0] + MID.x - x!, seeds[n][1] + MID.y - y!)
          if (Math.hypot(x - MID.x, y - MID.y) > ROCK * 1.06) return
          const near = left.sort((a, b) => far(a) - far(b))
          hits++
          if (quiet) {
            // The same number of taps, without anything flying about.
            for (const n of near.slice(0, 3)) state[n] = Math.min(2, state[n] + 1)
            gone = state.slice(0, PIECES).filter((v) => v === 2).length
            if (gone > PIECES * 0.5) {
              state.fill(2, 0, PIECES)
              gone = PIECES
              lit = 1
              finish()
            }
            stand()
            split()
            light()
            paint()
            return
          }
          const first = near[0]
          const was = state[first]
          for (const n of near.slice(0, hits === 1 ? 3 : 4)) if (!state[n] && far(n) < 92) state[n] = 1
          if (was) {
            knock(first, x, y, 1)
            // A loose neighbour often comes with it.
            const next = near.slice(1).find((n) => state[n] === 1 && far(n) < 66)
            if (next !== undefined && hits % 2) knock(next, x, y, 0.8)
          }
          crumbs(x, y, 7, was ? 1 : 0.75)
          shake = was ? 0.95 : 0.6
          navigator.vibrate?.(was ? 24 : 12)
          if (gone >= PIECES * 0.45) burst(x, y)
          stand()
          split()
          wake()
        },
        look: (x, y) => {
          ;[tx, ty] = [clamp((x - MID.x) / 150, -1, 1), clamp((y - MID.y) / 150, -1, 1)]
          hand = 2.5
          wake()
        },
      }

      const loop = (now: number) => {
        const dt = clamp((now - last) / 1000, 0.001, 0.032)
        last = now
        time += dt
        shake = Math.max(0, shake - dt * 3.4)
        sx = Math.sin(time * 71) * shake * shake * 5
        sy = Math.sin(time * 93 + 1) * shake * shake * 3.4
        hand -= dt
        if (hand < 0) [tx, ty] = [Math.cos(time * 0.55) * 0.62, Math.sin(time * 0.43) * 0.5 - 0.2]
        lx += (tx - lx) * (1 - Math.exp(-dt * 5))
        ly += (ty - ly) * (1 - Math.exp(-dt * 5))
        // Every piece that goes lets more light out.
        const goal = gone >= PIECES ? 1 : 0.3 + (gone / PIECES) * 0.7
        lit += (goal - lit) * (1 - Math.exp(-dt * (gone >= PIECES ? 2.1 : 5)))
        for (const s of shards) {
          s.vy += 1150 * dt
          s.x += s.vx * dt
          s.y += s.vy * dt
          s.turn += s.spin * dt
          s.flip += s.roll * dt
          s.near += dt * s.pace
        }
        shards = shards.filter((s) => s.y < H + 130)
        for (const c of chips) {
          if (c.rest) continue
          c.vy += 1050 * dt
          c.x += c.vx * dt
          c.y += c.vy * dt
          c.turn += c.spin * dt
          if (c.y > c.land && c.vy > 0) {
            c.y = c.land
            if (c.vy < 90) c.rest = true
            c.vy *= -0.28
            c.vx *= 0.45
            c.spin *= 0.4
          }
        }
        chips = chips.filter((c) => c.y < H + 20)
        for (const p of puffs) {
          p.age += dt
          p.x += p.vx * dt
          p.y += p.vy * dt
        }
        puffs = puffs.filter((p) => p.age < p.life)
        if (gone && odd++ % 2 === 0) light()
        paint()
        const busy = hits > 0 || gone > 0
        frame = seen && busy ? requestAnimationFrame(loop) : 0
      }
      const wake = () => {
        if (frame || !seen || quiet) return
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }

      stand()
      split()
      light()
      paint()
      const watch = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting
        if (gone) wake()
      })
      watch.observe(el)
      canvas.style.opacity = "1"
      return () => {
        watch.disconnect()
        cancelAnimationFrame(frame)
      }
    }
    // The stone is worked out a few milliseconds at a time, and then it fades in.
    let stop = () => {}
    let timer = 0
    const job = growStone(color)
    const work = () => {
      const until = performance.now() + 10
      while (performance.now() < until) {
        const part = job.next()
        if (part.done) {
          stop = start(part.value)
          return
        }
      }
      timer = window.setTimeout(work)
    }
    work()
    return () => {
      window.clearTimeout(timer)
      stop()
    }
  }, [color])

  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const box = root.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H]
  }

  return (
    <div
      ref={root}
      data-slot="geode"
      onPointerMove={(e) => act.current.look(...point(e))}
      className={cn("relative isolate w-full max-w-[25rem] touch-manipulation select-none", className)}
      style={{ aspectRatio: `${W} / ${H}`, ...style }}
      {...props}
    >
      <canvas aria-hidden="true" className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-300 motion-reduce:transition-none" />
      {!open && (
        <button
          type="button"
          aria-label={label}
          onPointerDown={(e) => act.current.hit(...point(e))}
          onClick={(e) => {
            // A finger or a mouse has hit it already.
            if (!e.detail) act.current.hit()
          }}
          className="absolute left-[7%] top-[9%] z-10 h-[78%] w-[86%] cursor-pointer rounded-[50%] outline-none focus-visible:ring-4 focus-visible:ring-ring"
        />
      )}
      <div inert={!open} className={cn("absolute left-1/2 top-[47.3%] z-10 w-[58%] -translate-x-1/2 -translate-y-1/2 text-center text-white transition-[opacity,scale] delay-200 duration-700 motion-reduce:transition-none", !open && "scale-75 opacity-0")}>{children}</div>
    </div>
  )
}
