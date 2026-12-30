"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const THREADS = 37
const ROWS = 40
const BIT = 12
const wool = ["#ffc93c", "#e8344e", "#fff3dc", "#15807a", "#1e2a78"]

/** The pattern: diamonds inside diamonds, with a zigzag between them. */
const colour = (x: number, y: number) => {
  const a = Math.abs(x - (THREADS - 1) / 2)
  const row = y % 20
  if (row < 3) return row === 1 ? 2 : 0
  const b = Math.abs(row - 11)
  const d = Math.abs((a % 18) - 0) + b
  const e = Math.abs((a % 18) - 9) + b
  const near = Math.min(d, e + 1)
  return near < 2 ? 0 : near < 4 ? 1 : near < 6 ? 2 : near < 8 ? 3 : 4
}

function scene(): Scene {
  const cloth = document.createElement("canvas")
  cloth.width = THREADS * BIT
  cloth.height = ROWS * BIT
  const pen = cloth.getContext("2d")!
  let woven = 0
  const weave = (row: number, upTo: number) => {
    const y = (ROWS - 1 - row) * BIT
    for (let i = 0; i < THREADS; i++) {
      const place = row % 2 ? THREADS - 1 - i : i
      if (i > upTo) break
      const over = (place + row) % 2
      const x = place * BIT
      pen.fillStyle = "rgb(0 0 0 / 0.5)"
      pen.fillRect(x, y, BIT, BIT)
      pen.fillStyle = wool[colour(place, row)]
      pen.beginPath()
      if (over) pen.roundRect(x - 2.5, y + 0.6, BIT + 5, BIT - 1, 5)
      else pen.roundRect(x + 0.6, y - 1.5, BIT - 1.2, BIT + 3, 5)
      pen.fill()
      pen.fillStyle = over ? "rgb(255 255 255 / 0.2)" : "rgb(0 0 0 / 0.13)"
      if (over) pen.fillRect(x, y + 2.4, BIT, 2)
      else pen.fillRect(x + 0.6, y, BIT - 1.2, BIT)
    }
  }

  return ({ c, w, h, t, p, end, out }) => {
    const at = Math.min(ROWS, p * ROWS)
    while (woven < Math.floor(at)) weave(woven++, THREADS)
    const side = woven < ROWS ? at - woven : 0
    const wide = Math.min(w * 0.74, h * 0.8)
    const tall = wide * (ROWS / THREADS) * 0.94
    const [left, bottom] = [(w - wide) / 2, h / 2 + tall / 2 + h * 0.01]
    const row = tall / ROWS
    const edge = bottom - at * row
    const gap = wide / THREADS
    const away = end ? smooth(0, 0.45, end) : 0
    const top = h * 0.045

    c.lineCap = "round"
    if (away < 1) {
      c.globalAlpha = 1 - away
      // Two sets of threads take turns: one half up, one half down, and the shuttle runs between them.
      const turn = woven % 2 ? 1 : 0
      const change = smooth(0, 0.22, side)
      for (let half = 0; half < 2; half++) {
        const up = half === turn ? change : 1 - change
        c.strokeStyle = up > 0.5 ? "#fff3dc" : "#d2a878"
        c.lineWidth = Math.max(0.7, gap * mix(0.2, 0.34, up))
        c.beginPath()
        for (let i = half; i < THREADS; i += 2) {
          const x = left + (i + 0.5) * gap
          const pull = (up - 0.5) * gap * 0.55
          c.moveTo(x, edge + row)
          c.quadraticCurveTo(x + pull, (edge + top) / 2, x, top)
        }
        c.stroke()
      }
      for (const [y, long] of [[top, 1.16], [bottom + h * 0.022, 1.16]]) {
        c.strokeStyle = "#7a3b16"
        c.lineWidth = h * 0.04
        c.beginPath()
        c.moveTo(w / 2 - (wide * long) / 2, y)
        c.lineTo(w / 2 + (wide * long) / 2, y)
        c.stroke()
        c.strokeStyle = "#a75a28"
        c.lineWidth = h * 0.011
        c.beginPath()
        c.moveTo(w / 2 - (wide * long) / 2, y - h * 0.008)
        c.lineTo(w / 2 + (wide * long) / 2, y - h * 0.008)
        c.stroke()
      }
    }
    c.globalAlpha = 1

    // The cloth. Off the loom it hangs free, and moves.
    const drawn = Math.floor(at)
    if (drawn > 0) {
      const free = end ? smooth(0.25, 0.8, end) : 0
      const fall = out * out * h * 1.2
      const strips = free ? 48 : 1
      const high = drawn * row
      c.globalAlpha = 1 - smooth(0.6, 1, out)
      for (let i = 0; i < strips; i++) {
        const n = i / strips
        const wave = free * (0.75 + 0.25 * Math.exp(-end))
        const phase = n * 9 - t * 3.2
        const y = Math.sin(phase) * h * 0.016 * wave
        const x = left + n * wide
        c.drawImage(cloth, (i * cloth.width) / strips, (ROWS - drawn) * BIT, cloth.width / strips, drawn * BIT, x, bottom - high + y + fall, wide / strips + 0.6, high)
        if (!free) continue
        c.fillStyle = Math.cos(phase) > 0 ? `rgb(255 255 255 / ${0.2 * wave * Math.cos(phase)})` : `rgb(0 0 0 / ${-0.26 * wave * Math.cos(phase)})`
        c.fillRect(x, bottom - high + y, wide / strips, high)
        // The cut ends of the threads make a fringe.
        c.strokeStyle = "#fff3dc"
        c.lineWidth = Math.max(1, gap * 0.34)
        c.beginPath()
        for (const [from, to] of [[bottom + y, h * 0.045], [bottom - high + y, -h * 0.045]]) {
          c.moveTo(x + wide / strips / 2, from)
          c.lineTo(x + wide / strips / 2 + Math.sin(phase + i) * 2.5, from + to * free)
        }
        c.stroke()
      }
      c.globalAlpha = 1
    }

    if (p < 1 && !end) {
      // The shuttle flies across and leaves its thread behind. Then the comb beats the row down.
      const fly = smooth(0.08, 0.82, side)
      const right = woven % 2 === 0
      const from = right ? left - gap : left + wide + gap
      const x = right ? mix(left - gap * 2, left + wide + gap * 2, fly) : mix(left + wide + gap * 2, left - gap * 2, fly)
      const beat = Math.sin(clamp((side - 0.82) / 0.18) * Math.PI)
      const y = edge - row * 2.2
      c.strokeStyle = wool[colour(Math.floor(((x - left) / wide) * THREADS), woven)] ?? wool[0]
      c.lineWidth = Math.max(1.2, row * 0.62)
      c.beginPath()
      c.moveTo(from, bottom - woven * row - row * 0.4)
      c.quadraticCurveTo((from + x) / 2, mix(edge, y, 0.3), x, y)
      c.stroke()
      const long = gap * 5.2
      c.fillStyle = "#1e2a78"
      c.beginPath()
      c.moveTo(x - long, y)
      c.quadraticCurveTo(x - long * 0.3, y - row * 1.7, x, y - row * 1.7)
      c.quadraticCurveTo(x + long * 0.3, y - row * 1.7, x + long, y)
      c.quadraticCurveTo(x + long * 0.3, y + row * 1.7, x, y + row * 1.7)
      c.quadraticCurveTo(x - long * 0.3, y + row * 1.7, x - long, y)
      c.fill()
      c.fillStyle = "#ffc93c"
      c.beginPath()
      c.ellipse(x, y, long * 0.36, row * 0.75, 0, 0, tau)
      c.fill()
      const comb = Math.max(top + row * 4, edge - row * mix(8.5, 0.6, beat))
      c.strokeStyle = "#7a3b16"
      c.lineWidth = row * 0.34
      c.beginPath()
      for (let i = 0; i <= THREADS; i++) {
        c.moveTo(left + i * gap, comb)
        c.lineTo(left + i * gap, comb - row * 2.4)
      }
      c.stroke()
      c.lineWidth = row * 1.1
      c.beginPath()
      c.moveTo(left - gap, comb - row * 2.8)
      c.lineTo(left + wide + gap, comb - row * 2.8)
      c.stroke()
    }
  }
}

/** A cloth woven row by row. The shuttle carries the thread, the comb beats it down, and the finished piece comes off the loom. */
export function Loom({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 26, ending: 1.4, leave: 0.8, still: { t: 1, p: 0.55 } })
  return (
    <div data-slot="loom" {...box} className={cn("relative size-72 rounded-3xl bg-[#f2683c]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
