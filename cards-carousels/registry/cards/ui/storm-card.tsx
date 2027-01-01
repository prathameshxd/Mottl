"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface StormHour {
  /** Such as "4 pm". */
  label: string
  /** In your own unit, without the sign. */
  degrees: number
  /** Such as "Heavy rain". */
  sky: string
  /** All three from 0 to 1. */
  cloud: number
  rain: number
  thunder?: number
  /** The time on a 24 hour clock, which sets the light. 16.5 is half past four. */
  clock: number
}

export interface StormCardProps {
  place: string
  hours: StormHour[]
  /** Which hour is shown. */
  value: number
  onValueChange: (value: number) => void
  className?: string
}

const W = 400
const H = 480
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const rand = (a: number, b: number) => a + Math.random() * (b - a)
type Ink = CanvasRenderingContext2D
type Colour = [number, number, number]
const css = (c: number[], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const blend = (a: Colour, b: Colour, t: number): Colour => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const surface = (w: number, h: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  return canvas.getContext("2d")!
}

/** The sky through the day: hour, the top, the middle, the horizon, and the light on the clouds. */
const day: [number, Colour, Colour, Colour, Colour][] = [
  [0, [6, 10, 30], [14, 22, 54], [30, 42, 84], [86, 100, 150]],
  [4.5, [10, 16, 44], [30, 38, 82], [70, 72, 120], [110, 116, 168]],
  [6.3, [52, 76, 142], [188, 130, 150], [255, 186, 132], [255, 206, 178]],
  [8.5, [44, 116, 204], [112, 174, 232], [204, 226, 240], [255, 250, 242]],
  [13, [26, 104, 206], [78, 156, 232], [176, 216, 246], [255, 255, 255]],
  [16.5, [40, 104, 190], [116, 168, 220], [232, 214, 190], [255, 244, 226]],
  [18.6, [54, 58, 128], [206, 104, 108], [255, 164, 84], [255, 176, 138]],
  [20, [20, 24, 68], [66, 48, 102], [136, 84, 112], [150, 126, 168]],
  [24, [6, 10, 30], [14, 22, 54], [30, 42, 84], [86, 100, 150]],
]
const skyAt = (clock: number) => {
  const k = Math.max(1, day.findIndex(([at]) => at >= clock))
  const [a, b] = [day[k - 1], day[k]]
  const t = clamp((clock - a[0]) / (b[0] - a[0]))
  return [1, 2, 3, 4].map((i) => blend(a[i] as Colour, b[i] as Colour, t))
}

const TW = 720
const TH = 280
/** Noise that joins up with itself from left to right, so clouds can drift for ever. */
function makeNoise(seed: number) {
  const grid = new Float32Array(256 * 256)
  let s = seed
  for (let i = 0; i < grid.length; i++) grid[i] = (s = (s * 16807) % 2147483647) / 2147483647
  return (x: number, y: number, round: number) => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - ix, y - iy]
    const u = fx * fx * (3 - 2 * fx)
    const v = fy * fy * (3 - 2 * fy)
    const x0 = (((ix % round) + round) % round) & 255
    const x1 = (((ix + 1) % round) + round) % round & 255
    const r0 = (iy & 255) << 8
    const r1 = ((iy + 1) & 255) << 8
    return (grid[r0 + x0] * (1 - u) + grid[r0 + x1] * u) * (1 - v) + (grid[r1 + x0] * (1 - u) + grid[r1 + x1] * u) * v
  }
}
/** A bank of cloud, piled up from round puffs: big ones at the bottom, small ones on their shoulders. Then it is lit from above. */
function makeCloud(seed: number, heaps: [x: number, y: number, size: number][]) {
  const noise = makeNoise(seed)
  let s = seed
  const dice = (a: number, b: number) => a + ((s = (s * 16807) % 2147483647) / 2147483647) * (b - a)
  const high = new Float32Array(TW * TH)
  const shade = new Float32Array(TW * TH).fill(0.5)
  // The same crumpled edge for every puff.
  const rough = new Float32Array(TW * TH)
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      const [u, v] = [x / TW, y / TW]
      rough[y * TW + x] = (noise(u * 18, v * 18, 18) - 0.5) * 0.8 + (noise(u * 42, v * 42 + 7, 42) - 0.5) * 0.5 + (noise(u * 96, v * 96 + 3, 96) - 0.5) * 0.3 + (noise(u * 200, v * 200 + 3, 200) - 0.5) * 0.16
    }
  const puff = (cx: number, cy: number, r: number, base: number, tall: number) => {
    for (let y = Math.max(0, Math.floor(cy - r * 1.3)); y < Math.min(TH, cy + r * 1.3); y++)
      for (let x = Math.floor(cx - r * 1.3); x < cx + r * 1.3; x++) {
        const i = y * TW + ((x + TW * 2) % TW)
        const d = Math.hypot(x - cx, y - cy) / r + rough[i] * 0.42
        if (d >= 1) continue
        const h = Math.sqrt(1 - d * d) * r
        if (h > high[i]) {
          high[i] = h
          shade[i] = clamp((base - y) / tall)
        }
      }
  }
  for (const [hx, hy, size] of heaps) {
    const many = Math.round(size * 0.55)
    for (let i = 0; i < many; i++) {
      // Wide and flat below, heaped up in the middle.
      const k = i / many
      const side = dice(-1, 1)
      const up = (1 - side * side) * size * 0.62 * Math.sqrt(dice(0, 1))
      puff(hx + side * size * 1.25, hy - up, size * mix(0.34, 0.09, k) * dice(0.8, 1.25), hy + size * 0.24, size * 0.95)
    }
  }
  // Vapour has no hard edges, so smooth the heap a little.
  for (let turn = 0; turn < 3; turn++)
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const [was, lit] = [high.slice(), shade.slice()]
      for (let y = 0; y < TH; y++)
        for (let x = 0; x < TW; x++) {
          let [sum, light] = [0, 0]
          for (let k = -2; k < 3; k++) {
            const i = clamp(y + k * dy, 0, TH - 1) * TW + ((x + k * dx + TW) % TW)
            sum += was[i]
            light += lit[i]
          }
          high[y * TW + x] = sum / 5
          shade[y * TW + x] = light / 5
        }
    }
  const c = surface(TW, TH)
  const image = c.createImageData(TW, TH)
  const at = (x: number, y: number) => high[clamp(y, 0, TH - 1) * TW + ((x + TW) % TW)]
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      const i = y * TW + x
      if (!high[i]) continue
      const slope = clamp((at(x + 1, y + 2) - at(x - 1, y - 2)) * 0.075 + (at(x + 3, y + 5) - at(x - 3, y - 5)) * 0.016, -0.3, 0.3)
      const lit = clamp(0.34 + shade[i] * 0.44 + slope + rough[i] * 0.16)
      const o = i * 4
      image.data[o] = mix(74, 255, lit)
      image.data[o + 1] = mix(88, 255, lit)
      image.data[o + 2] = mix(122, 255, lit)
      const t = clamp((high[i] + rough[i] * 16 - 1) / 22)
      image.data[o + 3] = t * (2 - t) * 255
    }
  c.putImageData(image, 0, 0)
  return c.canvas
}

interface Bead { x: number; y: number; r: number; wide: number; run: number; hold: number; age: number; trail?: boolean }
interface Bolt { arms: [number, number][][]; age: number; x: number; y: number }

/** A crooked line that splits, from the cloud to where it strikes. */
function makeBolt(x: number, y: number): Bolt {
  const arms: [number, number][][] = []
  const grow = (from: [number, number], to: [number, number], level: number) => {
    let line: [number, number][] = [from, to]
    let bend = Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.16
    for (let i = 0; i < 6; i++) {
      const next: [number, number][] = [line[0]]
      for (let k = 1; k < line.length; k++) {
        const [a, b] = [line[k - 1], line[k]]
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        const off = rand(-bend, bend)
        next.push([(a[0] + b[0]) / 2 - ((b[1] - a[1]) / long) * off, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / long) * off], b)
      }
      line = next
      bend *= 0.52
    }
    arms.push(line)
    if (level < 2)
      for (let i = 0; i < 4 - level * 2; i++) {
        const at = line[Math.floor(rand(0.12, 0.72) * line.length)]
        const long = rand(50, 120) / (level + 1)
        const a = Math.PI / 2 + rand(-0.95, 0.95)
        grow(at, [at[0] + Math.cos(a) * long, at[1] + Math.sin(a) * long], level + 1)
      }
  }
  grow([x + rand(-70, 70), 96], [x, y], 0)
  return { arms, age: 0, x, y }
}

/** The weather behind a pane of glass. Drag through the day, or touch the sky and lightning strikes there. */
export function StormCard({ place, hours, value, onValueChange, className }: StormCardProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const at = hours[clamp(value, 0, hours.length - 1)]
  const act = React.useRef({ aim: (_: StormHour) => {}, strike: (_x: number, _y: number) => {}, wipe: (_x: number, _y: number) => {} })
  const start = React.useRef(at)

  React.useEffect(() => {
    const el = root.current!
    const canvas = el.querySelector("canvas")!
    const sharp = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
    canvas.width = W * sharp
    canvas.height = H * sharp
    const view = canvas.getContext("2d")!
    view.scale(sharp, sharp)
    const scene = surface(W * 1.5, H * 1.5)
    scene.scale(1.5, 1.5)
    /** The same scene, tiny and upside down, which is what you see in a drop. */
    const tiny = surface(100, 120)
    // The clouds take a moment to pile up, so they are made one at a time while the sky is already there.
    const puff: HTMLCanvasElement[] = []
    const piles: [number, [number, number, number][]][] = [
      [11, [[150, 150, 62], [430, 190, 88], [640, 120, 44]]],
      [587, [[90, 200, 110], [330, 170, 92], [560, 205, 124]]],
      [90210, [[60, 190, 150], [250, 170, 170], [450, 200, 160], [640, 180, 170]]],
    ]
    let pile = 0
    const heap = () => {
      if (puff.length === piles.length) return
      puff.push(makeCloud(...piles[puff.length]))
      if (!frame) paint()
      pile = window.setTimeout(heap, 30)
    }
    pile = window.setTimeout(heap, 30)
    const mood = surface(W * 1.5, 300 * 1.5)
    mood.scale(1.5, 1.5)
    const s = { clock: start.current.clock, cloud: start.current.cloud, rain: start.current.rain, thunder: start.current.thunder ?? 0 }
    let goal = start.current
    let beads: Bead[] = []
    let bolt: Bolt | null = null
    let flash = 0
    let [time, last, frame, next, seen] = [rand(0, 60), 0, 0, 1.6, true]
    const stars = Array.from({ length: 70 }, () => [rand(0, W), rand(0, 300), rand(0.3, 1.1), rand(0, 6)])

    // One drop of water, drawn once: dark at the top edge, bright at the bottom, with a glint.
    const gloss = surface(64, 64)
    {
      const dark = gloss.createRadialGradient(32, 38, 12, 32, 32, 31)
      dark.addColorStop(0, "rgba(255,255,255,0)")
      dark.addColorStop(0.72, "rgba(8,16,34,0.1)")
      dark.addColorStop(1, "rgba(8,16,34,0.62)")
      gloss.fillStyle = dark
      gloss.beginPath()
      gloss.arc(32, 32, 31, 0, 7)
      gloss.fill()
      const low = gloss.createRadialGradient(32, 52, 1, 32, 46, 20)
      low.addColorStop(0, "rgba(255,255,255,0.5)")
      low.addColorStop(1, "rgba(255,255,255,0)")
      gloss.fillStyle = low
      gloss.fill()
      gloss.fillStyle = "rgba(255,255,255,0.95)"
      gloss.beginPath()
      gloss.ellipse(23, 17, 5.4, 3.4, -0.6, 0, 7)
      gloss.fill()
    }

    const paintSky = (c: Ink) => {
      const [top, middle, low, glow] = skyAt(s.clock)
      const night = clamp((Math.abs(s.clock - 12.6) - 6.2) / 1.8)
      const gloom = clamp(s.cloud ** 2.4 * 0.72 + s.rain * 0.34 + s.thunder * 0.2)
      const grey = (q: Colour, k: number) => blend(q, blend([126, 138, 156], [18, 22, 36], Math.max(night, s.thunder * 0.62)), gloom * k)
      const sky = c.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, css(grey(top, 0.96)))
      sky.addColorStop(0.5, css(grey(middle, 0.9)))
      sky.addColorStop(1, css(grey(low, 0.82)))
      c.globalCompositeOperation = "source-over"
      c.globalAlpha = 1
      c.fillStyle = sky
      c.fillRect(0, 0, W, H)
      const clear = (1 - s.cloud * 0.92) * night
      if (clear > 0.02)
        for (const [x, y, r, o] of stars) {
          c.globalAlpha = clear * (0.5 + 0.5 * Math.sin(time * 1.4 + o))
          c.fillStyle = "#fff"
          c.beginPath()
          c.arc(x, y, r, 0, 7)
          c.fill()
        }
      c.globalAlpha = 1
      // The sun goes over from left to right, and the moon after it.
      const sun = (s.clock - 6) / 12.9
      const moon = ((s.clock + 24 - 19) % 24) / 11
      for (const [t, isSun] of [[sun, true], [moon, false]] as const) {
        if (t < -0.06 || t > 1.06) continue
        const x = mix(190, W - 44, t)
        const y = 300 - Math.sin(Math.PI * clamp(t)) * 205
        const big = isSun ? 190 : 110
        const veil = clamp(1.25 - s.cloud * 1.35)
        c.globalCompositeOperation = "screen"
        const halo = c.createRadialGradient(x, y, 0, x, y, big)
        const warm = isSun ? blend([255, 236, 186], [255, 150, 70], clamp((Math.abs(t - 0.5) - 0.28) * 4.5)) : ([176, 196, 255] as Colour)
        halo.addColorStop(0, css(warm, 0.95 * veil))
        halo.addColorStop(0.14, css(warm, 0.55 * veil))
        halo.addColorStop(0.45, css(warm, 0.16 * veil))
        halo.addColorStop(1, css(warm, 0))
        c.fillStyle = halo
        c.fillRect(0, 0, W, H)
        c.globalCompositeOperation = "source-over"
        c.globalAlpha = clamp(2.2 - s.cloud * 2.6)
        c.fillStyle = isSun ? "#fffdf2" : "#eef2ff"
        c.beginPath()
        c.arc(x, y, isSun ? 25 : 17, 0, 7)
        c.fill()
        if (!isSun) {
          c.fillStyle = "rgba(150,164,206,0.4)"
          for (const [dx, dy, r] of [[-5, -4, 4.4], [5, 3, 3], [-2, 7, 2.4], [7, -6, 2]]) {
            c.beginPath()
            c.arc(x + dx, y + dy, r, 0, 7)
            c.fill()
          }
        }
        c.globalAlpha = 1
      }
      // The clouds are put together on their own sheet, so they can be tinted without touching the sky.
      mood.globalCompositeOperation = "source-over"
      mood.globalAlpha = 1
      mood.clearRect(0, 0, W, 300)
      const bank = (image: HTMLCanvasElement | undefined, speed: number, y: number, w: number, h: number, a: number) => {
        if (!image || a <= 0.01) return
        const x = -(((time * speed) % w) + w) % w
        mood.globalAlpha = a
        for (let k = x; k < W; k += w) mood.drawImage(image, k, y, w + 0.5, h)
      }
      bank(puff[2], 4, -196, 800, 311, clamp(s.cloud * 3 - 2))
      bank(puff[0], 3, 18, 640, 249, clamp(s.cloud * 3))
      bank(puff[1], 6, -44, 700, 272, clamp(s.cloud * 2.6 - 0.9))
      bank(puff[2], 10, -92, 860, 334, clamp(s.cloud * 3 - 1.9))
      mood.globalAlpha = 1
      mood.globalCompositeOperation = "source-atop"
      mood.fillStyle = css(glow, 0.2 + night * 0.4)
      mood.fillRect(0, 0, W, 300)
      const heavy = clamp(s.rain * 0.5 + s.thunder * 0.5)
      mood.fillStyle = css(blend([20, 26, 56], [26, 30, 46], heavy), clamp(night * 0.58 + heavy * 0.56, 0, 0.84))
      mood.fillRect(0, 0, W, 300)
      c.drawImage(mood.canvas, 0, 0, W, 300)
    }

    const paintRain = (c: Ink) => {
      if (s.rain < 0.02) return
      c.lineCap = "round"
      for (let layer = 0; layer < 3; layer++) {
        const many = Math.round(s.rain * [110, 80, 46][layer])
        const [long, speed, wide, a] = [[14, 620, 0.7, 0.3], [26, 860, 1, 0.36], [48, 1180, 1.6, 0.32]][layer]
        c.strokeStyle = `rgba(208,224,255,${a})`
        c.lineWidth = wide
        c.beginPath()
        for (let i = 0; i < many; i++) {
          const k = i * 97.13 + layer * 31.7
          const fall = (time * speed * (0.9 + (i % 7) * 0.035) + k * 53) % (H - 60)
          const x = ((k * 7.7) % (W + 80)) - fall * 0.09
          const y = 110 + fall
          c.moveTo(x, y)
          c.lineTo(x - long * 0.09, y + long)
        }
        c.stroke()
      }
      // Far rain is only a mist.
      const mist = c.createLinearGradient(0, 150, 0, H)
      mist.addColorStop(0, "rgba(168,184,214,0)")
      mist.addColorStop(1, `rgba(168,184,214,${0.24 * s.rain})`)
      c.fillStyle = mist
      c.fillRect(0, 150, W, H - 150)
    }

    const paintBolt = (c: Ink) => {
      if (!bolt) return
      const t = bolt.age
      // It strikes, dims and lights up once more.
      const a = clamp(t < 0.05 ? 1 : t < 0.11 ? 0.35 : 1 - (t - 0.11) / 0.42)
      c.save()
      c.globalCompositeOperation = "screen"
      const sheet = c.createRadialGradient(bolt.arms[0][0][0], 90, 10, bolt.arms[0][0][0], 100, 330)
      sheet.addColorStop(0, `rgba(214,206,255,${0.85 * flash})`)
      sheet.addColorStop(0.4, `rgba(150,146,240,${0.34 * flash})`)
      sheet.addColorStop(1, "rgba(90,90,200,0)")
      c.fillStyle = sheet
      c.fillRect(0, 0, W, H)
      c.lineJoin = c.lineCap = "round"
      bolt.arms.forEach((arm, k) => {
        const thin = k === 0 ? 1 : 0.5
        for (const [wide, color] of [[15, `rgba(120,110,255,${0.13 * a})`], [7, `rgba(160,150,255,${0.3 * a})`], [2.3, `rgba(255,252,255,${a})`]] as const) {
          c.strokeStyle = color
          c.lineWidth = wide * thin
          c.beginPath()
          arm.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
          c.stroke()
        }
      })
      const spot = c.createRadialGradient(bolt.x, bolt.y, 0, bolt.x, bolt.y, 46)
      spot.addColorStop(0, `rgba(255,255,255,${0.9 * a})`)
      spot.addColorStop(0.3, `rgba(170,160,255,${0.45 * a})`)
      spot.addColorStop(1, "rgba(120,110,255,0)")
      c.fillStyle = spot
      c.fillRect(bolt.x - 46, bolt.y - 46, 92, 92)
      c.restore()
    }

    /** Water on the pane. Small beads sit still, big ones run and take the small ones with them. */
    const wet = (dt: number) => {
      const want = s.rain * 150
      // A wiped patch stays clear for a few seconds.
      if (beads.length < want && Math.random() < dt * (beads.length < want * 0.6 ? 45 : 9)) for (let i = 0; i < 2; i++) beads.push({ x: rand(4, W - 4), y: rand(0, H), r: rand(1.2, 3.4) + (Math.random() < 0.16 ? rand(1.5, 4) : 0), wide: rand(0.88, 1.12), run: 0, hold: rand(0.2, 4), age: 0 })
      const trail: Bead[] = []
      for (const b of beads) {
        b.age += dt
        if (s.rain < 0.05) b.r -= dt * 0.7
        else if (b.trail) b.r -= dt * 0.42
        else if (b.r < 4) b.r += dt * 0.12 * s.rain
        if (b.r > 4.6) {
          // It sticks, lets go, and sticks again.
          b.hold -= dt
          if (b.hold < 0) {
            b.run = b.run > 20 ? rand(0, 12) : rand(60, 260)
            b.hold = b.run > 20 ? rand(0.15, 0.7) : rand(0.1, 0.9)
          }
          const step = b.run * dt
          if (step > 0.3) {
            b.y += step
            b.x += Math.sin(b.y * 0.06 + b.wide * 20) * step * 0.13
            b.r -= step * 0.006
            if (Math.random() < step * 0.07) trail.push({ x: b.x + rand(-1.6, 1.6), y: b.y - b.r * 1.5, r: rand(0.7, 1.9), wide: 1, run: 0, hold: 9, age: 1, trail: true })
            for (const o of beads)
              if (o !== b && o.r > 0 && o.r < b.r && Math.hypot(o.x - b.x, o.y - b.y) < b.r + o.r) {
                b.r = Math.min(8.4, Math.cbrt(b.r ** 3 + o.r ** 3))
                o.r = 0
              }
          }
        }
      }
      beads = beads.concat(trail).filter((b) => b.r > 0.4 && b.y < H + 12)
      if (beads.length > 260) beads.splice(0, beads.length - 260)
    }
    const paintBeads = () => {
      if (!beads.length) return
      tiny.save()
      tiny.translate(100, 120)
      tiny.rotate(Math.PI)
      tiny.drawImage(scene.canvas, 0, 0, 100, 120)
      tiny.restore()
      for (const b of beads) {
        const grown = clamp(b.age * 9)
        const r = b.r * grown
        const tall = b.r > 4.6 && b.run > 20 ? 1.45 : 1.1
        if (r > 2) {
          view.save()
          view.beginPath()
          view.ellipse(b.x, b.y, r * b.wide, r * tall, 0, 0, 7)
          view.clip()
          const cut = 34
          view.drawImage(tiny.canvas, clamp((1 - b.x / W) * 100 - cut / 2, 0, 100 - cut), clamp((1 - b.y / H) * 120 - cut / 2, 0, 120 - cut), cut, cut, b.x - r * 1.2, b.y - r * tall, r * 2.4, r * tall * 2)
          view.restore()
        }
        view.globalAlpha = r > 2 ? 1 : 0.72
        view.drawImage(gloss.canvas, b.x - r * b.wide, b.y - r * tall, r * 2 * b.wide, r * 2 * tall)
        view.globalAlpha = 1
      }
    }

    const paint = () => {
      paintSky(scene)
      paintBolt(scene)
      paintRain(scene)
      if (flash > 0.01) {
        scene.globalCompositeOperation = "screen"
        scene.fillStyle = `rgba(150,146,220,${flash * 0.26})`
        scene.fillRect(0, 0, W, H)
        scene.globalCompositeOperation = "source-over"
      }
      // A little shade at the bottom, where the words are.
      const foot = scene.createLinearGradient(0, H - 190, 0, H)
      foot.addColorStop(0, "rgba(8,12,30,0)")
      foot.addColorStop(1, "rgba(8,12,30,0.46)")
      scene.fillStyle = foot
      scene.fillRect(0, H - 190, W, 190)
      view.drawImage(scene.canvas, 0, 0, W, H)
      paintBeads()
    }
    const strike = (x: number, y: number) => {
      bolt = makeBolt(x, y)
      flash = 1
    }
    const loop = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.033)
      last = now
      time += dt * (1 + s.thunder * 0.8)
      const k = 1 - Math.exp(-dt * 4.2)
      for (const key of ["clock", "cloud", "rain"] as const) s[key] += (goal[key] - s[key]) * k
      s.thunder += ((goal.thunder ?? 0) - s.thunder) * k
      wet(dt)
      flash = Math.max(0, flash - dt * 2.3)
      if (bolt && (bolt.age += dt) > 0.56) bolt = null
      // Never more than one flash in two seconds by itself.
      if (s.thunder > 0.4 && (next -= dt) < 0) {
        strike(rand(50, W - 50), rand(280, 350))
        next = rand(2.6, 6.5) / s.thunder
      }
      paint()
      frame = seen ? requestAnimationFrame(loop) : 0
    }
    act.current = {
      aim: (hour) => {
        goal = hour
        if (!calm()) return
        Object.assign(s, { clock: hour.clock, cloud: hour.cloud, rain: hour.rain, thunder: hour.thunder ?? 0 })
        beads = []
        for (let i = 0; i < 90; i++) wet(0.03)
        paint()
      },
      strike: (x, y) => {
        if (calm() || flash > 0.3) return
        strike(x, clamp(y, 190, 400))
        next = Math.max(next, 2.4)
      },
      wipe: (x, y) => {
        beads = beads.filter((b) => Math.hypot(b.x - x, b.y - y) > 22 + b.r)
      },
    }
    for (let i = 0; i < 160; i++) wet(0.03)
    paint()
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (!seen || frame || calm()) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    })
    watch.observe(el)
    return () => {
      watch.disconnect()
      window.clearTimeout(pile)
      cancelAnimationFrame(frame)
    }
  }, [])

  React.useEffect(() => act.current.aim(at), [at])

  const point = (e: React.PointerEvent): [number, number] => {
    const box = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H]
  }
  return (
    <article ref={root} data-slot="storm-card" aria-label={`Weather in ${place}`} className={cn("relative isolate w-full max-w-[25rem] select-none overflow-hidden rounded-[2.25rem] bg-[#25304a] text-white shadow-[0_30px_44px_-20px_rgb(14_22_50/0.6)]", className)} style={{ aspectRatio: `${W} / ${H}` }}>
      <canvas
        aria-hidden="true"
        onPointerDown={(e) => act.current.strike(...point(e))}
        onPointerMove={(e) => act.current.wipe(...point(e))}
        className="absolute inset-0 size-full touch-pan-y"
      />
      <div className="pointer-events-none absolute inset-x-7 top-6 flex items-start justify-between [text-shadow:0_1px_12px_rgb(10_16_40/0.4)]">
        <p className="text-xl font-semibold tracking-[-0.02em]">{place}</p>
        <p className="text-xl font-medium tabular-nums">{at.label}</p>
      </div>
      <div className="pointer-events-none absolute inset-x-7 bottom-[6.1rem] [text-shadow:0_2px_18px_rgb(10_16_40/0.5)]">
        <p className="text-[6.25rem] font-semibold leading-[0.82] tracking-[-0.07em] tabular-nums">{at.degrees}°</p>
        <p className="mt-3 text-xl font-medium">{at.sky}</p>
      </div>
      <div className="absolute inset-x-6 bottom-5 h-14">
        <div aria-hidden="true" className="absolute inset-x-1 bottom-0 top-0 flex items-end gap-[3px]">
          {hours.map((h, i) => (
            <span key={i} className="flex h-full flex-1 items-end">
              <span className={cn("w-full rounded-full transition-[background-color,height] duration-300 motion-reduce:transition-none", i === value ? "bg-white" : "bg-white/35")} style={{ height: `${14 + h.rain * 62 + (i === value ? 24 : 0)}%` }} />
            </span>
          ))}
        </div>
        <input
          type="range"
          aria-label="Time of day"
          aria-valuetext={`${at.label}, ${at.degrees} degrees, ${at.sky}`}
          min={0}
          max={hours.length - 1}
          step={1}
          value={value}
          onChange={(e) => onValueChange(Number(e.currentTarget.value))}
          className="peer absolute inset-0 m-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0"
        />
        <span aria-hidden="true" className="pointer-events-none absolute -inset-1.5 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-white" />
      </div>
      {/* The pane: a bright edge, and one long reflection. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.28),inset_0_2px_3px_rgb(255_255_255/0.5),inset_0_-10px_24px_-8px_rgb(255_255_255/0.22)]" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[linear-gradient(118deg,rgb(255_255_255/0.16)_6%,rgb(255_255_255/0.03)_31%,transparent_31.4%,transparent_64%,rgb(255_255_255/0.05)_64.4%,rgb(255_255_255/0.02)_78%,transparent_78.4%)]" />
    </article>
  )
}
