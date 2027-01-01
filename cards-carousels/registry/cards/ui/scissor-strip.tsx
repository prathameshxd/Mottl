"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface Subscription {
  id: string
  name: string
  price: number
  /** A second, smaller line, such as when it renews. */
  note?: string
}
export interface ScissorStripProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** What is on the strip, top to bottom. Five or six fit well. */
  items: Subscription[]
  /** The ids that have been cut off. */
  cut: string[]
  onCutChange: (cut: string[]) => void
  format?: (amount: number) => string
  /** After the total, and after what has been saved. */
  per?: string
  saved?: (amount: string) => string
  /** What a button says to a keyboard or a screen reader. */
  cutLabel?: (name: string) => string
  undoLabel?: string
  /** The colour of the cutting mat, as hex. */
  mat?: string
}

const W = 400
const H = 500
/** The strip: its left edge, its width, where it starts, and the bit that is taped down. */
const X = 136
const WIDE = 236
const TOP = 122
const STUB = 20
const ROOM = 344
/** From the pivot of the scissors to the tip. */
const BLADE = 92
const HOME = { x: 32, y: 250 }

type Ink = CanvasRenderingContext2D
type Colour = [number, number, number]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const bump = (t: number, at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2))
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const hash = (x: number, y = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** Smooth noise from 0 to 1, out of a table, since a lot of it is needed. */
const grid = Float32Array.from({ length: 65536 }, (_, i) => hash(i, 3))
const noise = (x: number, y: number) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - ix, y - iy]
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)]
  const [x0, x1, r0, r1] = [ix & 255, (ix + 1) & 255, (iy & 255) << 8, ((iy + 1) & 255) << 8]
  return (grid[r0 + x0] * (1 - u) + grid[r0 + x1] * u) * (1 - v) + (grid[r1 + x0] * (1 - u) + grid[r1 + x1] * u) * v
}
const rgb = (hex: string): Colour => {
  const n = parseInt(hex.replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3"), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
const surface = (w: number, h: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  return canvas.getContext("2d", { willReadFrequently: true })!
}

/** Cuts a shape out of a solid and lights it. `edge` is how far the rounding goes in from the rim. */
function solid(w: number, h: number, k: number, edge: number, draw: (c: Ink) => void, look: (nx: number, ny: number, x: number, y: number, deep: number) => Colour) {
  const c = surface(w * k, h * k)
  c.save()
  c.scale(k, k)
  draw(c)
  c.restore()
  const [pw, ph] = [c.canvas.width, c.canvas.height]
  const image = c.getImageData(0, 0, pw, ph)
  // How far every dot is from the rim, in two sweeps.
  const far = new Float32Array(pw * ph)
  for (let i = 0; i < far.length; i++) far[i] = image.data[i * 4 + 3] > 127 ? 1e4 : 0
  const near = (i: number, n: number, d: number) => {
    if (far[n] + d < far[i]) far[i] = far[n] + d
  }
  for (let y = 1; y < ph - 1; y++)
    for (let x = 1, i = y * pw + 1; x < pw - 1; x++, i++) {
      near(i, i - 1, 1)
      near(i, i - pw, 1)
      near(i, i - pw - 1, 1.414)
      near(i, i - pw + 1, 1.414)
    }
  for (let y = ph - 2; y > 0; y--)
    for (let x = pw - 2, i = y * pw + x; x > 0; x--, i--) {
      near(i, i + 1, 1)
      near(i, i + pw, 1)
      near(i, i + pw + 1, 1.414)
      near(i, i + pw - 1, 1.414)
    }
  const high = far.map((d) => {
    const t = clamp(d / k / edge)
    return Math.sqrt(1 - (1 - t) ** 2) * edge * k
  })
  // The sweeps leave ridges, so smooth them out.
  for (let turn = 0; turn < 7; turn++)
    for (let y = 1; y < ph - 1; y++) for (let x = 1, i = y * pw + 1; x < pw - 1; x++, i++) if (far[i]) high[i] = (high[i] * 2 + high[i - 1] + high[i + 1] + high[i - pw] + high[i + pw]) / 6
  for (let y = 1; y < ph - 1; y++)
    for (let x = 1, i = y * pw + 1; x < pw - 1; x++, i++) {
      if (!image.data[i * 4 + 3]) continue
      const nx = (high[i - 1] - high[i + 1]) * 0.5
      const ny = (high[i - pw] - high[i + pw]) * 0.5
      const long = Math.hypot(nx, ny, 1)
      const [r, g, b] = look(nx / long, ny / long, x / k, y / k, far[i] / k)
      image.data[i * 4] = r
      image.data[i * 4 + 1] = g
      image.data[i * 4 + 2] = b
    }
  c.putImageData(image, 0, 0)
  return c.canvas
}

/** Half of the scissors, lying along x with the pivot at (112, 46). The other half is the same one turned over. */
const HALF = { w: 212, h: 92, x: 112, y: 46 }
let steel: { blade: HTMLCanvasElement; grip: HTMLCanvasElement; screw: HTMLCanvasElement; shadow: HTMLCanvasElement } | null = null
function makeScissors() {
  if (steel) return steel
  const room = (t: number) => 0.3 + 0.32 * t + 0.4 * bump(t, 0.34, 0.1) + 0.55 * bump(t, 0.66, 0.07) - 0.16 * bump(t, 0.5, 0.05)
  const { w, h, x: px, y: py } = HALF
  const shank = (c: Ink) => {
    c.beginPath()
    c.moveTo(px + BLADE, py + 0.6)
    c.bezierCurveTo(px + 66, py - 8.5, px + 30, py - 12, px + 4, py - 10.5)
    c.bezierCurveTo(px - 10, py - 9, px - 18, py - 2, px - 34, py + 3)
    c.lineTo(px - 42, py + 14)
    c.bezierCurveTo(px - 24, py + 12, px - 12, py + 7, px + 6, py + 5)
    c.lineTo(px + BLADE, py + 1.6)
    c.fill()
  }
  const blade = solid(w, h, 3, 2.2, shank, (nx, ny, x, y, deep) => {
    // Brushed along its length, with the ground edge below.
    const ground = y > py - 1.4 + (x - px) * 0.012 && x > px + 2 ? 1 : 0
    const brush = (noise(x * 0.09, y * 6) - 0.5) * 0.045 + (noise(x * 0.03, y * 15) - 0.5) * 0.03
    const v = room(clamp(0.5 - nx * 0.35 - ny * 0.52 + (x - px) * 0.0021 + (y - py) * 0.011 + brush + ground * 0.17)) * (deep < 0.5 ? 1.15 : 1)
    return [v * 232, v * 238, v * 246]
  })
  const grip = solid(
    w,
    h,
    3,
    6.2,
    (c) => {
      c.translate(px - 70, py + 19)
      c.rotate(-0.2)
      c.beginPath()
      c.ellipse(0, 0, 37, 21, 0, 0, 7)
      c.ellipse(-1.5, 0.5, 26.5, 11.5, 0, 0, 7)
      c.fill("evenodd")
      c.beginPath()
      c.moveTo(26, -16)
      c.quadraticCurveTo(42, -15, 47, -7)
      c.lineTo(43, 5)
      c.quadraticCurveTo(34, 2, 28, 9)
      c.fill()
    },
    (nx, ny, x, y) => {
      const lit = Math.max(0, -nx * 0.45 - ny * 0.7 + 0.42)
      const shine = bump(-nx * 0.5 - ny * 0.8, 0.62, 0.13) * 92 + bump(ny, 0.8, 0.12) * 20
      const grain = (noise(x * 3, y * 3) - 0.5) * 5
      return [26 + lit * 44 + shine + grain, 27 + lit * 44 + shine + grain, 31 + lit * 48 + shine + grain]
    },
  )
  const screw = solid(
    18,
    18,
    4,
    3,
    (c) => {
      c.arc(9, 9, 6.4, 0, 7)
      c.fill()
    },
    (nx, ny, x, y) => {
      const slot = Math.abs((x - 9) * 0.5 + (y - 9) * 0.86) < 1 && Math.hypot(x - 9, y - 9) < 5 ? 0.35 : 1
      const v = room(clamp(0.5 - nx * 0.42 - ny * 0.5 + Math.atan2(y - 9, x - 9) * 0.03)) * slot
      return [v * 226, v * 230, v * 238]
    },
  )
  const s = surface(w / 5, h / 5)
  s.scale(0.2, 0.2)
  s.drawImage(blade, 0, 0, w, h)
  s.drawImage(grip, 0, 0, w, h)
  s.globalCompositeOperation = "source-in"
  s.fillStyle = "#050a18"
  s.fillRect(0, 0, w, h)
  return (steel = { blade, grip, screw, shadow: s.canvas })
}

interface Row { id: string; at: number; open: number; speed: number; gone: boolean; tape: number; sheet: HTMLCanvasElement }
interface Drop { id: string; x: number; y: number; vx: number; vy: number; turn: number; spin: number; flip: number; roll: number; curl: number; age: number; back: boolean; sheet: HTMLCanvasElement }

/** What you pay for every month, on one strip of paper. Run the scissors across a row, it falls off, and the total drops. */
export function ScissorStrip({ items, cut, onCutChange, format = (n) => n.toLocaleString(), per = "a month", saved = (amount) => `${amount} less`, cutLabel = (name) => `Cut off ${name}`, undoLabel = "Tape it back", mat = "#23477f", className, style, ...props }: ScissorStripProps) {
  const root = React.useRef<HTMLElement>(null)
  const total = items.reduce((sum, item) => sum + (cut.includes(item.id) ? 0 : item.price), 0)
  const all = items.reduce((sum, item) => sum + item.price, 0)
  const act = React.useRef({ near: (_x: number, _y: number): boolean => false, grab: (_x: number, _y: number) => {}, pull: (_x: number, _y: number) => {}, drop: () => {}, snip: (_id: string) => {}, sync: (_cut: string[]) => {} })
  const now = React.useRef({ cut, onCutChange, format })
  React.useEffect(() => {
    now.current = { cut, onCutChange, format }
  })
  const list = JSON.stringify(items)
  const rowHigh = Math.min(66, ROOM / items.length)

  React.useEffect(() => {
    const el = root.current!
    const canvas = el.querySelector<HTMLCanvasElement>("canvas")!
    const sharp = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
    canvas.width = W * sharp
    canvas.height = H * sharp
    const view = canvas.getContext("2d")!
    const quiet = calm()
    const things: Subscription[] = JSON.parse(list)
    const tall = Math.min(66, ROOM / things.length)
    const face = getComputedStyle(el).fontFamily
    const { blade, grip, screw, shadow } = makeScissors()

    // A cutting mat, with a few years of cuts in it.
    const table = surface(W * sharp, H * sharp)
    const [mr, mg, mb] = rgb(mat)
    {
      const c = table
      const image = c.createImageData(c.canvas.width, c.canvas.height)
      for (let y = 0, o = 0; y < c.canvas.height; y++)
        for (let x = 0; x < c.canvas.width; x++, o += 4) {
          const [u, v] = [x / sharp, y / sharp]
          const light = 1.13 - Math.hypot(u - 120, v - 60) / 980 + (noise(u * 1.3, v * 1.3) - 0.5) * 0.07 + (noise(u / 40, v / 40) - 0.5) * 0.07
          image.data[o] = mr * light
          image.data[o + 1] = mg * light
          image.data[o + 2] = mb * light
          image.data[o + 3] = 255
        }
      c.putImageData(image, 0, 0)
      c.scale(sharp, sharp)
      for (let i = 0; i <= 28; i++) {
        c.fillStyle = `rgba(255,255,255,${i % 5 ? 0.07 : 0.2})`
        c.fillRect(20 + i * 18, 0, i % 5 ? 0.6 : 1, H)
        c.fillRect(0, 16 + i * 18, W, i % 5 ? 0.6 : 1)
      }
      for (let i = 0; i < 26; i++) {
        const [x, y, a] = [hash(i, 1) * W, hash(i, 2) * H, (hash(i, 3) - 0.5) * (i % 3 ? 0.5 : 3)]
        const long = 20 + hash(i, 4) * 120
        for (const [d, ink] of [[0, "rgba(0,0,0,0.16)"], [0.7, "rgba(255,255,255,0.1)"]] as const) {
          c.strokeStyle = ink
          c.lineWidth = 0.6
          c.beginPath()
          c.moveTo(x, y + d)
          c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long + d)
          c.stroke()
        }
      }
    }

    // One sheet of paper: pressed fibres, and a slight swell across it. Every row is cut from it.
    const ream = surface(WIDE * sharp, 90 * sharp)
    {
      const image = ream.createImageData(ream.canvas.width, ream.canvas.height)
      const swell = Array.from({ length: ream.canvas.width }, (_, x) => Math.sin((x / ream.canvas.width) * Math.PI) * 0.018 - ease(WIDE - 26, WIDE, x / sharp) * 0.05)
      for (let y = 0, o = 0; y < ream.canvas.height; y++)
        for (let x = 0; x < ream.canvas.width; x++, o += 4) {
          const [u, v] = [x / sharp, y / sharp]
          const k = (0.985 + (noise(u * 0.9, v * 0.9) - 0.5) * 0.03 + (noise(u * 0.16, v * 2.4) - 0.5) * 0.016 + swell[x]) * (grid[(x * 31 + y * 977) & 65535] > 0.9994 ? 0.86 : 1)
          image.data[o] = 250 * k
          image.data[o + 1] = 246 * k
          image.data[o + 2] = 236 * k
          image.data[o + 3] = 255
        }
      ream.putImageData(image, 0, 0)
    }
    const paper = (high: number, seed: number, draw: (c: Ink) => void) => {
      const c = surface(WIDE * sharp, high * sharp)
      const from = Math.round((ream.canvas.height - c.canvas.height) * hash(seed))
      c.drawImage(ream.canvas, 0, from, c.canvas.width, c.canvas.height, 0, 0, c.canvas.width, c.canvas.height)
      c.scale(sharp, sharp)
      draw(c)
      return c.canvas
    }
    const dashes = (c: Ink, y: number) => {
      c.strokeStyle = "rgba(38,33,28,0.5)"
      c.lineWidth = 1.2
      c.setLineDash([5, 4.5])
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(WIDE, y)
      c.stroke()
      c.setLineDash([])
    }
    const print = (item: Subscription, n: number) =>
      paper(tall, n * 7 + 3, (c) => {
        if (n) dashes(c, 0)
        if (n < things.length - 1) dashes(c, tall)
        const line = (text: string, x: number, y: number, size: number, weight: number, most: number) => {
          c.font = `${weight} ${size}px ${face}`
          const wide = c.measureText(text).width
          if (wide > most) c.font = `${weight} ${(size * most) / wide}px ${face}`
          c.fillText(text, x, y)
        }
        const mid = tall / 2
        c.fillStyle = "#211d19"
        c.textAlign = "right"
        line(now.current.format(item.price), WIDE - 18, mid + 6.5, 19, 600, 84)
        c.textAlign = "left"
        line(item.name, 18, item.note ? mid - 1 : mid + 6.5, 19, 600, 120)
        c.fillStyle = "#6d645a"
        if (item.note) line(item.note, 18, mid + 18, 14, 480, 120)
      })
    const stub = paper(STUB, 1, (c) => dashes(c, STUB))
    const rows: Row[] = things.map((item, n) => {
      const gone = now.current.cut.includes(item.id)
      return { id: item.id, at: 0, open: gone ? 0 : 1, speed: 0, gone, tape: 0, sheet: print(item, n) }
    })
    const place = () => {
      let y = TOP + STUB
      for (const row of rows) {
        row.at = y
        y += row.open * tall
      }
      return y
    }
    let foot = place()

    const s = { x: HOME.x, y: HOME.y, side: 1, open: 0.55, travel: 0, seen: false }
    /** Who moves the scissors: a hand, nobody, or the second cut, which they make by themselves. */
    let mode: "home" | "hand" | "back" | "auto" = "home"
    let hand = { x: 0, y: 0 }
    let aim: Row | null = null
    /** How far along the top and the bottom of its row the paper is cut. */
    let top: { row: Row; to: number } | null = null
    let under: { row: Row; from: number } | null = null
    let drops: Drop[] = []
    let [time, last, frame, idle, seen] = [0, 0, 0, 0, false]
    let [count, goal] = [0, 0]
    let calmed = false
    const figure = el.querySelector<HTMLElement>("[data-part=total]")
    const sum = (gone: string[]) => things.reduce((n, item) => n + (gone.includes(item.id) ? 0 : item.price), 0)
    count = goal = sum(now.current.cut)
    const alive = () => rows.filter((row) => !row.gone)
    const rowAt = (y: number) => alive().reduce<Row | null>((best, row) => (!best || Math.abs(row.at + tall / 2 - y) < Math.abs(best.at + tall / 2 - y) ? row : best), null)
    /** Where the blades meet, from the pivot. */
    const bite = () => mix(BLADE - 3, 24, s.open)

    const release = (row: Row) => {
      // The piece is free.
      row.gone = true
      row.tape = 0
      drops.push({ id: row.id, x: X + WIDE / 2, y: row.at + tall / 2 + 2, vx: -24, vy: -46, turn: 0, spin: -0.5, flip: 0, roll: 1.5, curl: 0, age: 0, back: false, sheet: row.sheet })
      const next = [...now.current.cut, row.id]
      goal = sum(next)
      navigator.vibrate?.(18)
      now.current.onCutChange(next)
    }

    const sheetPart = (row: { sheet: HTMLCanvasElement }, x: number, y: number, high: number) => view.drawImage(row.sheet, 0, 0, WIDE * sharp, high * sharp, x, y, WIDE, high)
    const shade = (x: number, y: number, w: number, h: number, lift: number) => {
      view.fillStyle = "rgba(4,10,26,0.1)"
      for (let i = 1; i <= 4; i++) view.fillRect(x + lift * 0.5 + i * 0.8 - 1, y + lift + i * 1.2 - 1, w + 1, h + 1)
    }

    const drawStrip = () => {
      // Everything over a cut stays where it is. What is under it hangs on by the part that is still whole.
      const pieces: { from: number; to: number; turn: number; px: number; py: number; down: number }[] = []
      const live = alive()
      let begin = -1
      const split = top && top.to > X + 1 ? live.indexOf(top.row) : -1
      const second = under && under.from < X + WIDE - 1 ? live.indexOf(under.row) : -1
      const end = live.length - 1
      const bounds = split < 0 ? [[begin, end]] : second < 0 ? [[begin, split - 1], [split, end]] : [[begin, split - 1], [split, split], [split + 1, end]]
      bounds.forEach(([from, to], n) => {
        if (to < from) return
        const part = n === 0 ? 0 : clamp((top!.to - X) / WIDE)
        const late = n === 1 && second >= 0 ? clamp((X + WIDE - under!.from) / WIDE) : 0
        const free = part >= 1
        pieces.push({ from, to, turn: n === 0 ? 0 : n === 1 && late ? -0.02 * late : free ? 0 : 0.016 * part, px: n === 1 && late ? X : X + WIDE, py: n === 0 ? TOP : live[Math.max(0, from)].at, down: n === 0 ? 0 : n === 1 ? 2.2 * part + late * 2 : 2.6 })
      })
      for (const turn of [0, 1])
        for (const p of pieces) {
          view.save()
          view.translate(p.px, p.py + p.down)
          view.rotate(p.turn)
          view.translate(-p.px, -p.py)
          const y0 = p.from < 0 ? TOP : live[p.from].at
          const y1 = p.to < 0 ? TOP + STUB : live[p.to].at + live[p.to].open * tall
          if (!turn) {
            shade(X, y0, WIDE, y1 - y0, 2.5)
            // The loose end lifts off the mat a little.
            if (p.to === end) shade(X + 2, y1 - 26, WIDE - 2, 26, 5)
          } else {
            if (p.from < 0) view.drawImage(stub, X, TOP, WIDE, STUB)
            for (let i = Math.max(0, p.from); i <= p.to; i++) sheetPart(live[i], X, live[i].at, tall)
            view.fillStyle = "rgba(255,255,255,0.55)"
            view.fillRect(X, y0, 0.8, y1 - y0)
            if (p.to === end && end >= 0) {
              const curl = view.createLinearGradient(0, y1 - 24, 0, y1)
              curl.addColorStop(0, "rgba(60,44,24,0)")
              curl.addColorStop(0.55, "rgba(60,44,24,0.1)")
              curl.addColorStop(1, "rgba(255,255,255,0.5)")
              view.fillStyle = curl
              view.fillRect(X, y1 - 24, WIDE, 24)
            }
          }
          view.restore()
        }
      // Masking tape where it has been joined again, and at the top.
      tape(X + WIDE / 2 + 4, TOP + 3, 84, 26, 0.03, 1)
      for (const row of live) if (row.tape > 0) tape(X + 152, row.at, 50, 21, -0.06 + hash(things.findIndex((t) => t.id === row.id)) * 0.12, row.tape)
    }
    const tape = (x: number, y: number, w: number, h: number, turn: number, on: number) => {
      view.save()
      view.translate(x, y)
      view.rotate(turn)
      const k = mix(1.5, 1, ease(0, 1, on))
      view.scale(k, k)
      view.globalAlpha = clamp(on * 1.6)
      view.beginPath()
      const teeth = Math.round(h / 2.6)
      for (let i = 0; i <= teeth; i++) view.lineTo(-w / 2 + (i % 2 ? 1.5 : 0), -h / 2 + (i / teeth) * h)
      for (let i = teeth; i >= 0; i--) view.lineTo(w / 2 - (i % 2 ? 1.5 : 0), -h / 2 + (i / teeth) * h)
      view.closePath()
      view.save()
      view.translate(0.8, 1.6)
      view.fillStyle = "rgba(30,20,8,0.16)"
      view.fill()
      view.restore()
      view.fillStyle = "rgba(226,198,138,0.86)"
      view.fill()
      view.clip()
      for (let i = 0; i < 16; i++) {
        view.fillStyle = `rgba(${i % 2 ? "255,246,214" : "120,86,36"},${0.05 + hash(i, w) * 0.1})`
        view.fillRect(-w / 2 + hash(i, 7) * w, -h / 2, 0.6 + hash(i, 9) * 3, h)
      }
      view.restore()
    }
    /** The piece that was cut off. Paper bends as it falls, so it is drawn in narrow strips. */
    const drawDrop = (d: Drop) => {
      const parts = 34
      const step = WIDE / parts
      const flat = Math.cos(d.flip)
      const draw = (dark: boolean) => {
        view.save()
        view.translate(d.x + (dark ? 10 + d.age * 26 : 0), d.y + (dark ? 12 + d.age * 40 : 0))
        view.rotate(d.turn)
        let [x, y] = [0, 0]
        const spots: [number, number, number][] = []
        for (let i = 0; i < parts; i++) {
          const a = ((i + 0.5) / parts - 0.5) * 2 * d.curl
          spots.push([x, y, a])
          x += Math.cos(a) * step
          y += Math.sin(a) * step * 0.5
        }
        if (dark) {
          // One soft shape, so that the strips don't show in it.
          const edge = (way: number) => spots.map(([u, v], i): [number, number] => [u - x / 2, v - y / 2 - Math.sin((i / parts) * Math.PI) * d.curl * 12 + (way * tall * Math.max(0.04, Math.abs(flat))) / 2])
          const shape = [...edge(-1), ...edge(1).reverse()]
          for (const [grow, a] of [[9, 0.05], [5, 0.07], [0, 0.09]]) {
            view.beginPath()
            for (const [u, v] of shape) view.lineTo(u, v)
            view.closePath()
            view.fillStyle = view.strokeStyle = `rgba(4,10,26,${a / (1 + d.age)})`
            view.lineWidth = grow
            view.lineJoin = "round"
            view.fill()
            if (grow) view.stroke()
          }
          view.restore()
          return
        }
        spots.forEach(([u, v, a], i) => {
          const wide = Math.cos(a)
          view.save()
          view.translate(u - x / 2, v - y / 2 - Math.sin((i / parts) * Math.PI) * d.curl * 12)
          view.transform(Math.max(0.05, Math.abs(wide)) * (step + 0.8) / step, Math.sin(a) * 0.5, Math.sin(d.flip) * 0.22, Math.abs(flat) < 0.04 ? 0.04 : Math.abs(flat), 0, 0)
          if (flat * wide > 0) view.drawImage(d.sheet, (i / parts) * d.sheet.width, 0, d.sheet.width / parts, d.sheet.height, 0, -tall / 2, step, tall)
          else {
            view.fillStyle = "#e9e3d5"
            view.fillRect(0, -tall / 2, step, tall)
          }
          const lit = Math.sin(a * 1.5 - 0.3) * 0.3 * Math.min(1, d.curl * 2) + Math.sin(d.flip) * 0.2
          view.fillStyle = lit > 0 ? `rgba(40,26,10,${lit})` : `rgba(255,255,255,${-lit})`
          view.fillRect(0, -tall / 2, step, tall)
          view.restore()
        })
        view.restore()
      }
      draw(true)
      draw(false)
    }
    const drawScissors = () => {
      const a = 0.035 + s.open * 0.2
      const half = (image: HTMLCanvasElement, flip: number) => {
        view.save()
        view.scale(1, flip)
        view.rotate(-a)
        view.drawImage(image, -HALF.x, -HALF.y, HALF.w, HALF.h)
        view.restore()
      }
      view.save()
      view.translate(s.x + 7, s.y + 13)
      view.scale(s.side, 1)
      view.globalAlpha = 0.36
      half(shadow, 1)
      half(shadow, -1)
      view.restore()
      view.save()
      view.translate(s.x, s.y)
      view.scale(s.side, 1)
      for (const flip of [-1, 1]) {
        half(blade, flip)
        half(grip, flip)
      }
      view.drawImage(screw, -9, -9, 18, 18)
      view.restore()
    }

    const paint = () => {
      view.setTransform(1, 0, 0, 1, 0, 0)
      view.drawImage(table.canvas, 0, 0)
      view.setTransform(sharp, 0, 0, sharp, 0, 0)
      drawStrip()
      for (const d of drops) drawDrop(d)
      drawScissors()
      if (figure) figure.textContent = now.current.format(Math.round(count))
    }

    const move = (dt: number) => {
      time += dt
      const was = s.x
      const inside = s.x + BLADE > X - 2 && s.side > 0
      let [tx, ty, pace] = [HOME.x, clamp(s.y, TOP + 50, foot - 20), 760]
      if (mode === "hand" || mode === "auto") {
        const want = mode === "auto" ? aim : rowAt(hand.y)
        if (!inside || !aim || aim.gone) aim = want
        if (aim) {
          const wrong = mode === "hand" && want !== aim && (!top || top.to < X + 4)
          ty = aim.at + 1
          const ready = Math.abs(s.y - ty) < 7
          tx = mode === "auto" ? W : hand.x
          if (wrong || !ready) tx = Math.min(tx, X - BLADE - 7)
          if (inside && !wrong) s.y = mix(s.y, ty, 1 - Math.exp(-dt * 30))
          pace = mode === "auto" ? 520 : 1150
        }
      }
      if (mode === "back" && under) {
        // Round the far end, and back along the bottom of the row.
        ty = under.row.at + tall + 2
        if (s.side > 0) {
          tx = W + 130
          ty = s.y
          pace = 1150
          if (s.x > W + 108) {
            s.side = -1
            s.y = under.row.at + tall + 2
          }
        } else {
          tx = -60
          pace = 980
        }
      }
      const goalX = clamp(s.x + clamp((tx - s.x) * (1 - Math.exp(-dt * 24)), -pace * dt, pace * dt), -140, W + 140)
      s.x = goalX
      if (!(mode === "back" && s.side < 0) && !(inside && top && top.to > X + 2 && mode === "hand")) s.y += clamp((ty - s.y) * (1 - Math.exp(-dt * 16)), -900 * dt, 900 * dt)
      // They close as they go forward, open again, and close.
      const went = Math.abs(s.x - was)
      const cutting = (mode === "back" && s.side < 0 && s.x - BLADE < X + WIDE) || (inside && mode !== "home" && s.x >= was)
      if (cutting) {
        s.travel += went / 47
        const t = s.travel % 1
        s.open = t < 0.72 ? mix(0.95, 0.04, ease(0, 0.72, t)) : mix(0.04, 0.95, ease(0.72, 1, t))
      } else {
        // Waiting, they snip at the air now and then.
        idle += dt
        const beat = idle % 4.2
        const rest = mode === "home" ? (beat < 0.5 && !quiet ? 0.55 - Math.sin((beat / 0.5) * Math.PI) * 0.5 : 0.55) : 0.9
        s.open += (rest - s.open) * (1 - Math.exp(-dt * 20))
      }
      if ((mode === "hand" || mode === "auto") && aim && inside && Math.abs(s.y - aim.at - 1) < 8) {
        const at = s.x + bite()
        if (at > X) {
          if (!top || top.row !== aim) top = { row: aim, to: X }
          const before = top.to
          top.to = Math.max(top.to, Math.min(X + WIDE, at))
          if (Math.floor(before / 24) !== Math.floor(top.to / 24)) navigator.vibrate?.(4)
          if (top.to >= X + WIDE) {
            const lastOne = alive().at(-1) === aim
            if (lastOne) {
              release(aim)
              top = aim = null
              mode = "home"
            } else {
              under = { row: aim, from: X + WIDE }
              mode = "back"
            }
          }
        }
      }
      if (mode === "back" && under && s.side < 0) {
        under.from = Math.min(under.from, Math.max(X, s.x - bite()))
        if (under.from <= X) {
          release(under.row)
          top = under = aim = null
        }
      }
      if (mode === "back" && !under) {
        // Off the near side, and back to where they wait.
        s.x -= 900 * dt
        if (s.x < -125) {
          s.side = 1
          s.x = -130
          mode = "home"
        }
      }
      if (mode === "home" && top && s.x < HOME.x + 20 && top.to <= X + 2) top = null

      // What is left slides up and is taped together.
      for (const [n, row] of rows.entries()) {
        const to = row.gone ? 0 : 1
        if (row.open === to && !row.speed) continue
        const before = row.open
        row.speed += ((to - row.open) * 210 - row.speed * 21) * dt
        row.open += row.speed * dt
        if (Math.abs(row.open - to) < 0.002 && Math.abs(row.speed) < 0.02) {
          row.open = to
          row.speed = 0
        }
        if (before > 0.12 && row.open <= 0.12) {
          const next = rows.slice(n + 1).find((r) => !r.gone)
          if (next) next.tape = 0.01
        }
      }
      for (const row of rows) if (row.tape > 0 && row.tape < 1) row.tape = Math.min(1, row.tape + dt * 6)
      foot = place()
      for (const d of drops) {
        d.age += dt
        if (d.back) {
          // Taped back: it comes up from below and lies down in its place.
          const row = rows.find((r) => r.id === d.id)!
          const k = 1 - Math.exp(-dt * 11)
          d.x += (X + WIDE / 2 - d.x) * k
          d.y += (row.at + tall / 2 - d.y) * k
          d.turn *= 1 - k
          d.flip *= 1 - k
          d.curl *= 1 - k
          continue
        }
        d.vy += 760 * dt
        d.vx += Math.sin(d.age * 7) * 210 * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.turn += d.spin * dt
        d.flip += d.roll * dt
        d.curl += (0.95 - d.curl) * (1 - Math.exp(-dt * 3.4))
      }
      drops = drops.filter((d) => (d.back ? d.age < 0.55 : d.y < H + 150))
      count += (goal - count) * (1 - Math.exp(-dt * 7))
      if (Math.abs(goal - count) < 0.6) count = goal
    }

    const loop = (stamp: number) => {
      const dt = clamp((stamp - last) / 1000, 0.001, 0.032)
      last = stamp
      const shown = s.x + s.y * 3 + s.open * 50
      move(dt)
      // Between snips nothing moves, so there is nothing to draw.
      const resting = mode === "home" && !drops.length && Math.abs(s.x + s.y * 3 + s.open * 50 - shown) < 0.01 && count === goal && rows.every((row) => !row.speed && (!row.tape || row.tape === 1))
      if (!resting || !calmed) paint()
      calmed = resting
      frame = seen ? requestAnimationFrame(loop) : 0
    }
    const settle = () => {
      // Without motion, everything is simply where it ends up.
      for (const row of rows) {
        row.open = row.gone ? 0 : 1
        row.speed = 0
        if (row.tape) row.tape = 1
      }
      drops = []
      top = under = aim = null
      count = goal
      mode = "home"
      foot = place()
      Object.assign(s, { x: HOME.x, side: 1, open: 0.55 })
      paint()
    }
    const wake = () => {
      if (frame || !seen || quiet) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const snip = (id: string) => {
      const row = rows.find((r) => r.id === id)
      if (!row || row.gone || mode === "back" || mode === "auto") return
      if (quiet) {
        const at = alive().indexOf(row)
        release(row)
        const next = alive()[at]
        if (next) next.tape = 1
        return settle()
      }
      aim = row
      mode = "auto"
      wake()
    }
    act.current = {
      near: (x, y) => mode !== "back" && mode !== "auto" && Math.hypot(x - s.x, (y - s.y) * 0.9) < 62,
      grab: (x, y) => {
        if (mode === "back" || mode === "auto" || !alive().length) return
        if (quiet) {
          const row = rowAt(y)
          if (x > X && row && Math.abs(row.at + tall / 2 - y) < tall / 2) snip(row.id)
          return
        }
        mode = "hand"
        hand = { x, y }
        wake()
      },
      pull: (x, y) => {
        hand = { x, y }
      },
      drop: () => {
        if (mode === "hand") mode = "home"
      },
      snip,
      sync: (next) => {
        // Taped back, or cut from somewhere else.
        for (const row of rows) {
          const gone = next.includes(row.id)
          if (gone === row.gone) continue
          row.gone = gone
          if (gone) continue
          row.tape = 0.01
          const after = rows.slice(rows.indexOf(row) + 1).find((r) => !r.gone)
          if (after) after.tape = 0.01
          drops = drops.filter((d) => d.id !== row.id)
          if (!quiet) drops.push({ id: row.id, x: X + WIDE / 2 - 30, y: H + 60, vx: 0, vy: 0, turn: 0.3, spin: 0, flip: 0.5, roll: 0, curl: 0.8, age: 0, back: true, sheet: row.sheet })
        }
        goal = sum(next)
        if (quiet) settle()
        else wake()
      },
    }

    paint()
    let left = false
    // The names are drawn with the page's font, which may still be on its way.
    document.fonts?.ready.then(() => {
      if (left) return
      things.forEach((item, n) => (rows[n].sheet = print(item, n)))
      calmed = false
      paint()
    })
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      wake()
    })
    watch.observe(el)
    return () => {
      left = true
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [list, mat])

  React.useEffect(() => act.current.sync(cut), [cut])

  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const box = root.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H]
  }
  // Holding the scissors moves them any way you like. Elsewhere, a finger that goes up or down still scrolls the page.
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

  let y = TOP + STUB
  return (
    <section ref={root} data-slot="scissor-strip" className={cn("relative isolate w-full max-w-[25rem] select-none overflow-hidden rounded-[2.25rem] text-white shadow-[0_30px_44px_-22px_rgb(6_14_34/0.5)]", className)} style={{ aspectRatio: `${W} / ${H}`, containerType: "inline-size", background: mat, ...style }} {...props}>
      <canvas
        aria-hidden="true"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          act.current.grab(...point(e))
        }}
        onPointerMove={(e) => act.current.pull(...point(e))}
        onPointerUp={() => act.current.drop()}
        onPointerCancel={() => act.current.drop()}
        className="absolute inset-0 size-full cursor-grab touch-pan-y active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute left-[7%] top-[5.2%] font-semibold leading-none tracking-tight">
        <p data-part="total" aria-hidden="true" className="tabular-nums" style={{ fontSize: "13.5cqw" }}>{format(total)}</p>
        <p aria-hidden="true" className="mt-[2cqw] tracking-normal opacity-80" style={{ fontSize: "4.3cqw" }}>{per}{total < all ? `, ${saved(format(all - total))}` : ""}</p>
        <p role="status" className="sr-only">{`${format(total)} ${per}`}</p>
      </div>
      {items.map((item) => {
        if (cut.includes(item.id)) return null
        const at = y
        y += rowHigh
        return (
          <button
            key={item.id}
            type="button"
            aria-label={`${cutLabel(item.name)}, ${format(item.price)}`}
            onClick={() => act.current.snip(item.id)}
            className="pointer-events-none absolute rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-[#1d6bff]"
            style={{ left: `${(X / W) * 100}%`, width: `${(WIDE / W) * 100}%`, top: `${(at / H) * 100}%`, height: `${(rowHigh / H) * 100}%` }}
          />
        )
      })}
      {cut.length > 0 && (
        <button
          type="button"
          onClick={() => onCutChange(cut.slice(0, -1))}
          className="absolute bottom-[4.5%] right-[7%] min-h-11 rounded-full bg-white/15 px-5 font-semibold backdrop-blur-sm outline-none transition-[background-color,scale] duration-200 hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white active:scale-95 motion-reduce:transition-none"
        >
          {undoLabel}
        </button>
      )}
    </section>
  )
}
