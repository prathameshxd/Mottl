"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FoilPackProps {
  /** One code for every card that came in the pack. */
  codes: string[]
  /** How many cards are still in it. */
  left: number
  onLeftChange: (left: number) => void
  /** Printed on the pack, such as "Invites". Keep it short. */
  name: string
  /** What one card is called, and more than one. */
  unit?: [one: string, many: string]
  /** The colour printed over the foil. */
  ink?: [number, number, number]
  className?: string
}

const W = 300
const H = 480
/** The pack, and the card inside it. */
const PACK = { x: 34, y: 170, w: 232, h: 296 }
const CARD = { w: 198, h: 268 }
/** Where it tears, from the top of the pack. */
const TEAR = 36
/** A sealed pack has one corner started, so a finger knows where to pull. */
const NICK = 34
/** How much the loose end curls when nobody holds it. */
const CURL = 1.35
/** How far a card comes out. */
const OUT = 186
const SHARP = 1.5

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const noise = (x: number, y: number) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - ix, y - iy]
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)]
  return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v
}
const ridge = (x: number, y: number) => 1 - Math.abs(noise(x, y) * 2 - 1)

/** Everything a piece of foil needs to be lit: which way each point leans, and what is printed on it. */
interface Sheet {
  w: number
  h: number
  /** The lean from the swelling, which goes as the pack empties, and from the creases, which stay. */
  swell: Float32Array
  crease: Float32Array
  /** Where in the rainbow each point starts, how much of the rainbow it shows, and how much print covers it. */
  hue: Float32Array
  rainbow: Float32Array
  print: Float32Array
  alpha: Uint8ClampedArray
}

const table = (at: (t: number) => number[]) => {
  const out = new Float32Array(1024 * 3)
  for (let i = 0; i < 1024; i++) out.set(at(i / 1024), i * 3)
  return out
}
/** The rainbow in a hologram is soft and milky. */
const rainbow = table((t) => [0, 0.36, 0.68].map((o) => 0.8 + 0.3 * Math.cos(Math.PI * 2 * (t - o))))
const bump = (t: number, at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2))
/** The room the metal reflects: dark, with a few soft lamps. */
const room = table((t) => {
  const v = 0.34 + 0.3 * bump(t, 0.2, 0.1) + 0.62 * bump(t, 0.44, 0.06) + 0.34 * bump(t, 0.58, 0.11) + 0.9 * bump(t, 0.74, 0.035) + 0.4 * bump(t, 0.92, 0.06)
  return [v, v, v]
})

function canvasOf(w: number, h: number) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  return canvas
}
const alphaOf = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const c = canvasOf(w, h).getContext("2d", { willReadFrequently: true })!
  c.scale(SHARP, SHARP)
  draw(c)
  return c.getImageData(0, 0, w, h).data
}
/** A flower with eight round petals. */
const flower = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath()
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2
    const reach = r * (0.72 + 0.28 * Math.abs(Math.cos(a * 4)) ** 0.7)
    c.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach)
  }
  c.closePath()
}

function makePack(name: string, count: string): Sheet {
  const [w, h] = [Math.round(PACK.w * SHARP), Math.round(PACK.h * SHARP)]
  const size = w * h
  const sheet: Sheet = { w, h, swell: new Float32Array(size * 2), crease: new Float32Array(size * 2), hue: new Float32Array(size), rainbow: new Float32Array(size), print: new Float32Array(size), alpha: new Uint8ClampedArray(size) }
  const shape = alphaOf(w, h, (c) => {
    // Pinched at the seals, with a saw edge.
    c.beginPath()
    const teeth = 40
    for (let i = 0; i <= teeth * 2; i++) c.lineTo(3 + ((PACK.w - 6) * i) / (teeth * 2), i % 2 ? 0.5 : 4)
    c.bezierCurveTo(PACK.w - 3, 34, PACK.w, 46, PACK.w, 80)
    c.lineTo(PACK.w, PACK.h - 80)
    c.bezierCurveTo(PACK.w, PACK.h - 46, PACK.w - 3, PACK.h - 34, PACK.w - 3, PACK.h - 4)
    for (let i = teeth * 2; i >= 0; i--) c.lineTo(3 + ((PACK.w - 6) * i) / (teeth * 2), i % 2 ? PACK.h - 0.5 : PACK.h - 4)
    c.bezierCurveTo(3, PACK.h - 34, 0, PACK.h - 46, 0, PACK.h - 80)
    c.lineTo(0, 80)
    c.bezierCurveTo(0, 46, 3, 34, 3, 4)
    c.fill()
  })
  const print = alphaOf(w, h, (c) => {
    c.fillRect(0, 27, PACK.w, PACK.h - 54)
    c.globalCompositeOperation = "destination-out"
    flower(c, PACK.w / 2, 122, 62)
    c.fill()
    c.globalCompositeOperation = "source-over"
    c.beginPath()
    c.arc(PACK.w / 2, 122, 19, 0, 7)
    c.fill()
    c.globalCompositeOperation = "destination-out"
    c.textAlign = "center"
    c.letterSpacing = "-2px"
    let big = 54
    const family = getComputedStyle(document.body).fontFamily
    do c.font = `700 ${big}px ${family}`
    while (c.measureText(name).width > PACK.w - 44 && --big > 18)
    c.fillText(name, PACK.w / 2 - 1, 236)
    c.letterSpacing = "0px"
    c.font = `600 14px ${family}`
    c.fillText(count, PACK.w / 2, 257)
  })
  const high = new Float32Array(size)
  const wrinkle = new Float32Array(size)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const [u, v] = [x / w, y / h]
      const [px, py] = [x / SHARP, y / SHARP]
      const edge = Math.min(py, PACK.h - py)
      const body = clamp((edge - 20) / 60)
      high[i] = Math.sin(Math.PI * clamp(u)) ** 0.55 * Math.sin(Math.PI * clamp((py - 20) / (PACK.h - 40))) ** 0.5 * 46
      // The seal is pressed into ribs, and from there folds run into the pack and die out.
      const seal = clamp((26 - edge) / 4)
      const folds = clamp(1 - (edge - 24) / 92) ** 1.5 * (1 - seal)
      const sides = clamp(1 - Math.min(px, PACK.w - px) / 46) ** 2
      wrinkle[i] =
        seal * 1.1 * Math.sin((px / 5.2) * Math.PI * 2) +
        folds * 8 * ridge(px * 0.062 + noise(px * 0.02, py * 0.03) * 1.6, py * 0.012) ** 3 +
        body * 5.5 * ridge(px * 0.016 + py * 0.011, py * 0.019 - px * 0.007) ** 5 +
        sides * 5 * ridge(py * 0.05, px * 0.03) ** 4 +
        1.5 * noise(px * 0.05, py * 0.05)
      sheet.alpha[i] = shape[i * 4 + 3]
      sheet.print[i] = (print[i * 4 + 3] / 255) * 0.94
      sheet.hue[i] = u * 0.9 + v * 0.7
      sheet.rainbow[i] = 0.72
    }
  lean(high, sheet.swell, w, h, 0.62)
  lean(wrinkle, sheet.crease, w, h, 1.15)
  return sheet
}

/** Turns heights into slopes. */
function lean(high: Float32Array, out: Float32Array, w: number, h: number, much: number) {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      out[i * 2] = (high[y * w + Math.min(w - 1, x + 1)] - high[y * w + Math.max(0, x - 1)]) * much * 0.5
      out[i * 2 + 1] = (high[Math.min(h - 1, y + 1) * w + x] - high[Math.max(0, y - 1) * w + x]) * much * 0.5
    }
}

function makeCard(): Sheet {
  const [w, h] = [Math.round(CARD.w * SHARP), Math.round(CARD.h * SHARP)]
  const size = w * h
  const sheet: Sheet = { w, h, swell: new Float32Array(size * 2), crease: new Float32Array(size * 2), hue: new Float32Array(size), rainbow: new Float32Array(size), print: new Float32Array(size), alpha: new Uint8ClampedArray(size) }
  const shape = alphaOf(w, h, (c) => {
    c.beginPath()
    c.roundRect(0, 0, CARD.w, CARD.h, 15)
    c.fill()
  })
  const art = alphaOf(w, h, (c) => {
    flower(c, CARD.w / 2, 142, 62)
    c.fill()
  })
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const [px, py] = [x / SHARP, y / SHARP]
      const [dx, dy] = [px - CARD.w / 2, py - 142]
      const angle = Math.atan2(dy, dx)
      const far = Math.hypot(dx, dy)
      const inside = art[i * 4 + 3] / 255
      // The flower is cut into facets. Each one catches the light at its own angle.
      const facet = Math.floor((angle / Math.PI + 1) * 8) + Math.floor(far / 15) * 16
      const tilt = hash(facet, 3.7) * Math.PI * 2
      const ray = Math.sin(angle * 24 + far * 0.02)
      sheet.crease[i * 2] = inside ? Math.cos(tilt) * 0.34 : Math.cos(angle) * ray * 0.05
      sheet.crease[i * 2 + 1] = inside ? Math.sin(tilt) * 0.34 : Math.sin(angle) * ray * 0.05
      sheet.hue[i] = inside ? hash(facet, 1.3) * 0.5 + far * 0.008 : angle / Math.PI + far * 0.0045
      sheet.rainbow[i] = inside ? 1 : 0.5
      sheet.alpha[i] = shape[i * 4 + 3]
    }
  return sheet
}

/** Lights a sheet. `lx` and `ly` say where the lamp is, from -1 to 1. */
function light(c: CanvasRenderingContext2D, sheet: Sheet, image: ImageData, lx: number, ly: number, full: number, ink: number[], pearl: boolean) {
  const { w, h, swell, crease, hue, rainbow: amount, print, alpha } = sheet
  const out = image.data
  const [ir, ig, ib] = ink
  for (let y = 0, i = 0; y < h; y++) {
    const v = y / h - 0.5
    for (let x = 0; x < w; x++, i++) {
      const a = alpha[i]
      if (!a) continue
      const nx = swell[i * 2] * full + crease[i * 2]
      const ny = swell[i * 2 + 1] * full + crease[i * 2 + 1]
      const u = x / w - 0.5
      let t = 0.5 - nx * 0.5 - ny * 0.34 + lx * 0.3 + ly * 0.16 + u * 0.16 - v * 0.24
      t = t < 0 ? 0 : t > 0.999 ? 0.999 : t
      const lamp = room[((t * 1024) | 0) * 3]
      const p = (((hue[i] + nx * 0.9 - ny * 0.7 + lx * 0.85 + ly * 0.55 + 8) * 1024) & 1023) * 3
      const k = amount[i]
      const shine = lamp > 0.9 ? (lamp - 0.9) * 130 : 0
      let r, g, b
      if (pearl) {
        const base = 168 + lamp * 62
        r = base * (1 - k) + 250 * k * rainbow[p] * (0.52 + lamp * 0.5) + shine
        g = base * (1 - k) + 250 * k * rainbow[p + 1] * (0.52 + lamp * 0.5) + shine
        b = (base + 5) * (1 - k) + 250 * k * rainbow[p + 2] * (0.52 + lamp * 0.5) + shine
      } else {
        const base = 86 + lamp * 178
        r = base * (1 - k + k * rainbow[p]) + shine
        g = base * (1 - k + k * rainbow[p + 1]) + shine
        b = (base + 6) * (1 - k + k * rainbow[p + 2]) + shine
      }
      const q = print[i]
      if (q) {
        const lit = 0.42 + lamp * 0.62
        r += (ir * lit + shine * 1.5 + r * 0.05 - r) * q
        g += (ig * lit + shine * 1.5 + g * 0.05 - g) * q
        b += (ib * lit + shine * 1.5 + b * 0.05 - b) * q
      }
      const o = i * 4
      out[o] = r
      out[o + 1] = g
      out[o + 2] = b
      out[o + 3] = a
    }
  }
  c.putImageData(image, 0, 0)
}

/** The line it tears along, a little different at every point. */
const jag = (x: number) => TEAR + Math.sin(x * 0.9) * 0.8 + (hash(Math.round(x / 2.5), 9) - 0.5) * 2.6

interface Flake { x: number; y: number; vx: number; vy: number; turn: number; spin: number; flip: number; size: number; hue: number; age: number }

/** What you have left, as a pack of foil cards. Rip it open and pull them out one at a time. */
export function FoilPack({ codes, left, onLeftChange, name, unit = ["invite", "invites"], ink = [28, 44, 214], className }: FoilPackProps) {
  const total = codes.length
  const words = (n: number) => `${n || "No"} ${n === 1 ? unit[0] : unit[1]}`
  const root = React.useRef<HTMLDivElement>(null)
  const act = React.useRef({ take: (_byKey: boolean) => {}, seal: () => {}, grab: (_x: number, _y: number) => {}, pull: (_x: number, _y: number) => {}, drop: (): boolean => false, look: (_x: number, _y: number) => {} })
  const [shown, setShown] = React.useState<{ code: string; n: number } | null>(left < total ? { code: codes[total - left - 1], n: total - left } : null)
  const [copied, setCopied] = React.useState(false)
  const now = React.useRef({ left, onLeftChange })
  React.useEffect(() => {
    now.current = { left, onLeftChange }
  })
  const first = React.useRef({ left, total, name, ink, count: words(total) })

  React.useLayoutEffect(() => {
    const el = root.current!
    const get = <T extends HTMLElement>(part: string) => el.querySelector<T>(`[data-part="${part}"]`)!
    const [front, back, air, cardEl, face, tiltEl, shade] = [get<HTMLCanvasElement>("front"), get<HTMLCanvasElement>("back"), get<HTMLCanvasElement>("air"), get("card"), get<HTMLCanvasElement>("face"), get("tilt"), get("shade")]
    const begun = first.current
    const pack = makePack(begun.name, begun.count)
    const card = makeCard()
    const [foil, pearl] = [canvasOf(pack.w, pack.h), canvasOf(card.w, card.h)]
    const [foilInk, pearlInk] = [foil.getContext("2d")!, pearl.getContext("2d")!]
    const [foilData, pearlData] = [foilInk.createImageData(pack.w, pack.h), pearlInk.createImageData(card.w, card.h)]
    const sharp = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
    const ready = (canvas: HTMLCanvasElement, w: number, h: number) => {
      canvas.width = w * sharp
      canvas.height = h * sharp
      const c = canvas.getContext("2d")!
      c.scale(sharp, sharp)
      return c
    }
    const [frontInk, backInk, airInk, faceInk] = [ready(front, PACK.w, PACK.h), ready(back, PACK.w, PACK.h), ready(air, W, H), ready(face, CARD.w, CARD.h)]

    const open = begun.left < begun.total
    const s = {
      // How far it is torn, in pixels, and how far the mouth gapes.
      tear: open ? PACK.w + 20 : NICK, want: NICK, bend: CURL, mouth: open ? 1 : 0,
      rise: open ? OUT : 0, speed: 0, turn: open ? -3 : 0, turnSpeed: 0, fly: 0, flying: false,
      full: begun.left / begun.total, lx: -0.25, ly: -0.2, tx: -0.25, ty: -0.2, sweep: 0,
      shake: 0, land: 1, busy: false,
    }
    /** The strip after it has come off. */
    let strip: { x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number } | null = null
    /** Torn off by hand, the strip stays in the fingers until they let go. */
    let held: { x: number; y: number; toX: number; toY: number } | null = null
    let finger = { x: 0, y: 0 }
    let flakes: Flake[] = []
    let hand: { mode: "tear" | "card" | "wait"; x: number; y: number; from: number; lift: number } | null = null
    let felt = 0
    let ripping = false
    let wait = 0
    let frame = 0
    let last = 0
    let odd = 0

    const mouthAt = (x: number) => s.mouth * 9 * Math.sin(Math.PI * clamp(x / PACK.w)) ** 1.4
    const paintPack = () => {
      light(foilInk, pack, foilData, s.lx, s.ly, 0.16 + s.full * 0.84, begun.ink, false)
    }
    const paintCard = () => {
      light(pearlInk, card, pearlData, s.lx * 1.5 + s.sweep, s.ly * 1.3, 1, begun.ink, true)
      faceInk.clearRect(0, 0, CARD.w, CARD.h)
      faceInk.drawImage(pearl, 0, 0, CARD.w, CARD.h)
      faceInk.strokeStyle = "rgba(255,255,255,0.85)"
      faceInk.lineWidth = 1.2
      faceInk.beginPath()
      faceInk.roundRect(0.6, 0.6, CARD.w - 1.2, CARD.h - 1.2, 14.4)
      faceInk.stroke()
    }
    const paintFront = () => {
      frontInk.clearRect(0, 0, PACK.w, PACK.h)
      backInk.clearRect(0, 0, PACK.w, PACK.h)
      const torn = Math.min(PACK.w, s.tear)
      // The part still sealed.
      if (torn < PACK.w) {
        frontInk.save()
        frontInk.beginPath()
        frontInk.rect(torn, 0, PACK.w - torn, TEAR + 6)
        frontInk.clip()
        frontInk.drawImage(foil, 0, 0, PACK.w, PACK.h)
        frontInk.restore()
      }
      // The pack under the tear.
      const edge = (c: CanvasRenderingContext2D, dip: number) => {
        for (let x = 0; x <= PACK.w; x += 2) c.lineTo(x, jag(x) + (x < torn ? mouthAt(x) * dip : 0))
      }
      frontInk.save()
      frontInk.beginPath()
      edge(frontInk, 1)
      frontInk.lineTo(PACK.w, PACK.h)
      frontInk.lineTo(0, PACK.h)
      frontInk.clip()
      frontInk.drawImage(foil, 0, 0, PACK.w, PACK.h)
      if (s.mouth > 0) {
        const lip = frontInk.createLinearGradient(0, TEAR, 0, TEAR + 30)
        lip.addColorStop(0, `rgba(255,255,255,${0.4 * s.mouth})`)
        lip.addColorStop(0.3, "rgba(255,255,255,0)")
        frontInk.fillStyle = lip
        frontInk.fillRect(0, TEAR - 4, PACK.w, 40)
      }
      frontInk.restore()
      if (torn > 0) {
        frontInk.save()
        frontInk.beginPath()
        frontInk.rect(0, 0, torn, PACK.h)
        frontInk.clip()
        frontInk.beginPath()
        edge(frontInk, 1)
        frontInk.strokeStyle = "rgba(255,255,255,0.95)"
        frontInk.lineWidth = 1.5
        frontInk.stroke()
        frontInk.restore()
        // The back of the pack, seen from inside.
        backInk.save()
        backInk.beginPath()
        edge(backInk, -0.35)
        backInk.lineTo(PACK.w - 2, TEAR + 40)
        backInk.lineTo(2, TEAR + 40)
        backInk.clip()
        const deep = backInk.createLinearGradient(0, TEAR - 4, 0, TEAR + 26)
        deep.addColorStop(0, "#b9bcc6")
        deep.addColorStop(0.35, "#62656f")
        deep.addColorStop(1, "#14151a")
        backInk.fillStyle = deep
        backInk.fillRect(0, TEAR - 8, torn, 60)
        backInk.restore()
      }
    }
    /** The strip, bending up from the place where it is tearing. */
    const paintAir = () => {
      airInk.clearRect(0, 0, W, H)
      const slice = (x: number, wide: number, dark: number) => {
        airInk.save()
        airInk.beginPath()
        airInk.moveTo(0, -TEAR)
        airInk.lineTo(wide + 0.7, -TEAR)
        airInk.lineTo(wide + 0.7, jag(x + wide) - TEAR)
        airInk.lineTo(0, jag(x) - TEAR)
        airInk.clip()
        airInk.drawImage(foil, x * SHARP, 0, (wide + 0.7) * SHARP, (TEAR + 4) * SHARP, 0, -TEAR, wide + 0.7, TEAR + 4)
        if (dark) {
          airInk.fillStyle = dark > 0 ? `rgba(255,255,255,${dark})` : `rgba(10,12,30,${-dark})`
          airInk.fillRect(-1, -TEAR - 1, wide + 3, TEAR + 8)
        }
        airInk.restore()
      }
      const step = 3
      const ribbon = (upto: number, bend: number) => {
        // Walk left from the tear, turning a little at each step.
        let [x, y, a] = [upto, TEAR, 0]
        for (let from = upto; from > 0; from -= step) {
          const wide = Math.min(step, from)
          a += (wide / 58) * bend * clamp(1 - a / 2.3)
          x -= Math.cos(a) * wide
          y -= Math.sin(a) * wide
          airInk.save()
          airInk.translate(PACK.x + x, PACK.y + y)
          airInk.rotate(a)
          slice(from - wide, wide, Math.sin(a * 2.2) * 0.42)
          airInk.restore()
        }
      }
      if (s.tear > 0 && s.tear < PACK.w) ribbon(s.tear, s.bend)
      if (strip) {
        airInk.save()
        airInk.globalAlpha = clamp(1.5 - strip.age * 1.3)
        airInk.translate(strip.x, strip.y)
        airInk.rotate(strip.turn)
        airInk.translate(-PACK.x - PACK.w / 2, -PACK.y - TEAR / 2)
        ribbon(PACK.w, 1)
        airInk.restore()
      }
      for (const f of flakes) {
        const p = (((f.hue + f.turn * 0.1 + 9) * 1024) & 1023) * 3
        airInk.save()
        airInk.translate(f.x, f.y)
        airInk.rotate(f.turn)
        airInk.scale(1, Math.cos(f.flip))
        airInk.globalAlpha = clamp(1.6 - f.age * 1.5)
        airInk.fillStyle = `rgb(${rainbow[p] * 240},${rainbow[p + 1] * 240},${rainbow[p + 2] * 240})`
        airInk.fillRect(-f.size / 2, -f.size / 2, f.size, f.size * 0.7)
        airInk.restore()
      }
    }
    const place = () => {
      const up = s.fly * s.fly * 520
      cardEl.style.transform = `translate3d(0,${(-s.rise - up).toFixed(2)}px,0) rotate(${(s.turn - s.fly * 16).toFixed(2)}deg) scale(${(1 + s.fly * 0.1).toFixed(3)})`
      cardEl.style.opacity = String(clamp(1.7 - s.fly * 1.9))
      cardEl.style.visibility = s.rise > 2 || s.fly ? "visible" : "hidden"
      const drop = (1 - s.land) ** 2
      tiltEl.style.transform = `translateY(${(-drop * 260).toFixed(1)}px) rotateX(${(-s.ly * 9).toFixed(2)}deg) rotateY(${(s.lx * 13).toFixed(2)}deg) rotate(${(Math.sin(s.shake * 34) * s.shake * 1.7 + drop * 9).toFixed(2)}deg)`
      tiltEl.style.opacity = String(clamp(s.land * 3))
      shade.style.opacity = String((0.35 + s.full * 0.4) * s.land)
      shade.style.scale = `${0.84 + s.full * 0.12} 1`
    }
    const burst = (x: number, y: number, many: number) => {
      for (let i = 0; i < many; i++) flakes.push({ x, y: y + rand(-5, 5), vx: rand(-60, 130), vy: rand(-260, -60), turn: rand(0, 6), spin: rand(-9, 9), flip: rand(0, 6), size: rand(2, 5.5), hue: Math.random(), age: 0 })
    }
    const off = () => {
      // The strip is free.
      strip = { x: PACK.x + PACK.w / 2, y: PACK.y + TEAR / 2, vx: -90, vy: -400, turn: 0, spin: 3.4, age: 0 }
      if (hand?.mode === "tear") held = { ...finger, toX: strip.x, toY: strip.y }
      s.tear = PACK.w + 20
      ripping = false
      hand = null
      s.shake = 1
      navigator.vibrate?.(22)
      burst(PACK.x + PACK.w - 8, PACK.y + TEAR, 14)
    }
    /** The next card leaves the pack. */
    const out = () => {
      const { left: n, onLeftChange: tell } = now.current
      if (n < 1) return
      setCopied(false)
      setShown({ code: codes[codes.length - n], n: codes.length - n + 1 })
      s.fly = 0
      s.flying = false
      s.busy = true
      s.sweep = -1.1
      tell(n - 1)
    }

    const loop = (time: number) => {
      const dt = clamp((time - last) / 1000, 0.001, 0.032)
      last = time
      if (ripping) {
        const before = s.tear
        s.tear += dt * (260 + Math.sin(s.tear * 0.09) * 150 + s.tear * 1.9)
        if (Math.random() < 0.6) burst(PACK.x + Math.min(s.tear, PACK.w), PACK.y + TEAR, 1)
        s.shake = Math.max(s.shake, 0.34)
        if (before < PACK.w && s.tear >= PACK.w) off()
      }
      else if (s.tear < PACK.w) {
        // The tear goes where the finger has been and no further. Foil gives way in little jerks.
        const gap = s.want - s.tear
        if (gap > 0.1) {
          const step = Math.min(gap, gap * Math.min(1, dt * 30 * (0.35 + 1.3 * noise(s.tear * 0.16, 3))) + dt * 10)
          s.tear += step
          felt += step
          if (Math.random() < step * 0.07) burst(PACK.x + s.tear, PACK.y + TEAR, 1)
          s.shake = Math.max(s.shake, Math.min(0.24, step * 0.03))
          if (felt > 15) {
            felt = 0
            navigator.vibrate?.(5)
          }
          if (s.tear > PACK.w - 5) {
            off()
            wait = 0.12
          }
        }
        s.bend += ((hand?.mode === "tear" ? 1.15 + hand.lift : CURL) - s.bend) * Math.min(1, dt * 12)
      }
      if (s.land < 1) s.land = Math.min(1, s.land + dt * 2.1)
      if (wait > 0 && s.tear > PACK.w && s.land === 1 && (wait -= dt) <= 0) out()
      const gape = s.tear > PACK.w ? 1 : 0
      s.mouth += (gape * (0.45 + 0.55 * clamp(Math.abs(s.speed) / 300 + (hand?.mode === "card" ? 1 : 0)) + (s.rise > 4 ? 0.2 : 0)) - s.mouth) * Math.min(1, dt * 11)
      const mode = hand?.mode
      if (mode !== "card") {
        const aim = s.busy ? OUT : 0
        s.speed += ((aim - s.rise) * 92 - s.speed * 11.5) * dt
        s.rise = Math.max(0, s.rise + s.speed * dt)
      }
      s.turnSpeed += (((s.rise > 40 ? -3 : 0) - s.turn) * 120 - s.turnSpeed * 9 - s.speed * 0.25) * dt
      s.turn += s.turnSpeed * dt
      if (s.flying) {
        s.fly = Math.min(1, s.fly + dt * 2.3)
        if (s.fly === 1) {
          s.flying = s.busy = false
          s.fly = s.rise = s.speed = s.turn = 0
          if (now.current.left > 0) wait = 0.02
          else setShown(null)
        }
      }
      const full = now.current.left / codes.length
      s.full += (full - s.full) * Math.min(1, dt * 5)
      s.shake = Math.max(0, s.shake - dt * 2.2)
      s.sweep += (0 - s.sweep) * Math.min(1, dt * 2.4)
      s.lx += (s.tx - s.lx) * Math.min(1, dt * 8)
      s.ly += (s.ty - s.ly) * Math.min(1, dt * 8)
      if (strip && held) {
        // It swings a little as it is carried.
        const [dx, dy] = [held.toX - strip.x, held.toY - 12 - strip.y]
        strip.x += dx * Math.min(1, dt * 18)
        strip.y += dy * Math.min(1, dt * 18)
        strip.turn += (clamp(dx * 0.02, -0.5, 0.5) + 0.14 - strip.turn) * Math.min(1, dt * 9)
      } else if (strip) {
        strip.vy += 1150 * dt
        strip.x += strip.vx * dt
        strip.y += strip.vy * dt
        strip.turn += strip.spin * dt
        strip.age += dt
        if (strip.age > 1.2) strip = null
      }
      for (const f of flakes) {
        f.vy += 520 * dt
        f.vx *= 1 - dt * 1.6
        f.vy *= 1 - dt * 1.6
        f.x += f.vx * dt
        f.y += f.vy * dt
        f.turn += f.spin * dt
        f.flip += f.spin * 1.4 * dt
        f.age += dt
      }
      flakes = flakes.filter((f) => f.age < 1.1)
      // The two sheets take turns, so neither holds up a frame.
      if (odd++ % 2) paintPack()
      else if (s.rise > 2 || s.fly) paintCard()
      paintFront()
      paintAir()
      place()
      const still = !ripping && !hand && (s.tear > PACK.w || (s.want - s.tear < 0.2 && Math.abs(s.bend - CURL) < 0.01)) && !strip && !flakes.length && !s.flying && wait <= 0 && s.land === 1 && s.shake === 0 && Math.abs(s.speed) + Math.abs(s.turnSpeed) < 0.4 && Math.abs(s.full - full) < 0.004 && Math.abs(s.tx - s.lx) + Math.abs(s.ty - s.ly) + Math.abs(s.sweep) < 0.008
      frame = still ? 0 : requestAnimationFrame(loop)
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const all = () => {
      paintPack()
      paintCard()
      paintFront()
      paintAir()
      place()
    }
    act.current = {
      take: (byKey) => {
        if (ripping || s.flying || wait > 0 || (!now.current.left && !s.busy)) return
        if (s.tear < PACK.w && !byKey) {
          // The pack is torn by hand. A press only starts the corner a little more, to show where.
          s.want = Math.max(s.want, Math.min(NICK * 2, s.want + 12))
          s.bend = 2.6
          s.shake = 0.5
          if (calm()) {
            s.tear = s.want
            s.shake = 0
            s.bend = CURL
            all()
          } else wake()
          return
        }
        if (calm()) {
          s.tear = PACK.w + 20
          s.mouth = 0.65
          if (now.current.left < 1) return
          out()
          s.rise = OUT
          s.turn = -3
          s.sweep = 0
          s.full = (now.current.left - 1) / codes.length
          all()
          return
        }
        if (s.tear < PACK.w) {
          ripping = true
          wait = 0.16
        } else if (s.busy) {
          if (now.current.left > 0) s.flying = true
        } else out()
        wake()
      },
      seal: () => {
        Object.assign(s, { tear: NICK, want: NICK, bend: CURL, mouth: 0, rise: 0, speed: 0, turn: 0, turnSpeed: 0, fly: 0, flying: false, full: 1, busy: false, sweep: 0, land: calm() ? 1 : 0 })
        strip = held = null
        wait = 0
        ripping = false
        setShown(null)
        if (calm()) all()
        else wake()
      },
      grab: (x, y) => {
        const sealed = s.tear < PACK.w
        if (ripping || s.flying || (calm() && !sealed)) return
        hand = { mode: sealed ? "tear" : "wait", x, y, from: sealed ? s.want : s.rise, lift: 0 }
      },
      pull: (x, y) => {
        finger = { x, y }
        if (held) {
          held.toX = PACK.x + PACK.w / 2 + clamp(x - held.x, -150, 16)
          held.toY = PACK.y + TEAR / 2 + clamp(y - held.y, -70, 220)
          wake()
          return
        }
        if (!hand) return
        if (hand.mode === "tear") {
          // From wherever it is taken hold of, pulling to the edge of the pack is a whole tear.
          const by = x - hand.x
          const room = by > 0 ? PACK.x + PACK.w - hand.x : hand.x - PACK.x
          const reach = clamp((PACK.w - hand.from) / Math.max(60, room - 8), 1, 2.6)
          s.want = clamp(hand.from + (Math.abs(by) + Math.max(0, hand.y - y) * 0.35) * reach, s.want, PACK.w)
          hand.lift = clamp((hand.y - y) / 80, -0.35, 0.8)
          if (calm()) {
            s.tear = s.want
            if (s.tear > PACK.w - 5) {
              hand = null
              act.current.take(true)
            } else all()
            return
          }
        } else if (hand.mode === "wait" && s.tear > PACK.w && hand.y - y > 7 && (s.busy || now.current.left > 0)) {
          if (!s.busy) out()
          hand = { mode: "card", x, y, from: s.rise, lift: 0 }
        } else if (hand.mode === "card") {
          const to = Math.max(0, hand.from + hand.y - y)
          s.speed = clamp((to - s.rise) * 30, -900, 900)
          s.rise = to
        }
        wake()
      },
      drop: () => {
        if (held && strip) Object.assign(strip, { vx: -40, vy: -130, spin: 1.6 })
        held = null
        const was = hand
        hand = null
        if (!calm()) wake()
        if (!was) return true
        if (was.mode === "tear") {
          // It stays as far open as it was pulled. Take hold again to go on.
          return s.want > was.from + 4
        }
        if (was.mode === "card") {
          if (s.rise > OUT + 46 && now.current.left > 0) s.flying = true
          return true
        }
        return false
      },
      look: (x, y) => {
        if (calm()) return
        s.tx = clamp(x * 2 - 1, -1, 1)
        s.ty = clamp(y * 2 - 1, -1, 1)
        wake()
      },
    }
    all()
    return () => cancelAnimationFrame(frame)
    // The pack is printed once. New codes come as a new pack.
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const before = React.useRef(left)
  React.useEffect(() => {
    if (left === total && before.current !== total) act.current.seal()
    before.current = left
  }, [left, total])

  const at = (e: React.PointerEvent): [number, number] => {
    const box = root.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H]
  }
  const moved = React.useRef(false)
  return (
    <div className={cn("flex w-full flex-col items-center", className)}>
      <div
        ref={root}
        data-slot="foil-pack"
        onPointerMove={(e) => {
          const [x, y] = at(e)
          act.current.look(x / W, y / H)
          act.current.pull(x, y)
        }}
        onPointerLeave={() => act.current.look(0.38, 0.4)}
        className="relative isolate shrink-0 select-none [perspective:900px]"
        style={{ width: W, height: H }}
      >
        <span data-part="shade" aria-hidden="true" className="absolute bottom-1 left-10 right-10 h-6 rounded-[50%] bg-black/60 blur-xl" />
        <div data-part="tilt" className="absolute inset-0 will-change-transform">
          <canvas data-part="back" aria-hidden="true" className="absolute" style={{ left: PACK.x, top: PACK.y, width: PACK.w, height: PACK.h }} />
          <div data-part="card" className="invisible absolute will-change-transform" style={{ left: (W - CARD.w) / 2, top: PACK.y + 20, width: CARD.w, height: CARD.h, transformOrigin: "50% 90%" }}>
            <canvas data-part="face" aria-hidden="true" className="absolute inset-0 size-full rounded-[15px] shadow-[0_10px_24px_-8px_rgb(10_12_40/0.5)]" />
            {shown ? (
              <button
                type="button"
                aria-label={`Copy code ${shown.code}`}
                onClick={() => {
                  void navigator.clipboard?.writeText(shown.code).catch(() => {})
                  setCopied(true)
                }}
                className="absolute inset-x-0 top-0 flex h-[170px] flex-col items-start rounded-t-[15px] p-4 text-left text-[#16171d] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1c2cd6]"
              >
                <span className="flex w-full items-baseline justify-between text-[15px] font-semibold capitalize">{unit[0]}<span className="tabular-nums">{shown.n}/{total}</span></span>
                <span className="mt-1 text-[21px] font-semibold tracking-[-0.02em]">{copied ? "Copied" : shown.code}</span>
              </button>
            ) : null}
          </div>
          <canvas data-part="front" aria-hidden="true" className="pointer-events-none absolute" style={{ left: PACK.x, top: PACK.y, width: PACK.w, height: PACK.h }} />
          <button
            type="button"
            aria-label={left === total ? `Rip open the pack, ${words(left)} inside` : left ? `Take the next ${unit[0]}, ${words(left)} left` : `${words(0)} left`}
            aria-disabled={!left || undefined}
            onPointerDown={(e) => {
              moved.current = false
              if (e.button) return
              e.currentTarget.setPointerCapture(e.pointerId)
              act.current.grab(...at(e))
            }}
            onPointerUp={() => (moved.current = act.current.drop())}
            onPointerCancel={() => act.current.drop()}
            onClick={(e) => {
              if (!moved.current) act.current.take(e.detail === 0)
              moved.current = false
            }}
            className="absolute rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            style={{ left: PACK.x, top: PACK.y, width: PACK.w, height: PACK.h, touchAction: left === total ? "pan-y" : "none" }}
          >
            {/* The strip to pull. A finger on it tears, and doesn't scroll the page. */}
            {left === total ? <span aria-hidden="true" className="absolute -inset-x-6 -top-8 h-[7.5rem] cursor-grab touch-none active:cursor-grabbing" /> : null}
          </button>
        </div>
        <canvas data-part="air" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full [mask-image:linear-gradient(90deg,transparent,#000_1rem,#000_calc(100%_-_1rem),transparent)]" />
      </div>
      <p role="status" className="mt-3 text-[17px] font-medium tabular-nums">{words(left)} left</p>
    </div>
  )
}
