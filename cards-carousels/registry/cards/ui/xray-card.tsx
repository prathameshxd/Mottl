"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type XrayKind = "headphones" | "camera" | "flask" | "cable"

export interface XrayItem {
  kind: XrayKind
  label: string
}

export interface XrayCardProps {
  title: string
  /** One short line, such as when it arrives. */
  note?: string
  /** What is in the box. Each kind has its own place in it. */
  items: XrayItem[]
  className?: string
}

const W = 400
const H = 300
/** The front of the box, and the lid you see a sliver of. */
const BOX = { x: 14, y: 52, w: 372, h: 226 }
const LID = 22
/** The scanner. */
const SCAN = 146

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
type Ink = CanvasRenderingContext2D
type Draw = (c: Ink) => void

const surface = (w: number, h: number, sharp: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = w * sharp
  canvas.height = h * sharp
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.scale(sharp, sharp)
  return c
}
/** The same wobble every time, so the box looks the same every time. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/** A hollow thing. X-rays pass through more of it at the rim, so the rim is brighter. */
function shell(c: Ink, path: Draw, wall = 1, body = 0.07) {
  c.save()
  c.beginPath()
  path(c)
  c.fillStyle = `rgba(255,255,255,${body})`
  c.fill()
  c.clip()
  for (const [wide, a] of [[26, 0.035], [15, 0.05], [8, 0.075], [3.4, 0.16], [1.4, 0.3]]) {
    c.lineWidth = wide * wall
    c.strokeStyle = `rgba(255,255,255,${a})`
    c.stroke()
  }
  c.restore()
}
/** Metal. It stops nearly everything. */
function solid(c: Ink, path: Draw, a = 0.5) {
  c.beginPath()
  path(c)
  c.fillStyle = `rgba(255,255,255,${a})`
  c.fill()
}
function wire(c: Ink, path: Draw, wide: number, a: number) {
  c.beginPath()
  path(c)
  c.lineWidth = wide
  c.strokeStyle = `rgba(255,255,255,${a})`
  c.stroke()
}
const round = (x: number, y: number, w: number, h: number, r: number | number[]): Draw => (c) => c.roundRect(x, y, w, h, r)
const disc = (x: number, y: number, rx: number, ry = rx, turn = 0): Draw => (c) => c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
const screw = (c: Ink, x: number, y: number, r = 1.9) => {
  solid(c, disc(x, y, r), 0.62)
  solid(c, disc(x, y, r * 0.45), 0.3)
}
const board = (c: Ink, x: number, y: number, w: number, h: number, seed: number) => {
  const next = dice(seed)
  solid(c, round(x, y, w, h, 2), 0.07)
  for (let i = 0; i < (w * h) / 46; i++) solid(c, round(x + next() * (w - 7), y + next() * (h - 5), 1.5 + next() * 5, 1.2 + next() * 3, 0.5), 0.14 + next() * 0.34)
  for (let i = 0; i < w / 7; i++) wire(c, (k) => { const at = x + next() * w; k.moveTo(at, y); k.lineTo(at, y + h * next()) }, 0.5, 0.2)
}

/** Where each thing lies, by the middle of it, and how it looks from inside. */
const things: Record<XrayKind, { x: number; draw: Draw }> = {
  headphones: {
    x: 88,
    draw: (c) => {
      c.save()
      c.translate(88, 112)
      c.rotate(-0.13)
      // The band, with a strip of spring steel in it.
      shell(c, (k) => { k.arc(0, 0, 66, Math.PI * 1.02, Math.PI * 1.98); k.arc(0, 0, 52, Math.PI * 1.98, Math.PI * 1.02, true); k.closePath() }, 0.6, 0.09)
      wire(c, (k) => k.arc(0, 0, 59, Math.PI * 1.03, Math.PI * 1.97), 2.6, 0.5)
      for (const side of [-1, 1]) {
        c.save()
        c.translate(side * 58, 26)
        c.scale(side, 1)
        wire(c, (k) => { k.moveTo(1, -30); k.lineTo(0, -8) }, 4, 0.34)
        for (let i = 0; i < 6; i++) wire(c, (k) => { k.moveTo(-3, -28 + i * 3.4); k.lineTo(4, -28 + i * 3.4) }, 0.7, 0.4)
        shell(c, disc(0, 18, 23, 35), 0.9, 0.1)
        shell(c, disc(-5, 18, 15, 27), 0.6, 0.06)
        // The driver: a magnet, its coil and the cone around it.
        for (const [r, a] of [[13, 0.24], [11, 0.16], [9, 0.3]]) wire(c, disc(-2, 18, r * 0.8, r), 0.8, a)
        solid(c, disc(-2, 18, 6.2, 7.8), 0.5)
        solid(c, disc(-2, 18, 2.4, 3), 0.3)
        screw(c, 7, -6)
        screw(c, 8, 42)
        screw(c, -13, 42, 1.5)
        if (side > 0) solid(c, round(4, 28, 9, 16, 2), 0.3)
        else board(c, 2, 24, 13, 18, 77)
        c.restore()
      }
      c.restore()
    },
  },
  camera: {
    x: 212,
    draw: (c) => {
      c.save()
      c.translate(212, 104)
      c.rotate(0.06)
      shell(c, (k) => { k.roundRect(-64, -36, 128, 80, 11); k.roundRect(-20, -50, 40, 18, [7, 7, 0, 0]) }, 0.8, 0.1)
      board(c, -58, -28, 26, 62, 41)
      board(c, 34, -30, 24, 22, 53)
      // The battery.
      shell(c, round(37, -3, 20, 42, 3), 0.7, 0.24)
      solid(c, round(41, -6, 4, 4, 1), 0.6)
      solid(c, round(49, -6, 4, 4, 1), 0.6)
      // The prism, and the shoe on top.
      shell(c, (k) => { k.moveTo(-13, -34); k.lineTo(0, -47); k.lineTo(13, -34); k.closePath() }, 0.4, 0.2)
      solid(c, round(-11, -53, 22, 3, 1), 0.5)
      // The lens: barrels, glass and the blades in the middle of it.
      for (const [r, wide, a] of [[35, 2.2, 0.34], [31, 0.8, 0.3], [27, 1.6, 0.34], [20, 0.9, 0.3], [15, 1.2, 0.36]]) wire(c, disc(-4, 5, r), wide, a)
      for (let i = 0; i < 60; i++) wire(c, (k) => { const a = (i / 60) * Math.PI * 2; k.moveTo(-4 + Math.cos(a) * 32, 5 + Math.sin(a) * 32); k.lineTo(-4 + Math.cos(a) * 34.4, 5 + Math.sin(a) * 34.4) }, 0.7, 0.4)
      solid(c, disc(-4, 5, 26), 0.1)
      solid(c, disc(-4, 5, 19), 0.12)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        wire(c, (k) => { k.moveTo(-4 + Math.cos(a) * 19, 5 + Math.sin(a) * 19); k.lineTo(-4 + Math.cos(a + 1.25) * 8, 5 + Math.sin(a + 1.25) * 8) }, 1, 0.44)
      }
      solid(c, disc(-4, 5, 7.4), 0.16)
      // The dial and the spring under the shutter.
      for (let i = 0; i < 7; i++) wire(c, disc(-47, -37 + i * 1.9, 6.5, 1.5), 0.8, 0.46)
      solid(c, round(-54, -44, 14, 5, 2), 0.36)
      solid(c, round(40, -42, 17, 6, 2), 0.3)
      for (const [x, y] of [[-58, 38], [58, 38], [-27, -30], [27, -30], [-27, 38], [27, 39]]) screw(c, x, y)
      c.restore()
    },
  },
  flask: {
    x: 322,
    draw: (c) => {
      c.save()
      c.translate(322, 116)
      c.rotate(0.05)
      const body = (inset: number): Draw => (k) => {
        const [half, top, low] = [27 - inset, -52 + inset, 92 - inset]
        k.moveTo(-15 + inset * 0.4, top - 18 + inset)
        k.lineTo(15 - inset * 0.4, top - 18 + inset)
        k.bezierCurveTo(15 - inset * 0.4, top, half, top + 2, half, top + 24)
        k.lineTo(half, low - 9)
        k.quadraticCurveTo(half, low, half - 9, low)
        k.lineTo(-half + 9, low)
        k.quadraticCurveTo(-half, low, -half, low - 9)
        k.lineTo(-half, top + 24)
        k.bezierCurveTo(-half, top + 2, -15 + inset * 0.4, top, -15 + inset * 0.4, top - 18 + inset)
        k.closePath()
      }
      // Two steel walls with nothing between them.
      shell(c, body(0), 0.8, 0.13)
      shell(c, body(5), 0.8, 0.07)
      // What is left of the tea. The lighter side is air.
      c.save()
      c.beginPath()
      body(6)(c)
      c.clip()
      c.fillStyle = "rgba(255,255,255,0.13)"
      c.beginPath()
      c.moveTo(-40, 14)
      c.lineTo(40, 10)
      c.lineTo(40, 110)
      c.lineTo(-40, 110)
      c.fill()
      c.restore()
      shell(c, round(-18, -88, 36, 26, 6), 0.7, 0.16)
      for (let i = 0; i < 6; i++) wire(c, (k) => { k.moveTo(-15.5, -76 + i * 3.1); k.lineTo(15.5, -77.5 + i * 3.1) }, 1, 0.42)
      solid(c, round(-15, -64, 30, 2.4, 1), 0.34)
      c.restore()
    },
  },
  cable: {
    x: 176,
    draw: (c) => {
      c.save()
      c.translate(176, 191)
      for (let i = 0; i < 7; i++) {
        const path: Draw = (k) => k.ellipse(Math.sin(i * 2.2) * 2.5, Math.cos(i * 1.7) * 1.6, 54 - i * 2.9, 21 - i * 1.5, Math.sin(i * 1.9) * 0.05, 0, Math.PI * 2)
        wire(c, path, 3.2, 0.1)
        wire(c, path, 1, 0.42)
      }
      for (const side of [-1, 1]) {
        c.save()
        c.translate(side * 20, side * 1)
        c.rotate(side * 0.2)
        wire(c, (k) => { k.moveTo(side * -2, 0); k.bezierCurveTo(side * 12, -12, side * 28, 10, side * 34, 2) }, 3.2, 0.12)
        wire(c, (k) => { k.moveTo(side * -2, 0); k.bezierCurveTo(side * 12, -12, side * 28, 10, side * 34, 2) }, 1, 0.45)
        shell(c, round(-15, -5, 17, 10, 2.5), 0.4, 0.26)
        solid(c, round(side > 0 ? -23 : -23, -3, 9, 6, 2), 0.5)
        c.restore()
      }
      c.restore()
    },
  },
}

/** Cold blue light, from nothing to nearly white. */
const film = (() => {
  const stops: [number, number[]][] = [[0, [3, 12, 26]], [0.16, [5, 38, 74]], [0.36, [14, 98, 166]], [0.6, [72, 190, 246]], [0.82, [186, 238, 255]], [1, [250, 255, 255]]]
  const out = new Uint8ClampedArray(256 * 3)
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    const k = Math.max(1, stops.findIndex(([at]) => at >= t))
    const [[a, from], [b, to]] = [stops[k - 1], stops[k]]
    for (let j = 0; j < 3; j++) out[i * 3 + j] = from[j] + (to[j] - from[j]) * ((t - a) / (b - a))
  }
  return out
})()
function develop(c: Ink, grain: number) {
  const { width, height } = c.canvas
  const image = c.getImageData(0, 0, width, height)
  const d = image.data
  const next = dice(91)
  for (let i = 0; i < d.length; i += 4) {
    const v = clamp((d[i] * d[i + 3]) / 255 + (next() - 0.5) * grain, 0, 255) | 0
    d[i] = film[v * 3]
    d[i + 1] = film[v * 3 + 1]
    d[i + 2] = film[v * 3 + 2]
    d[i + 3] = 255
  }
  c.putImageData(image, 0, 0)
}

/** The box itself, in card board. */
function cardboard(c: Ink) {
  const { x, y, w, h } = BOX
  const next = dice(17)
  const shape = () => {
    c.beginPath()
    c.moveTo(x + 2, y)
    c.lineTo(x + 20, y - LID)
    c.lineTo(x + w - 20, y - LID)
    c.lineTo(x + w - 2, y)
    c.lineTo(x + w, y + h - 3)
    c.quadraticCurveTo(x + w, y + h, x + w - 3, y + h)
    c.lineTo(x + 3, y + h)
    c.quadraticCurveTo(x, y + h, x, y + h - 3)
    c.closePath()
  }
  c.save()
  shape()
  c.clip()
  const side = c.createLinearGradient(0, y, 0, y + h)
  side.addColorStop(0, "#d6ab74")
  side.addColorStop(0.45, "#c89a62")
  side.addColorStop(1, "#b18250")
  c.fillStyle = side
  c.fillRect(0, y, W, h)
  const top = c.createLinearGradient(0, y - LID, 0, y)
  top.addColorStop(0, "#d9b37f")
  top.addColorStop(1, "#ebc897")
  c.fillStyle = top
  c.fillRect(0, y - LID, W, LID)
  // The flutes under the paper, and its fibres.
  for (let i = x; i < x + w; i += 4.2) {
    c.fillStyle = "rgba(92,56,20,0.05)"
    c.fillRect(i, y, 1.6, h)
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = next() < 0.5 ? `rgba(96,58,22,${next() * 0.16})` : `rgba(255,232,196,${next() * 0.2})`
    c.fillRect(x + next() * w, y - LID + next() * (h + LID), 0.5 + next() * 3.4, 0.45)
  }
  c.fillStyle = "rgba(70,40,10,0.28)"
  c.fillRect(x, y - 0.6, w, 1.1)
  c.fillStyle = "rgba(255,236,204,0.55)"
  c.fillRect(x, y + 0.6, w, 1)
  // Parcel tape, over the lid and down the front.
  const tape = c.createLinearGradient(x + w / 2 - 24, 0, x + w / 2 + 24, 0)
  tape.addColorStop(0, "rgba(246,226,186,0.72)")
  tape.addColorStop(0.3, "rgba(255,244,216,0.5)")
  tape.addColorStop(0.55, "rgba(240,214,168,0.6)")
  tape.addColorStop(1, "rgba(226,194,142,0.72)")
  c.fillStyle = tape
  c.beginPath()
  c.moveTo(x + w / 2 - 22, y - LID)
  c.lineTo(x + w / 2 + 22, y - LID)
  c.lineTo(x + w / 2 + 24, y)
  c.lineTo(x + w / 2 + 24, y + 58)
  for (let i = 0; i <= 12; i++) c.lineTo(x + w / 2 + 24 - i * 4, y + 58 + (i % 2 ? 3 : 0))
  c.lineTo(x + w / 2 - 24, y)
  c.fill()
  // The address label.
  c.save()
  c.translate(x + 222, y + 92)
  c.rotate(-0.025)
  c.shadowColor = "rgba(60,32,6,0.4)"
  c.shadowBlur = 3
  c.shadowOffsetY = 1
  c.fillStyle = "#fbfaf6"
  c.beginPath()
  c.roundRect(0, 0, 124, 96, 3)
  c.fill()
  c.shadowColor = "transparent"
  c.fillStyle = "#1d1c1a"
  for (const [lx, ly, lw, lh] of [[10, 11, 54, 5], [10, 21, 82, 3.4], [10, 28, 70, 3.4], [10, 35, 40, 3.4], [92, 10, 22, 14]]) c.fillRect(lx, ly, lw, lh)
  for (let bx = 10; bx < 112; ) {
    const wide = 0.8 + next() * 2.6
    c.fillRect(bx, 50, wide, 34)
    bx += wide + 0.9 + next() * 2.2
  }
  c.restore()
  // This way up.
  c.strokeStyle = c.fillStyle = "rgba(84,46,14,0.72)"
  c.lineWidth = 3.4
  c.lineJoin = "round"
  for (const ax of [x + 36, x + 62]) {
    c.beginPath()
    c.moveTo(ax, y + 168)
    c.lineTo(ax - 10, y + 180)
    c.lineTo(ax - 4, y + 180)
    c.lineTo(ax - 4, y + 196)
    c.lineTo(ax + 4, y + 196)
    c.lineTo(ax + 4, y + 180)
    c.lineTo(ax + 10, y + 180)
    c.closePath()
    c.fill()
  }
  c.fillRect(x + 24, y + 201, 50, 3)
  // Light from above, and worn corners.
  const shade = c.createRadialGradient(x + w * 0.4, y + 30, 40, x + w * 0.5, y + h * 0.5, w * 0.68)
  shade.addColorStop(0, "rgba(255,240,214,0.2)")
  shade.addColorStop(0.6, "rgba(120,76,30,0)")
  shade.addColorStop(1, "rgba(74,42,10,0.34)")
  c.fillStyle = shade
  c.fillRect(0, y, W, h)
  c.restore()
}

/** An order you can look into. Slide the scanner over the parcel and see what is inside. */
export function XrayCard({ title, note, items, className }: XrayCardProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const act = React.useRef({ aim: (_: number) => {} })
  const [seen, setSeen] = React.useState<XrayKind[]>([])
  const [under, setUnder] = React.useState<XrayKind | null>(null)
  const kinds = items.map((i) => i.kind).join()

  React.useEffect(() => {
    const el = root.current!
    const canvas = el.querySelector("canvas")!
    const scan = el.querySelector<HTMLElement>("[data-scan]")!
    const fit = el.querySelector<HTMLElement>("[data-fit]")!
    const size = new ResizeObserver(() => (fit.style.scale = String(el.clientWidth / W)))
    size.observe(el)
    const sharp = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
    canvas.width = W * sharp
    canvas.height = H * sharp
    const view = canvas.getContext("2d")!
    view.scale(sharp, sharp)
    const inside = kinds.split(",").filter(Boolean) as XrayKind[]

    const box = surface(W, H, sharp)
    cardboard(box)
    // Three depths. They slide past each other as the scanner moves.
    const far = surface(BOX.w, BOX.h, 2)
    far.globalCompositeOperation = "lighter"
    const next = dice(29)
    shell(far, round(1, 1, BOX.w - 2, BOX.h - 2, 3), 0.9, 0.05)
    for (let i = 0; i < BOX.w; i += 5) wire(far, (c) => { c.moveTo(i, 3); c.lineTo(i + 2.5, 8); c.lineTo(i + 5, 3) }, 0.6, 0.24)
    for (let i = 0; i < BOX.w; i += 5) wire(far, (c) => { c.moveTo(i, BOX.h - 8); c.lineTo(i + 2.5, BOX.h - 3); c.lineTo(i + 5, BOX.h - 8) }, 0.6, 0.24)
    solid(far, round(BOX.w / 2 - 24, 0, 48, 58, 0), 0.03)
    for (const x of [BOX.w / 2 - 34, BOX.w / 2 + 30, 20, BOX.w - 24]) solid(far, round(x, 11, 10, 1.6, 0.8), 0.6)
    // Crumpled paper around it all.
    for (let i = 0; i < 46; i++) {
      let [x, y] = [next() * BOX.w, 20 + next() * (BOX.h - 30)]
      wire(far, (c) => { c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo((x += (next() - 0.5) * 58), (y += (next() - 0.5) * 40)) }, 0.7, 0.07 + next() * 0.07)
    }
    const near = surface(BOX.w, BOX.h, 2)
    near.globalCompositeOperation = "lighter"
    for (const kind of inside) things[kind].draw(near)
    for (const c of [far, near]) develop(c, c === near ? 9 : 5)

    const mask = surface(BOX.w, BOX.h, 0.5)
    const ray = surface(BOX.w, BOX.h, 2)
    const s = { x: 0, speed: 0, to: 0, lean: 0, leanSpeed: 0, glow: 0, warm: 0 }
    let frame = 0
    let last = 0
    let shown: XrayKind | null = null
    const range = W - 20 - SCAN
    const left = () => 10 + s.x * range

    const paint = (dt: number) => {
      const at = left() - BOX.x
      // What the ray has passed goes on glowing for a moment.
      mask.globalCompositeOperation = "destination-out"
      mask.fillStyle = `rgba(0,0,0,${clamp(dt * 2.1)})`
      mask.fillRect(0, 0, BOX.w, BOX.h)
      mask.globalCompositeOperation = "source-over"
      mask.fillStyle = "#fff"
      mask.fillRect(at + 7, 0, SCAN - 14, BOX.h)
      const shift = s.x - 0.5
      ray.globalCompositeOperation = "source-over"
      ray.clearRect(0, 0, BOX.w, BOX.h)
      ray.drawImage(far.canvas, shift * 5, 0, BOX.w, BOX.h)
      ray.globalCompositeOperation = "screen"
      ray.drawImage(near.canvas, shift * -9, 0, BOX.w, BOX.h)
      // The line of light that reads it.
      const beam = at + SCAN / 2 + Math.sin(s.glow * 2.6) * (SCAN / 2 - 16)
      const light = ray.createLinearGradient(beam - 22, 0, beam + 22, 0)
      light.addColorStop(0, "rgba(70,190,255,0)")
      light.addColorStop(0.5, `rgba(130,220,255,${0.42 * s.warm})`)
      light.addColorStop(1, "rgba(70,190,255,0)")
      ray.fillStyle = light
      ray.fillRect(beam - 22, 0, 44, BOX.h)
      ray.globalCompositeOperation = "destination-in"
      ray.drawImage(mask.canvas, 0, 0, BOX.w, BOX.h)
      view.clearRect(0, 0, W, H)
      view.drawImage(box.canvas, 0, 0, W, H)
      // Blue light spills on the card board beside it.
      view.save()
      view.beginPath()
      view.rect(BOX.x, BOX.y, BOX.w, BOX.h)
      view.clip()
      view.globalCompositeOperation = "multiply"
      const spill = view.createRadialGradient(left() + SCAN / 2, BOX.y + BOX.h / 2, 30, left() + SCAN / 2, BOX.y + BOX.h / 2, 190)
      spill.addColorStop(0, "rgba(40,90,150,0.9)")
      spill.addColorStop(0.5, "rgba(120,140,170,0.45)")
      spill.addColorStop(1, "rgba(255,255,255,0)")
      view.fillStyle = spill
      view.fillRect(0, 0, W, H)
      view.globalCompositeOperation = "source-over"
      view.drawImage(ray.canvas, BOX.x, BOX.y, BOX.w, BOX.h)
      view.restore()
      scan.style.transform = `translateX(${left().toFixed(2)}px) rotate(${s.lean.toFixed(2)}deg)`
      // Which thing is under it.
      const middle = at + SCAN / 2
      const near2 = inside.map((kind) => ({ kind, d: Math.abs(things[kind].x - middle) })).sort((a, b) => a.d - b.d)[0]
      const found = near2 && near2.d < 46 ? near2.kind : null
      if (found !== shown) {
        shown = found
        setUnder(found)
        if (found) setSeen((was) => (was.includes(found) ? was : [...was, found]))
      }
    }
    const loop = (time: number) => {
      const dt = clamp((time - last) / 1000, 0.001, 0.032)
      last = time
      s.speed += ((s.to - s.x) * 130 - s.speed * 17) * dt
      s.x += s.speed * dt
      s.leanSpeed += ((-s.speed * 2.4 - s.lean) * 150 - s.leanSpeed * 9) * dt
      s.lean = clamp(s.lean + s.leanSpeed * dt, -5, 5)
      const busy = Math.abs(s.speed) > 0.002 || Math.abs(s.to - s.x) > 0.001 || Math.abs(s.leanSpeed) > 0.05
      if (busy) quiet = 0
      else quiet += dt
      s.warm += ((quiet < 1.6 ? 1 : 0) - s.warm) * Math.min(1, dt * 4)
      s.glow += dt * (0.3 + s.warm)
      paint(dt)
      frame = quiet > 3 ? 0 : requestAnimationFrame(loop)
    }
    let quiet = 0
    const wake = () => {
      quiet = 0
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    act.current.aim = (to) => {
      s.to = to
      if (calm()) {
        s.x = to
        paint(1)
      } else wake()
    }
    paint(1)
    // The first time it is seen, it looks through the whole box once.
    let sweep = 0
    const watch = new IntersectionObserver(([seenNow]) => {
      if (!seenNow.isIntersecting || calm()) return
      watch.disconnect()
      const input = el.querySelector("input")!
      const start = performance.now()
      const go = () => {
        if (input.dataset.held) return
        const t = clamp((performance.now() - start) / 2100)
        const to = t * t * (3 - 2 * t) * 0.48
        input.value = String(to * 100)
        act.current.aim(to)
        if (t < 1) sweep = requestAnimationFrame(go)
      }
      go()
    }, { threshold: 0.6 })
    watch.observe(el)
    return () => {
      size.disconnect()
      watch.disconnect()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(sweep)
    }
  }, [kinds])

  return (
    <article data-slot="xray-card" className={cn("w-full max-w-[25rem]", className)}>
      <header className="flex items-baseline justify-between gap-4 px-3">
        <h3 className="text-[1.65rem] font-semibold leading-tight tracking-[-0.035em]">{title}</h3>
        {note ? <p className="shrink-0 text-[15px] text-muted-foreground">{note}</p> : null}
      </header>
      <div ref={root} className="relative mt-3 w-full select-none" style={{ aspectRatio: `${W} / ${H}` }}>
        <div data-fit="" className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H }}>
          <span aria-hidden="true" className="absolute inset-x-6 bottom-2 h-8 rounded-[50%] bg-[#3a2208]/55 blur-lg" />
          <canvas aria-hidden="true" className="absolute inset-0 size-full" />
          {/* The scanner: a window between two steel rails. */}
          <span aria-hidden="true" data-scan="" className="pointer-events-none absolute left-0 top-[24px] h-[272px] origin-[50%_-40%] [filter:drop-shadow(0_16px_14px_rgb(14_20_40/0.42))]" style={{ width: SCAN }}>
            {["top-[3px]", "bottom-[-7px]"].map((side) => (
              <span key={side} className={cn("absolute inset-x-[-9px] h-[26px] rounded-[9px] bg-[linear-gradient(180deg,#ffffff,#d3d7de_22%,#aab0bb_52%,#c9cdd5_78%,#858c99)] shadow-[inset_0_1px_0_#fff,inset_0_-1px_1px_rgb(30_36_52/0.45)]", side)}>
                <span className="absolute inset-y-[7px] left-3 w-7 bg-[repeating-linear-gradient(90deg,rgb(40_46_62/0.5)_0_1px,rgb(255_255_255/0.75)_1px_2px,transparent_2px_4px)]" />
                <span className="absolute inset-y-[7px] right-3 w-7 bg-[repeating-linear-gradient(90deg,rgb(40_46_62/0.5)_0_1px,rgb(255_255_255/0.75)_1px_2px,transparent_2px_4px)]" />
                <span className="absolute inset-x-[46px] top-1/2 h-[4px] -translate-y-1/2 rounded-full bg-[#8fe0ff] shadow-[0_0_9px_2px_rgb(95_208_255/0.8),inset_0_0_1px_1px_rgb(20_110_170/0.5)]" />
              </span>
            ))}
            {["left-[1px]", "right-[1px]"].map((side) => <span key={side} className={cn("absolute bottom-[14px] top-[24px] w-[6px] bg-[linear-gradient(90deg,#8d939e,#f6f8fa_45%,#9097a3)] shadow-[0_0_0_0.5px_rgb(30_36_52/0.5)]", side)} />)}
            <span className="absolute inset-x-[7px] top-[28px] h-[226px] shadow-[inset_0_0_0_1px_rgb(12_20_40/0.75),inset_0_0_26px_rgb(90_200_255/0.55)]" />
            <span className="absolute inset-x-[7px] top-[28px] h-[226px] bg-[linear-gradient(112deg,rgb(255_255_255/0.18)_8%,rgb(255_255_255/0.04)_26%,transparent_27%,transparent_70%,rgb(255_255_255/0.07)_71%,transparent_86%)]" />
          </span>
          <input
            type="range"
            aria-label="Move the scanner"
            aria-valuetext={under ? items.find((i) => i.kind === under)?.label : "Packing paper"}
            defaultValue={0}
            min={0}
            max={100}
            step={0.5}
            onPointerDown={(e) => (e.currentTarget.dataset.held = "true")}
            onKeyDown={(e) => (e.currentTarget.dataset.held = "true")}
            onChange={(e) => act.current.aim(Number(e.currentTarget.value) / 100)}
            className="peer absolute inset-x-[10px] top-[24px] m-0 h-[272px] cursor-grab touch-pan-y appearance-none bg-transparent opacity-0 active:cursor-grabbing [&::-moz-range-thumb]:h-[272px] [&::-moz-range-thumb]:w-[146px] [&::-webkit-slider-thumb]:h-[272px] [&::-webkit-slider-thumb]:w-[146px] [&::-webkit-slider-thumb]:appearance-none"
          />
          <span aria-hidden="true" className="pointer-events-none absolute -inset-1 rounded-[22px] peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 px-3 text-[17px] font-medium">
        {items.map((i) => (
          <li key={i.kind} className={cn("transition-[color,opacity] duration-300", under === i.kind ? "text-[#0a7cc4] dark:text-[#6fd2ff]" : seen.includes(i.kind) ? "text-foreground" : "text-muted-foreground")}>{i.label}</li>
        ))}
      </ul>
    </article>
  )
}
