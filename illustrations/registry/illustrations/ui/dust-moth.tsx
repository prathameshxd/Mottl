"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { calm, clamp, clouds, dice, mix, noise, smooth, useDrawing, type Plan } from "@/registry/illustrations/hooks/use-drawing"

/*
 * A moth made of 96,000 specks. Each has a place on a wing and a colour from its pattern, and a spring that brings it
 * back there. The wings are flat shapes that turn round the body, so the specks follow when it flaps.
 */

export type MothKind = "rust" | "green" | "slate"
type Dye = Record<"root" | "mid" | "pale" | "edge" | "dark" | "eye" | "fur", string>
interface Kind {
  name: MothKind
  fore: number[][]
  hind: number[][]
  dye: Dye
  hindDye?: Dye
  eyes: number[][]
  band: number
}
interface Specks {
  x: Float32Array
  y: Float32Array
  z: Float32Array
  part: Uint8Array
  c: Uint8Array
}
type Numbers = Record<"x" | "y" | "vx" | "vy" | "c" | "pull" | "late" | "sx" | "sy" | "lit" | "stray", Float32Array>
interface Moth extends Numbers {
  N: number
  all: Specks[]
  kind: number
  t: number
  since: number
  fresh: boolean
}
/** The hand, in wingspans from the middle. */
interface Push {
  x: number
  y: number
  vx: number
  vy: number
  on: boolean
}

// A moth drawn in dust. Lengths are in wingspans: x runs from the body to the right wing tip, y down.
const curve = (pts: number[][], per = 14) => {
  const o: number[][] = [],
    n = pts.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n])
    for (let s = 0; s < per; s++) {
      const t = s / per
      o.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)))
    }
  }
  return o
}
const inside = (o: number[][], x: number, y: number) => {
  let c = false
  for (let i = 0, j = o.length - 1; i < o.length; j = i++)
    if (o[i][1] > y !== o[j][1] > y && x < ((o[j][0] - o[i][0]) * (y - o[i][1])) / (o[j][1] - o[i][1]) + o[i][0]) c = !c
  return c
}
// how far along the way to the edge a point is, and the angle it is seen at from the root
function wing(pts: number[][], rx: number, ry: number) {
  const o = curve(pts),
    reach = new Float32Array(720)
  for (let a = 0; a < 720; a++) {
    const c = Math.cos((a / 360) * Math.PI - Math.PI),
      s = Math.sin((a / 360) * Math.PI - Math.PI)
    let best = 0.02
    for (let i = 0; i < o.length; i++) {
      const [x1, y1] = o[i],
        [x2, y2] = o[(i + 1) % o.length],
        dx = x2 - x1,
        dy = y2 - y1,
        k = c * dy - s * dx
      if (!k) continue
      const t = ((x1 - rx) * dy - (y1 - ry) * dx) / k,
        u = ((x1 - rx) * s - (y1 - ry) * c) / k
      if (t > best && u >= 0 && u <= 1) best = t
    }
    reach[a] = best
  }
  const xs = o.map((p) => p[0]),
    ys = o.map((p) => p[1])
  return {
    o,
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    at(x: number, y: number) {
      const a = Math.atan2(y - ry, x - rx),
        q = ((a + Math.PI) / Math.PI) * 360
      return [Math.hypot(x - rx, y - ry) / mix(reach[(q | 0) % 720], reach[((q | 0) + 1) % 720], q % 1), a]
    },
  }
}
const C = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  blend = (a: number[], b: number[], t: number) => a.map((v, i) => mix(v, b[i], t))
const KINDS: Kind[] = [
  {
    // rust and cream, with a hooked tip
    name: "rust",
    fore: [
      [0.02, -0.03],
      [0.1, -0.12],
      [0.24, -0.235],
      [0.37, -0.3],
      [0.47, -0.305],
      [0.5, -0.25],
      [0.465, -0.18],
      [0.44, -0.08],
      [0.41, 0.0],
      [0.28, 0.02],
      [0.13, 0.035],
      [0.03, 0.03],
    ],
    hind: [
      [0.02, 0.0],
      [0.14, -0.005],
      [0.3, 0.0],
      [0.36, 0.06],
      [0.355, 0.15],
      [0.3, 0.235],
      [0.21, 0.27],
      [0.12, 0.225],
      [0.06, 0.13],
      [0.025, 0.06],
    ],
    dye: { root: "#5b2416", mid: "#b4532a", pale: "#e9cba4", edge: "#8a5a3c", dark: "#2a1210", eye: "#d98f4e", fur: "#8e3c22" },
    eyes: [
      [0.3, -0.15, 0.034],
      [0.215, 0.105, 0.042],
    ],
    band: 0.66,
  },
  {
    // pale green with long tails
    name: "green",
    fore: [
      [0.02, -0.03],
      [0.12, -0.13],
      [0.27, -0.235],
      [0.4, -0.275],
      [0.465, -0.262],
      [0.455, -0.19],
      [0.41, -0.1],
      [0.37, -0.02],
      [0.25, 0.01],
      [0.12, 0.025],
      [0.03, 0.03],
    ],
    hind: [
      [0.02, 0.0],
      [0.14, -0.01],
      [0.28, 0.0],
      [0.325, 0.07],
      [0.28, 0.15],
      [0.22, 0.21],
      [0.2, 0.29],
      [0.225, 0.38],
      [0.215, 0.43],
      [0.165, 0.42],
      [0.14, 0.33],
      [0.125, 0.23],
      [0.075, 0.15],
      [0.03, 0.07],
    ],
    dye: { root: "#dfe9c9", mid: "#8fbf97", pale: "#d3e6bd", edge: "#c48a9c", dark: "#4b2b46", eye: "#e3b75c", fur: "#efe8d2" },
    eyes: [
      [0.285, -0.165, 0.021],
      [0.2, 0.085, 0.023],
    ],
    band: 0.8,
  },
  {
    // slate, with rose under it
    name: "slate",
    fore: [
      [0.02, -0.03],
      [0.12, -0.1],
      [0.26, -0.2],
      [0.4, -0.275],
      [0.49, -0.29],
      [0.485, -0.23],
      [0.43, -0.13],
      [0.36, -0.045],
      [0.24, 0.005],
      [0.12, 0.03],
      [0.03, 0.03],
    ],
    hind: [
      [0.02, 0.0],
      [0.13, -0.01],
      [0.26, -0.005],
      [0.325, 0.05],
      [0.32, 0.12],
      [0.27, 0.185],
      [0.19, 0.205],
      [0.11, 0.18],
      [0.055, 0.11],
      [0.025, 0.05],
    ],
    dye: { root: "#3d4460", mid: "#68708e", pale: "#b9bccb", edge: "#3a3f5a", dark: "#1b1a2c", eye: "#e8a2a0", fur: "#4d5272" },
    hindDye: { root: "#e6a7a5", mid: "#d8727f", pale: "#f0c3b4", edge: "#33253e", dark: "#241a30", eye: "#8fb3d9", fur: "#4d5272" },
    eyes: [
      [0.31, -0.155, 0.018],
      [0.195, 0.085, 0.05],
    ],
    band: 0.58,
  },
]
// Every speck: x, y at rest, which part it is on (0 body, 1 fore wing, 2 hind wing), colour, how high it stands.
function* specks(kind: Kind, N: number, seed: number): Generator<void, Specks> {
  const r = dice(seed),
    out = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), part: new Uint8Array(N), c: new Uint8Array(N * 3) }
  const fore = wing(kind.fore, 0.01, 0),
    hind = wing(kind.hind, 0.01, 0.02),
    put = (i: number, x: number, y: number, z: number, part: number, c: number[], l: number) => {
      out.x[i] = x
      out.y[i] = y
      out.z[i] = z
      out.part[i] = part
      for (let e = 0; e < 3; e++) out.c[i * 3 + e] = clamp(c[e] * l, 0, 255)
    }
  const split = [0.56 * N, 0.9 * N]
  for (let i = 0; i < N; i++) {
    if (i % 3000 === 2999) yield
    const side = i & 1 ? 1 : -1
    if (i < split[1]) {
      const f = i < split[0],
        w = f ? fore : hind,
        d = !f && kind.hindDye ? kind.hindDye : kind.dye,
        [bx, by, ex, ey] = w.box
      for (;;) {
        const x = mix(bx, ex, r()),
          y = mix(by, ey, r())
        if (!inside(w.o, x, y)) continue
        const [q, a] = w.at(x, y),
          wob = (noise(x * 26, y * 26) - 0.5) * 0.05,
          e = q + wob + Math.abs(Math.sin(a * 19)) * 0.035
        let c = blend(C(d.root), C(d.mid), smooth(0.05, 0.4, e))
        c = blend(c, C(d.pale), 0.75 * smooth(kind.band - 0.16, kind.band - 0.03, e))
        const line = (at: number, wide: number) => Math.exp(-(((e - at) / wide) ** 2))
        c = blend(c, C(d.dark), 0.9 * line(kind.band, 0.012) + 0.55 * line(0.36, 0.014))
        c = blend(c, C(d.mid), smooth(kind.band + 0.01, kind.band + 0.1, e) * 0.85)
        c = blend(c, C(d.edge), smooth(0.86, 0.95, e))
        c = blend(c, C(d.dark), 0.8 * line(0.955, 0.012))
        c = blend(c, C(d.pale), 0.35 * smooth(0.55, 0.8, clouds(x * 15, y * 15, 3)))
        const vein = Math.abs((((a * 7.2) / Math.PI) * 2) % 1)
        let l = 0.86 + 0.32 * noise(a * 60, q * 5) - 0.22 * Math.exp(-(((vein - 0.5) / 0.07) ** 2)) * smooth(0.1, 0.3, q)
        const [ox, oy, or] = kind.eyes[f ? 0 : 1],
          m = Math.hypot(x - ox, (y - oy) * 1.1) / or
        let pass = 0.62 + 0.38 * r()
        if (m < 1.25) {
          c = m > 1.05 ? C(d.pale) : m > 0.78 ? C(d.dark) : m > 0.42 ? blend(C(d.eye), C(d.pale), clamp((y - oy) / or + 0.3)) : C(d.dark)
          if (Math.hypot(x - ox + or * 0.16, y - oy + or * 0.2) < or * 0.13) c = [255, 250, 240]
          l = 1
          pass = 1
        }
        // under the fore wing it is dark; thin towards the very edge
        if (!f) l *= 0.72 + 0.28 * smooth(-0.005, 0.07, y - 0.02 - x * 0.06)
        l *= 1.06 - 0.2 * smooth(0.35, 0, q)
        if (r() > pass * (1 - 0.72 * smooth(0.95, 1, q))) continue
        put(i, side * (x + (r() - 0.5) * 0.003), y, 0.02 * Math.sin(q * 2.6) + (f ? 0.006 : 0), f ? 1 : 2, c, l * (0.9 + 0.2 * r()))
        break
      }
    } else if (i < N * 0.985) {
      // the body: a furred chest and a belly in rings
      const chest = r() < 0.52,
        t = r() * Math.PI * 2,
        k = Math.sqrt(r()),
        d = kind.dye
      let x, y, z, l, c
      if (chest) {
        x = Math.cos(t) * k * 0.042
        y = -0.03 + Math.sin(t) * k * 0.062
        z = Math.sqrt(1 - k * k) * 0.045
        l = 0.62 + 0.5 * (z / 0.045) * (0.7 + 0.6 * r())
        c = blend(C(d.fur), C(d.pale), 0.5 * r() * smooth(0.2, 1, k))
      } else {
        const u = r(),
          w = 0.031 * Math.sin(Math.PI * (0.14 + 0.82 * u)) ** 0.7,
          v = r() * 2 - 1
        x = v * w
        y = 0.03 + u * 0.19
        z = Math.sqrt(1 - v * v) * w
        const ring = (u * 7) % 1
        l = (0.6 + 0.5 * (z / w)) * (ring > 0.78 ? 0.62 : 1)
        c = blend(C(d.fur), C(d.pale), ring < 0.3 ? 0.55 : 0.1)
      }
      put(i, x, y, z + 0.01, 0, c, l)
    } else {
      // the feelers, like two small combs
      const s = i & 1 ? 1 : -1,
        u = r(),
        v = r() < 0.3 ? 0 : (r() < 0.5 ? -1 : 1) * r() * 0.026 * Math.sin(Math.PI * clamp(u * 0.9 + 0.08)),
        g = Math.round(u * 26) / 26,
        q = v ? g : u
      put(i, s * (0.014 + q * 0.13 + v * 0.45), -0.085 - Math.sin(q * 1.5) * 0.1 + Math.abs(v) * 0.5 - v * 0.7, 0.03, 0, C(kind.dye.fur), 0.72)
    }
  }
  return out
}
function* grow(N: number): Generator<void, Moth> {
  const all: Specks[] = []
  for (let k = 0; k < KINDS.length; k++) all.push(yield* specks(KINDS[k], N, 7))
  return begin(all, N)
}
function begin(all: Specks[], N: number): Moth {
  const r = dice(3),
    F = () => new Float32Array(N),
    m = {
      N,
      all,
      kind: 0,
      sx: F(),
      sy: F(),
      lit: F(),
      stray: F(),
      fresh: true,
      x: F(),
      y: F(),
      vx: F(),
      vy: F(),
      c: Float32Array.from(all[0].c),
      pull: F(),
      late: F(),
      t: 0,
      since: 9,
    }
  for (let i = 0; i < N; i++) {
    m.pull[i] = 0.5 + r() * r() * 1.6
    m.late[i] = r()
  }
  return m
}
// Moves every speck. hand: { x, y, vx, vy, on } in wingspans. Writes places to m.sx, m.sy and light to m.lit.
function move(m: Moth, dt: number, hand: Push, quiet: boolean) {
  const { N, x, y, vx, vy, c, pull, late } = m,
    a = m.all[m.kind]
  m.t += dt
  m.since += dt
  const flap = quiet ? 0.12 : 0.34 + 0.3 * Math.sin(m.t * 1.9) + 0.1 * Math.sin(m.t * 0.7) + 0.5 * Math.exp(-((m.since - 1.9) ** 2) * 5) * Math.sin(m.t * 17)
  const sway = quiet ? 0 : Math.sin(m.t * 0.9) * 0.035,
    lift = quiet ? 0 : Math.sin(m.t * 1.9 - 0.9) * 0.012,
    cs = Math.cos(sway),
    sn = Math.sin(sway)
  const cf = Math.cos(flap),
    sf = Math.sin(flap),
    ch = Math.cos(flap * 0.86 + 0.05),
    sh = Math.sin(flap * 0.86 + 0.05)
  const reach = 0.075,
    R2 = reach * reach,
    blow = hand.on ? 1 : 0
  for (let i = 0; i < N; i++) {
    const part = a.part[i],
      ax = a.x[i],
      az = a.z[i]
    let X = ax,
      Z = az
    if (part) {
      const k = part === 1 ? cf : ch,
        q = part === 1 ? sf : sh,
        b = ax < 0 ? -ax : ax
      X = ax * k
      Z = az + b * q
    }
    const p = 1 / (1 - Z * 0.45),
      px = X * p,
      py = (a.y[i] - Z * 0.16) * p + lift,
      hx = px * cs - py * sn,
      hy = px * sn + py * cs
    if (m.fresh) {
      x[i] = hx
      y[i] = hy
    }
    const dx = hx - x[i],
      dy = hy - y[i],
      loose = Math.min(1, (dx * dx + dy * dy) * 220),
      wait = m.since < 1.6 ? clamp((m.since - 0.25 - late[i] * 0.9) * 2.2) : 1
    // held tight when home, drifting when loose
    const k = (loose < 0.02 ? 900 : 26 * pull[i] + 34) * wait,
      drag = loose < 0.02 ? 42 : 5.2
    let fx = dx * k - vx[i] * drag,
      fy = dy * k - vy[i] * drag
    if (loose > 0.02) {
      const s = 9,
        w = m.t * 0.5,
        n1 = Math.sin(y[i] * s + w * 3 + Math.sin(x[i] * 13 - w)),
        n2 = Math.sin(x[i] * s - w * 2.4 + Math.sin(y[i] * 15 + w))
      fx += n1 * 1.5 * loose
      fy += n2 * 1.5 * loose - 0.25 * (1 - wait)
    }
    if (blow) {
      const ex = x[i] - hand.x,
        ey = y[i] - hand.y,
        e2 = ex * ex + ey * ey
      if (e2 < R2) {
        const e = Math.sqrt(e2) || 0.001,
          g = (1 - e / reach) * (0.4 + late[i])
        fx += (ex / e) * g * 70 + hand.vx * g * 26
        fy += (ey / e) * g * 70 + hand.vy * g * 26
      }
    }
    vx[i] += fx * dt
    vy[i] += fy * dt
    if (loose < 0.02 && e0(hand, hx, hy, R2)) {
      x[i] = hx
      y[i] = hy
      vx[i] = vy[i] = 0
    } else {
      x[i] += vx[i] * dt
      y[i] += vy[i] * dt
    }
    m.sx[i] = x[i]
    m.sy[i] = y[i]
    const open = part === 0 ? 1 : part === 1 ? 0.72 + 0.34 * cf + (ax < 0 ? 0.14 : -0.1) * sf : 0.7 + 0.34 * ch + (ax < 0 ? 0.14 : -0.1) * sh
    m.lit[i] = open
    m.stray[i] = loose
    if (m.since < 3) {
      const g = wait * 0.07
      for (let q = i * 3, e = 0; e < 3; e++) c[q + e] += (a.c[q + e] - c[q + e]) * g
    }
  }
  m.fresh = false
}
const e0 = (h: Push, x: number, y: number, R2: number) => !h.on || (x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) > R2 * 1.6
function burst(m: Moth, x: number, y: number, force: number) {
  const r = dice((m.t * 1000) | 0)
  for (let i = 0; i < m.N; i++) {
    const dx = m.x[i] - x,
      dy = m.y[i] - y,
      d = Math.hypot(dx, dy) + 0.04,
      g = (force * (0.3 + 0.9 * r())) / (0.25 + d * 3),
      t = (r() - 0.5) * 1.1
    m.vx[i] += ((dx / d) * Math.cos(t) - (dy / d) * Math.sin(t)) * g
    m.vy[i] += ((dy / d) * Math.cos(t) + (dx / d) * Math.sin(t)) * g - 0.12 * force
  }
}
// out: Uint32Array over W by H, cleared here.
function paint(m: Moth, out: Uint32Array, W: number, H: number, span: number, cy: number) {
  out.fill(0)
  const { sx, sy, lit, stray, c, N, late } = m
  for (let i = 0; i < N; i++) {
    const X = (W / 2 + sx[i] * span) | 0,
      Y = (cy + sy[i] * span) | 0
    if (X < 1 || Y < 1 || X > W - 4 || Y > H - 4) continue
    const rim = Math.min(X, W - X, Y, H - Y) / (W * (0.035 + 0.13 * stray[i]))
    if (rim < 1 && late[i] > rim * rim) continue
    const l = lit[i],
      q = i * 3,
      a = c[q] * l,
      b = c[q + 1] * l,
      d = c[q + 2] * l,
      v = (255 << 24) | ((d > 255 ? 255 : d) << 16) | ((b > 255 ? 255 : b) << 8) | (a > 255 ? 255 : a),
      p = Y * W + X
    out[p] = v
    out[p + 1] = v
    out[p + W] = v
    if (i % 3) out[p + W + 1] = v
  }
}

export const mothKinds = KINDS.map((k) => k.name)

export interface DustMothProps extends React.ComponentProps<"button"> {
  /** Which moth it is. Leave it out and a tap brings the next one. */
  kind?: MothKind
  defaultKind?: MothKind
  onKindChange?: (kind: MothKind) => void
  /** What screen readers call it. They also hear which moth is there. */
  label?: string
}

/** A moth drawn in dust. Brush it off its wings, or tap and it comes back as another moth. */
export function DustMoth({ kind, defaultKind = "rust", onKindChange, label = "Moth made of dust", className, onClick, ...props }: DustMothProps) {
  const box = React.useRef<HTMLButtonElement>(null)
  const [own, setOwn] = React.useState(defaultKind)
  const now = kind ?? own
  const live = React.useRef({ kind: now, from: [0, 0], tapped: false })
  React.useEffect(() => {
    live.current.kind = now
  }, [now])

  const [plan] = React.useState<Plan<Moth>>(() => ({
    shape: 0.8,
    wide: 1000,
    *grow() {
      const moth = yield* grow(96000)
      moth.kind = mothKinds.indexOf(live.current.kind)
      moth.c.set(moth.all[moth.kind].c)
      return moth
    },
    start(moth, c, W, H) {
      const bits = new Uint32Array(W * H)
      const image = new ImageData(new Uint8ClampedArray(bits.buffer), W, H)
      const [span, cy] = [W * 0.9, H * 0.44]
      const push: Push = { x: 0, y: 0, vx: 0, vy: 0, on: false }
      return {
        frame(dt, _, hand) {
          const quiet = calm()
          const to = mothKinds.indexOf(live.current.kind)
          if (to !== moth.kind) {
            moth.kind = to
            moth.since = quiet ? 1.6 : 0
            if (quiet) moth.fresh = true
            else burst(moth, live.current.from[0], live.current.from[1], 1.15)
          }
          push.x = (hand.x - W / 2) / span
          push.y = (hand.y - cy) / span
          push.vx = clamp(hand.vx / span, -3, 3)
          push.vy = clamp(hand.vy / span, -3, 3)
          // A hand that rests lets the dust settle under it.
          push.on = hand.near && performance.now() - hand.moved < 160
          if (hand.down) live.current.from = [push.x, push.y]
          move(moth, dt, push, quiet)
          paint(moth, bits, W, H, span, cy)
          c.putImageData(image, 0, 0)
        },
        tap: () => {
          live.current.tapped = true
        },
      }
    },
  }))
  useDrawing(box, plan)

  return (
    <button
      ref={box}
      type="button"
      aria-label={`${label}, ${now}`}
      onClick={(e) => {
        onClick?.(e)
        // Letting go after a brush over the wings is no tap. A key has no `detail`.
        const brushed = e.detail > 0 && !live.current.tapped
        live.current.tapped = false
        if (e.defaultPrevented || brushed) return
        const next = mothKinds[(mothKinds.indexOf(now) + 1) % mothKinds.length]
        if (!e.detail) live.current.from = [0, 0]
        setOwn(next)
        onKindChange?.(next)
      }}
      className={cn(
        "relative block aspect-[5/4] w-full touch-pan-y select-none rounded-[1.75rem] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    >
      <canvas aria-hidden="true" className="size-full opacity-0 transition-opacity duration-500 motion-reduce:transition-none" />
    </button>
  )
}
