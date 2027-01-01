"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface LooseThreadProps extends Omit<React.ComponentProps<"div">, "onPointerDown"> {
  /** What is under the knitting. It can't be pressed until the last stitch is gone. */
  children: React.ReactNode
  /** Knitted into it, up to four letters or numbers. */
  word?: string
  /** The colour of the wool, and of the word, as hex. */
  wool?: string
  accent?: string
  onOpen?: () => void
  /** What a keyboard or a screen reader presses instead of pulling. */
  hint?: string
}

/** The card, and the room around it for the thread. */
const CW = 380
const CH = 470
const MX = 18
const MT = 18
const MB = 34
const W = CW + MX * 2
const H = CH + MT + MB
const COLS = 26
const ROWS = 42
const SW = CW / COLS
const SH = CH / ROWS
const ALL = COLS * ROWS
/** Stitches already undone, so there is a thread to pull. */
const BEGUN = 11
const TAIL = 150
/** How much thread comes out of one stitch. */
const YARN = 8
const THICK = 6.8
const FLOOR = CH + MT + 12
const NODES = 44
const GRIP = 24

type Ink = CanvasRenderingContext2D
type Colour = [number, number, number]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const hash = (x: number, y = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const noise = (x: number, y: number) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - ix, y - iy]
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)]
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), u), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v)
}
const rgb = (hex: string): Colour => {
  const n = parseInt(hex.replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3"), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
/** Lighter above 1, darker below it. Dark wool keeps its colour. */
const shade = ([r, g, b]: Colour, k: number, a = 1) => {
  const up = (v: number) => Math.round(k > 1 ? mix(v, 255, k - 1) : v * k)
  return `rgba(${up(r)},${up(g)},${up(b)},${a})`
}
const surface = (w: number, h: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  return canvas.getContext("2d")!
}

/** Letters five stitches wide and seven high. Each character here is one row of one letter, in base 32. */
const letters: Record<string, string> = {
  A: "ehhvhhh", B: "uhhuhhu", C: "ehgggHe", D: "uhhhhhu", E: "vgguggv", F: "vgguggg", G: "ehgnhhe", H: "hhhvhhh", I: "e44444e", J: "72222ic", K: "hikokih", L: "ggggggv", M: "hrllhhh",
  N: "hhpljhh", O: "ehhhhhe", P: "uhhuggg", Q: "ehhhlid", R: "uhhukih", S: "fgge11u", T: "v444444", U: "hhhhhhe", V: "hhhhha4", W: "hhhllla", X: "hha4ahh", Y: "hhha444", Z: "v1248gv",
  0: "ehjlphe", 1: "4c4444e", 2: "eh1248v", 3: "v2421he", 4: "26aiv22", 5: "vgu11he", 6: "68guhhe", 7: "v124888", 8: "ehhehhe", 9: "ehhf12c", "%": "opi49j3", "!": "4444404",
}

/** Which stitches are in the other colour: the word, with a band of peaks over and under it. */
function chart(word: string) {
  const on = new Uint8Array(ALL)
  const set = (x: number, y: number) => {
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) on[y * COLS + x] = 1
  }
  const text = [...word.toUpperCase()].filter((c) => letters[c]).slice(0, 4)
  const wide = text.length * 6 - 1
  const top = 17
  text.forEach((c, n) => {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if ((parseInt(letters[c][y], 32) >> (4 - x)) & 1) set(Math.floor((COLS - wide) / 2) + n * 6 + x, top + y)
  })
  for (let x = 0; x < COLS; x++) {
    const peak = Math.abs(((x + 3) % 6) - 3)
    for (const [y, way] of [[top - 5, -1], [top + 11, 1]]) {
      set(x, y)
      for (let k = 0; k <= 3; k++) if (k <= peak) set(x, y + way * (k + 2))
      if ((x + 3) % 6 === 0) set(x, y + way * 5)
    }
  }
  return on
}

/** One stitch, as a pair of twisted strands with light on them. A live one shows the top of its loop. */
function makeStitch(colour: Colour, live: boolean, seed: number, sharp: number) {
  const [w, h] = [SW * 2, SH * 3.6]
  const c = surface(w * sharp, h * sharp)
  const image = c.createImageData(c.canvas.width, c.canvas.height)
  const r = SW * 0.238
  // The strand, as points with the way it runs.
  const path: [number, number, number][] = []
  const bend = (a: number[], b: number[], d: number[], z: (t: number) => number) => {
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const q = 1 - t
      path.push([q * q * a[0] + 2 * q * t * b[0] + t * t * d[0], q * q * a[1] + 2 * q * t * b[1] + t * t * d[1], z(t)])
    }
  }
  const [lx, ly] = [SW * 0.315, -SH * 0.8]
  bend([-SW * 0.055, SH * 0.94], [-SW * 0.24, SH * 0.3], [-lx, ly], (t) => 1.6 - t * 2.2)
  if (live) bend([-lx, ly], [0, -SH * 1.95], [lx, ly], () => -0.6)
  bend([lx, ly], [SW * 0.24, SH * 0.3], [SW * 0.055, SH * 0.94], (t) => 1.6 - (1 - t) * 2.2)
  for (let py = 0; py < c.canvas.height; py++)
    for (let px = 0; px < c.canvas.width; px++) {
      const x = (px + 0.5) / sharp - w / 2
      const y = (py + 0.5) / sharp - h * 0.56
      let [high, near] = [-1e9, 1e9]
      let [nx, ny, side, along] = [0, 0, 0, 0]
      let long = 0
      for (let i = 1; i < path.length; i++) {
        const [ax, ay, az] = path[i - 1]
        const [bx, by, bz] = path[i]
        const [dx, dy] = [bx - ax, by - ay]
        const size = Math.hypot(dx, dy)
        const t = size ? clamp(((x - ax) * dx + (y - ay) * dy) / (size * size)) : 0
        const [ox, oy] = [x - ax - dx * t, y - ay - dy * t]
        const far = Math.hypot(ox, oy)
        near = Math.min(near, far)
        if (far < r && size) {
          const z = Math.sqrt(r * r - far * far) + mix(az, bz, t)
          if (z > high) {
            high = z
            ;[nx, ny] = [ox / r, oy / r]
            side = (ox * dy - oy * dx) / size / r
            along = long + size * t
          }
        }
        long += size
      }
      const o = (py * c.canvas.width + px) * 4
      if (high < -1e8) {
        // The gap beside it is dark.
        image.data[o + 3] = 150 * Math.exp(-Math.max(0, near - r) / 1.5)
        for (let k = 0; k < 3; k++) image.data[o + k] = colour[k] * 0.16
        continue
      }
      // Two plies wound round each other, each made of fine hairs.
      const round = Math.asin(clamp(side, -1, 1))
      const ply = (along / 4.6 + round * 0.42 + seed) * Math.PI
      const groove = Math.abs(Math.sin(ply)) ** 0.55
      const lean = Math.cos(ply) * 0.34
      const hair = noise(along * 0.55 + round * 2.2 + seed * 9, round * 5.2 - along * 1.05) - 0.5
      nx += lean * 0.55 + hair * 0.5
      ny += lean * -0.5 + hair * 0.25
      const nz = Math.sqrt(Math.max(0.03, 1 - Math.min(0.97, nx * nx + ny * ny)))
      const lit = clamp(nx * -0.42 + ny * -0.6 + nz * 0.68)
      const edge = clamp((r - near) * sharp * 0.9)
      const k = (0.3 + lit * 0.92) * (0.62 + groove * 0.38) * (0.94 + hair * 0.5) * mix(0.66, 1, clamp(nz * 1.5)) * (y > 0 ? 1 : 1 + y / (SH * 7))
      const soft = lit ** 5 * 20
      // Light goes through wool, so its shadows are warm and never grey.
      for (let q = 0; q < 3; q++) image.data[o + q] = mix(colour[q] * 0.24, colour[q] * clamp(k, 0, 1.15) ** [0.62, 0.84, 1.02][q] + soft, edge)
      image.data[o + 3] = 255
    }
  c.putImageData(image, 0, 0)
  // Loose hairs stand off it.
  c.scale(sharp, sharp)
  c.translate(w / 2, h * 0.56)
  c.lineWidth = 0.35
  for (let i = 0; i < 16; i++) {
    const [x, y] = path[Math.floor(hash(i, seed) * path.length)]
    const a = hash(i, seed + 3) * 6.3
    c.strokeStyle = shade(colour, 1.35, 0.5)
    c.beginPath()
    c.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7)
    c.quadraticCurveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, x + Math.cos(a + 0.7) * r * 1.75, y + Math.sin(a + 0.7) * r * 1.75)
    c.stroke()
  }
  return c.canvas
}

/** A point on a loose thread, and how far along the wool it is. */
type Dot = [x: number, y: number, at: number]
/** Draws loose wool: round, twisted and a little hairy. `colourAt` says what colour each bit was in the knitting. */
function strand(c: Ink, dots: Dot[], colourAt: (at: number) => Colour, thick = THICK) {
  if (dots.length < 2) return
  c.lineCap = c.lineJoin = "round"
  for (let from = 0; from < dots.length - 1; ) {
    const colour = colourAt(dots[from][2])
    let to = from + 1
    while (to < dots.length - 1 && colourAt(dots[to][2]) === colour) to++
    const line = (x: number, y: number) => {
      c.beginPath()
      for (let i = from; i <= to; i++) c.lineTo(dots[i][0] + x, dots[i][1] + y)
      c.stroke()
    }
    c.strokeStyle = shade(colour, 0.4)
    c.lineWidth = thick + 0.5
    line(0, 0)
    c.strokeStyle = shade(colour, 0.78)
    c.lineWidth = thick - 0.9
    line(-0.2, -0.3)
    c.strokeStyle = shade(colour, 1)
    c.lineWidth = thick * 0.52
    line(-0.7, -0.9)
    c.strokeStyle = shade(colour, 1.22, 0.4)
    c.lineWidth = thick * 0.18
    line(-0.95, -1.25)
    const ply = (dark: boolean) => {
      c.beginPath()
      const way = Math.sign(dots[to][2] - dots[from][2]) || 1
      let next = Math.round(dots[from][2] / 3.1) * 3.1
      for (let i = from + 1; i <= to; i++) {
        const [ax, ay, a] = dots[i - 1]
        const [bx, by, b] = dots[i]
        const size = Math.hypot(bx - ax, by - ay) || 1
        const [tx, ty] = [(bx - ax) / size, (by - ay) / size]
        for (let guard = 0; (next - a) * way < (b - a) * way && guard < 9; guard++, next += 3.1 * way) {
          const t = clamp((next - a) / (b - a || 1))
          const [x, y] = [mix(ax, bx, t), mix(ay, by, t)]
          const q = thick * 0.42
          if (dark) {
            c.moveTo(x - ty * q - tx * 1.5, y + tx * q - ty * 1.5)
            c.lineTo(x + ty * q + tx * 1.5, y - tx * q + ty * 1.5)
          } else {
            const n = Math.round(next / 3.1)
            const s = hash(n, 2) > 0.5 ? 1 : -1
            const reach = thick * (0.6 + hash(n, 5) * 0.5)
            c.moveTo(x - ty * q * s, y + tx * q * s)
            c.lineTo(x - ty * reach * s + tx * 2.4, y + tx * reach * s + ty * 2.4)
          }
        }
      }
      c.stroke()
    }
    c.strokeStyle = shade(colour, 0.42, 0.36)
    c.lineWidth = 1.25
    ply(true)
    c.strokeStyle = shade(colour, 1.25, 0.6)
    c.lineWidth = 0.4
    ply(false)
    from = to
  }
}

/** A knitted cover with one thread hanging out of it. Pull, and it comes undone row by row until what is under it is free. */
export function LooseThread({ children, word = "PULL", wool = "#b8452c", accent = "#f0e6d3", onOpen, hint = "Pull the thread", className, style, ...props }: LooseThreadProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const act = React.useRef({ near: (_x: number, _y: number): boolean => false, grab: (_x: number, _y: number) => {}, pull: (_x: number, _y: number) => {}, drop: () => {}, all: () => {} })
  const tell = React.useRef(onOpen)
  React.useEffect(() => {
    tell.current = onOpen
  })

  React.useEffect(() => {
    const el = root.current!
    const canvas = el.querySelector<HTMLCanvasElement>("canvas")!
    const sharp = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
    canvas.width = W * sharp
    canvas.height = H * sharp
    const view = canvas.getContext("2d")!
    const quiet = calm()
    const colours = [rgb(wool), rgb(accent)]
    const marked = chart(word)
    const kinds = colours.map((colour) => [false, true].map((live) => [0, 1, 2, 3].map((n) => makeStitch(colour, live, n * 0.37 + 0.1, sharp))))
    const cloth = surface(W * sharp, H * sharp)
    const pile = surface(W * sharp, H * sharp)
    cloth.scale(sharp, sharp)
    pile.scale(sharp, sharp)

    // Big soft waves in the cloth, drawn over the stitches.
    const waves = surface(CW / 4, CH / 4)
    const soft = waves.createImageData(waves.canvas.width, waves.canvas.height)
    const lift = (x: number, y: number) => noise(x * 0.011 + y * 0.004, y * 0.009) * 46 + noise(x * 0.03, y * 0.024 + 9) * 9
    for (let y = 0; y < waves.canvas.height; y++)
      for (let x = 0; x < waves.canvas.width; x++) {
        const [u, v] = [x * 4, y * 4]
        const side = Math.min(u, CW - u, CH - v)
        const light = (lift(u + 4, v) - lift(u, v)) * 0.09 + (lift(u, v + 4) - lift(u, v)) * 0.12 - clamp(1 - side / 16) ** 2 * 0.42
        const o = (y * waves.canvas.width + x) * 4
        const white = light > 0
        soft.data[o] = white ? 255 : 44
        soft.data[o + 1] = white ? 244 : 14
        soft.data[o + 2] = white ? 228 : 6
        soft.data[o + 3] = Math.min(150, Math.abs(light) * (white ? 80 : 230))
      }
    waves.putImageData(soft, 0, 0)
    const blot = surface(64, 64)
    const dim = blot.createRadialGradient(32, 32, 0, 32, 32, 32)
    dim.addColorStop(0, "rgba(20,8,4,0.34)")
    dim.addColorStop(0.5, "rgba(20,8,4,0.13)")
    dim.addColorStop(1, "rgba(20,8,4,0)")
    blot.fillStyle = dim
    blot.fillRect(0, 0, 64, 64)

    /** Undone so far, and where the hand has brought it to. */
    let [gone, want] = [BEGUN, BEGUN]
    let hand: { x: number; y: number; speed: number } | null = null
    let [run, time, last, frame] = [0, 0, 0, 0]
    let [dirty, whole] = [true, true]
    let [tug, leaving, fallen] = [0, 0, 0]
    let [seen, auto, told] = [false, false, false]
    const place = (s: number): [number, number] => {
      const row = Math.floor(s / COLS)
      const step = s - row * COLS
      const col = row % 2 ? step : COLS - 1 - step
      return [MX + (col + 0.5) * SW, MT + (row + 0.5) * SH]
    }
    const colourAt = (at: number) => {
      const s = clamp(Math.floor((at - TAIL) / YARN) + BEGUN, 0, ALL - 1)
      const row = Math.floor(s / COLS)
      const step = s - row * COLS
      return colours[at < TAIL ? 0 : marked[row * COLS + (row % 2 ? step : COLS - 1 - step)]]
    }
    const made = () => TAIL + (gone - BEGUN) * YARN

    const dots = Array.from({ length: NODES }, (_, i) => {
      const [x, y] = place(BEGUN)
      const t = i / (NODES - 1)
      return { x: x + t * 26, y: y + t * TAIL * 0.94, px: x + t * 26, py: y + t * TAIL * 0.94 }
    })
    let [first, second] = [(TAIL * GRIP) / (NODES - 1), (TAIL * (NODES - 1 - GRIP)) / (NODES - 1)]
    /** How high the heap is under each point, and how much wool is in it. */
    const heap = new Float32Array(W)
    let laid = 0
    let spot = W * 0.6
    const top = (x: number) => FLOOR - heap[clamp(Math.round(x), 0, W - 1)]

    const lay = (size: number) => {
      // One more curl falls on the heap, beside the last and wherever it is lowest.
      const n = laid
      let x = spot
      for (let i = 0; i < 4; i++) {
        const other = clamp(spot + (hash(n, i) - 0.5) * 250, 26, W - 26)
        if (heap[Math.round(other)] < heap[Math.round(x)] + (hash(n, i + 9) - 0.6) * 10) x = other
      }
      const r = size / (3.9 + hash(n, 1) * 3)
      const spin = hash(n, 2) * 6.3
      const turn = (size / r) * (hash(n, 3) > 0.5 ? 1 : -1)
      const y = top(x) - r * 0.28
      const curl: Dot[] = []
      for (let i = 0; i <= 22; i++) {
        const a = spin + (turn * i) / 22
        const q = r * (1 + 0.34 * Math.sin(a * 2 + n))
        curl.push([clamp(x + Math.cos(a) * q * 1.35 + (i - 11) * 0.9, 6, W - 6), Math.min(FLOOR + 9, y + Math.sin(a) * q * 0.62 + Math.sin(i * 1.5) * 1.1), laid + TAIL * 0.2 + (i / 22) * size])
      }
      pile.lineCap = pile.lineJoin = "round"
      for (const [wide, a, d] of [[13, 0.07, 4], [9, 0.13, 2.5]]) {
        pile.strokeStyle = `rgba(20,6,2,${a})`
        pile.lineWidth = wide
        pile.beginPath()
        for (const [u, v] of curl) pile.lineTo(u + 1, v + d)
        pile.stroke()
      }
      strand(pile, curl, colourAt)
      for (let i = Math.max(0, Math.round(x - r * 1.5)); i < Math.min(W, x + r * 1.5); i++) heap[i] = Math.min(104, heap[i] + (1 - Math.abs(i - x) / (r * 1.5)) * 5)
      laid += size
    }

    const knit = () => {
      const [ux, uy] = place(gone)
      const row = Math.floor(gone / COLS)
      // Only the rows by the edge move, so the rest stays as it was drawn.
      const until = whole ? ROWS : row + 12
      whole = false
      cloth.save()
      cloth.beginPath()
      cloth.rect(0, 0, W, until < ROWS ? Math.round(MT + (until - 1) * SH) : H)
      cloth.clip()
      cloth.clearRect(0, 0, W, H)
      if (row < ROWS - 1) strand(cloth, Array.from({ length: 64 }, (_, i) => [MX + 3 + (i * (CW - 6)) / 63, MT + CH - 1.5 + Math.sin(i * 2.1) * 0.7, i * 6] as Dot), () => colours[0], 8.5)
      const pull = hand ? Math.hypot(hand.x - ux, hand.y - uy) || 1 : 1
      const [dx, dy] = hand ? [(hand.x - ux) / pull, (hand.y - uy) / pull] : [0, 0.6]
      const [w, h] = [SW * 2, SH * 3.6]
      const has = (r: number, c: number) => r * COLS + (r % 2 ? c : COLS - 1 - c) >= gone
      for (let r = Math.min(ROWS - 1, until + 2); r >= row; r--)
        for (let c = 0; c < COLS; c++) {
          if (!has(r, c)) continue
          let [x, y] = [MX + (c + 0.5) * SW, MT + (r + 0.5) * SH]
          const live = r === 0 || !has(r - 1, c)
          const near = Math.hypot(x - ux, (y - uy) * 1.4)
          if (near < 130) {
            // The cloth gives towards the hand.
            const k = tug * Math.exp(-((near / 46) ** 2))
            x += dx * k * 7
            y += dy * k * 6
          }
          // The top of a cut edge is never quite straight.
          if (live) y += (hash(c, r) - 0.5) * 1.8
          cloth.drawImage(kinds[marked[r * COLS + c]][live ? 1 : 0][(hash(c, r + 50) * 4) | 0], x - w / 2, y - h * 0.56, w, h)
        }
      cloth.globalCompositeOperation = "source-atop"
      cloth.drawImage(waves.canvas, MX, MT, CW, CH)
      cloth.restore()
    }

    /** The loose thread, smoothed. Fresh out of the knitting it still has the wave of its stitches. */
    const thread = (): Dot[] => {
      const out: Dot[] = []
      let at = made()
      const gap = [first / GRIP, second / (NODES - 1 - GRIP)]
      for (let i = 0; i < NODES - 1; i++) {
        const [a, b, c, d] = [dots[Math.max(0, i - 1)], dots[i], dots[i + 1], dots[Math.min(NODES - 1, i + 2)]]
        const long = gap[i < GRIP ? 0 : 1]
        const parts = Math.max(2, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 3))
        for (let k = 0; k < parts; k++) {
          const t = k / parts
          const at3 = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t)
          const m = at - long * t
          const stretch = clamp(Math.hypot(c.x - b.x, c.y - b.y) / (long || 1), 0, 1.3)
          const wave = Math.sin(m * 0.48) * (m < TAIL * 0.6 ? 1.2 : 2.3) * clamp(1.45 - stretch * (hand && i < GRIP ? 0.85 : 0.45)) * clamp(i / 2)
          const size = Math.hypot(c.x - b.x, c.y - b.y) || 1
          out.push([at3(a.x, b.x, c.x, d.x) - ((c.y - b.y) / size) * wave, at3(a.y, b.y, c.y, d.y) + ((c.x - b.x) / size) * wave, m])
        }
        at -= long
      }
      out.push([dots[NODES - 1].x, dots[NODES - 1].y, at])
      return out
    }

    const paint = () => {
      view.setTransform(sharp, 0, 0, sharp, 0, 0)
      view.clearRect(0, 0, W, H)
      if (gone < ALL) {
        if (dirty) knit()
        dirty = false
        // What the edge keeps the light from.
        view.save()
        view.beginPath()
        view.roundRect(MX, MT, CW, CH, 28)
        view.clip()
        const row = Math.floor(gone / COLS)
        for (let c = 0; c < COLS; c++) {
          const r = row * COLS + (row % 2 ? c : COLS - 1 - c) >= gone ? row : row + 1
          if (r > 0 && r < ROWS) view.drawImage(blot.canvas, MX + (c + 0.5) * SW - 27, MT + r * SH - 30, 58, 50)
        }
        view.restore()
        view.drawImage(cloth.canvas, 0, 0, W, H)
      }
      const drop = fallen * fallen * 240
      if (laid) view.drawImage(pile.canvas, 0, drop, W, H)
      if (fallen < 1) {
        const line = thread()
        view.save()
        view.translate(0, drop)
        view.lineCap = view.lineJoin = "round"
        for (const [wide, a, x, y] of [[11, 0.07, 5, 8], [7, 0.13, 4, 6]]) {
          view.strokeStyle = `rgba(20,6,2,${a})`
          view.lineWidth = wide
          view.beginPath()
          for (const [u, v] of line) view.lineTo(u + x, v + y)
          view.stroke()
        }
        strand(view, line, colourAt)
        if (!laid) {
          // The end of the thread has frayed.
          const [[ax, ay], [bx, by]] = [line.at(-4)!, line.at(-1)!]
          const way = Math.atan2(by - ay, bx - ax)
          view.lineWidth = 0.8
          for (let i = 0; i < 16; i++) {
            const a = way + (hash(i, 1) - 0.5) * 1.5
            const size = 6 + hash(i, 2) * 9
            view.strokeStyle = shade(colours[0], 0.7 + hash(i, 3) * 0.6, 0.85)
            view.beginPath()
            view.moveTo(bx, by)
            view.quadraticCurveTo(bx + Math.cos(way) * size * 0.5, by + Math.sin(way) * size * 0.5, bx + Math.cos(a) * size, by + Math.sin(a) * size)
            view.stroke()
          }
        }
        view.restore()
      }
    }

    const move = (dt: number) => {
      time += dt
      const before = gone
      if (auto) want = Math.min(ALL, want + dt * (170 + (want / ALL) * 420))
      else if (run > 1 && !hand) {
        // Let go with a swing, and it runs on for a moment.
        want += run * dt
        run *= Math.exp(-dt * 4.2)
      }
      if (want > ALL * 0.95) auto = true
      want = Math.min(ALL, want)
      gone = Math.min(want, gone + Math.max(0, want - gone) * (1 - Math.exp(-dt * 16)) + dt * 9)
      if (gone > ALL - 0.5) gone = ALL
      const speed = (gone - before) / dt
      const pulled = clamp(speed / 190) * 0.9 + (hand ? 0.3 : 0)
      const held = tug
      tug += (pulled - tug) * (1 - Math.exp(-dt * 10))
      if (Math.floor(before) !== Math.floor(gone) || Math.abs(tug - held) > 0.002) dirty = true
      if (Math.floor(before / COLS) !== Math.floor(gone / COLS) && hand) navigator.vibrate?.(6)

      const [ux, uy] = place(Math.min(gone, ALL - 1))
      const total = made()
      const end = dots[NODES - 1]
      if (hand) {
        const reach = Math.hypot(hand.x - ux, hand.y - uy)
        first += (Math.min(total * 0.85, reach * 1.03 + 4) - first) * (1 - Math.exp(-dt * 30))
        second += (Math.min(total - first, Math.max(30, FLOOR - hand.y) * 1.15 + 16) - second) * (1 - Math.exp(-dt * 14))
      } else {
        const long = Math.min(total, Math.max(TAIL, (FLOOR - uy) * 1.12 + 50))
        first += ((long * GRIP) / (NODES - 1) - first) * (1 - Math.exp(-dt * 7))
        second += ((long * (NODES - 1 - GRIP)) / (NODES - 1) - second) * (1 - Math.exp(-dt * 7))
      }
      const onFloor = total - first - second > 14 || laid > 0
      spot += ((hand ? hand.x : dots[GRIP].x) * 0.7 + W * 0.15 - spot) * (1 - Math.exp(-dt * 3))
      for (let guard = 0; guard < 12 && total - first - second - laid > 40; guard++) lay(Math.min(78, total - first - second - laid))

      const free = gone >= ALL
      for (let part = 0; part < 2; part++) {
        const step = dt / 2
        for (const d of dots) {
          const [vx, vy] = [(d.x - d.px) * Math.exp(-step * 2.6), (d.y - d.py) * Math.exp(-step * 2.6)]
          d.px = d.x
          d.py = d.y
          d.x += vx + (quiet ? 0 : (noise(time * 0.9, d.y * 0.006) - 0.5) * 210 * step * step)
          d.y += vy + 1500 * step * step
        }
        for (let turn = 0; turn < 14; turn++) {
          if (!free) [dots[0].x, dots[0].y] = [ux, uy - SH * 0.5]
          if (hand) [dots[GRIP].x, dots[GRIP].y] = [hand.x, hand.y]
          if (onFloor) {
            end.x += (spot - end.x) * 0.2
            end.y = top(end.x) - 2
          }
          for (let i = 1; i < NODES; i++) {
            const [a, b] = [dots[i - 1], dots[i]]
            const long = i <= GRIP ? first / GRIP : second / (NODES - 1 - GRIP)
            const [x, y] = [b.x - a.x, b.y - a.y]
            const size = Math.hypot(x, y) || 1
            const k = ((size - long) / size) * 0.5
            a.x += x * k
            a.y += y * k
            b.x -= x * k
            b.y -= y * k
          }
        }
        for (const d of dots) {
          const low = top(d.x) - 2
          if (d.y > low) {
            d.y = low
            d.px = mix(d.px, d.x, 0.5)
          }
          d.x = clamp(d.x, 5, W - 5)
        }
      }
      if (free) {
        if (!told) {
          told = true
          setOpen(true)
          tell.current?.()
        }
        leaving += dt
        fallen = clamp((leaving - 0.35) / 0.75)
      }
    }

    const loop = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.004, 0.032)
      last = now
      move(dt)
      paint()
      frame = seen && leaving < 1.2 ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (frame || !seen || quiet) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const finish = () => {
      if (told) return
      told = true
      canvas.style.transition = "opacity 300ms"
      canvas.style.opacity = "0"
      setOpen(true)
      tell.current?.()
    }
    act.current = {
      near: (x, y) => !told && (quiet || dots.some((d) => Math.hypot(d.x - x, d.y - y) < 46)),
      grab: (x, y) => {
        if (told) return
        if (quiet) return finish()
        // The thread comes to the finger from wherever it was.
        hand = { x, y, speed: 0 }
        run = 0
        wake()
      },
      pull: (x, y) => {
        if (!hand) return
        ;[x, y] = [clamp(x, 8, W - 8), clamp(y, 8, H - 8)]
        const [ux, uy] = place(Math.min(gone, ALL - 1))
        const [dx, dy] = [x - hand.x, y - hand.y]
        // Away from the knitting counts most. Any other way still pulls a little.
        const away = Math.hypot(x - ux, y - uy) - Math.hypot(hand.x - ux, hand.y - uy)
        const by = (Math.max(0, away) * 0.55 + Math.hypot(dx, dy) * 0.28) * 0.78
        want += by
        hand = { x, y, speed: mix(hand.speed, by * 60, 0.3) }
      },
      drop: () => {
        if (!hand) return
        run = Math.min(330, hand.speed)
        hand = null
      },
      all: () => {
        if (quiet) return finish()
        auto = true
        wake()
      },
    }

    for (let i = 0; i < 40; i++) move(0.016)
    paint()
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (leaving < 1.2) wake()
    })
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [word, wool, accent])

  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const box = root.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * CW + MX, ((e.clientY - box.top) / box.height) * CH + MT]
  }
  // A finger on the thread pulls. Anywhere else it still scrolls the page.
  React.useEffect(() => {
    const el = root.current!
    let mine = false
    const start = (e: TouchEvent) => {
      const box = el.getBoundingClientRect()
      mine = act.current.near(((e.touches[0].clientX - box.left) / box.width) * CW + MX, ((e.touches[0].clientY - box.top) / box.height) * CH + MT)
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

  return (
    <div ref={root} data-slot="loose-thread" className={cn("relative isolate w-full max-w-[23.75rem]", className)} style={{ aspectRatio: `${CW} / ${CH}`, ...style }} {...props}>
      <div inert={!open} className="size-full overflow-hidden rounded-[1.75rem]">{children}</div>
      {!open && (
        <button type="button" onClick={() => act.current.all()} className="pointer-events-none absolute bottom-16 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-5 py-3 font-semibold text-black opacity-0 shadow-xl outline-none ring-2 ring-black focus-visible:opacity-100">
          {hint}
        </button>
      )}
      <canvas
        aria-hidden="true"
        onPointerDown={(e) => {
          const at = point(e)
          if (!act.current.near(...at)) return
          e.currentTarget.setPointerCapture(e.pointerId)
          act.current.grab(...at)
        }}
        onPointerMove={(e) => {
          const at = point(e)
          act.current.pull(...at)
          e.currentTarget.style.cursor = act.current.near(...at) ? "grab" : ""
        }}
        onPointerUp={() => act.current.drop()}
        onPointerCancel={() => act.current.drop()}
        className={cn("absolute z-10 max-w-none select-none", open && "pointer-events-none")}
        style={{ left: `${(-MX / CW) * 100}%`, top: `${(-MT / CH) * 100}%`, width: `${(W / CW) * 100}%`, height: `${(H / CH) * 100}%` }}
      />
    </div>
  )
}
