"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { chance, ink, paper, type Point } from "@/registry/empty/hooks/engrave"
import { clamp, fit, mix, Spring, tau, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const CARDS = 38
const HERE = 10
const [WIDE, HIGH, DEEP] = [132, 84, 4.4]

function Picture({ query }: { query: string }) {
  const box = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const s = React.useRef({ t: 0, word: null as string | null, taps: 0, at: new Spring(0, 46, 11.5), lean: Array.from({ length: CARDS }, () => new Spring(0.05, 260, 19)), clock: 0 }).current

  usePicture(box, (dt, finger, calm) => {
    const el = canvas.current
    const c = el?.getContext("2d")
    if (!el || !c) return
    const [w, h, k] = fit(el, 2.5)
    if (s.word !== query || s.taps !== finger.tapped) Object.assign(s, { word: query, taps: finger.tapped, t: 0 })
    s.t = calm ? 99 : s.t + dt
    s.clock += dt

    // To the back of the drawer, to the front, and then to the right place.
    const goal = s.t < 0.5 ? CARDS + 3 : s.t < 0.95 ? 2 : finger.over && s.t > 1.9 ? mix(2, CARDS - 2, clamp(finger.x * 1.2 - 0.1)) : HERE - 0.7 + Math.sin(s.clock * 0.55) * 0.25
    s.at.pull = s.t < 0.95 ? 90 : 46
    if (calm) s.at.now = HERE - 0.7
    else s.at.to(goal, dt)

    const small = Math.min(w / 284, h / 228)
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, w, h)
    c.setTransform(k * small, 0, 0, k * small, (w / 2) * k, (h / 2) * k)
    c.translate(-62, 71)
    c.lineJoin = c.lineCap = "round"
    const hair = Math.max(0.55, 0.72 / small)
    // x to the right, y up, z away from you.
    const at = (x: number, y: number, z: number) => [(x - WIDE / 2) + z * 0.56 + 21, -y - z * 0.4] as const
    const { color, ground, mark, font, path, plate, stroke } = ink(c, hair)
    const END = CARDS * DEEP + 16
    const [L, R, RIM] = [-7, WIDE + 7, 46]
    // The inside of the drawer: its back and its far wall, shaded with lines.
    plate([at(L, 0, END), at(R, 0, END), at(R, RIM, END), at(L, RIM, END)])
    plate([at(L, 0, -6), at(L, RIM, -6), at(L, RIM, END), at(L, 0, END)])
    for (let y = 3; y < RIM; y += 2.6) stroke([at(L, y, 0), at(L, y, END)], hair * 0.7, 0.55)

    // Cards, from the back to the front.
    for (let j = CARDS - 1; j >= 0; j--) {
      const lean = s.lean[j]
      const away = j - s.at.now
      // Those in front of the hand lie towards you, those behind it lean back.
      const near = Math.exp(-(away * away) / 90)
      const want = away < 0 ? -(0.06 + 0.98 * near) : 0.08 + 0.3 * near
      // The front of the drawer holds them, though the first ones hang over it a little.
      const least = -Math.atan((j * DEEP + 12) / 51)
      if (calm) lean.now = Math.max(want, least)
      else lean.to(Math.max(want, least), dt)
      // Where yours should be, there is nothing.
      if (j > HERE && j < HERE + 9) continue
      const z = j * DEEP + 6
      const a = Math.max(lean.now, least)
      const mine = j === HERE
      const tall = HIGH
      const [top, over] = [tall * Math.cos(a), tall * Math.sin(a)]
      const point = (x: number, n: number) => at(x, top * n, z + over * n)
      if (mine) {
        // A guide, with a tab that stands up over the others.
        const [t0, t1] = [WIDE * 0.3, WIDE * 0.7]
        plate([point(0, 0), point(WIDE, 0), point(WIDE, 1), point(t1 + 3, 1), point(t1, 1.13), point(t0, 1.13), point(t0 - 3, 1), point(0, 1)], hair * 1.5)
      } else plate([point(0, 0), point(WIDE, 0), point(WIDE, 1), point(0, 1)], hair * (j % 7 === 3 ? 1.25 : 0.95))
      if (j === HERE + 9) {
        // The first card after the gap stands in the shade.
        for (let i = 0; i < 74; i++) {
          const n = i / 74
          stroke([point(0, n), point(WIDE, n)], hair * (0.35 + 1.5 * (1 - n) ** 1.6), 0.85)
        }
      }
      // The edge of the paper catches a second line, as in an engraving.
      if (!mine && small > 0.55) stroke([point(1.5, 0.985), point(WIDE - 1.5, 0.985)], hair * 0.5, 0.5)
      // What is written on it. It only shows on the cards that stand open.
      const next = j === 0 ? 1 : clamp((s.lean[j].now - s.lean[j - 1].now) * 1.8 + (j - 1 < s.at.now && j >= s.at.now - 1 ? 0.4 : 0))
      if (small > 0.4 && (next > 0.02 || j < 1 || mine)) {
        const o = point(0, 1)
        const u = point(0, 0)
        c.save()
        c.transform(1, 0, (u[0] - o[0]) / tall, (u[1] - o[1]) / tall, o[0], o[1])
        if (mine) {
          c.fillStyle = color
          let size = 15
          c.font = `500 ${size}px ${font}`
          const wide = c.measureText(query).width
          size = Math.min(15, (15 * (WIDE - 24)) / wide)
          c.font = `500 ${size}px ${font}`
          c.textAlign = "left"
          c.fillText(query, 11, 17)
          c.fillStyle = mark
          c.fillRect(0, 25, WIDE, Math.max(1, hair))
          c.fillStyle = color
          c.globalAlpha = 0.6
          for (let l = 0; l < 2; l++) c.fillRect(11, 35 + l * 8, WIDE - 22, hair * 0.7)
        } else {
          c.fillStyle = color
          c.globalAlpha = 0.75
          const r = (n: number) => chance(j + n * 6.1)
          c.fillRect(9, 9, 26 + r(1) * 40, hair * 1.7)
          c.globalAlpha = 0.45
          for (let l = 0; l < 5; l++) c.fillRect(9, 18 + l * 7, (WIDE - 20) * (0.5 + r(l + 2) * 0.5), hair * 0.7)
        }
        c.restore()
      }
    }
    // The near wall seen from outside, and the front.
    plate([at(R, -4, -6), at(R, RIM, -6), at(R, RIM, END), at(R, -4, END)], hair * 1.2)
    for (let i = 0; i < 90; i++) {
      const z = -4 + i * ((END + 2) / 90)
      stroke([at(R, -2.5, z), at(R, RIM - 1.5, z)], hair * (0.45 + 0.75 * (0.5 + 0.5 * Math.sin(i * 0.16 + 2)) ** 2), 0.8)
    }
    plate([at(L, -4, -6), at(R, -4, -6), at(R, RIM + 5, -6), at(L, RIM + 5, -6)], hair * 1.8)
    plate([at(L, RIM + 5, -6), at(R, RIM + 5, -6), at(R, RIM + 5, 0), at(L, RIM + 5, 0)], hair)
    // Turned wood: lines that part around the handle.
    c.save()
    path([at(L, -4, -6), at(R, -4, -6), at(R, RIM + 5, -6), at(L, RIM + 5, -6)])
    c.clip()
    for (let i = 0; i < 21; i++) {
      const y = -2.6 + i * 2.6
      const p: Point[] = []
      for (let x = L; x <= R; x += 3) {
        const [dx, dy] = [(x - WIDE / 2) / 25, (y - 15) / 9]
        p.push(at(x, y + Math.exp(-dx * dx) * Math.exp(-dy * dy * 0.4) * Math.sign(dy || 1) * 5 + Math.sin(x * 0.05 + i * 0.35) * 0.7, -6))
      }
      stroke(p, hair * (0.5 + 0.45 * Math.abs(Math.sin(i * 1.7))), 0.6)
    }
    c.restore()
    // A frame for the label, and the pull.
    const [lx, ly] = at(WIDE / 2, 36, -6)
    c.beginPath()
    c.roundRect(lx - 29, ly - 7.5, 58, 15, 2)
    c.fillStyle = ground
    c.fill()
    c.lineWidth = hair * 1.3
    c.strokeStyle = color
    c.stroke()
    if (small > 0.4) {
      c.fillStyle = color
      c.font = `500 8px ${font}`
      c.textAlign = "center"
      const first = (query.trim()[0] ?? "a").toUpperCase()
      c.fillText(`${first}a to ${first}z`, lx, ly + 2.8)
    }
    const [px, py] = at(WIDE / 2, 13, -6)
    for (let i = 0; i < 7; i++) {
      c.beginPath()
      c.ellipse(px, py, 9.5 - i * 1.25, 9.5 - i * 1.25, 0, 0, tau)
      if (!i) { c.fillStyle = ground; c.fill() }
      c.lineWidth = hair * (i ? 0.7 : 1.5)
      c.globalAlpha = i ? 0.8 : 1
      c.stroke()
    }
    c.globalAlpha = 1
  }, query)

  return (
    <div ref={box} className="size-full touch-pan-y">
      <canvas ref={canvas} aria-hidden="true" className={cn("size-full", paper)} />
    </div>
  )
}

export interface CardDrawerProps extends EmptyStateProps {
  /** What was looked for. It stands on the guide card, and behind that there is a gap. */
  query: string
}

/** No results: a drawer of an old catalogue is leafed through to where your card should stand. Move across it to leaf yourself. */
export function CardDrawer({ query, ...props }: CardDrawerProps) {
  return <EmptyState alt={`A drawer of cards, with a gap behind “${query}”`} picture={<Picture query={query} />} {...props} />
}
