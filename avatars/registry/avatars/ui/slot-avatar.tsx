"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { chooser, clamp, tau, useAvatar, type AvatarProps, type Scene } from "@/registry/avatars/hooks/use-avatar"

const grounds = ["#ffc21f", "#ff5a36", "#ff8fc6", "#2f5bff", "#12a26a", "#a7dcff", "#c9f03d", "#8d63ff", "#fff0d9"]
/** A face is light on one half and in the shade on the other. */
const skins = [["#ffd9b5", "#f6bd90"], ["#eab083", "#d6935f"], ["#c07d4c", "#a56536"], ["#8a5232", "#713f24"], ["#5f3824", "#4a2918"], ["#ffe3e8", "#f8bfcb"]]
const hairs = ["#1d1a26", "#1d1a26", "#6b2f1a", "#ff5a36", "#ffc21f", "#f4f0e6", "#2f5bff", "#d92c7f"]
const accents = ["#ff3b30", "#2f5bff", "#ffc21f", "#12a26a", "#ff66b3", "#8d63ff"]
const DARK = "#1d1a26"
const PALE = "#fffaf0"

interface Paint {
  c: CanvasRenderingContext2D
  t: number
  look: { x: number; y: number }
  near: number
  skin: string
  shade: string
  hair: string
  accent: string
}
type Panel = (p: Paint) => void

const oval = (c: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry = rx, from = 0, to = tau) => {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, from, to)
  c.fill()
}
const poly = (c: CanvasRenderingContext2D, color: string, ...p: number[]) => {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.fill()
}
const block = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, r: number | number[] = 0) => {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
const trace = (c: CanvasRenderingContext2D, color: string, w: number, draw: () => void) => {
  c.strokeStyle = color
  c.lineWidth = w
  c.lineCap = c.lineJoin = "round"
  c.beginPath()
  draw()
  c.stroke()
}
/** Two tones, cut down the middle. */
const halves = (p: Paint, draw: (color: string) => void) => {
  const { c } = p
  draw(p.skin)
  c.save()
  c.beginPath()
  c.rect(50, -40, 80, 140)
  c.clip()
  draw(p.shade)
  c.restore()
}

/* Three drums: 36, 30 and 34 high. The face is always 48 wide where they meet, so everything fits on everything. */
const HIGH = [36, 30, 34]

const skull = (p: Paint) => halves(p, (color) => oval(p.c, color, 50, 36.5, 24, 27, Math.PI, tau))
const tops: Panel[] = [
  // Afro
  (p) => {
    const { c, hair, t } = p
    oval(c, hair, 50, 36, 37, 33)
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI
      oval(c, hair, 50 + Math.cos(a) * 34, 36 + Math.sin(a) * 28, 7.6 + Math.sin(t * 2 + i * 2) * 0.7)
    }
    halves(p, (color) => oval(c, color, 50, 37, 24, 13, Math.PI, tau))
    trace(c, p.accent, 2.6, () => { for (const x of [62, 66, 70]) c.moveTo(x, 8), c.lineTo(x - 4, 20) })
    block(c, p.accent, 59.4, 3, 14, 6, 3)
  },
  // Bowl cut
  (p) => {
    const { c, hair } = p
    skull(p)
    oval(c, hair, 50, 36.5, 30, 32, Math.PI, tau)
    halves(p, (color) => block(c, color, 26, 28, 48, 9))
    c.globalAlpha = 0.28
    trace(c, "#ffffff", 3, () => c.arc(50, 37, 21, Math.PI * 1.15, Math.PI * 1.42))
    c.globalAlpha = 1
  },
  // Mohawk
  (p) => {
    const { c, hair, t } = p
    skull(p)
    for (let i = 0; i < 7; i++) {
      const lean = Math.sin(t * 2.2 + i * 0.5) * 0.05
      const [from, to] = [-2.36 + i * 0.226 + lean, -2.36 + (i + 1) * 0.226 + lean]
      const middle = (from + to) / 2
      const far = 34 - Math.abs(i - 3) * 1.6
      poly(c, i % 2 ? p.accent : hair, 50 + (i - 3.5) * 2.4, 27, 50 + Math.cos(from) * far * 0.72, 33 + Math.sin(from) * far * 0.72, 50 + Math.cos(middle) * far, 33 + Math.sin(middle) * far, 50 + Math.cos(to) * far * 0.72, 33 + Math.sin(to) * far * 0.72, 50 + (i - 2.5) * 2.4, 27)
    }
  },
  // Two tufts and a brave curl
  (p) => {
    const { c, hair, t } = p
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) oval(c, hair, 50 + k * (25 + i * 2.4), 34 - i * 6, 6 - i * 0.8)
    skull(p)
    trace(c, hair, 3, () => {
      const s = Math.sin(t * 2.4) * 2
      c.moveTo(50, 11)
      c.bezierCurveTo(48, 0, 62 + s, -2, 60 + s, 6)
      c.bezierCurveTo(59 + s, 10, 53 + s, 8, 55 + s, 4)
    })
  },
  // Turban
  (p) => {
    const { c, accent } = p
    skull(p)
    oval(c, accent, 50, 26, 32, 23)
    halves(p, (color) => poly(c, color, 26, 37, 26, 34, 50, 21, 74, 34, 74, 37))
    c.globalAlpha = 0.24
    trace(c, DARK, 2.2, () => {
      for (let i = 0; i < 4; i++) {
        c.moveTo(50, 20 - i * 1.4)
        c.quadraticCurveTo(72, 18 - i * 6, 80 - i * 3, 31 - i * 7)
        c.moveTo(50, 20 - i * 1.4)
        c.quadraticCurveTo(28, 18 - i * 6, 20 + i * 3, 31 - i * 7)
      }
    })
    c.globalAlpha = 1
    poly(c, accent === "#ffc21f" ? "#ff3b30" : "#ffc21f", 50, 9, 55, 16, 50, 23, 45, 16)
  },
  // Long, with a parting
  (p) => {
    const { c, hair } = p
    block(c, hair, 17, 6, 66, 40, 30)
    halves(p, (color) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(50, 11)
      c.quadraticCurveTo(46, 27, 26, 30)
      c.lineTo(26, 37)
      c.lineTo(74, 37)
      c.lineTo(74, 30)
      c.quadraticCurveTo(54, 27, 50, 11)
      c.fill()
    })
  },
  // Cap
  (p) => {
    const { c, accent, look } = p
    skull(p)
    oval(c, accent, 50, 27, 27, 21, Math.PI, tau)
    c.globalAlpha = 0.22
    oval(c, DARK, 50, 27, 27, 21, -Math.PI / 2, 0)
    poly(c, DARK, 50, 6, 77, 27, 50, 27)
    c.globalAlpha = 1
    block(c, DARK, 46 + look.x * 4, 24, 46, 7, [2, 6, 6, 2])
    oval(c, PALE, 50, 6.6, 3)
    oval(c, PALE, 38, 18, 5)
  },
  // Bun
  (p) => {
    const { c, hair, t } = p
    const s = Math.sin(t * 1.9) * 1.2
    trace(c, p.accent, 2.6, () => { c.moveTo(34 + s, 14); c.lineTo(68 + s, -2) })
    oval(c, hair, 50 + s, 8, 11.5)
    skull(p)
    oval(c, hair, 50, 36.5, 27, 26, Math.PI, tau)
    halves(p, (color) => oval(c, color, 50, 38, 24, 12, Math.PI, tau))
  },
  // Curls
  (p) => {
    const { c, hair, t } = p
    skull(p)
    for (let y = 0; y < 3; y++) for (let x = 0; x < 6 - (y % 2 ? 1 : 0) - (y === 2 ? 2 : 0); x++) {
      const at = 50 + (x - (5 - (y % 2 ? 1 : 0) - (y === 2 ? 2 : 0)) / 2) * 11.4
      const up = 26.5 - y * 9 + Math.sin(t * 2.6 + x + y * 2) * 0.9
      oval(c, hair, at, up, 7.2)
      trace(c, p.accent, 1.8, () => c.arc(at, up, 3.2, t + x, t + x + 4.2))
    }
  },
  // Flat top
  (p) => {
    const { c, hair, t } = p
    skull(p)
    poly(c, hair, 24, 30, 20, 0, 80, 0, 76, 30, 68, 25, 32, 25)
    for (let i = 0; i < 3; i++) poly(c, p.accent, 21.4 + i, 5 + i * 7, 78.6 - i, 5 + i * 7 + Math.sin(t + i) * 0.8, 78.2 - i, 8 + i * 7, 21.8 + i, 8 + i * 7)
  },
  // Beanie
  (p) => {
    const { c, accent, t } = p
    const s = Math.sin(t * 2.3) * 2
    oval(c, PALE, 50 + s * 0.6, 6.4, 5.6)
    oval(c, accent, 50, 29, 27, 19, Math.PI, tau)
    c.save()
    c.beginPath()
    c.ellipse(50, 29, 27, 19, 0, Math.PI, tau)
    c.clip()
    for (let i = 0; i < 4; i++) block(c, PALE, 20, 12 + i * 7, 60, 2.4)
    c.restore()
    halves(p, (color) => block(c, color, 26, 28, 48, 9))
    block(c, DARK, 21, 24, 58, 8.6, 4.3)
  },
  // Party hat
  (p) => {
    const { c, accent, t } = p
    skull(p)
    oval(c, p.hair, 50, 36.5, 27, 22, Math.PI, tau)
    halves(p, (color) => oval(c, color, 50, 38, 24, 11, Math.PI, tau))
    c.save()
    c.translate(56, 23)
    c.rotate(0.22 + Math.sin(t * 1.7) * 0.05)
    c.beginPath()
    c.moveTo(-11, 0)
    c.lineTo(0, -22)
    c.lineTo(11, 0)
    c.closePath()
    c.fillStyle = accent
    c.fill()
    c.clip()
    for (let i = 0; i < 4; i++) poly(c, PALE, -16, -1 - i * 7, 16, -6 - i * 7, 16, -2.8 - i * 7, -16, 2.2 - i * 7)
    c.restore()
  },
]

const ears = (p: Paint) => {
  oval(p.c, p.skin, 26, 15, 6.4)
  oval(p.c, p.shade, 74, 15, 6.4)
  halves(p, (color) => block(p.c, color, 26, -1, 48, 32))
}
const pupil = ({ c, look }: Paint, x: number, y: number, r: number, reach: number) => oval(c, DARK, x + look.x * reach, y + look.y * reach, r)
/** Shuts now and then: 1 is open. */
const lids = (t: number, at = 0) => 1 - Math.max(0, 1 - Math.abs(((t + at) % 4.1) - 3.9) / 0.1)
const nose = ({ c, shade, skin }: Paint) => {
  poly(c, shade, 50, 10, 41, 28, 50, 28)
  poly(c, skin, 50, 10, 50, 28, 57, 28)
}
const eyes: Panel[] = [
  // Big and round
  (p) => {
    ears(p)
    nose(p)
    for (const x of [37.5, 62.5]) {
      oval(p.c, PALE, x, 13, 9, 9 * lids(p.t))
      if (lids(p.t) > 0.4) pupil(p, x, 13, 4.4, 4)
    }
  },
  // Round glasses
  (p) => {
    const { c, accent } = p
    ears(p)
    nose(p)
    trace(c, accent, 3.4, () => { c.moveTo(20, 11); c.lineTo(80, 11) })
    for (const x of [37, 63]) {
      oval(c, accent, x, 13, 12)
      oval(c, PALE, x, 13, 8.8)
      pupil(p, x, 13, 3.8, 4)
    }
  },
  // Sunglasses
  (p) => {
    const { c, t } = p
    ears(p)
    nose(p)
    const shape = () => {
      c.beginPath()
      c.roundRect(24.5, 5, 23, 15, [3, 3, 9, 9])
      c.roundRect(52.5, 5, 23, 15, [3, 3, 9, 9])
      c.rect(19, 5, 62, 4)
    }
    shape()
    c.fillStyle = DARK
    c.fill()
    c.save()
    c.clip()
    const at = ((t * 0.32) % 1) * 150 - 20
    poly(c, p.accent, at, 24, at + 12, 0, at + 19, 0, at + 7, 24)
    poly(c, PALE, at + 10, 24, at + 22, 0, at + 25, 0, at + 13, 24)
    c.restore()
  },
  // Not impressed
  (p) => {
    const { c } = p
    ears(p)
    nose(p)
    for (const x of [37.5, 62.5]) {
      oval(c, PALE, x, 11, 9.6, 9.6, 0, Math.PI)
      c.save()
      c.beginPath()
      c.rect(x - 10, 11, 20, 12)
      c.clip()
      pupil(p, x, 12, 4.6, 3.4)
      c.restore()
      block(c, DARK, x - 11, 8.4, 22, 3.6, 1.8)
    }
  },
  // One big, one small
  (p) => {
    ears(p)
    nose(p)
    oval(p.c, PALE, 38, 13, 11.6, 11.6 * lids(p.t))
    if (lids(p.t) > 0.4) pupil(p, 38, 13, 5.4, 5)
    oval(p.c, PALE, 63, 14, 5.4)
    pupil(p, 63, 14, 2.8, 2)
  },
  // Painted lids and lashes
  (p) => {
    const { c, t, accent } = p
    ears(p)
    nose(p)
    const open = lids(t, 1)
    for (const k of [-1, 1]) {
      const x = 50 + k * 12.5
      oval(c, accent, x, 14, 10, 11, Math.PI, tau)
      oval(c, PALE, x, 14, 8.4, 6 * open)
      if (open > 0.4) pupil(p, x, 14, 3.7, 2.4)
      trace(c, DARK, 2.2, () => { for (let i = 0; i < 3; i++) c.moveTo(x + k * (5 + i * 2.4), 6.6 + i * 2.4), c.lineTo(x + k * (7.4 + i * 3.6), 2 + i * 2.6) })
    }
  },
  // Monocle
  (p) => {
    const { c, t } = p
    ears(p)
    nose(p)
    const rise = Math.max(0, Math.sin(t * 1.4)) * 3 + p.near * 2
    block(c, p.hair, 27, 1.6 + rise * 0.3, 18, 4.4, 2.2)
    block(c, p.hair, 55, 1.4 - rise, 18, 4.4, 2.2)
    oval(c, DARK, 37, 14, 3.4, 3.4 * lids(t))
    trace(c, "#ffc21f", 1.4, () => { c.moveTo(73, 15); c.quadraticCurveTo(80 + Math.sin(t * 2) * 1.6, 22, 77, 31) })
    oval(c, "#ffc21f", 63, 14, 10.6)
    oval(c, PALE, 63, 14, 7.9)
    pupil(p, 63, 14, 3.8, 3.4)
  },
  // From two sides at once
  (p) => {
    const { c, skin, shade } = p
    ears(p)
    c.fillStyle = skin
    c.beginPath()
    c.moveTo(50, -1)
    c.lineTo(50, 6)
    c.quadraticCurveTo(66, 24, 63, 27)
    c.lineTo(50, 28.4)
    c.lineTo(50, 31)
    c.lineTo(40, 31)
    c.lineTo(40, -1)
    c.fill()
    oval(c, shade, 57, 25.4, 1.6)
    for (const [x, y, r] of [[36, 9.5, 7.4], [43, 21, 5.4]]) {
      oval(c, PALE, x, y, r * 1.25, r * lids(p.t, x))
      if (lids(p.t, x) > 0.4) pupil(p, x, y, r * 0.52, 3.2)
    }
    oval(c, DARK, 68, 11, 3, 3 * lids(p.t))
  },
  // Pleased
  (p) => {
    const { c, t } = p
    ears(p)
    nose(p)
    const up = Math.abs(Math.sin(t * 2.6)) * 1.4
    trace(c, DARK, 4, () => { for (const x of [37.5, 62.5]) c.moveTo(x - 7, 15 - up), c.quadraticCurveTo(x, 4 - up, x + 7, 15 - up) })
    for (const x of [32, 68]) oval(c, "#ff5f7a", x, 23, 4.4)
  },
  // Starry
  (p) => {
    const { c, t, near } = p
    ears(p)
    nose(p)
    for (const [i, x] of [37, 63].entries()) {
      const s = 11 + Math.sin(t * 3 + i) * 0.9 + near * 1.6
      const star: number[] = []
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * tau - Math.PI / 2 + t * 0.7 * (i ? 1 : -1)
        const r = k % 2 ? s * 0.5 : s
        star.push(x + Math.cos(a) * r, 13.4 + Math.sin(a) * r)
      }
      poly(c, "#ffc21f", ...star)
      pupil(p, x, 13.4, 3, 1.6)
    }
  },
  // Visor
  (p) => {
    const { c, t, look } = p
    ears(p)
    nose(p)
    block(c, DARK, 20, 3, 60, 19, 9.5)
    c.save()
    c.beginPath()
    c.roundRect(23.4, 6, 53.2, 13, 6.5)
    c.clip()
    c.fillStyle = "#2f5bff"
    c.fillRect(20, 0, 60, 24)
    for (let i = 0; i < 9; i++) block(c, "#8d63ff", ((i * 9 + t * 14) % 81) + 14, 0, 4, 24)
    for (const x of [38, 62]) block(c, "#c9f03d", x - 3 + look.x * 6, 12.5 - 4.4 * lids(t) + look.y * 2, 6, 8.8 * lids(t), 1)
    c.restore()
  },
]

const jaw = (p: Paint, cloth = p.accent) => {
  const { c } = p
  c.fillStyle = cloth
  c.beginPath()
  c.moveTo(8, 40)
  c.quadraticCurveTo(12, 27, 40, 25.5)
  c.lineTo(60, 25.5)
  c.quadraticCurveTo(88, 27, 92, 40)
  c.fill()
  block(c, p.shade, 42, 14, 16, 14.5, [0, 0, 8, 8])
  halves(p, (color) => {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(26, -1)
    c.lineTo(74, -1)
    c.lineTo(74, 3)
    c.bezierCurveTo(74, 16, 62, 23, 50, 23)
    c.bezierCurveTo(38, 23, 26, 16, 26, 3)
    c.fill()
  })
}
const RED = "#e0263c"
const mouths: Panel[] = [
  // Grin
  (p) => {
    const { c, near } = p
    jaw(p)
    c.save()
    c.beginPath()
    c.ellipse(50, 5, 15, 11.6 + near * 1.6, 0, 0, Math.PI)
    c.clip()
    c.fillStyle = DARK
    c.fillRect(30, 0, 40, 30)
    block(c, PALE, 30, 4, 40, 4.6)
    oval(c, RED, 51 + p.look.x * 2, 17.6, 9, 5)
    c.restore()
  },
  // Lips
  (p) => {
    const { c, t } = p
    jaw(p)
    const s = 1 + Math.max(0, Math.sin(t * 1.6)) ** 8 * 0.16 + p.near * 0.1
    c.save()
    c.translate(50, 10.4)
    c.scale(2 - s, s)
    c.fillStyle = RED
    c.beginPath()
    c.moveTo(-12.6, 0)
    c.quadraticCurveTo(-5, -7.4, 0, -3)
    c.quadraticCurveTo(5, -7.4, 12.6, 0)
    c.quadraticCurveTo(0, 13, -12.6, 0)
    c.fill()
    trace(c, "#8c1026", 1.8, () => { c.moveTo(-11.4, 0); c.quadraticCurveTo(-4, 1.6, 0, 0.4); c.quadraticCurveTo(4, 1.6, 11.4, 0) })
    c.restore()
  },
  // Beard
  (p) => {
    const { c, hair, t } = p
    jaw(p)
    c.fillStyle = hair
    c.beginPath()
    c.moveTo(24.6, -1)
    c.lineTo(31, -1)
    c.quadraticCurveTo(33, 5, 42, 3)
    c.quadraticCurveTo(50, 0.4, 58, 3)
    c.quadraticCurveTo(67, 5, 69, -1)
    c.lineTo(75.4, -1)
    c.lineTo(75.4, 8)
    const sway = (i: number) => Math.sin(t * 2 + i) * 0.7
    c.quadraticCurveTo(77, 19 + sway(0), 66, 19)
    c.quadraticCurveTo(66, 28 + sway(1), 56, 25)
    c.quadraticCurveTo(50, 33 + sway(2), 44, 25)
    c.quadraticCurveTo(34, 28 + sway(3), 34, 19)
    c.quadraticCurveTo(23, 19 + sway(4), 24.6, 8)
    c.fill()
    block(c, PALE, 43, 7.4, 14, 5.4, [1.6, 1.6, 5, 5])
  },
  // Moustache
  (p) => {
    const { c, hair, t } = p
    jaw(p)
    oval(c, RED, 50, 13, 5, 3.4)
    const tilt = Math.sin(t * 2.2) * 0.05 + Math.max(0, Math.sin(t * 0.9)) ** 12 * Math.sin(t * 30) * 0.12
    for (const k of [-1, 1]) {
      c.save()
      c.translate(50, 5.4)
      c.scale(k, 1)
      c.rotate(tilt - p.near * 0.16)
      c.fillStyle = hair
      c.beginPath()
      c.moveTo(-1, -4)
      c.bezierCurveTo(9, -6, 14, 5, 25, -4)
      c.bezierCurveTo(23, 11, 7, 11, -1, 5)
      c.fill()
      c.restore()
    }
  },
  // Tongue out
  (p) => {
    const { c, t } = p
    jaw(p)
    const s = Math.sin(t * 5) * (0.8 + p.near * 2.4)
    c.fillStyle = "#ff5f7a"
    c.beginPath()
    c.moveTo(48, 7)
    c.lineTo(62, 7)
    c.bezierCurveTo(63 + s * 0.6, 14, 63 + s, 21, 55.4 + s, 21)
    c.bezierCurveTo(48 + s, 21, 48 + s * 0.6, 14, 48, 7)
    c.fill()
    trace(c, "#c22a4b", 1.6, () => { c.moveTo(55, 9); c.quadraticCurveTo(55 + s * 0.4, 13, 55.4 + s * 0.8, 16) })
    trace(c, DARK, 3.6, () => { c.moveTo(35, 6); c.quadraticCurveTo(50, 10, 66, 5) })
  },
  // Whistling
  (p) => {
    const { c, t, accent } = p
    jaw(p)
    const s = 1 + Math.sin(t * 6) * 0.08
    oval(c, RED, 50, 9.6, 6.6 * s, 7 * s)
    oval(c, DARK, 50, 9.6, 3.4 * s, 3.8 * s)
    const at = (t * 0.7) % 1
    c.globalAlpha = Math.min(1, (1 - at) * 3)
    oval(c, accent === "#2f5bff" ? "#ffc21f" : DARK, 78 + at * 10, 14 - at * 13, 3)
    trace(c, accent === "#2f5bff" ? "#ffc21f" : DARK, 1.8, () => { c.moveTo(80.4 + at * 10, 14 - at * 13); c.lineTo(80.4 + at * 10, 4 - at * 13); c.lineTo(86 + at * 10, 6 - at * 13) })
    c.globalAlpha = 1
  },
  // Gritted
  (p) => {
    const { c, near, t } = p
    jaw(p)
    const shake = near * Math.sin(t * 40) * 0.6
    block(c, DARK, 33 + shake, 3, 34, 13, 5)
    for (let i = 0; i < 5; i++) for (const y of [4.8, 10]) block(c, i === 3 && y > 5 ? "#ffc21f" : PALE, 35 + i * 6.2 + shake, y, 5.2, 4.4, 1.2)
  },
  // Smirk and stubble
  (p) => {
    const { c, near } = p
    jaw(p)
    c.globalAlpha = 0.45
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
      const [px, py] = [50 + (x - 4) * 5 + (y % 2) * 2.5, 2 + y * 4.4]
      if (Math.hypot((px - 50) / 23, py / 22) < 0.95) oval(c, DARK, px, py, 0.85)
    }
    c.globalAlpha = 1
    trace(c, DARK, 3.6, () => { c.moveTo(38, 9.4); c.quadraticCurveTo(53, 14, 64, 4 - near * 3) })
  },
  // Scarf
  (p) => {
    const { c, accent, t } = p
    jaw(p, accent)
    c.save()
    c.beginPath()
    c.moveTo(22, 3)
    c.quadraticCurveTo(50, 11, 78, 3)
    c.lineTo(80, 25)
    c.quadraticCurveTo(50, 35, 20, 25)
    c.fillStyle = accent
    c.fill()
    c.clip()
    for (let i = 0; i < 9; i++) poly(c, PALE, 14 + i * 10 + ((t * 3) % 10), 0, 18.4 + i * 10 + ((t * 3) % 10), 0, 12.4 + i * 10 + ((t * 3) % 10), 36, 8 + i * 10 + ((t * 3) % 10), 36)
    c.restore()
  },
  // Bow tie
  (p) => {
    const { c, near, t } = p
    jaw(p, DARK)
    trace(c, DARK, 3.4, () => { c.moveTo(40, 8); c.quadraticCurveTo(50, 15, 60, 8) })
    c.save()
    c.translate(50, 28)
    c.rotate(near * t * 9 + Math.sin(t * 1.8) * 0.07)
    poly(c, p.accent, 0, 0, -13, -6.4, -13, 6.4)
    poly(c, p.accent, 0, 0, 13, -6.4, 13, 6.4)
    oval(c, PALE, 0, 0, 3)
    c.restore()
  },
  // Bubble gum
  (p) => {
    const { c, t } = p
    jaw(p)
    const at = (t * 0.28) % 1
    const size = at < 0.82 ? 3 + 11.5 * (1 - (1 - at / 0.82) ** 2) : 0
    oval(c, RED, 50, 8, 5.4, 4.2)
    if (size) {
      oval(c, "#ff66b3", 50, 8.4, size + Math.sin(t * 9) * 0.25)
      oval(c, "#ffd3ea", 50 - size * 0.38, 8.4 - size * 0.4, size * 0.2)
    } else for (let i = 0; i < 8; i++) {
      const a = (i / 8) * tau
      const far = 9 + ((at - 0.82) / 0.18) * 9
      oval(c, "#ff66b3", 50 + Math.cos(a) * far, 8 + Math.sin(a) * far, 1.9 * (1 - (at - 0.82) / 0.18))
    }
  },
]
const drums = [tops, eyes, mouths]
/** Every drum has four sides. The first is who it is, the others only pass by. */
const SIDES = 4

function meet(name: string) {
  const { next, from } = chooser(name, "slot")
  const [skin, shade] = from(skins)
  const hair = from(hairs)
  const accent = from(accents.filter((a) => a !== hair))
  const free = grounds.filter((g) => g !== skin && g !== accent && g !== hair && !(hair === "#f4f0e6" && g === "#fff0d9") && !(skin === "#ffe3e8" && g === "#fff0d9"))
  const start = Math.floor(next() * free.length)
  const hop = 1 + Math.floor(next() * (free.length - 1))
  // Three grounds next to each other are never the same.
  const ground = [0, 1, 2].map((i) => free[(start + (i === 2 ? 2 * hop : i * hop)) % free.length])
  if (ground[2] === ground[1]) ground[2] = free[(start + hop + 1) % free.length]
  const sides = drums.map((drum, b) => {
    const own = Math.floor(next() * drum.length)
    return Array.from({ length: SIDES }, (_, i) => ({ draw: drum[(own + i * 3) % drum.length], ground: i ? free[(start + b * 2 + i) % free.length] : ground[b] }))
  })
  return { skin, shade, hair, accent, ground, sides }
}

function scene(name: string): Scene {
  const { skin, shade, hair, accent, sides } = meet(name)
  // Where each drum is, in sides, how fast it goes, and where it will stop.
  const at = [0, 0, 0]
  const speed = [0, 0, 0]
  const goal = [0, 0, 0]
  const wait: number[] = []
  let [fresh, idle, turn, was, pressed] = [true, 2.5, 0, 0, 99]
  const spin = (turns: number, order = [0, 1, 2]) => order.forEach((b, i) => { wait[b] = i * 0.13; goal[b] += SIDES * turns })
  return (m) => {
    const { c, t, dt, near, tap, calm } = m
    if (fresh && !calm) {
      if (m.age < 0.5) at.fill(-SIDES)
      if (m.age < 0.5) [0, 1, 2].forEach((b) => (wait[b] = b * 0.16))
      idle = 2.5 + (t % 3)
    }
    fresh = false
    if (near > 0.3 && was <= 0.3) spin(1)
    if (tap < pressed) spin(2, [2, 1, 0])
    was = near
    pressed = tap
    if ((idle -= dt) < 0) {
      // Now and then one of them can't resist.
      idle = 3 + ((t * 7) % 3)
      spin(1, [turn++ % 3])
    }
    for (const b of [0, 1, 2]) {
      if ((wait[b] = (wait[b] ?? 0) - dt) > 0) continue
      // Two small steps, so that it stays smooth when frames are long.
      for (let i = 0; i < 2; i++) {
        speed[b] += ((goal[b] - at[b]) * 70 - speed[b] * 11.5) * (dt / 2)
        speed[b] = clamp(speed[b], -15, 15)
        at[b] += speed[b] * (dt / 2)
      }
    }
    let y = 0
    const paint: Paint = { c, t, look: m.look, near, skin, shade, hair, accent }
    for (const b of [0, 1, 2]) {
      const high = HIGH[b]
      const place = calm ? 0 : at[b]
      const side = Math.floor(place)
      const angle = (place - side) * (Math.PI / 2)
      c.save()
      c.beginPath()
      c.rect(-1, y, 102, high + 0.8)
      c.clip()
      // A square drum seen from the front: one side leaves over the top while the next one comes up.
      const edge = (high / Math.SQRT2)
      for (const [k, size, from] of [[0, Math.cos(angle), high / 2 - edge * Math.sin(Math.PI / 4 + angle)], [1, Math.sin(angle), high / 2 + edge * Math.sin(Math.PI / 4 - angle)]]) {
        if (size < 0.004) continue
        const panel = sides[b][(((side + k) % SIDES) + SIDES) % SIDES]
        c.save()
        c.translate(0, y + from)
        c.scale(1, size)
        c.beginPath()
        c.rect(-1, -0.2, 102, high + 1.4)
        c.clip()
        c.fillStyle = panel.ground
        c.fillRect(-1, -0.2, 102, high + 1.4)
        panel.draw(paint)
        if (size < 0.995) {
          c.fillStyle = k ? `rgb(20 10 40 / ${0.5 * (1 - size)})` : `rgb(255 255 255 / ${0.35 * (1 - size)})`
          c.fillRect(-1, -0.2, 102, high + 1.4)
        }
        c.restore()
      }
      c.restore()
      y += high
    }
  }
}

export type SlotAvatarProps = Omit<AvatarProps, "contained">

/** Hair, eyes and mouth on three drums. They roll like a slot machine and always stop at the same person. */
export function SlotAvatar({ name, label = name, motion = "always", className, style, ...props }: SlotAvatarProps) {
  const { box, canvas } = useAvatar({ id: name, make: () => scene(name), label, motion, contained: true })
  const ground = React.useMemo(() => meet(name).ground, [name])
  return (
    <span data-slot="slot-avatar" {...box} style={{ background: `linear-gradient(${ground[0]} 36%, ${ground[1]} 36% 66%, ${ground[2]} 66%)`, ...style }} className={cn("relative inline-block size-12 shrink-0 rounded-full align-middle", className)} {...props}>
      <canvas {...canvas} />
    </span>
  )
}
