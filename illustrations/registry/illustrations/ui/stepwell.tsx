"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { calm, clamp, clouds, dice, mix, noise, smooth, useDrawing, type Plan } from "@/registry/illustrations/hooks/use-drawing"

/*
 * A stepwell in one ink. The steps are a height map, and a camera looks at it once. What each pixel needs for its light
 * is kept: which way it faces, and how high the sun must stand to reach it from the left and from the right.
 * So a new time of day is one pass over the pixels, and the shadows are real ones.
 */

interface Land {
  n: number
  size: number
  h: Float32Array
}
interface Camera {
  x: number
  y: number
  z: number
  f: number
  top: number
  near: number
  far: number
}
interface Seen {
  hit: Int32Array
  low: Int32Array
  up: Float32Array
}
interface Well {
  W: number
  H: number
  /** For each pixel: what the sun must clear on either side, the way it faces, its open sky, its stone and its lamps. */
  t: Record<"l" | "r" | "nx" | "ny" | "amb" | "tone" | "lamp", Float32Array>
  grain: Int16Array
  stars: number[][]
  roof: Int32Array
  land: Int32Array
  pool: Int32Array
  box: number[]
}

// map: { n, size, h } covers x and z from -size to size. cam: { x, y, z, f, top }.
// Gives, for each pixel, the cell it shows (or -1 for sky), the cell below it on an upright face, and how far up that face it is.
function* look(map: Land, cam: Camera, W: number, H: number): Generator<void, Seen> {
  const { n, size, h } = map
  const hit = new Int32Array(W * H).fill(-1),
    low = new Int32Array(W * H),
    up = new Float32Array(W * H)
  const k = n / (2 * size)
  for (let sx = 0; sx < W; sx++) {
    if (sx % 24 === 23) yield
    const slope = (sx + 0.5 - W / 2) / cam.f
    let edge = H,
      before = -1,
      yBefore = 0
    for (let d = cam.near; d < cam.far && edge > 0; d += Math.max(0.35 / k, d * 0.0011)) {
      const i = clamp(((cam.x + slope * d + size) * k) | 0, 0, n - 1),
        j = ((cam.z + d + size) * k) | 0
      if (j < 0 || j >= n) {
        before = -1
        continue
      }
      const c = j * n + i,
        y = h[c]
      const sy = Math.ceil(cam.top + (cam.f * (cam.y - y)) / d)
      if (sy < edge) {
        const rise = before >= 0 && y - yBefore > 0.004 && y - yBefore > d * d * 0.0016
        for (let r = Math.max(0, sy); r < edge; r++) {
          const p = r * W + sx
          hit[p] = c
          if (rise) {
            low[p] = before
            up[p] = clamp((cam.y - ((r - cam.top) * d) / cam.f - yBefore) / (y - yBefore))
          } else {
            low[p] = c
            up[p] = 1
          }
        }
        edge = Math.max(0, sy)
      }
      before = c
      yBefore = y
    }
  }
  return { hit, low, up }
}
// How steeply the sun must stand, from the left or from the right, to reach each cell.
function* skyline(map: Land, way: 1 | -1): Generator<void, { tan: Float32Array; dist: Float32Array }> {
  const { n, size, h } = map,
    out = new Float32Array(n * n),
    dist = new Float32Array(n * n).fill(9),
    hull = new Int32Array(n),
    cell = (2 * size) / n
  for (let j = 0; j < n; j++) {
    if (j % 64 === 63) yield
    let top = 0
    for (let q = 0; q < n; q++) {
      const i = way > 0 ? q : n - 1 - q,
        y = h[j * n + i]
      const s = (t: number) => (h[j * n + (way > 0 ? hull[t] : n - 1 - hull[t])] - y) / ((q - hull[t]) * cell)
      while (top > 1 && s(top - 1) <= s(top - 2)) top--
      out[j * n + i] = top ? Math.max(0, s(top - 1)) : 0
      if (top && out[j * n + i]) dist[j * n + i] = (q - hull[top - 1]) * cell
      hull[top++] = q
    }
  }
  return { tan: out, dist }
}
function* blur(src: Float32Array, n: number, r: number): Generator<void, Float32Array> {
  let a = src
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(n * n),
      c = new Float32Array(n * n)
    for (const [from, to, one, line] of [
      [a, b, 1, n],
      [b, c, n, 1],
    ] as const) {
      for (let j = 0; j < n; j++) {
        let s = 0
        for (let i = -r; i <= r; i++) s += from[j * line + clamp(i, 0, n - 1) * one]
        for (let i = 0; i < n; i++) {
          to[j * line + i * one] = s / (2 * r + 1)
          s += from[j * line + Math.min(n - 1, i + r + 1) * one] - from[j * line + Math.max(0, i - r) * one]
        }
      }
      yield
    }
    a = c
  }
  return a
}
const SIZE = 2.6,
  N = 1100,
  LEVELS = 9,
  WIDE = 0.078,
  RISE = 0.105,
  FLOOR = -LEVELS * RISE
const KIOSKS = [
  [-1.22, 1.3],
  [1.22, 1.3],
  [0, 1.42],
]
function ground(x: number, z: number) {
  const d = Math.max(Math.abs(x), Math.abs(z))
  if (d < 1) {
    const q = (1 - d) / WIDE,
      L = Math.min(LEVELS, Math.floor(q) + 1),
      f = q - Math.floor(q)
    if (L >= LEVELS) return FLOOR - 0.03
    let y = -L * RISE
    const along = Math.abs(x) > Math.abs(z) ? z : x
    const P = 0.235,
      c = Math.abs(along / P - Math.round(along / P)) * 2 // 0 in the middle of a flight, 1 between two
    const reach = 1 - Math.floor(q) * WIDE
    if (f < 0.56 && Math.abs(along) < reach - 0.1) y += RISE * clamp(Math.floor((1 - c) * 7) / 6)
    return y
  }
  let y = d < 1.05 ? 0.045 : 0
  for (const [kx, kz] of KIOSKS) {
    const big = kx ? 1 : 1.35,
      a = Math.abs(x - kx) / big,
      b = Math.abs(z - kz) / big,
      r = Math.hypot(a, b)
    if (Math.max(a, b) < 0.2) y = 0.05
    if (Math.max(a, b) < 0.15) y = 0.3 * big
    if (Math.max(a, b) < 0.17 && Math.max(a, b) >= 0.13) y = 0.3 * big
    if (r < 0.125) y = (0.31 + 0.125 * Math.sqrt(1 - (r / 0.125) ** 2) * 1.05) * big
    if (r < 0.012) y = 0.52 * big
  }
  const out = Math.max(0, d - 1.15)
  y += out * (0.05 * clouds(x * 2.2 + 9, z * 2.2, 3)) + smooth(1.6, 2.5, z) * (0.1 + 0.62 * clouds(x * 1.5 + 3, 4, 3))
  return y
}
function* grow(W: number, H: number): Generator<void, Well> {
  const n = N,
    h = new Float32Array(n * n),
    map = { n, size: SIZE, h },
    cell = (2 * SIZE) / n
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) h[j * n + i] = ground((i + 0.5) * cell - SIZE, (j + 0.5) * cell - SIZE)
    if (j % 16 === 15) yield
  }
  const cam = { x: 0, y: 1.86, z: -2.72, f: W * 0.77, top: H * 0.1, near: 0.9, far: 5.3 }
  const seen = yield* look(map, cam, W, H)
  const left = yield* skyline(map, 1),
    right = yield* skyline(map, -1),
    soft = yield* blur(h, n, 34)
  const all = W * H,
    F = () => new Float32Array(all)
  const t = { l: F(), r: F(), nx: F(), ny: F(), amb: F(), tone: F(), lamp: F() },
    land: number[] = [],
    pool: number[] = []
  // small oil lamps along the steps, and one in each arch
  const lamps: number[][] = [],
    spot = (x: number, y: number, z: number, a: number) => {
      const d = z - cam.z
      lamps.push([W / 2 + (cam.f * x) / d, cam.top + (cam.f * (cam.y - y)) / d, (W * 0.075 * a) / d])
    }
  const P = 0.235
  for (let q = 0; q < LEVELS - 1; q++) {
    const reach = 1 - q * WIDE
    for (let k = -4; k <= 4; k++)
      if (Math.abs(k * P) < reach - 0.12) {
        spot(k * P, -q * RISE, reach - 0.02, 1)
        if (q % 2 === 0) for (const e of [-1, 1]) spot(e * (reach - 0.02), -q * RISE, k * P, 0.9)
      }
  }
  for (const [kx, kz] of KIOSKS) for (const a of [-0.1, 0, 0.1]) spot(kx + a * (kx ? 1 : 1.35), 0.1, kz - 0.16, 2.1)
  for (const [x, y, r] of lamps) {
    const R = r * 3.4
    for (let j = Math.max(0, (y - R) | 0); j < Math.min(H, y + R); j++)
      for (let i = Math.max(0, (x - R) | 0); i < Math.min(W, x + R); i++) {
        const d = Math.hypot(i - x, (j - y) * 1.25) / r
        t.lamp[j * W + i] += 0.62 * Math.exp(-d * 1.5) + (d < 0.2 ? 0.9 : 0)
      }
  }
  yield
  for (let y = 0; y < H; y++) {
    if (y % 16 === 15) yield
    for (let x = 0; x < W; x++) {
      const p = y * W + x,
        c = seen.hit[p]
      if (c < 0) continue
      const b = seen.low[p],
        u = seen.up[p],
        face = b !== c,
        i = c % n,
        j = (c / n) | 0,
        yy = mix(h[b], h[c], u)
      const wx = (i + 0.5) * cell - SIZE,
        wz = (j + 0.5) * cell - SIZE
      if (h[c] < FLOOR - 0.01 && !face) {
        pool.push(p)
        continue
      }
      land.push(p)
      t.l[p] = face ? left.tan[b] - (yy - h[b]) / left.dist[b] : left.tan[c]
      t.r[p] = face ? right.tan[b] - (yy - h[b]) / right.dist[b] : right.tan[c]
      const g = (h[c + (i < n - 2 ? 2 : 0)] - h[c - (i > 1 ? 2 : 0)]) / (4 * cell),
        s = 1 / Math.hypot(g, 1)
      const nx = face ? 0 : -g * s,
        ny = face ? 0.3 : s
      t.nx[p] = nx
      t.ny[p] = ny
      const open = clamp(1 - Math.max(0, soft[c] - yy) * 1.25)
      t.amb[p] = open * (face ? 0.72 : 1)
      let m = 0.86 + 0.2 * (clouds(wx * 9, wz * 9 + yy * 14, 3) - 0.5)
      if (face) m *= u < 0.1 ? 0.66 : 0.88
      if (Math.max(Math.abs(wx), Math.abs(wz)) > 1.06) m *= 0.92
      for (const [kx, kz] of KIOSKS) {
        const big = kx ? 1 : 1.35,
          a = (wx - kx) / big,
          yk = yy / big
        if (face && Math.abs(a) < 0.15 && Math.abs(wz - kz) < 0.2 * big && yk > 0.05 && yk < 0.29) {
          const q = Math.abs((((a + 0.15) / 0.1) % 1) - 0.5) * 2
          m = q < 0.66 && yk < 0.17 + 0.07 * Math.sqrt(1 - (q / 0.66) ** 2) ? 0.1 : 0.92
          if (yk > 0.26) m = 0.62
        }
      }
      t.tone[p] = m
    }
  }
  const r = dice(4),
    grain = new Int16Array(all)
  for (let i = 0; i < all; i++) grain[i] = ((r() + r() - 1) * 96) | 0
  yield
  const stars = Array.from({ length: 150 }, () => [(r() * W) | 0, (r() ** 1.4 * H * 0.24) | 0, r()])
  const roof = new Int32Array(W)
  for (let x = 0; x < W; x++) while (roof[x] < H && seen.hit[roof[x] * W + x] < 0) roof[x]++
  let a = W,
    b = H,
    c = 0,
    d = 0
  for (const p of pool) {
    const x = p % W,
      y = (p / W) | 0
    a = Math.min(a, x)
    c = Math.max(c, x)
    b = Math.min(b, y)
    d = Math.max(d, y)
  }
  return { box: [a, b, c - a + 1, d - b + 1], W, H, t, grain, stars, roof, land: Int32Array.from(land), pool: Int32Array.from(pool) }
}
// where the sun is (0 rises, 1 sets), paper, ink, the brightest light
const KEYS: [number, number[], number[], number[]][] = [
  [-0.2, [92, 104, 176], [13, 11, 48], [255, 214, 130]],
  [-0.04, [190, 142, 176], [48, 22, 84], [255, 220, 150]],
  [0.08, [255, 196, 160], [110, 28, 74], [255, 236, 200]],
  [0.28, [252, 222, 184], [158, 50, 30], [255, 246, 226]],
  [0.5, [250, 232, 196], [178, 66, 20], [255, 250, 236]],
  [0.72, [252, 212, 168], [156, 42, 34], [255, 244, 220]],
  [0.92, [250, 160, 118], [98, 18, 72], [255, 232, 190]],
  [1.04, [186, 120, 166], [44, 18, 82], [255, 216, 146]],
  [1.2, [92, 104, 176], [13, 11, 48], [255, 214, 130]],
]
const sunAt = (s: number, W: number, H: number) => [W * (0.08 + 0.84 * s), H * (0.215 - 0.15 * Math.sin(Math.PI * clamp(s, -0.3, 1.3)))]
// s: 0 sunrise, 1 sunset, a little past either is night.
function paint(pic: Well, out: Uint32Array, s: number, time: number) {
  const { W, H, t, grain, land, roof } = pic
  let i = 0
  while (i < KEYS.length - 2 && s > KEYS[i + 1][0]) i++
  const u = clamp((s - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])),
    [paper, ink, glow] = ([1, 2, 3] as const).map((k) => KEYS[i][k].map((v, c) => mix(v, KEYS[i + 1][k][c], u)))
  const lut = new Uint32Array(1600)
  for (let q = 0; q < 1600; q++) {
    const a = smooth(0, 1, (q - 256) / 560),
      b = clamp((q - 800) / 420),
      c = [0, 1, 2].map((e) => mix(mix(ink[e], paper[e], a), glow[e], b))
    lut[q] = ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0
  }
  const day = smooth(-0.06, 0.1, s) * smooth(1.06, 0.9, s),
    night = 1 - day,
    e = Math.PI * clamp(s, 0.02, 0.98),
    moon = night > 0.9,
    tan = moon ? 0.95 : Math.abs(Math.tan(e)),
    side = s < 0.5 ? 1 : -1,
    lx = moon ? side * 0.7 : -Math.cos(e),
    ly = moon ? 0.7 : Math.sin(e)
  const need = s < 0.5 === night < 0.9 ? t.l : t.r,
    soft = 1 / (0.07 + tan * 0.14),
    base = 256.5,
    [ax, ay] = sunAt(s, W, H),
    R = W * 0.036
  const { nx, ny, amb, tone, lamp } = t,
    A = (0.2 + 0.16 * day + 0.06 * ly * day) * 600,
    shine = Math.max(day, clamp((night - 0.9) * 10) * 0.42),
    B = 600 * shine * 0.3,
    C = 600 * shine * 0.5,
    D = 600 * night * night
  const put = (p: number, v: number) => {
    const q = (base + v + grain[p]) | 0
    out[p] = lut[q < 0 ? 0 : q > 1599 ? 1599 : q]
  }
  for (let k = 0; k < land.length; k++) {
    const p = land[k]
    let lit = (tan - need[p]) * soft + 0.5
    lit = lit < 0 ? 0 : lit > 1 ? 1 : lit
    let dot = nx[p] * lx + ny[p] * ly + 0.08
    if (dot < 0) dot = 0
    const q = (base + tone[p] * (amb[p] * A + lit * (B + C * dot)) + lamp[p] * D + grain[p]) | 0
    out[p] = lut[q < 0 ? 0 : q > 1599 ? 1599 : q]
  }
  for (let x = 0; x < W; x++)
    for (let y = 0; y < roof[x]; y++) {
      const d2 = (x - ax) * (x - ax) + (y - ay) * (y - ay),
        far = y / (H * 0.24)
      let v = (0.34 + 0.36 * far - night * 0.2) * 600 + (day * 210) / (1 + d2 / (W * W * 0.006))
      if (d2 < (R + 1) * (R + 1)) v = 1050
      put(y * W + x, v)
    }
  if (night > 0.3)
    for (const [x, y, a] of pic.stars)
      if (y < roof[x] - 4) {
        const v = 300 + 700 * a * night
        put(y * W + x, v)
        if (a > 0.75) {
          put(y * W + x + 1, v)
          put((y + 1) * W + x, v)
          put((y + 1) * W + x + 1, v)
        }
      }
  water(pic, out, lut, time, day, night, ax)
  return lut
}
const at = (s: number) => {
  let i = 0
  while (i < KEYS.length - 2 && s > KEYS[i + 1][0]) i++
  return [i, clamp((s - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]))]
}
const inkAt = (s: number) => {
  const [i, u] = at(s)
  return KEYS[i][2].map((v, c) => mix(v, KEYS[i + 1][2][c], u))
}
const shimmer = (pic: Well, out: Uint32Array, lut: Uint32Array, s: number, time: number) => {
  const day = smooth(-0.06, 0.1, s) * smooth(1.06, 0.9, s)
  water(pic, out, lut, time, day, 1 - day, sunAt(s, pic.W, pic.H)[0])
}
function water(pic: Well, out: Uint32Array, lut: Uint32Array, time: number, day: number, night: number, ax: number) {
  const { W, pool, grain } = pic
  for (let k = 0; k < pool.length; k++) {
    const p = pool[k],
      x = p % W,
      y = (p / W) | 0,
      w = noise(x * 0.035 + time * 0.25, y * 0.22 - time * 0.8)
    const a = Math.abs(x - (W * 0.5 + (ax - W * 0.5) * 0.36) + (w - 0.5) * 40) / (W * 0.03)
    const v = 120 + 130 * w * (0.4 + day) + 900 * smooth(0.42, 0.75, w) * Math.exp(-a * a) * (day * 0.9 + night * 0.35)
    const q = (256 + v + grain[p]) | 0
    out[p] = lut[q < 0 ? 0 : q > 1599 ? 1599 : q]
  }
}

const NIGHT = 0.2
/** Hours on a clock, for people who can't see the picture. The sun rises at six. */
const clock = (s: number) => new Date(2000, 0, 1, 6, Math.round(s * 720)).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })

export interface StepwellProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** The time of day: 0 is sunrise, 0.5 noon and 1 sunset. From -0.2 to 1.2, so a little past either end is night. */
  time?: number
  /** Where the day starts when `time` is left out. */
  defaultTime?: number
  onTimeChange?: (time: number) => void
  /** Keeps the sun where it is until somebody takes it. Without this the day goes by on its own. */
  still?: boolean
  /** What screen readers call it. */
  label?: string
}

/** An old stepwell. Drag the sun and the shadows go with it. At night the lamps are lit. */
export function Stepwell({ time, defaultTime = 0.14, onTimeChange, still, label = "Time of day at a stepwell", className, onFocus, onKeyDown, ...props }: StepwellProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const [said, setSaid] = React.useState(time ?? defaultTime)
  const live = React.useRef({ want: time ?? defaultTime, held: time !== undefined || !!still, touched: -1e9, onTimeChange, birds: () => {} })
  React.useEffect(() => {
    live.current.held = time !== undefined || !!still
    live.current.onTimeChange = onTimeChange
  })
  React.useEffect(() => {
    if (time === undefined) return
    live.current.want = clamp(time, -NIGHT, 1 + NIGHT)
    setSaid(live.current.want)
  }, [time])

  const go = React.useCallback((to: number) => {
    const s = clamp(Math.round(to * 1000) / 1000, -NIGHT, 1 + NIGHT)
    if (s === live.current.want) return
    live.current.want = s
    setSaid(s)
    live.current.onTimeChange?.(s)
  }, [])

  const [plan] = React.useState<Plan<Well>>(() => ({
    shape: 0.89,
    wide: 900,
    grow,
    start(well, c, W, H) {
      const bits = new Uint32Array(W * H)
      const image = new ImageData(new Uint8ClampedArray(bits.buffer), W, H)
      const back = document.createElement("canvas")
      back.width = W
      back.height = H
      const b = back.getContext("2d")!
      const r = dice(8)
      let [s, drawn, lut] = [live.current.want, 9, new Uint32Array()]
      let flock: Bird[] = []
      // The colour that stood in for the picture would show at the round corners.
      box.current!.style.backgroundColor = "transparent"
      live.current.birds = () => {
        for (let i = 0; i < 26 && flock.length < 60; i++)
          flock.push({
            x: W * (0.5 + (r() - 0.5) * 0.2),
            y: H * (0.86 + r() * 0.05),
            vx: (r() - 0.5) * W * 0.5,
            vy: -H * (0.25 + r() * 0.3),
            beat: r() * 6,
            size: 0.7 + r() * 0.6,
            wait: r() * 0.5,
            way: r() < 0.5 ? 1 : -1,
            age: 0,
          })
      }
      return {
        frame(dt, now, hand) {
          const me = live.current
          const quiet = calm()
          if (hand.down) {
            go(mix(-NIGHT, 1 + NIGHT, clamp(hand.x / W, 0.02, 0.98)))
            me.touched = now
          } else if (!me.held && !quiet && now - me.touched > 7) {
            me.want += dt * 0.028
            if (me.want > 1 + NIGHT) me.want = s = -NIGHT
          }
          s = quiet ? me.want : s + (me.want - s) * (1 - Math.exp(-dt * 9))
          if (Math.abs(s - drawn) > 0.0008) {
            lut = paint(well, bits, s, now)
            drawn = s
            b.putImageData(image, 0, 0)
          } else if (!quiet) {
            shimmer(well, bits, lut, s, now)
            b.putImageData(image, 0, 0, well.box[0], well.box[1], well.box[2], well.box[3])
          }
          c.drawImage(back, 0, 0)
          if (flock.length) flock = fly(c, flock, dt, W, H, inkAt(s))
        },
        tap: () => live.current.birds(),
      }
    },
  }))
  useDrawing(box, plan)

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={-NIGHT}
      aria-valuemax={1 + NIGHT}
      aria-valuenow={said}
      aria-valuetext={clock(said)}
      onFocus={(e) => {
        onFocus?.(e)
        setSaid(live.current.want)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.defaultPrevented) return
        const to = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2, Home: -9, End: 9 }[e.key]
        if (to) {
          go(live.current.want + to)
          live.current.touched = performance.now() / 1000
        } else if (e.key === "Enter" || e.key === " ") live.current.birds()
        else return
        e.preventDefault()
      }}
      className={cn(
        "relative aspect-[100/89] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[1.75rem] bg-[#e5a688] outline-none transition-[background-color] delay-500 active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    >
      <canvas aria-hidden="true" className="size-full opacity-0 transition-opacity duration-500 motion-reduce:transition-none" />
    </div>
  )
}

interface Bird {
  x: number
  y: number
  vx: number
  vy: number
  beat: number
  size: number
  wait: number
  way: number
  age: number
}

/** Moves the birds, draws them in the ink of the hour, and gives back those still in the picture. */
function fly(c: CanvasRenderingContext2D, flock: Bird[], dt: number, W: number, H: number, ink: number[]) {
  c.fillStyle = `rgb(${ink.map((n) => n | 0)})`
  for (const q of flock) {
    if ((q.wait -= dt) > 0) continue
    q.beat += dt * (9 + q.size * 3)
    q.age += dt
    // Round and round above the well, and away after a while.
    q.vx += ((W * 0.5 - q.x) * 0.7 - (q.y - H * 0.2) * 1.3 * q.way + (q.age > 4 ? q.way * W * 0.4 : 0)) * dt
    q.vy += ((H * 0.13 - q.y) * 1.1 + (q.x - W * 0.5) * 0.35 * q.way - (q.age > 4 ? H * 0.5 : 0)) * dt
    q.x += q.vx * dt
    q.y += q.vy * dt
    const k = W * 0.0125 * q.size * (1 - 0.35 * clamp(1 - q.y / H))
    const f = Math.sin(q.beat)
    c.save()
    c.translate(q.x, q.y)
    c.scale(q.vx < 0 ? -1 : 1, 1)
    c.rotate(Math.atan2(q.vy, Math.abs(q.vx) + W * 0.1) * 0.6)
    c.beginPath()
    c.ellipse(0, 0, k * 0.85, k * 0.24, 0, 0, 7)
    c.fill()
    c.beginPath()
    c.moveTo(k * 0.35, 0)
    c.quadraticCurveTo(k * 0.2, -f * k * 1.1, -k * 0.35, -f * k * 1.7)
    c.quadraticCurveTo(-k * 0.35, -f * k * 0.5, -k * 0.35, 0)
    c.fill()
    c.beginPath()
    c.moveTo(-k * 0.6, 0)
    c.lineTo(-k * 1.35, -k * 0.16)
    c.lineTo(-k * 1.35, k * 0.2)
    c.fill()
    c.restore()
  }
  return flock.filter((q) => q.y > -W * 0.05 && q.x > -W * 0.1 && q.x < W * 1.1)
}
