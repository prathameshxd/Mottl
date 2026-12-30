"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { drift, Pen, type Points } from "@/registry/avatars/hooks/ink"
import { chooser, clamp, hash, mix, smooth, spring, tau, useAvatar, type AvatarProps, type Moment, type Scene } from "@/registry/avatars/hooks/use-avatar"

const INK = "#1a1511"
const grounds = ["#ffd046", "#ff7043", "#ff9ecb", "#74dfab", "#86c8ff", "#b7a1ff", "#d3f24e", "#ffb28a"]
const skins = ["#fff4e2", "#f6c9a4", "#e0a273", "#b97a4b", "#8d5836", "#ffe08a", "#ffc4d6", "#bfe3ff"]
const cloths = ["#1f49ff", "#ff4b2b", "#fff4e2", "#0f7a58", "#ff86bf", "#ffcf33", "#2a2320"]
const hairs = ["#2a2320", "#7a3b1d", "#ff5a2c", "#ffcf33", "#1f49ff", "#e9417f", "#efe6d8", "#0f7a58"]

/** One head, as points around its middle: 1 is as far as it goes to each side. */
const heads: Points[] = [
  [0, -1, 0.72, -0.8, 0.98, -0.1, 0.84, 0.6, 0.3, 0.98, -0.34, 0.97, -0.86, 0.56, -1, -0.12, -0.7, -0.82],
  [0, -1, 0.66, -0.88, 0.84, -0.3, 0.9, 0.4, 0.62, 0.92, -0.02, 1.04, -0.66, 0.9, -0.92, 0.36, -0.82, -0.36, -0.62, -0.9],
  [0, -1, 0.8, -0.82, 1, -0.24, 0.8, 0.42, 0.34, 0.92, 0, 1.06, -0.36, 0.9, -0.82, 0.38, -1, -0.28, -0.76, -0.84],
  [0, -0.98, 0.56, -0.84, 0.74, -0.3, 0.98, 0.26, 0.82, 0.82, 0.2, 1, -0.4, 0.98, -0.94, 0.72, -0.94, 0.16, -0.72, -0.36, -0.56, -0.84],
  [0, -1, 0.84, -0.9, 0.94, -0.3, 0.92, 0.36, 0.9, 0.84, 0.3, 0.96, -0.32, 0.99, -0.88, 0.86, -0.96, 0.3, -0.92, -0.36, -0.84, -0.9],
]

interface Person {
  seed: number
  skin: string
  cloth: string
  hair: string
  head: Points
  wide: number
  high: number
  eyes: number
  nose: number
  mouth: number
  sides: number
  beard: number
  shirt: number
  extra: number
  brows: number
}
/** What the thing above the head gets to draw with. The crown of the head is at y 37. */
interface Stage extends Person {
  pen: Pen
  m: Moment
  t: number
  /** From 0 to 1: it goes wild when somebody comes near. */
  wild: number
}
type Idea = { name: string; behind?: (s: Stage) => void; above: (s: Stage) => void }

/** Moves everything drawn inside. */
function moved(c: CanvasRenderingContext2D, x: number, y: number, turn: number, draw: () => void, sx = 1, sy = sx) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(sx, sy)
  draw()
  c.restore()
}
const loop = (n: number) => n - Math.floor(n)

const steam = ({ pen, t }: Stage, x: number, y: number, high: number, n = 3) => {
  for (let i = 0; i < n; i++) {
    const p: Points = []
    for (let k = 0; k <= 4; k++) p.push(x + (i - (n - 1) / 2) * 9 + Math.sin(t * 2.4 + k * 1.5 + i * 2) * (1 + k * 0.7), y - (k / 4) * high)
    pen.line(p, { w: 1.7, color: "#fffaf0" })
  }
}

/* What is going on up there. */
const ideas: Idea[] = [
  {
    name: "sea",
    above: ({ pen, m, t, wild, wide }) => {
      const c = m.c
      const force = 1 + wild * 1.5
      const sea = (x: number, k = 0) => 25 + k * 7.5 + Math.sin(x * 0.17 + t * (1.9 + k * 0.4) + k * 2) * 2.5 * force + Math.sin(x * 0.31 - t * 1.3) * 1.1 * force
      const x = 50 + Math.sin(t * 0.7) * 11
      const slope = Math.atan2(sea(x + 3) - sea(x - 3), 6)
      moved(c, x, sea(x) - 0.5, slope * 0.9 + Math.sin(t * 1.7) * 0.08, () => {
        pen.part(1)
        pen.wash([1, -24, 1, -6, 13, -6], "#fff8ea", { sharp: true })
        pen.line([1, -24, 13.5, -6, 1, -6.4], { sharp: true, closed: true, w: 2 })
        pen.wash([-1.5, -19, -1.5, -6, -9, -6], "#ff4b2b", { sharp: true })
        pen.line([-1.6, -19, -9.5, -6, -1.6, -6.4], { sharp: true, closed: true, w: 2 })
        pen.line([0, -26, 0.4, -1])
        pen.wash([-13, -3, 14, -3, 8, 5, -8, 5], "#ffcf33", { sharp: true })
        pen.line([-13, -3, 14, -3.4, 8, 5, -8, 5], { sharp: true, closed: true })
      })
      const half = wide + 3
      const top: Points = []
      for (let i = 0; i <= 12; i++) top.push(50 - half + (i / 12) * half * 2, sea(50 - half + (i / 12) * half * 2))
      pen.part(2)
      pen.wash([...top, 50 + half + 2, 48, 50 + half - 3, 60, 50 + half - 7, 46, 50 + 9, 41, 50 - 8, 43, 50 - half + 7, 46, 50 - half + 3, 61, 50 - half - 2, 48], "#2f6bff")
      pen.line([50 - half + 2, 61, 50 - half - 2, 48, ...top, 50 + half + 2, 48, 50 + half - 2, 60])
      for (const k of [1, 2]) {
        const row: Points = []
        for (let i = 0; i <= 8; i++) row.push(50 - half * 0.82 + (i / 8) * half * 1.64, sea(50 - half + (i / 8) * half * 2, k))
        pen.line(row, { w: 1.7, color: k === 1 ? "#fff8ea" : INK })
      }
      pen.line([50 + half - 7, 46, 50 + 9, 41, 50 - 8, 43, 50 - half + 7, 46], { w: 2 })
    },
  },
  {
    name: "fishbowl",
    above: ({ pen, m, t, wild }) => {
      const c = m.c
      const bowl: Points = [36, -3, 28, 6, 26, 20, 33, 33, 50, 38, 67, 33, 74, 20, 72, 6, 64, -3]
      pen.part(1)
      pen.wash(bowl, "#f4fbff", { slip: 0.4, marks: false })
      const level = (x: number) => 7 + Math.sin(x * 0.22 + t * 3) * (0.8 + wild * 2.2)
      const top: Points = []
      for (let i = 0; i <= 8; i++) top.push(27.5 + (i / 8) * 45, level(27.5 + (i / 8) * 45))
      pen.wash([...top, 73.5, 20, 67, 32.5, 50, 37, 33, 32.5, 26.5, 20], "#7fd0ff", { slip: 0.4 })
      pen.line(top, { w: 1.6 })
      pen.part(2)
      pen.line([40, 35, 39, 28, 42, 22, 40, 16], { color: "#0f7a58", w: 2.4 })
      pen.line([44, 36, 45, 30, 43, 26], { color: "#0f7a58", w: 2.4 })
      const go = t * (1 + wild * 0.15)
      const way = Math.cos(go)
      const leap = wild * Math.max(0, Math.sin(t * 2.2)) * 25
      moved(c, 50 + Math.sin(go) * 12, 22 + Math.sin(t * 1.7) * 3 - leap, way * leap * -0.02, () => {
        pen.part(3)
        const tail = Math.sin(t * 11) * 2.4
        pen.wash([-7, 0, -13, -5 + tail, -11, tail * 0.5, -13, 5 + tail], "#ff7a1c", { sharp: true })
        pen.line([-7, 0, -13.5, -5 + tail, -11, tail * 0.5, -13.5, 5 + tail], { sharp: true, closed: true, w: 1.9 })
        pen.wash([-8, 0, -2, -5.6, 5, -4, 9, 0.4, 5, 4.4, -2, 5.4], "#ff7a1c")
        pen.line([-8, 0, -2, -5.6, 5, -4, 9, 0.4, 5, 4.4, -2, 5.4], { closed: true, w: 2 })
        pen.dot(4.4, -0.8, 1.5)
        pen.line([-1, -3, 0.6, 0, -1, 3], { w: 1.5 })
      }, Math.sign(way || 1) * (0.35 + 0.65 * Math.min(1, Math.abs(way) * 1.6)), 1)
      pen.part(4)
      for (let i = 0; i < 3; i++) {
        const up = loop(t * 0.45 + i * 0.37)
        pen.line([62 + i * 2 + Math.sin(t * 3 + i) * 1.4 - 1.6, 32 - up * 23, 62 + i * 2, 30.4 - up * 23, 63.6 + i * 2, 32 - up * 23, 62 + i * 2, 33.6 - up * 23], { closed: true, w: 1.2, color: "#fffaf0", shake: 0.2 })
      }
      pen.line(bowl)
      pen.line([36, -3, 50, -5.4, 64, -3, 50, -0.8], { closed: true, w: 2 })
      pen.line([31.5, 11, 31, 19, 33.6, 25], { w: 2.4, color: "#ffffff" })
    },
  },
  {
    name: "volcano",
    above: ({ pen, m, t, wild }) => {
      const c = m.c
      const push = 1 + wild * 0.55
      for (let i = 0; i < 9; i++) {
        const life = loop(t * 0.62 * (1 + wild * 0.05) + i / 9)
        const round = Math.floor(t * 0.62 + i / 9)
        const side = drift(i * 7 + round * 13, 0.5) * 1.5
        const x = 50 + side * 25 * life * push
        const y = 8 - (life * 62 * push - life * life * 66)
        pen.part(1 + i)
        const r = 3.4 * (1 - life * 0.45)
        if (y > 34 || life > 0.94) continue
        pen.dot(x, y, r + 1.1)
        pen.dot(x, y, r, i % 3 ? "#ff4b2b" : "#ffcf33")
      }
      pen.part(20)
      const hill: Points = [24, 44, 32, 32, 38, 18, 41, 8, 59, 8, 62, 19, 68, 32, 76, 44, 50, 48]
      pen.wash(hill, "#7a4a35")
      const drip = (n: number) => Math.sin(t * 1.3 + n) * 1.6
      const lava: Points = [40.5, 7, 59.5, 7, 61.5, 15, 60, 21 + drip(0), 57, 16, 54, 18, 52, 31 + drip(2), 48.6, 20, 45, 17, 43, 25 + drip(4), 40, 17]
      pen.wash(lava, "#ff4b2b", { slip: 0.5 })
      pen.line([61.5, 15, 60, 21 + drip(0), 57, 16, 54, 18, 52, 31 + drip(2), 48.6, 20, 45, 17, 43, 25 + drip(4), 40, 17], { w: 1.8 })
      pen.line([24, 45, 32, 32, 38, 18, 41, 7])
      pen.line([59, 7, 62, 19, 68, 32, 76, 45])
      moved(c, 50, 7, 0, () => {
        pen.part(30)
        pen.wash([-9, 0, 0, -2.6, 9, 0, 0, 2.4], "#ffcf33", { slip: 0.3 })
        pen.line([-9.4, 0, 0, -2.8, 9.4, 0, 0, 2.6], { closed: true, w: 2 })
      }, 1, 1 + wild * 0.5 * Math.sin(t * 20))
      pen.line([31, 41, 35, 36], { w: 1.7 })
      pen.line([65, 36, 69, 42], { w: 1.7 })
    },
  },
  {
    name: "cloud",
    above: ({ pen, m, t, wild, hair, wide }) => {
      const c = m.c
      pen.part(1)
      flat({ pen, hair, wide })
      const x = 50 + Math.sin(t * 0.8) * 5
      for (let i = 0; i < 10; i++) {
        const fall = loop(t * (1.15 + wild * 0.1) + i * 0.37)
        const at = 27 + ((i * 17) % 46)
        const y = 14 + fall * (24 + Math.abs(at - 50) * 0.35)
        pen.part(10 + i)
        if (fall < 0.88) pen.line([x - 50 + at + 1, y, x - 50 + at - 0.6, y + 6.5], { w: 2.1, color: "#1f49ff", shake: 0.3 })
        else {
          pen.line([x - 50 + at - 3.4, y + 1, x - 50 + at - 5, y - 2], { w: 1.4, color: "#1f49ff", shake: 0.2 })
          pen.line([x - 50 + at + 2, y + 1, x - 50 + at + 4, y - 2], { w: 1.4, color: "#1f49ff", shake: 0.2 })
        }
      }
      pen.part(30)
      const flash = wild * (Math.sin(t * 9) > 0.1 ? 1 : 0)
      if (flash > 0.4) {
        pen.wash([x + 3, 11, x - 5, 24, x, 24, x - 4, 36, x + 9, 20, x + 3.4, 20, x + 9, 11], "#ffe14d", { sharp: true, slip: 0.3 })
        pen.line([x + 3, 11, x - 5, 24, x, 24, x - 4, 36, x + 9, 20, x + 3.4, 20, x + 9, 11], { sharp: true, closed: true, w: 2 })
      }
      const s = 1 + Math.sin(t * 1.6) * 0.03
      moved(c, x, 6, 0, () => {
        pen.part(40)
        const puff: Points = [-22, 8, -29, 2, -24, -6, -15, -7, -10, -16, 1, -17, 8, -11, 17, -13, 24, -6, 28, 1, 22, 8, 6, 9.6, -8, 8.6]
        pen.wash(puff, mix(0, 1, wild) > 0.5 ? "#a9a6b8" : "#fffaf0")
        pen.line(puff, { closed: true })
        pen.line([-12, -4, -8, -8, -3, -7], { w: 1.7 })
        pen.line([8, -1, 13, -4, 17, -1], { w: 1.7 })
      }, s, 2 - s)
    },
  },
  {
    name: "cat",
    above: ({ pen, m, t, wild, hair, wide }) => {
      const c = m.c
      pen.part(1)
      flat({ pen, hair, wide })
      const breath = Math.sin(t * 1.8)
      const fur = hair === "#ff5a2c" ? "#efe6d8" : "#ff9b45"
      const swing = Math.sin(t * (1.6 + wild * 0.2)) * 7
      const tail: Points = [71, 27, 81, 31, 84 + swing * 0.3, 43, 80 + swing, 55, 85 + swing * 1.5, 60]
      pen.part(10)
      pen.line(tail, { w: 8.4 })
      pen.line(tail, { w: 4.2, color: fur })
      const body: Points = [27, 35, 28, 21, 40, 13 - breath, 58, 11.5 - breath * 1.3, 71, 17 - breath, 76, 28, 71, 36.6, 50, 38]
      pen.wash(body, fur)
      pen.line(body, { closed: true })
      for (const [k, x] of [58, 64, 70].entries()) pen.line([x - 1, 12.6 + k * 1.6 - breath, x + 0.6, 17 + k, x - 0.4, 20 + k], { w: 2.2 })
      const ear = Math.max(0, Math.sin(t * 2.3) * 8 - 7) * 3
      moved(c, 35, 24 - wild * 3, Math.sin(t * 0.9) * 0.04, () => {
        pen.part(30)
        const face: Points = [-13, 1, -13.6, -9, -11.4 + ear * 0.4, -16 + ear, -5, -9.6, 4, -9.8, 9.8, -16, 12.4, -8, 12.6, 2, 6, 9, -6, 9]
        pen.wash(face, fur)
        pen.line(face, { closed: true })
        if (wild > 0.45) {
          for (const x of [-5.4, 5]) {
            pen.dot(x, -1.4, 3.3)
            pen.dot(x, -1.4, 2.4, "#e7ff5c")
            pen.dot(x + m.look.x * 0.9, -1.4 + m.look.y * 0.8, 1.2)
          }
        } else {
          pen.line([-8, -1.6, -5.2, 0.5, -2.6, -1.4], { w: 1.8 })
          pen.line([2.6, -1.4, 5.2, 0.5, 8, -1.8], { w: 1.8 })
        }
        pen.part(40)
        pen.dot(0, 2.4, 1.2, "#e9417f")
        pen.line([-3, 4.6, -0.6, 5.2, 0, 3.4, 0.8, 5.2, 3, 4.5], { w: 1.4, shake: 0.4 })
        pen.line([-9, 3, -17, 1.6], { w: 1.2 })
        pen.line([-9, 4.8, -16.6, 5.8], { w: 1.2 })
        pen.line([9, 3, 16, 1.4], { w: 1.2 })
      }, 1, 1 + breath * 0.012)
      const doze = loop(t * 0.4)
      if (wild < 0.3 && m.px > 0.5) moved(c, 20 - doze * 7, 6 - doze * 17, 0.2 - doze * 0.3, () => {
        pen.part(60)
        pen.line([-2.6, -2.6, 2.6, -2.8, -2.4, 2.6, 3, 2.4], { sharp: true, w: 1.8 })
      }, 0.6 + doze * 0.9)
    },
  },
  {
    name: "cake",
    above: ({ pen, m, t, wild }) => {
      const c = m.c
      pen.part(1)
      const cream: Points = [25, 42, 24, 25, 36, 18, 50, 16.5, 64, 18, 76, 25, 75, 43, 70, 50, 66.5, 41, 61, 40, 57, 47, 53, 40, 46, 41, 42, 54, 37.4, 42, 33, 41.5, 29, 48]
      pen.wash(cream, "#ff86bf")
      pen.line(cream, { closed: true })
      for (const [i, color] of ["#fff8ea", "#1f49ff", "#ffcf33", "#fff8ea", "#ffcf33", "#1f49ff"].entries()) {
        const x = 31 + i * 7.6
        pen.line([x, 28 + ((i * 5) % 7), x + 3.4 * (i % 2 ? 1 : -1), 31 + ((i * 5) % 7)], { w: 2.6, color, shake: 0.2 })
      }
      for (const [i, x] of [37, 50, 63].entries()) {
        const top = i === 1 ? -3 : 2
        const color = ["#1f49ff", "#fff8ea", "#ffcf33"][i]
        pen.part(20 + i * 20)
        pen.wash([x - 2.5, top, x + 2.5, top, x + 2.6, 20, x - 2.6, 20], color, { sharp: true, slip: 0.4 })
        pen.line([x - 2.6, 20, x - 2.5, top, x + 2.5, top, x + 2.6, 20], { sharp: true, w: 2 })
        pen.line([x - 2, top + 7, x + 2, top + 4.6], { w: 1.4 })
        pen.line([x - 2, top + 13, x + 2, top + 10.6], { w: 1.4 })
        pen.line([x, top, x + 0.3, top - 3], { w: 1.5, shake: 0.2 })
        // The flames lean over together, and go wild when somebody is near.
        const wind = Math.sin(t * 1.9 + i * 0.5) * 0.22 + m.look.x * -0.25
        const high = 1 + Math.sin(t * 13 + i * 2) * 0.09 + wild * 0.75
        moved(c, x, top - 2.6, wind, () => {
          pen.wash([0, -12.5, 3.8, -4.4, 0, 0.6, -3.8, -4.4], "#ffcf33", { marks: false, slip: 0.4 })
          pen.line([0, -13, 3.9, -4.4, 0, 0.7, -3.9, -4.4], { closed: true, w: 1.9 })
          pen.line([0, -5.4, 0.2, -2], { w: 2.2, color: "#ff4b2b", shake: 0.2 })
        }, 1 + wild * 0.15, high)
      }
    },
  },
  {
    name: "noodles",
    above: ({ pen, m, t, wild, wide }) => {
      const c = m.c
      steam({ pen, t } as Stage, 40, 14, 17, 2)
      const pull = (0.5 - 0.5 * Math.cos(t * 1.5)) * (18 + wild * 9)
      const x = 60
      const y = 17 - pull
      for (let i = 0; i < 5; i++) {
        const at = x - 7 + i * 3.4
        const sway = Math.sin(t * 2.6 + i) * 1.4
        pen.part(10 + i)
        const strand: Points = [at, y - 1, at + sway, mix(y, 30, 0.35), at - sway * 1.2 - 1, mix(y, 30, 0.7), at - 2, 32]
        pen.line(strand, { w: 4.4 })
        pen.line(strand, { w: 2, color: "#ffdf80", shake: 1 })
      }
      const half = wide + 2
      const heap: Points = [50 - half, 38, 50 - half + 5, 27, 40, 21, 52, 22, 62, 20, 50 + half - 5, 27, 50 + half, 38, 50, 44]
      pen.part(20)
      pen.wash(heap, "#ffdf80")
      pen.line(heap.slice(0, 14))
      for (let i = 0; i < 6; i++) {
        const a = 50 - half + 6 + i * ((half * 2 - 12) / 5)
        pen.line([a - 5, 36, a - 3, 28 + (i % 2) * 3, a + 2, 27 + ((i * 3) % 4), a + 4, 33, a, 35.6], { w: 1.7 })
      }
      pen.part(40)
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const at = 50 + side * (half - 1 - i * 3.4)
        const down = 58 + ((i * 7 + (side > 0 ? 3 : 0)) % 12) - i * 5
        const strand: Points = [at - side * 2, 36, at + side * 1.4, 43, at - side + Math.sin(t * 1.8 + i + side) * 1.5, down - 6, at + Math.sin(t * 1.8 + i + side) * 2.6, down]
        pen.line(strand, { w: 4.6 })
        pen.line(strand, { w: 2.2, color: "#ffdf80" })
      }
      moved(c, x, y, -0.16 + Math.sin(t * 1.5) * 0.05, () => {
        pen.part(60)
        for (const k of [-1, 1]) {
          pen.line([-11, 1 + k * 1.8, 34, -8 + k * 4.4], { w: 5, shake: 0.4 })
          pen.line([-10, 0.8 + k * 1.8, 33, -7.8 + k * 4.4], { w: 2.2, color: "#ff4b2b", shake: 0.4 })
        }
      })
    },
  },
  {
    name: "lid",
    above: ({ pen, m, t, wild, hair, skin, wide }) => {
      const c = m.c
      const cycle = loop(t / 5.2)
      const open = Math.max(spring(clamp((cycle - 0.12) / 0.16)) * (1 - smooth(0.78, 0.84, cycle)), wild)
      const up = Math.max(spring(clamp((cycle - 0.2) / 0.2)) * (1 - smooth(0.7, 0.78, cycle)), wild)
      const half = wide - 2
      pen.part(1)
      pen.wash([50 - half, 39, 50, 34, 50 + half, 39, 50, 44], "#2a2320", { slip: 0.2, marks: false })
      // The one who lives in there.
      if (up > 0.02) {
        c.save()
        c.beginPath()
        c.rect(0, -40, 100, 80)
        c.clip()
        moved(c, 48 + Math.sin(t * 1.4) * 1.5, 47 - up * 21, Math.sin(t * 2.1) * 0.08, () => {
          pen.part(10)
          const face: Points = [0, -13, 8, -11, 11, -2, 9, 8, 0, 12, -9, 8, -11, -2, -8, -11]
          pen.wash(face, skin === "#bfe3ff" ? "#ffe08a" : "#bfe3ff")
          pen.line(face, { closed: true, w: 2.2 })
          for (const [i, x] of [-4.4, 4.4].entries()) {
            pen.dot(x, -1.6, 3.4)
            pen.dot(x, -1.6, 2.4, "#fffaf0")
            pen.dot(x + m.look.x * 1.1, -1.6 + m.look.y, 1.3 + i * 0.2)
          }
          pen.line([-2.8, 5, 0, 6.6, 3, 4.6], { w: 1.8 })
          pen.line([-1, -13, -2.4, -19, 2, -21.6], { w: 1.8 })
          pen.dot(2.4, -21.8, 2)
        })
        c.restore()
      }
      pen.part(30)
      pen.line([50 - half, 39, 50 - half * 0.4, 42.6, 50 + half * 0.4, 42.8, 50 + half, 39], { w: 2.2 })
      moved(c, 50 + half, 38, open * 1.05, () => {
        pen.part(40)
        const w = half * 2
        if (open > 0.1) {
          pen.wash([-w, 0, -w * 0.5, -3 - open * 2, 0, 0, -w * 0.5, 4 + open * 2], "#ff9ecb", { slip: 0.2, marks: false })
          pen.line([-w, 0, -w * 0.5, 4 + open * 2, 0, 0], { w: 2 })
        }
        pen.part(50)
        const cap: Points = [-w - 1, 1, -w + 2, -12, -w * 0.74, -20, -w * 0.4, -21.6, -w * 0.12, -15, 1, 1, -w * 0.5, -3]
        pen.wash(cap, hair)
        pen.line(cap, { closed: true })
        for (let i = 0; i < 4; i++) pen.line([-w * (0.82 - i * 0.2), -17 - (i % 2) * 2, -w * (0.8 - i * 0.2) + 2, -26 - ((i * 5) % 4)], { w: 2.2 })
      })
    },
  },
  {
    name: "garden",
    above: ({ pen, m, t, wild, wide }) => {
      const c = m.c
      const stems: [number, number, string, number][] = [[35, 8, "#ff86bf", 0], [51, -6, "#fff8ea", 1.6], [66, 10, "#ff4b2b", 3]]
      for (const [i, [x, y, color, shift]] of stems.entries()) {
        const sway = Math.sin(t * 1.5 + shift) * (3 + wild * 3) + m.look.x * 3
        const top = y - wild * 6
        pen.part(1 + i * 20)
        pen.line([x, 36, x - sway * 0.2, 28, x + sway * 0.5, (top + 34) / 2, x + sway, top], { w: 3, color: "#0f7a58" })
        pen.wash([x + sway * 0.2, 26, x + 6, 19, x + 10, 21, x + 5, 27], "#0f7a58", { slip: 0.3 })
        pen.line([x + sway * 0.2, 26, x + 6, 19, x + 10, 21, x + 5, 27], { closed: true, w: 1.6 })
        moved(c, x + sway, top, Math.sin(t * 0.8 + shift) * 0.3 + t * wild * 0.2, () => {
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * tau
            const [px, py] = [Math.cos(a) * 6.2, Math.sin(a) * 6.2]
            const petal: Points = [px * 0.35, py * 0.35, px - py * 0.42, py + px * 0.42, px * 1.62, py * 1.62, px + py * 0.42, py - px * 0.42]
            pen.wash(petal, color, { slip: 0.3, marks: false })
            pen.line(petal, { closed: true, w: 1.7, shake: 0.5 })
          }
          pen.dot(0, 0, 4.2)
          pen.dot(0, 0, 2.9, "#ffcf33")
        }, i === 1 ? 1.1 : 0.92)
      }
      const half = wide + 1
      const grass: Points = []
      for (let i = 0; i <= 12; i++) {
        const x = 50 - half + (i / 12) * half * 2
        grass.push(x, 37 - (i % 2 ? 9 + ((i * 7) % 5) : 0) * (0.7 + 0.3 * Math.sin((i / 12) * Math.PI)) + Math.sin(t * 2 + i) * 0.7)
      }
      pen.part(70)
      pen.wash([...grass, 50 + half - 2, 46, 50, 42, 50 - half + 2, 46], "#74c93f", { sharp: true })
      pen.line([50 - half + 1, 46, ...grass, 50 + half - 1, 46], { sharp: true, w: 2.2 })
      // A bee in a hurry.
      const bee = t * 1.25
      const [bx, by] = [50 + Math.sin(bee) * 34, 4 + Math.sin(bee * 2) * 12]
      moved(c, bx, by, Math.cos(bee * 2) * 0.35 * Math.sign(Math.cos(bee)), () => {
        pen.part(90)
        const flap = Math.sin(t * 40) * 1.6
        pen.wash([0, -2, -4, -8 + flap, 1, -9 + flap, 2.6, -3], "#fffaf0", { slip: 0, marks: false })
        pen.line([0, -2, -4, -8 + flap, 1, -9 + flap, 2.6, -3], { closed: true, w: 1.4 })
        pen.wash([-5.4, 0, -1, -3.8, 4, -3, 6, 0.4, 3, 3.6, -2, 3.6], "#ffcf33", { slip: 0.3, marks: false })
        pen.line([-5.4, 0, -1, -3.8, 4, -3, 6, 0.4, 3, 3.6, -2, 3.6], { closed: true, w: 1.8 })
        pen.line([-1.4, -3.2, -1, 3], { w: 1.8 })
        pen.line([1.8, -3, 2, 3], { w: 1.8 })
      }, Math.cos(bee) > 0 ? 1 : -1, 1)
    },
  },
  {
    name: "planets",
    behind: (s) => orbit(s, -1),
    above: (s) => {
      const { pen, hair, wide, t, m } = s
      pen.part(1)
      tufts({ pen, hair, wide }, Math.sin(t * 1.4))
      orbit(s, 1)
      for (let i = 0; i < 4; i++) {
        const glow = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.8)
        const [x, y, r] = [[19, 6, 4.4], [80, -4, 5], [50, -14, 3.4], [88, 26, 3.4]][i]
        moved(m.c, x, y, t * 0.4 * (i % 2 ? 1 : -1), () => {
          pen.part(60 + i)
          pen.line([-r, 0, r, 0], { w: 1.8, color: "#fffaf0", shake: 0.2 })
          pen.line([0, -r, 0, r], { w: 1.8, color: "#fffaf0", shake: 0.2 })
        }, 0.35 + glow * 0.75)
      }
    },
  },
  {
    name: "nest",
    above: ({ pen, m, t, wild, wide }) => {
      const c = m.c
      for (const [i, x] of [39, 60].entries()) {
        const call = Math.max(Math.max(0, Math.sin(t * 2.1 + i * 2.4)) ** 2, wild * (0.6 + 0.4 * Math.sin(t * 14 + i * 2)))
        moved(c, x, 25 - call * 6 + i * 2, Math.sin(t * 1.7 + i * 2) * 0.14 + m.look.x * 0.2, () => {
          pen.part(1 + i * 30)
          const body: Points = [-9.4, 10, -9.6, -4, -4, -12, 4, -12, 9.6, -4, 9.4, 10]
          pen.wash(body, i ? "#86c8ff" : "#ffdf52")
          pen.line(body)
          pen.line([-1.6, -12, -3, -17, 0.4, -15.4, 2, -18.4, 2, -12], { w: 1.7 })
          pen.dot(-4.4, -4.6, 1.6)
          pen.dot(4.8, -4.8, 1.6)
          const gape = call * 5.6
          pen.wash([-4.6, 0, 0, -3 - gape * 0.7, 4.6, 0, 0, 3 + gape], "#ff7a1c", { sharp: true, slip: 0.2, marks: false })
          pen.line([-4.6, 0, 0, -3 - gape * 0.7, 4.6, 0, 0, 3 + gape], { sharp: true, closed: true, w: 1.8 })
          if (gape > 1.5) pen.wash([-3, 0, 0, -gape * 0.6, 3, 0, 0, gape * 0.8], "#a81238", { sharp: true, slip: 0, marks: false })
        }, 1, 1 + call * 0.12)
      }
      const half = wide + 4
      const nest: Points = [50 - half, 25, 50 - half * 0.5, 30, 50, 31, 50 + half * 0.5, 30, 50 + half, 25, 50 + half - 1, 36, 50 + half - 6, 45, 50, 45, 50 - half + 6, 45, 50 - half + 1, 36]
      pen.part(70)
      pen.wash(nest, "#a4693a")
      for (let i = 0; i < 9; i++) {
        const y = 28 + ((i * 5) % 14)
        const from = 50 - half - 3 + ((i * 11) % 16)
        const to = 50 + half + 3 - ((i * 7) % 18)
        pen.line([from, y - 2 + (i % 3) * 2, 40, y + 5 - (i % 4), 58, y + 5 - (i % 3) * 2, to, y - 3 + ((i * 3) % 6)], { w: i % 3 ? 2.1 : 2.5, color: i % 4 === 1 ? "#e6b479" : INK })
      }
      if (wild > 0.4) for (const [i, x] of [22, 78].entries()) {
        const rise = loop(t * 0.9 + i * 0.5)
        pen.part(90 + i * 4)
        pen.dot(x, 10 - rise * 18, 2.4)
        pen.line([x + 2, 10 - rise * 18, x + 2.4, 0 - rise * 18, x + 6, 3 - rise * 18], { w: 1.8 })
      }
    },
  },
  {
    name: "toast",
    above: ({ pen, m, t, wild, hair, wide }) => {
      const c = m.c
      const cycle = loop(t / 2.6)
      const jump = cycle < 0.62 ? 4 * (cycle / 0.62) * (1 - cycle / 0.62) : 0
      const half = wide - 1
      pen.part(1)
      pen.wash([50 - half * 0.8, 34, 50, 31, 50 + half * 0.8, 34, 50, 38], "#2a2320", { slip: 0.2, marks: false })
      for (const i of [0, 1]) {
        const high = jump * (i ? 27 : 34) * (1 + wild * 0.2)
        const turn = (i ? -1 : 1) * (cycle < 0.62 ? smooth(0, 0.62, cycle) * tau * (wild > 0.4 ? 1 : 0) + Math.sin(cycle * 10) * 0.12 * jump : 0)
        c.save()
        c.beginPath()
        c.rect(-20, -60, 140, 96)
        c.clip()
        moved(c, 41 + i * 18 + (i ? 1 : -1) * jump * 5, 31 - high - (cycle >= 0.62 ? Math.sin(clamp((cycle - 0.62) / 0.12) * Math.PI) * -3 : 0), turn, () => {
          pen.part(10 + i * 20)
          const slice: Points = [-7, 9, -7.4, -2, -9.4, -6, -7, -11, 0, -12, 7, -11, 9.4, -6, 7.4, -2, 7, 9]
          pen.wash(slice, "#c97a35")
          pen.wash(slice.map((n) => n * 0.72), "#ffe0a3", { slip: 0.3, marks: false })
          pen.line(slice, { closed: true })
          pen.dot(-2.6, -3.6, 1.2)
          pen.dot(3, -3.8, 1.2)
          pen.line(jump > 0.35 ? [-2.4, 0.4, 0, 4, 2.6, 0.2] : [-2.4, 0.6, 0, 1.6, 2.6, 0.4], { w: 1.6, closed: jump > 0.35 })
        })
        c.restore()
      }
      pen.part(60)
      const front: Points = [50 - half - 2, 44, 50 - half, 35, 50 - half * 0.5, 37.6, 50, 38.6, 50 + half * 0.5, 37.6, 50 + half, 35, 50 + half + 2, 44, 50 + half - 4, 49, 50 + 12, 45, 50 - 6, 47, 50 - half + 4, 49]
      pen.wash(front, hair)
      pen.line(front, { closed: true })
      pen.line([50 - half, 35, 50 - half * 0.5, 31.6, 50, 30.4, 50 + half * 0.5, 31.6, 50 + half, 35], { w: 2 })
    },
  },
]

/** Hair combed flat, for heads with something hanging over them. */
function flat({ pen, hair, wide }: Pick<Stage, "pen" | "hair" | "wide">) {
  const h = wide + 1
  const p: Points = [50 - h, 55, 50 - h - 0.6, 42, 50 - h * 0.6, 33, 50, 31, 50 + h * 0.6, 33, 50 + h + 0.6, 42, 50 + h, 54, 50 + h - 5, 46, 50 + 8, 41.6, 50 - 4, 44, 50 - h + 7, 45]
  pen.wash(p, hair)
  pen.line(p, { closed: true })
}
function tufts({ pen, hair, wide }: Pick<Stage, "pen" | "hair" | "wide">, lean: number) {
  const h = wide + 1
  const p: Points = [50 - h, 52]
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI
    const far = i % 2 ? 1.3 : 0.98
    p.push(50 + Math.cos(a) * h * far + (i % 2 ? lean * 1.6 : 0), 45 + Math.sin(a) * 15 * far)
  }
  p.push(50 + h, 52, 50 + h - 5, 45, 50 + 10, 43, 50 + 2, 46, 50 - 8, 42, 50 - h + 6, 45)
  pen.wash(p, hair, { sharp: true })
  pen.line(p, { closed: true, sharp: true })
}
function orbit({ pen, m, t, wild, wide }: Stage, side: number) {
  const c = m.c
  const [rx, ry] = [wide + 21, 11]
  moved(c, 50, 29, -0.3 + Math.sin(t * 0.6) * 0.08, () => {
    pen.part(side > 0 ? 20 : 120)
    const ring: Points = []
    for (let i = 0; i <= 8; i++) ring.push(Math.cos((i / 8) * Math.PI) * rx, Math.sin((i / 8) * Math.PI) * ry * side)
    pen.line(ring, { w: 1.7 })
    for (let i = 0; i < 3; i++) {
      const a = t * (1.1 + wild * 0.1) + (i / 3) * tau
      if (Math.sign(Math.sin(a) || 1) !== side) continue
      const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry]
      const size = 1 + Math.sin(a) * 0.22
      pen.part((side > 0 ? 30 : 130) + i * 8)
      if (i === 0) {
        pen.dot(x, y, 8.6 * size)
        pen.dot(x, y, 6.9 * size, "#ff4b2b")
        pen.line([x - 4.4, y - 1.6, x + 1, y + 0.6, x + 5.4, y - 1.4], { w: 1.6 })
        pen.line([x - 3.6, y + 2.6, x + 1, y + 3.8, x + 4, y + 2.6], { w: 1.5 })
      } else if (i === 1) {
        pen.dot(x, y, 7 * size)
        pen.dot(x, y, 5.4 * size, "#7fd0ff")
        pen.line([x - 12.5, y + 4, x, y + 2.4, x + 12.5, y - 3.6], { w: 2.2 })
      } else {
        pen.dot(x, y, 5 * size)
        pen.dot(x, y, 3.5 * size, "#fffaf0")
      }
    }
  })
}

function face(s: Stage) {
  const { pen, m, t, skin, head, wide, high, eyes, nose, mouth, sides, beard, hair, extra, brows, seed, wild } = s
  const [ox, oy] = [m.look.x * 3.2, m.look.y * 2]
  const outline = head.map((n, i) => (i % 2 ? 60 + n * high : 50 + n * wide))
  const paper = "#fffdf6"

  // Ears, then the head over them.
  pen.part(1)
  for (const k of [-1, 1]) {
    const x = 50 + k * (wide - 0.6) - ox * 0.4
    const ear: Points = [x - k * 2, 54, x + k * 4.4, 53, x + k * 5, 60, x - k * 1.6, 63]
    pen.wash(ear, skin, { slip: 0.5, marks: false })
    pen.line(ear, { w: 2.1 })
  }
  pen.part(10)
  pen.wash(outline, skin)
  pen.line(outline, { closed: true })

  pen.part(20)
  if (sides === 1) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = 50 + k * (wide + 2 - i * 1.7)
    const lock: Points = [x - k * 3, 41, x + k * 1.6, 52, x + k * (1 + Math.sin(t * 1.3 + i) * 0.6), 68, x + k * (3 - i * 0.6) + Math.sin(t * 1.3 + i) * 1.4, 84 - ((i * 5) % 7)]
    pen.line(lock, { w: 5.4 })
    pen.line(lock, { w: 2.9, color: hair })
  }
  if (sides === 2) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
    const [x, y] = [50 + k * (wide + 2.4 - (i % 2)), 46 + i * 7.4]
    pen.dot(x, y, 5.4)
    pen.dot(x, y, 3.8, hair)
  }
  if (sides === 3) for (const k of [-1, 1]) {
    const swing = Math.sin(t * 2 + k) * 1.6 - ox * 0.5
    const tail: Points = [50 + k * wide, 50, 50 + k * (wide + 9), 50, 50 + k * (wide + 13) + swing, 62, 50 + k * (wide + 9) + swing * 1.6, 75, 50 + k * (wide + 5) + swing, 63]
    pen.wash(tail, hair)
    pen.line(tail, { closed: true })
    pen.line([50 + k * (wide + 1.6), 48, 50 + k * (wide + 3), 55], { w: 3, color: "#ff4b2b" })
  }

  // The chin, before the mouth.
  pen.part(50)
  if (beard === 1) {
    const b: Points = [50 - wide * 0.94, 62, 50 - wide * 0.5, 68, 50, 66.5, 50 + wide * 0.5, 68, 50 + wide * 0.94, 62, 50 + wide * 0.8, 80, 50 + 7, 91, 50 - 6, 92, 50 - wide * 0.82, 80]
    pen.wash(b, hair)
    pen.line(b, { closed: true })
    for (let i = 0; i < 5; i++) pen.line([36 + i * 7, 81 + (i % 2) * 3, 37 + i * 6.6, 87 + (i % 2) * 2], { w: 1.6, color: hair === "#2a2320" ? "#8a7a6c" : INK })
  } else if (beard === 2 && m.px > 0.45) for (let i = 0; i < 13; i++) {
    const a = 0.35 + (i / 12) * (Math.PI - 0.7)
    const far = 0.8 - (i % 2) * 0.16
    const [x, y] = [50 + Math.cos(a) * wide * far, 63 + Math.sin(a) * (high - 4) * far]
    pen.line([x, y, x + 0.5, y + 2.4], { w: 1.4, shake: 0.1 })
  }

  // Eyes.
  const blinkAt = loop((t + (seed % 40) / 10) / 3.7)
  const shut = m.calm ? 0 : Math.max(0, 1 - Math.abs(blinkAt - 0.96) / 0.028)
  const gap = 9.6 + (seed % 3) * 0.7
  const y = 57 + oy
  const wow = wild * 0.22
  for (const k of [-1, 1]) {
    const x = 50 + k * gap + ox
    pen.part(80 + (k + 1) * 10)
    moved(m.c, x, y, 0, () => {
      const [lx, ly] = [m.look.x * 2.2, m.look.y * 2]
      if (eyes === 0) {
        const r = k < 0 ? 6.8 : 5.8
        pen.dot(0, 0, r + 1.3)
        pen.dot(0, 0, r - 0.6, paper)
        pen.dot(lx, ly, 2.7)
      } else if (eyes === 1) pen.dot(lx * 0.5, ly * 0.5, 2.9)
      else if (eyes === 2) {
        pen.dot(0, 0, 7)
        pen.dot(0, 0, 5, paper)
        pen.dot(lx, 1 + ly * 0.7, 2.6)
        const lid: Points = [-6.4, 0.4, -5, -5.4, 0, -7, 5, -5.4, 6.4, 0]
        pen.wash(lid, skin, { slip: 0, marks: false })
        pen.line([-6.8, 0.4 - wild * 3, 0, -0.2 - wild * 4, 6.8, 0 - wild * 3], { w: 2.3 })
      } else if (eyes === 3) {
        pen.dot(0, 0, 7.2, "#fffdf6")
        pen.line([0, -7.6, 7.8, 0, 0, 7.8, -7.8, 0], { closed: true, w: 2.4 })
        pen.dot(lx, ly, 2.8)
        pen.line(k < 0 ? [7.8, -1, gap, -2.4, gap * 2 - 7.8, -1] : [7.8, -1, 14, -2.6], { w: 2.1 })
      } else if (eyes === 4) {
        pen.dot(lx * 0.6, ly * 0.5, 3.1)
        for (const a of [-0.75, 0, 0.75]) pen.line([k * 1 + Math.sin(a) * 3.4 + k, -3.4, k * 2.4 + Math.sin(a) * 6.4 + k, -7.4 + Math.abs(a) * 1.6], { w: 1.7, shake: 0.2 })
      } else pen.line([-4.8, 1.6, 0, -3.4, 4.8, 1.4], { w: 2.7 })
    }, 1 + wow, (1 + wow) * (eyes === 5 ? 1 : 1 - shut * 0.88))
    pen.part(120 + k * 4)
    const lift = -10.6 - wild * 3.4 + oy * 0.5 + (eyes === 1 || eyes === 5 ? 3.4 : 0)
    if (brows === 1) pen.line([x - 5.4, 57 + lift + (k > 0 ? -0.6 : 1.4), x, 57 + lift - 2, x + 5.4, 57 + lift + (k > 0 ? 1.4 : -0.6)], { w: 3.1 })
    if (brows === 2) pen.line([x - 5, 57 + lift + k * 1.8, x + 5, 57 + lift - k * 1.8], { w: 4.2, color: hair === "#efe6d8" ? INK : hair })
  }

  // Nose, a little closer to us than the rest of the face.
  const [nx, ny] = [50 + ox * 1.45, 64 + oy * 1.25]
  pen.part(140)
  if (nose === 0) pen.line([nx - 1, ny - 6, nx + 5, ny + 2, nx - 1.4, ny + 3])
  if (nose === 1) {
    const big: Points = [nx - 2.6, ny - 5, nx - 5.6, ny + 1.6, nx, ny + 5, nx + 5.8, ny + 1.4, nx + 2.6, ny - 5]
    pen.wash(big, "#ff8f80", { slip: 0.7 })
    pen.line(big)
  }
  if (nose === 2) pen.line([nx - 3.8, ny - 1, nx - 3, ny + 3, nx, ny + 2, nx + 3.4, ny + 3.2, nx + 4, ny - 1])
  if (nose === 3) pen.line([nx + 1, ny - 7, nx - 5.4, ny + 3, nx + 2.6, ny + 3], { sharp: true })
  if (nose === 4) {
    pen.dot(nx - 2.2, ny + 1, 1.2)
    pen.dot(nx + 2.2, ny + 0.8, 1.2)
  }

  pen.part(160)
  if (extra === 1) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) pen.line([50 + ox + k * 14.6 + i * 2.4 - 4.4, 69 + oy, 50 + ox + k * 14.6 + i * 2.4 - 1.8, 65.6 + oy], { w: 1.7, color: "#ff5a6e", shake: 0.3 })
  if (extra === 2 && m.px > 0.45) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) pen.dot(50 + ox + k * (11 + (i % 2) * 4), 65 + oy + Math.floor(i / 2) * 3 + (i % 2), 0.9, "#a5532a")
  if (extra === 3) for (const k of [-1, 1]) {
    pen.dot(50 + k * (wide + 2.6) - ox * 0.4, 67 + Math.sin(t * 3 + k) * 0.6, 3.2)
    pen.dot(50 + k * (wide + 2.6) - ox * 0.4, 67 + Math.sin(t * 3 + k) * 0.6, 1.9, "#ffcf33")
  }

  // Mouth. Any of them falls open when things get wild.
  const [mx, my] = [50 + ox * 1.1, 74.5 + oy]
  const say = "#8f1430"
  pen.part(180)
  if (wild > 0.35 || mouth === 3) {
    const open = mouth === 3 ? 0.7 + wild * 0.6 : wild
    const laugh: Points = [mx - 8, my - 2.4, mx, my - 1.4, mx + 8, my - 2.8, mx + 5, my + 2 + open * 4, mx, my + 3.4 + open * 5, mx - 5, my + 2 + open * 4]
    pen.wash(laugh, say, { slip: 0.3, marks: false })
    pen.wash([mx - 4, my + 2.6 + open * 3, mx, my + 1 + open * 3, mx + 4, my + 2.6 + open * 3, mx, my + 3 + open * 5], "#ff7a8c", { slip: 0.2, marks: false })
    pen.line(laugh, { closed: true })
  } else if (mouth === 0) pen.line([mx - 8, my - 1.4, mx - 3, my + 2.6, mx + 3, my + 2.4, mx + 8.4, my - 2.4])
  else if (mouth === 1) {
    const grin: Points = [mx - 9, my - 2.6, mx, my - 2, mx + 9, my - 3, mx + 7, my + 4, mx, my + 5.4, mx - 7, my + 4]
    pen.wash(grin, paper, { slip: 0.3, marks: false })
    pen.line(grin, { closed: true })
    pen.line([mx - 8, my + 1.2, mx + 8, my + 1], { w: 1.6 })
    for (const x of [-4.4, 0, 4.4]) pen.line([mx + x, my - 2, mx + x + 0.3, my + 4.6], { w: 1.6 })
  } else if (mouth === 2) {
    pen.line([mx - 6.4, my, mx - 1, my + 1.6, mx + 7, my - 3.2])
    pen.line([mx + 6, my - 5, mx + 8.4, my - 1.6], { w: 1.8 })
  } else if (mouth === 4) {
    pen.wash([mx - 1, my + 0.8, mx + 5, my + 0.4, mx + 5.4, my + 6.4, mx + 2, my + 8.4, mx - 1, my + 6], "#ff6f86", { slip: 0.3, marks: false })
    pen.line([mx - 1, my + 0.8, mx - 1, my + 6, mx + 2, my + 8.4, mx + 5.4, my + 6.4, mx + 5, my + 0.4], { w: 2 })
    pen.line([mx - 8, my - 1, mx, my + 1, mx + 8, my - 1.6])
  } else pen.line([mx - 8, my, mx - 4.6, my - 2, mx - 1.6, my + 1.4, mx + 1.6, my - 1.6, mx + 4.6, my + 1.2, mx + 8, my - 1], { w: 2.4 })
}

function body({ pen, skin, cloth, shirt }: Stage) {
  pen.part(1)
  const neck: Points = [42, 78, 41.6, 92, 58.4, 92, 58, 78]
  pen.wash(neck, skin, { sharp: true, slip: 0.4 })
  pen.line([42, 78, 41.4, 92])
  pen.line([58, 78, 58.8, 92])
  const top: Points = [14, 112, 18, 98, 32, 92, 42, 89.5, 50, 94, 58, 89.5, 68, 92, 82, 98, 86, 112]
  pen.wash(top, cloth)
  const mark = cloth === "#2a2320" || cloth === "#1f49ff" || cloth === "#0f7a58" ? "#fff4e2" : INK
  if (shirt === 0) for (const y of [96, 102]) pen.line([16, y + 5, 34, y + 1, 50, y + 2, 66, y + 1, 84, y + 5], { w: 2.8, color: mark })
  if (shirt === 1) for (let i = 0; i < 7; i++) pen.dot(22 + i * 9.4, 99 + (i % 2) * 3.4, 1.7, mark)
  pen.line(top)
  if (shirt === 2) {
    const roll: Points = [39.6, 85, 50, 88, 60.4, 85, 61, 92, 50, 95.6, 39, 92]
    pen.wash(roll, cloth, { slip: 0.4 })
    pen.line(roll, { closed: true })
  }
  if (shirt === 3) {
    pen.line([44, 93, 43, 99], { w: 1.8, color: mark })
    pen.line([56, 93, 57, 99], { w: 1.8, color: mark })
  }
}

/** Which of the ideas belongs to a name, and the person under it. */
function meet(name: string, mind?: DoodleMind) {
  const { next, from } = chooser(name, "doodle")
  const idea = ideas.find((i) => i.name === mind) ?? from(ideas)
  const ground = from(grounds)
  const beard = next() < 0.3 ? 1 + Math.floor(next() * 2) : 0
  const person: Person = {
    seed: hash(name) % 9973,
    skin: from(skins.filter((s) => s !== ground)),
    cloth: from(cloths),
    hair: from(hairs),
    head: from(heads),
    wide: 22 + next() * 4,
    high: 23.5 + next() * 2.5,
    eyes: Math.floor(next() * 6),
    nose: Math.floor(next() * 5),
    mouth: Math.floor(next() * 6),
    sides: beard ? 0 : Math.floor(next() * 5),
    beard,
    shirt: Math.floor(next() * 4),
    extra: Math.floor(next() * 5),
    brows: Math.floor(next() * 3),
  }
  // Their own hair and things made of hair would fight.
  if (["sea", "noodles", "cake"].includes(idea.name)) person.sides = 0
  return { idea, ground, person }
}

function scene(name: string, mind?: DoodleMind): Scene {
  const { idea, person } = meet(name, mind)
  const pen = new Pen(person.seed)
  return (m) => {
    const { c, t, tap, look, near } = m
    // Pressed, it goes wild for a moment.
    const wild = clamp(Math.max(near, tap < 1.6 ? 1 - smooth(1.1, 1.6, tap) : 0))
    const stage: Stage = { ...person, pen, m, t, wild }
    const jump = tap < 0.6 ? Math.sin((tap / 0.6) * Math.PI) : 0
    pen.begin(c, m.px, m.calm ? 0 : Math.floor(t * 7) % 4, clamp(m.age / 0.9))
    c.save()
    pen.part(0)
    // Everything hangs on the shoulders: the head tips over them, and the thing on top a little more.
    const zoom = m.px < 0.6 ? 1.1 : 1
    c.translate(50, 100)
    c.scale(zoom, zoom)
    c.translate(-50, -98 + Math.sin(t * 1.5) * 0.7)
    body(stage)
    c.translate(50, 88)
    c.rotate(Math.sin(t * 0.9) * 0.035 + look.x * 0.07)
    c.scale(1 + jump * 0.05, 1 - jump * 0.08 + Math.sin(t * 1.5) * 0.006)
    c.translate(-50, -88)
    pen.start(1)
    idea.behind?.(stage)
    pen.start(2)
    face(stage)
    c.translate(50, 38)
    c.rotate(Math.sin(t * 0.9 - 0.7) * 0.03 + look.x * 0.03)
    c.translate(-50, -38)
    pen.start(3)
    idea.above(stage)
    c.restore()
  }
}

export const doodleMinds = ["sea", "fishbowl", "volcano", "cloud", "cat", "cake", "noodles", "lid", "garden", "planets", "nest", "toast"] as const
export type DoodleMind = (typeof doodleMinds)[number]

export interface DoodleAvatarProps extends AvatarProps {
  /** What goes on above the head. Without it, the name decides. */
  mind?: DoodleMind
}

/** A person drawn with a pen, with something going on above their head. The drawing never sits still, and gets wild when you come near. */
export function DoodleAvatar({ name, label = name, motion = "always", contained = false, mind, className, style, ...props }: DoodleAvatarProps) {
  const { box, canvas } = useAvatar({ id: `${name}/${mind ?? ""}`, make: () => scene(name, mind), label, motion, contained })
  const { ground } = React.useMemo(() => meet(name, mind), [name, mind])
  return (
    <span data-slot="doodle-avatar" {...box} style={{ backgroundColor: ground, ...style }} className={cn("relative inline-block size-12 shrink-0 rounded-full align-middle", className)} {...props}>
      <canvas {...canvas} />
    </span>
  )
}
