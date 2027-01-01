"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface BurningOfferProps {
  /** What is on offer, in a few words. */
  name: string
  /** The offer, printed on the paper. */
  price: string
  /** What it costs once the paper is gone. */
  was: string
  /** When it was lit and when the last of it burns, in milliseconds. The paper that is left is the time that is left. */
  startsAt: number
  endsAt: number
  /** Printed on the paper. A picture from another site has to allow it (CORS), or the paper stays plain. */
  image?: string
  /** The fire is out, and the offer is theirs. */
  kept: boolean
  onKeep: () => void
  onEnd?: () => void
  hint?: string
  keptText?: string
  wasText?: string
  className?: string
}

const W = 400
const H = 500
/** The paper, inside the card. */
const P = { x: 15, y: 15, w: 370, h: 470 }
/** Dots to a unit on the paper. */
const S = 1.5
const PW = P.w * S
const PH = P.h * S
/** How far ahead of the fire the paper is already changed. */
const REACH = 58
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
type Ink = CanvasRenderingContext2D
const surface = (w: number, h: number, read = false) => {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  return canvas.getContext("2d", { willReadFrequently: read })!
}

/** Smooth noise from 0 to 1 that repeats every 256 steps. */
const grid = new Float32Array(65536)
for (let i = 0, s = 7919; i < grid.length; i++) grid[i] = (s = (s * 16807) % 2147483647) / 2147483647
function noise(x: number, y: number) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  let u = x - ix
  let v = y - iy
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const x0 = ix & 255
  const x1 = (ix + 1) & 255
  const r0 = (iy & 255) << 8
  const r1 = ((iy + 1) & 255) << 8
  return (grid[r0 + x0] * (1 - u) + grid[r0 + x1] * u) * (1 - v) + (grid[r1 + x0] * (1 - u) + grid[r1 + x1] * u) * v
}
const cloud = (x: number, y: number) => noise(x, y) * 0.53 + noise(x * 2.1 + 9, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 5) * 0.2

interface Plan {
  /** When the fire gets to each dot, and how fast it is going there. */
  when: Float32Array
  pace: Float32Array
  /** Which way the unburnt paper lies, from -127 to 127. */
  gx: Int8Array
  gy: Int8Array
  grain: Uint8Array
  /** The dots in the order they burn, and where each step of time starts in that list. */
  order: Uint32Array
  steps: Uint32Array
  first: number
  last: number
}
const STEPS = 1024
let plan: Plan | null = null

/**
 * The whole fire, worked out before it starts. It spreads from cell to cell, faster along the fibres than across them and
 * faster where the paper is thin. That is what gives a burnt edge its bays.
 */
function makePlan(): Plan {
  const cell = 3
  const cw = Math.ceil(P.w / cell) + 1
  const ch = Math.ceil(P.h / cell) + 1
  const pace = new Float32Array(cw * ch)
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) pace[y * cw + x] = Math.exp((cloud(x / 21, y / 21) - 0.5) * 3.1 + (noise(x / 5 + 40, y / 5) - 0.5) * 0.8)
  const at = new Float32Array(cw * ch).fill(1e9)
  const done = new Uint8Array(cw * ch)
  const heap: number[] = []
  const swap = (a: number, b: number) => ([heap[a], heap[b]] = [heap[b], heap[a]])
  const push = (i: number) => {
    heap.push(i)
    for (let k = heap.length - 1; k && at[heap[k]] < at[heap[(k - 1) >> 1]]; k = (k - 1) >> 1) swap(k, (k - 1) >> 1)
  }
  const pop = () => {
    const top = heap[0]
    const end = heap.pop()!
    if (heap.length) {
      heap[0] = end
      for (let k = 0; ; ) {
        let low = k
        for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && at[heap[c]] < at[heap[low]]) low = c
        if (low === k) break
        swap(k, low)
        k = low
      }
    }
    return top
  }
  // It is lit at the top right corner.
  at[cw * 2 + cw - 1] = 0
  push(cw * 2 + cw - 1)
  const wide = 1.3
  while (heap.length) {
    const i = pop()
    if (done[i]) continue
    done[i] = 1
    const [x, y] = [i % cw, (i / cw) | 0]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [nx, ny] = [x + dx, y + dy]
      const n = ny * cw + nx
      if (nx < 0 || ny < 0 || nx >= cw || ny >= ch || done[n]) continue
      const a = Math.min(nx ? at[n - 1] : 1e9, nx < cw - 1 ? at[n + 1] : 1e9)
      const b = Math.min(ny ? at[n - cw] : 1e9, ny < ch - 1 ? at[n + cw] : 1e9)
      // One step of the eikonal equation, with the sheet squeezed along its fibres.
      const [p, q, f] = [1 / cell / cell * wide * wide, 1 / cell / cell, 1 / pace[n] / pace[n]]
      const m = (p * a + q * b) / (p + q)
      const root = m * m - (p * a * a + q * b * b - f) / (p + q)
      let t = root >= 0 ? m + Math.sqrt(root) : 1e9
      if (t < Math.max(a, b) || t >= 1e9) t = Math.min(a + cell / wide / pace[n], b + cell / pace[n])
      if (t < at[n]) {
        at[n] = t
        push(n)
      }
    }
  }
  const size = PW * PH
  const out: Plan = { when: new Float32Array(size), pace: new Float32Array(size), gx: new Int8Array(size), gy: new Int8Array(size), grain: new Uint8Array(size), order: new Uint32Array(size), steps: new Uint32Array(STEPS + 2), first: 1e9, last: 0 }
  // How fast the edge really moves at each cell, and which way, smoothed a little.
  const slope = [0, 1, 2].map(() => new Float32Array(cw * ch))
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const [l, r, u, d] = [Math.max(0, x - 2), Math.min(cw - 1, x + 2), Math.max(0, y - 2), Math.min(ch - 1, y + 2)]
      const dx = (at[y * cw + r] - at[y * cw + l]) / ((r - l) * cell)
      const dy = (at[d * cw + x] - at[u * cw + x]) / ((d - u) * cell)
      const long = Math.hypot(dx, dy)
      slope[0][y * cw + x] = clamp(1 / (long + 1e-4), 0.25, 3.4)
      slope[1][y * cw + x] = dx / (long + 1e-4)
      slope[2][y * cw + x] = dy / (long + 1e-4)
    }
  for (let y = 0; y < PH; y++)
    for (let x = 0; x < PW; x++) {
      const [u, v] = [x / S / cell, y / S / cell]
      const [ix, iy] = [Math.min(cw - 2, u | 0), Math.min(ch - 2, v | 0)]
      const [fx, fy] = [u - ix, v - iy]
      const k = iy * cw + ix
      const read = (m: Float32Array) => (m[k] * (1 - fx) + m[k + 1] * fx) * (1 - fy) + (m[k + cw] * (1 - fx) + m[k + cw + 1] * fx) * fy
      const i = y * PW + x
      const speed = read(slope[0])
      const [X, Y] = [x / S, y / S]
      // Torn fibres.
      const rough = (noise(X / 7, Y / 7 + 31) - 0.5) * 7 + (noise(X / 2.6, Y / 2.1) - 0.5) * 4.4 + (noise(X / 0.9, Y / 0.8 + 77) - 0.5) * 2
      const t = read(at) + rough / speed
      out.when[i] = t
      out.pace[i] = speed
      out.gx[i] = read(slope[1]) * 127
      out.gy[i] = read(slope[2]) * 127
      out.grain[i] = clamp(noise(X / 1.1, Y / 1.1) * 0.5 + noise(X / 3.4 + 60, Y / 2.8) * 0.5) * 255
      if (t < out.first) out.first = t
      if (t > out.last) out.last = t
    }
  const bin = (i: number) => (((out.when[i] - out.first) / (out.last - out.first)) * STEPS) | 0
  for (let i = 0; i < size; i++) out.steps[bin(i) + 1]++
  for (let i = 0; i <= STEPS; i++) out.steps[i + 1] += out.steps[i]
  const next = out.steps.slice()
  for (let i = 0; i < size; i++) out.order[next[bin(i)]++] = i
  return out
}

const VX = 80
const VY = 100
const VC = W / VX
const FX = 200
const FY = 250
const FC = W / FX

/** Hot gas over the card: a small fluid, on the CPU. The wind is coarse and the flames are fine. */
function makeFire() {
  const n = VX * VY
  let [u, v, u2, v2] = [0, 1, 2, 3].map(() => new Float32Array(n))
  const [p, div, curl] = [0, 1, 2].map(() => new Float32Array(n))
  let p2 = new Float32Array(n)
  const [busy, wide] = [0, 1].map(() => new Uint8Array(n))
  let [heat, smoke, heat2, smoke2] = [0, 1, 2, 3].map(() => new Float32Array(FX * FY))
  const pick = (f: Float32Array, x: number, y: number) => {
    x = clamp(x, 0, VX - 1.001)
    y = clamp(y, 0, VY - 1.001)
    const ix = x | 0
    const iy = y | 0
    const fx = x - ix
    const fy = y - iy
    const i = iy * VX + ix
    return (f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + VX] * (1 - fx) + f[i + VX + 1] * fx) * fy
  }
  return {
    get heat() {
      return heat
    },
    get smoke() {
      return smoke
    },
    wind: (x: number, y: number): [number, number] => [pick(u, x / VC, y / VC), pick(v, x / VC, y / VC)],
    /** Push the air, as a hand does. */
    push(x: number, y: number, dx: number, dy: number, r: number) {
      for (let j = Math.max(0, ((y - r) / VC) | 0); j < Math.min(VY, (y + r) / VC); j++)
        for (let i = Math.max(0, ((x - r) / VC) | 0); i < Math.min(VX, (x + r) / VC); i++) {
          const k = 1 - Math.hypot(i * VC - x, j * VC - y) / r
          if (k <= 0) continue
          u[j * VX + i] += dx * k
          v[j * VX + i] += dy * k
        }
    },
    step(dt: number, time: number) {
      // Carry the wind along, and lift whatever is hot.
      for (let y = 0; y < VY; y++)
        for (let x = 0; x < VX; x++) {
          const i = y * VX + x
          const bx = x - (u[i] * dt) / VC
          const by = y - (v[i] * dt) / VC
          const h = heat[Math.min(FY - 1, (y * 2.5) | 0) * FX + Math.min(FX - 1, (x * 2.5) | 0)]
          const keep = 1 - dt * 1.7
          u2[i] = pick(u, bx, by) * keep + (noise(x * 0.16 + 20, y * 0.16 + time * 1.9) - 0.5) * 620 * h * dt
          v2[i] = pick(v, bx, by) * keep - (h * 880 + 6) * dt
        }
      ;[u, u2] = [u2, u]
      ;[v, v2] = [v2, v]
      // Give back the small eddies that the grid wipes out.
      for (let y = 1; y < VY - 1; y++) for (let x = 1, i = y * VX + 1; x < VX - 1; x++, i++) curl[i] = (v[i + 1] - v[i - 1] - u[i + VX] + u[i - VX]) * 0.5
      for (let y = 2; y < VY - 2; y++)
        for (let x = 2, i = y * VX + 2; x < VX - 2; x++, i++) {
          const gx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1])
          const gy = Math.abs(curl[i + VX]) - Math.abs(curl[i - VX])
          const k = (curl[i] * 5.5 * dt) / (Math.hypot(gx, gy) + 1e-3)
          u[i] += gy * k
          v[i] -= gx * k
        }
      for (let y = 1; y < VY - 1; y++) for (let x = 1, i = y * VX + 1; x < VX - 1; x++, i++) div[i] = (u[i + 1] - u[i - 1] + v[i + VX] - v[i - VX]) * 0.5
      let q = p
      for (let turn = 0; turn < 14; turn++) {
        for (let y = 1; y < VY - 1; y++) for (let x = 1, i = y * VX + 1; x < VX - 1; x++, i++) p2[i] = (q[i - 1] + q[i + 1] + q[i - VX] + q[i + VX] - div[i]) * 0.25
        ;[q, p2] = [p2, q]
      }
      if (q !== p) {
        p.set(q)
        p2 = q
      }
      for (let y = 1; y < VY - 1; y++)
        for (let x = 1, i = y * VX + 1; x < VX - 1; x++, i++) {
          u[i] -= (p[i + 1] - p[i - 1]) * 0.5
          v[i] -= (p[i + VX] - p[i - VX]) * 0.5
        }
      // The flames ride on it. They lose the same heat every second, which is what draws them out to a point.
      const ratio = VX / FX
      const cool = dt * 2.05
      // Most of the card is empty air, so leave that out.
      busy.fill(0)
      wide.fill(0)
      for (let y = 0, i = 0; y < FY; y++) for (let x = 0, row = ((y * ratio) | 0) * VX; x < FX; x++, i++) if (heat[i] > 0 || smoke[i] > 0.004) busy[row + ((x * ratio) | 0)] = 1
      for (let i = 0; i < n; i++)
        if (busy[i]) {
          const [x, y] = [i % VX, (i / VX) | 0]
          for (let j = Math.max(0, y - 3); j < Math.min(VY, y + 3); j++) wide.fill(1, j * VX + Math.max(0, x - 2), j * VX + Math.min(VX, x + 3))
        }
      for (let y = 0; y < FY; y++)
        for (let x = 0; x < FX; x++) {
          const i = y * FX + x
          if (!wide[((y * ratio) | 0) * VX + ((x * ratio) | 0)]) {
            heat2[i] = smoke2[i] = 0
            continue
          }
          const bx = clamp(x - (pick(u, x * ratio, y * ratio) * dt) / FC, 0, FX - 1.001)
          const by = clamp(y - (pick(v, x * ratio, y * ratio) * dt) / FC, 0, FY - 1.001)
          const ix = bx | 0
          const iy = by | 0
          const fx = bx - ix
          const fy = by - iy
          const k = iy * FX + ix
          const a = (1 - fx) * (1 - fy)
          const b = fx * (1 - fy)
          const c = (1 - fx) * fy
          const d = fx * fy
          const h = heat[k] * a + heat[k + 1] * b + heat[k + FX] * c + heat[k + FX + 1] * d
          const s = smoke[k] * a + smoke[k + 1] * b + smoke[k + FX] * c + smoke[k + FX + 1] * d
          heat2[i] = h > cool ? h - cool : 0
          smoke2[i] = s * (1 - dt * 0.85) + (h > 0.01 && h < 0.16 ? dt * 0.35 : 0)
        }
      ;[heat, heat2] = [heat2, heat]
      ;[smoke, smoke2] = [smoke2, smoke]
    },
  }
}

/** What hot things look like: dark red, orange, yellow, and nearly white. */
const glow = new Uint8ClampedArray(256 * 3)
{
  const stops: [number, number, number, number][] = [[0, 40, 2, 0], [0.16, 128, 16, 2], [0.36, 232, 62, 6], [0.58, 255, 126, 20], [0.78, 255, 190, 68], [1, 255, 240, 190]]
  for (let i = 0; i < 256; i++) {
    const k = Math.max(1, stops.findIndex(([at]) => at >= i / 255))
    const [a, b] = [stops[k - 1], stops[k]]
    for (let c = 0; c < 3; c++) glow[i * 3 + c] = mix(a[c + 1], b[c + 1], (i / 255 - a[0]) / (b[0] - a[0]))
  }
}

interface Flake { x: number; y: number; r: number; spin: number; turn: number; tip: number; life: number; hot: number; shape: number[]; spark: boolean }

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const [d, h, m] = [Math.floor(s / 86400), Math.floor(s / 3600), Math.floor(s / 60)]
  if (d) return `${d} ${d === 1 ? "day" : "days"}`
  return h ? `${h}:${String(m % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`
}

/** An offer on paper that burns away as its time runs out. Under it is the full price. Wipe the fire out, and the offer is kept. */
export function BurningOffer({ name, price, was, startsAt, endsAt, image, kept, onKeep, onEnd, hint = "Wipe the fire out to keep it", keptText = "It's yours", wasText = "Full price", className }: BurningOfferProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const [over, setOver] = React.useState(false)
  const act = React.useRef({ wipe: (_x: number, _y: number, _dx: number, _dy: number) => {}, hold: (_: boolean) => {}, near: (_x: number, _y: number): boolean => false, out: () => {} })
  const tell = React.useRef({ kept, onKeep, onEnd })
  React.useEffect(() => {
    tell.current = { kept, onKeep, onEnd }
  })

  React.useEffect(() => {
    setOver(Date.now() >= endsAt)
    if (Date.now() >= endsAt) return
    let timer = 0
    const wait = () => {
      const left = endsAt - Date.now()
      if (left > 0) timer = window.setTimeout(wait, Math.min(left, 1e9))
      else if (!tell.current.kept) {
        setOver(true)
        tell.current.onEnd?.()
      }
    }
    wait()
    return () => window.clearTimeout(timer)
  }, [endsAt])

  React.useEffect(() => {
    const el = root.current!
    const canvas = el.querySelector("canvas")!
    const sharp = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
    canvas.width = W * sharp
    canvas.height = H * sharp
    const view = canvas.getContext("2d")!
    const { when, pace, gx, gy, grain, order, steps, first, last } = (plan ??= makePlan())
    const still = calm()
    const face = getComputedStyle(el).fontFamily
    const fire = makeFire()
    const write = (c: Ink, text: string, x: number, y: number, size: number, weight: number, most: number) => {
      c.letterSpacing = `${-size * (size > 40 ? 0.055 : 0.015)}px`
      c.font = `${weight} ${size}px ${face}`
      const wide = c.measureText(text).width
      if (wide > most) c.font = `${weight} ${(size * most) / wide}px ${face}`
      c.fillText(text, x, y)
    }

    // What is under the paper: a dark tray with the full price in it.
    const tray = surface(W * sharp, H * sharp)
    tray.scale(sharp, sharp)
    const under = tray.createLinearGradient(0, 0, 0, H)
    under.addColorStop(0, "#1b1817")
    under.addColorStop(1, "#100e0e")
    tray.fillStyle = under
    tray.fillRect(0, 0, W, H)
    tray.textAlign = "right"
    tray.fillStyle = "#a39a92"
    write(tray, wasText, W - 32, 50, 18, 500, 300)
    tray.fillStyle = "#e9e2da"
    write(tray, was, W - 30, 122, 78, 600, 330)
    const wasWide = tray.measureText(was).width

    // The print: a picture to the edges of a sheet of paper, and the words.
    const sheet = surface(PW, PH, true)
    sheet.scale(S, S)
    let picture: HTMLImageElement | null = null
    let note = ""
    const print = () => {
      const c = sheet
      c.fillStyle = "#f3eee4"
      c.fillRect(0, 0, P.w, P.h)
      if (picture) {
        const [iw, ih] = [picture.naturalWidth, picture.naturalHeight]
        const k = Math.max((P.w - 18) / iw, (P.h - 18) / ih)
        const [w, h] = [(P.w - 18) / k, (P.h - 18) / k]
        c.drawImage(picture, (iw - w) / 2, (ih - h) / 2, w, h, 9, 9, P.w - 18, P.h - 18)
        const foot = c.createLinearGradient(0, P.h - 250, 0, P.h)
        foot.addColorStop(0, "rgba(4,22,34,0)")
        foot.addColorStop(1, "rgba(4,22,34,0.62)")
        c.fillStyle = foot
        c.fillRect(9, P.h - 250, P.w - 18, 241)
      }
      c.fillStyle = picture ? "#fff" : "#1d1a17"
      c.textAlign = "left"
      write(c, name, 28, P.h - 158, 22, 600, P.w - 56)
      write(c, price, 25, P.h - 76, 92, 650, P.w - 52)
      write(c, note, 28, P.h - 34, 18, 550, P.w - 56)
      return c.getImageData(0, 0, PW, PH).data
    }

    const coolX = 100
    const coolY = 125
    /** Where the fire has been wiped out, from 0 to 1. It catches again from the sides unless all of it is out. */
    const cold = new Float32Array(coolX * coolY)
    let won = tell.current.kept
    if (won) cold.fill(1)
    const coldAt = (x: number, y: number) => {
      const u = clamp((x + P.x) / 4, 0, coolX - 1.001)
      const v = clamp((y + P.y) / 4, 0, coolY - 1.001)
      const ix = u | 0
      const iy = v | 0
      const i = iy * coolX + ix
      return mix(mix(cold[i], cold[i + 1], u - ix), mix(cold[i + coolX], cold[i + coolX + 1], u - ix), v - iy)
    }

    /** Where the fire has to be for the paper that is left to match the time that is left. */
    const goal = () => {
      let t = clamp((Date.now() - startsAt) / (endsAt - startsAt))
      if (won) t = Math.min(t, 0.34)
      if (t >= 1) return last + 24
      const want = mix(0.055, 1, t) * order.length
      let [a, b] = [0, STEPS]
      while (a < b) {
        const m = (a + b) >> 1
        if (steps[m + 1] < want) a = m + 1
        else b = m
      }
      return mix(first, last, (a + (want - steps[a]) / Math.max(1, steps[a + 1] - steps[a])) / STEPS)
    }
    let edge = goal()
    let time = rand(0, 50)
    const paper = surface(PW, PH)
    const dots = paper.createImageData(PW, PH)
    const px = dots.data
    let ink = print()

    /** One dot of paper. From the fire inwards: gone, grey ash, a line of embers, black char, brown scorch, and then the print. */
    const burn = (i: number) => {
      const o = i * 4
      const d = (when[i] - edge) * pace[i]
      if (d <= 0) {
        px[o + 3] = 0
        return
      }
      if (d >= REACH) {
        px[o] = ink[o]
        px[o + 1] = ink[o + 1]
        px[o + 2] = ink[o + 2]
        px[o + 3] = 255
        return
      }
      const x = i % PW
      const y = (i / PW) | 0
      const g = grain[i] / 255
      const lift = (1 - d / REACH) ** 2
      // The edge curls up, so you see it from the side: the print is squeezed there.
      const sx = clamp(Math.round(x - (gx[i] / 127) * lift * 13), 0, PW - 1)
      const sy = clamp(Math.round(y - (gy[i] / 127) * lift * 13), 0, PH - 1)
      const s = (sy * PW + sx) * 4
      const lit = 1 - lift * 0.5 * ((gx[i] * 0.55 + gy[i] * 0.84) / 127)
      const t = clamp((d - 11 - (g - 0.5) * 9) / 33)
      const grey = (ink[s] * 0.3 + ink[s + 1] * 0.59 + ink[s + 2] * 0.11) / 255
      // Heat takes the colour first. It goes tan, then brown, then black.
      const dull = ease(0, 1, 1 - t) * 0.92
      const k = Math.pow(t, 0.72)
      let r = mix(ink[s], 96 + grey * 150, dull) * mix(0.1, 1, k) * lit
      let gr = mix(ink[s + 1], 54 + grey * 124, dull) * mix(0.066, 1, k * mix(0.8, 1, t)) * lit
      let b = mix(ink[s + 2], 22 + grey * 84, dull) * mix(0.055, 1, k * mix(0.66, 1, t)) * lit
      const char = ease(17, 8, d + (g - 0.5) * 7)
      if (char > 0) {
        // Char is black with a soft sheen, and cracked.
        const sheen = 12 + Math.max(0, g - 0.45) * 66 * (0.6 + 0.4 * lit)
        r = mix(r, sheen, char)
        gr = mix(gr, sheen * 0.93, char)
        b = mix(b, sheen * 0.9, char)
      }
      let a = 1
      if (d < 16) {
        const out = coldAt(x / S, y / S)
        const ash = ease(6.2, 2.4, d + (g - 0.5) * 4)
        if (ash > 0) {
          const pale = 74 + g * 118
          r = mix(r, pale, ash * 0.9)
          gr = mix(gr, pale * 0.96, ash * 0.9)
          b = mix(b, pale * 0.92, ash * 0.9)
          a = clamp(d * 1.3) * (g < 0.34 && d < 3.4 ? 0.25 : 1)
        }
        if (out < 1) {
          const X = x / S
          const Y = y / S
          // Beads of heat that crawl along the edge and breathe.
          const beads = noise(X * 0.21 + time * 0.5, Y * 0.21 - time * 0.34) * 0.62 + noise(X * 0.62, Y * 0.62 + time * 0.9) * 0.38
          const line = Math.exp(-(((d - 5) / 2.1) ** 2))
          const hot = (line * ease(0.26, 0.68, beads) * 1.14 + Math.exp(-(((d - 7) / 5) ** 2)) * 0.3 * beads) * (1 - out)
          if (hot > 0.02) {
            const c = (Math.min(1, hot) * 255) | 0
            const k2 = clamp(hot * 2.4)
            r = mix(r, glow[c * 3], k2)
            gr = mix(gr, glow[c * 3 + 1], k2)
            b = mix(b, glow[c * 3 + 2], k2)
            a = Math.max(a, k2 * clamp(d))
          }
        }
      }
      px[o] = r
      px[o + 1] = gr
      px[o + 2] = b
      px[o + 3] = a * 255
    }
    const binOf = (t: number) => clamp(Math.floor(((t - first) / (last - first)) * STEPS), 0, STEPS)
    let from = 0
    let drawn = edge
    /**
     * Only the dots near the fire can have changed, and they are all next to each other in the list. The embers move all
     * the time, but the brown ahead of them changes only when the fire has moved on.
     */
    const spread = () => {
      const moved = edge - drawn > 0.9
      const reach = moved ? REACH + 4 : 15
      const to = binOf(edge + reach / 0.25) + 1
      const low = binOf(edge)
      for (let k = steps[Math.min(from, low)], end = steps[to]; k < end; k++) {
        const i = order[k]
        if ((when[i] - edge) * pace[i] < reach) burn(i)
      }
      from = low
      if (moved) drawn = edge
      paper.putImageData(dots, 0, 0)
    }
    const all = () => {
      for (let i = 0; i < when.length; i++) burn(i)
      drawn = edge
      paper.putImageData(dots, 0, 0)
    }

    /** The places that are on fire right now, in card units. */
    let front: [x: number, y: number, warm: number][] = []
    const findFront = () => {
      front = []
      for (let y = 1; y < P.h; y += 2)
        for (let x = 1; x < P.w; x += 2) {
          const i = ((y * S) | 0) * PW + ((x * S) | 0)
          const d = (when[i] - edge) * pace[i]
          if (d > 0.5 && d < 7) front.push([x + P.x, y + P.y, 1 - coldAt(x, y)])
        }
    }

    const flames = surface(FX, FY)
    const flame = flames.createImageData(FX, FY)
    const haze = surface(50, 63)
    const wide = surface(16, 20)
    let flakes: Flake[] = []
    const shed = (x: number, y: number, spark: boolean) =>
      flakes.push({ x, y, r: spark ? rand(0.5, 1.25) : rand(1.2, 4.2), spin: rand(-3, 3), turn: rand(0, 6), tip: rand(0, 6), life: spark ? rand(0.6, 1.8) : rand(1.6, 3.4), hot: spark ? 1 : rand(0.2, 1), shape: Array.from({ length: 7 }, () => rand(0.45, 1.1)), spark })

    const paintFlake = (c: Ink, f: Flake) => {
      c.save()
      c.translate(f.x, f.y)
      c.rotate(f.turn)
      c.globalAlpha = clamp(f.life * 1.4)
      c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.tip)))
      c.beginPath()
      f.shape.forEach((k, n) => c.lineTo(Math.cos((n / 7) * 6.283) * f.r * k, Math.sin((n / 7) * 6.283) * f.r * k))
      c.closePath()
      // Burnt through: nearly black, and for a moment one side still glows.
      const shade = 20 + f.shape[0] * 42
      const dull = `rgb(${shade | 0},${(shade * 0.95) | 0},${(shade * 0.92) | 0})`
      if (f.hot > 0.05) {
        const body = c.createLinearGradient(-f.r, 0, f.r, 0)
        body.addColorStop(0, `rgb(${(shade + f.hot * 215) | 0},${(shade + f.hot * 70) | 0},${shade | 0})`)
        body.addColorStop(0.55, dull)
        c.fillStyle = body
      } else c.fillStyle = dull
      c.fill()
      c.restore()
    }
    // What the paper leaves. The heap comes up as the paper goes.
    const ashes = surface(600, 105)
    {
      const powder = ashes.createImageData(600, 105)
      for (let y = 0; y < 105; y++)
        for (let x = 0; x < 600; x++) {
          const X = x / 1.5
          const Y = y / 1.5
          const back = 58 - 10 * noise(X / 70 + 8, 3) - 15 * Math.sin((X / W) * Math.PI) ** 2 - noise(X / 9, 20) * 3.4 - noise(X / 2.2, 44) * 1.6
          if (Y < back) continue
          // Soft powder, pale on top where the light is, with crumbs of char in it.
          const deep = (Y - back) / (72 - back)
          const fold = noise(X / 24 + 3, Y / 7 + 2) * 0.5 + noise(X / 6, Y / 3 + 9) * 0.3 + noise(X / 1.3 + 4, Y / 1.1) * 0.2
          const crumb = ease(0.82, 0.9, noise(X / 1.7 + 90, Y / 1.2 + 31))
          const o = (y * 600 + x) * 4
          const shade = mix(mix(176, 58, deep ** 0.7) * mix(0.52, 1.16, fold), 34, crumb * 0.7)
          powder.data[o] = shade
          powder.data[o + 1] = shade * 0.965
          powder.data[o + 2] = shade * 0.935
          powder.data[o + 3] = 255 * clamp((Y - back) * 0.55)
        }
      ashes.putImageData(powder, 0, 0)
    }
    let struck = won ? 1 : 0

    const paint = () => {
      const c = view
      c.setTransform(sharp, 0, 0, sharp, 0, 0)
      c.globalCompositeOperation = "source-over"
      c.globalAlpha = 1
      c.drawImage(tray.canvas, 0, 0, W, H)
      if (struck > 0) {
        // Kept, so nobody pays this.
        c.fillStyle = "#ff7a2e"
        c.fillRect(W - 24 - (wasWide + 12) * struck, 94, (wasWide + 12) * struck, 5)
      }
      c.drawImage(ashes.canvas, 0, H - 68 * ease(0.55, 1, (edge - first) / (last - first)), W, 70)
      c.drawImage(paper.canvas, P.x, P.y, P.w, P.h)
      // The flames, and the smoke that leaves them.
      const [heat, smoke, f] = [fire.heat, fire.smoke, flame.data]
      for (let i = 0; i < heat.length; i++) {
        const o = i * 4
        const h = heat[i]
        if (h <= 0 && smoke[i] < 0.004) {
          f[o + 3] = 0
          continue
        }
        const a = h <= 0 ? 0 : ease(0.02, 0.3, h) * 0.95
        const s = Math.min(0.42, smoke[i] * 0.5)
        const q = Math.min(255, (ease(0, 1.02, h) * 0.86 + 0.14) * 255) | 0
        const sum = a + s * (1 - a)
        f[o + 3] = sum * 255
        if (sum <= 0.002) continue
        const k = a / sum
        f[o] = mix(150, glow[q * 3], k)
        f[o + 1] = mix(146, glow[q * 3 + 1], k)
        f[o + 2] = mix(144, glow[q * 3 + 2], k)
      }
      flames.putImageData(flame, 0, 0)
      // Their light falls on everything around them.
      haze.globalCompositeOperation = "source-over"
      haze.fillStyle = "#000"
      haze.fillRect(0, 0, 50, 63)
      haze.drawImage(flames.canvas, 0, 0, 50, 63)
      haze.fillStyle = "rgba(255,90,16,0.28)"
      for (let k = 0; k < front.length; k += 3) if (front[k][2] > 0.3) haze.fillRect(front[k][0] / 8 - 0.5, front[k][1] / 8 - 0.5, 1, 1)
      haze.globalCompositeOperation = "multiply"
      haze.fillStyle = "#ffa860"
      haze.fillRect(0, 0, 50, 63)
      wide.drawImage(haze.canvas, 0, 0, 16, 20)
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = "high"
      c.globalCompositeOperation = "screen"
      c.globalAlpha = 0.72
      c.drawImage(wide.canvas, 0, 0, W, H)
      c.globalAlpha = 0.4
      c.drawImage(haze.canvas, 0, 0, W, H)
      c.globalCompositeOperation = "source-over"
      c.globalAlpha = 1
      c.drawImage(flames.canvas, 0, 0, W, H)
      for (const k of flakes) {
        if (!k.spark) paintFlake(c, k)
        else {
          const [wx, wy] = fire.wind(k.x, k.y)
          c.globalAlpha = clamp(k.life * 2)
          c.strokeStyle = k.life > 0.5 ? "#ffd48a" : "#ff7a22"
          c.lineCap = "round"
          c.lineWidth = k.r * 1.5
          c.beginPath()
          c.moveTo(k.x, k.y)
          c.lineTo(k.x - wx * 0.016, k.y - wy * 0.016 + 0.1)
          c.stroke()
          c.globalAlpha = 1
        }
      }
    }

    const label = () => {
      const text = won ? keptText : `${clock(endsAt - Date.now())} left. ${hint}`
      if (text === note) return false
      note = text
      ink = print()
      const top = ((P.h - 60) * S) | 0
      for (let i = top * PW; i < when.length; i++) burn(i)
      return true
    }

    const finish = () => {
      if (won) return
      won = true
      cold.fill(1)
      label()
      spread()
      findFront()
      // One last breath of smoke.
      for (const [x, y] of front) for (const k of [0, 1, 2]) fire.smoke[Math.max(0, ((y / FC) | 0) - k) * FX + ((x / FC) | 0)] = 1.5
      if (still) {
        struck = 1
        paint()
      }
      if (!tell.current.kept) tell.current.onKeep()
    }
    let holding: boolean = false
    let frame = 0
    let sweep = 0
    const dab = (x: number, y: number, r: number) => {
      for (let j = Math.max(0, ((y - r) / 4) | 0); j < Math.min(coolY, (y + r) / 4); j++)
        for (let i = Math.max(0, ((x - r) / 4) | 0); i < Math.min(coolX, (x + r) / 4); i++) {
          const k = ease(r, r * 0.6, Math.hypot(i * 4 - x, j * 4 - y))
          if (k > cold[j * coolX + i]) cold[j * coolX + i] = k
        }
      for (const [fx, fy, warm] of front)
        if (warm > 0.3 && Math.hypot(fx - x, fy - y) < r) {
          fire.smoke[((fy / FC) | 0) * FX + ((fx / FC) | 0)] = 1.1
          if (Math.random() < 0.02 && !still && flakes.length < 130) shed(fx, fy, true)
        }
    }
    const check = () => {
      if (won || !front.length || Date.now() >= endsAt) return
      let out = 0
      for (const [, , warm] of front) if (warm < 0.5) out++
      if (out > front.length * 0.93) finish()
    }
    act.current = {
      hold: (on) => {
        holding = on
      },
      near: (x, y) => !won && front.some(([fx, fy]) => Math.hypot(fx - x, fy - y) < 56),
      wipe: (x, y, dx, dy) => {
        if (won) return
        const far = Math.hypot(dx, dy)
        for (let k = 0; k <= far; k += 12) dab(x - dx * (k / (far || 1)), y - dy * (k / (far || 1)), 31)
        fire.push(x, y, clamp(dx * 9, -300, 300), clamp(dy * 9, -300, 300), 46)
        findFront()
        check()
        if (still) {
          spread()
          paint()
        }
      },
      out: () => {
        if (still) finish()
        else sweep = 0.001
      },
    }

    let [lastTime, seen, odd] = [0, false, 0]
    const loop = (now: number) => {
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.032)
      lastTime = now
      time += dt
      if (!won && !holding) edge += Math.max(0, goal() - edge) * (1 - Math.exp(-dt * 2.4))
      if (!won) {
        // What was wiped catches again from the fire beside it.
        if (!holding && !sweep) for (let i = 0; i < cold.length; i++) if (cold[i]) cold[i] = Math.max(0, cold[i] - dt * 0.55)
        if (sweep && front.length) {
          // From the keyboard, the fire goes out along its whole length.
          sweep += dt * 1.5
          const x = mix(W + 30, -30, sweep)
          for (let k = odd % 9; k < front.length; k += 9) if (Math.abs(front[k][0] - x) < 14) dab(front[k][0], front[k][1], 24)
          if (sweep > 1.1) finish()
        }
      }
      if (odd++ % 2 === 0) {
        label()
        spread()
        findFront()
        check()
      }
      for (const [x, y, warm] of front) {
        if (warm < 0.25) continue
        // Tall tongues beside short licks, and they wander.
        const tall = ease(0.34, 0.74, noise(x * 0.026 + time * 0.42, y * 0.026 - time * 0.3)) * 0.95 + 0.2
        const lick = tall * (0.62 + 0.6 * noise(x * 0.12 + 7, y * 0.12 + time * 3.1)) * warm
        const i = (((y - 2) / FC) | 0) * FX + ((x / FC) | 0)
        if (lick > fire.heat[i]) fire.heat[i] = mix(fire.heat[i], lick, 0.6)
        if (Math.random() < dt * 0.02) shed(x, y, true)
        if (Math.random() < dt * 0.005 && flakes.length < 70) shed(x, y, false)
      }
      fire.step(dt, time)
      if (won) struck += (1 - struck) * (1 - Math.exp(-dt * 5))
      for (const f of flakes) {
        const [wx, wy] = fire.wind(f.x, f.y)
        f.life -= dt
        f.turn += f.spin * dt
        f.tip += f.spin * 1.3 * dt
        if (f.spark) {
          f.x += (wx * 0.85 + rand(-26, 26)) * dt
          f.y += (wy * 0.85 - 22) * dt
          continue
        }
        // Ash falls slowly, and rides up when the air is hot.
        f.hot = Math.max(0, f.hot - dt * 0.5)
        f.x += (wx * 0.35 + Math.sin(f.tip * 0.8) * 20) * dt
        f.y += (wy * 0.35 + 34 + 90 / (1 + f.r)) * dt
        if (f.y > H + 8) f.life = 0
      }
      flakes = flakes.filter((f) => f.life > 0)
      paint()
      frame = seen ? requestAnimationFrame(loop) : 0
    }

    label()
    all()
    findFront()
    if (!still) for (let i = 0; i < 18; i++) {
      for (const [x, y, warm] of front) fire.heat[(((y - 2) / FC) | 0) * FX + ((x / FC) | 0)] = warm * (0.3 + 0.8 * noise(x * 0.04, y * 0.04 + i * 0.1))
      fire.step(0.03, time + i * 0.03)
    }
    paint()

    let gone = false
    if (image) {
      const load = new Image()
      load.crossOrigin = "anonymous"
      load.onload = () => {
        if (gone) return
        picture = load
        try {
          ink = print()
        } catch {
          // The picture may not be read, so go on without it. The sheet can't be read any more either.
          picture = null
          return
        }
        all()
        paint()
      }
      load.src = image
    }
    // The words are drawn with the page's font, which may still be on its way.
    document.fonts?.ready.then(() => {
      if (gone) return
      ink = print()
      all()
      paint()
    })

    let tick = 0
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (!seen || frame || still) return
      lastTime = performance.now()
      frame = requestAnimationFrame(loop)
    })
    if (still)
      tick = window.setInterval(() => {
        if (!won && !holding) {
          edge = Math.max(edge, goal())
          cold.fill(0)
        }
        label()
        spread()
        findFront()
        paint()
      }, 1000)
    else watch.observe(el)
    return () => {
      gone = true
      watch.disconnect()
      window.clearInterval(tick)
      cancelAnimationFrame(frame)
    }
  }, [name, price, was, startsAt, endsAt, image, hint, keptText, wasText])

  // Kept in some other way, such as by paying, puts the fire out too.
  React.useEffect(() => {
    if (kept) act.current.out()
  }, [kept])

  const from = React.useRef<[number, number] | null>(null)
  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const box = root.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H]
  }
  // A finger that starts on the fire wipes. Anywhere else it still scrolls the page.
  React.useEffect(() => {
    const el = root.current!
    let mine = false
    const start = (e: TouchEvent) => {
      const box = el.getBoundingClientRect()
      mine = act.current.near(((e.touches[0].clientX - box.left) / box.width) * W, ((e.touches[0].clientY - box.top) / box.height) * H)
    }
    const move = (e: TouchEvent) => {
      if (mine && e.cancelable) e.preventDefault()
    }
    el.addEventListener("touchstart", start, { passive: true })
    el.addEventListener("touchmove", move, { passive: false })
    return () => {
      el.removeEventListener("touchstart", start)
      el.removeEventListener("touchmove", move)
    }
  }, [])
  const stop = () => {
    from.current = null
    act.current.hold(false)
  }

  return (
    <article ref={root} data-slot="burning-offer" aria-label={name} className={cn("relative isolate w-full max-w-[25rem] select-none overflow-hidden rounded-[2.25rem] bg-[#161413] text-white shadow-[0_30px_44px_-22px_rgb(30_14_6/0.55)]", className)} style={{ aspectRatio: `${W} / ${H}` }}>
      <canvas
        aria-hidden="true"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          from.current = point(e)
          act.current.hold(true)
          act.current.wipe(...from.current, 0, 0)
        }}
        onPointerMove={(e) => {
          if (!from.current) return
          const [x, y] = point(e)
          act.current.wipe(x, y, x - from.current[0], y - from.current[1])
          from.current = [x, y]
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        className={cn("absolute inset-0 size-full", !kept && !over && "cursor-grab active:cursor-grabbing")}
      />
      <p className="sr-only">{over && !kept ? `${was}. ${wasText}.` : kept ? `${price}. ${keptText}.` : `${price}, then ${was}.`}</p>
      {!kept && !over && (
        <button type="button" onClick={() => act.current.out()} className="peer absolute bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-5 py-3 font-semibold text-black opacity-0 outline-none pointer-events-none focus-visible:opacity-100">
          {hint}
        </button>
      )}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09)] peer-focus-visible:shadow-[inset_0_0_0_3px_#fff]" />
    </article>
  )
}
