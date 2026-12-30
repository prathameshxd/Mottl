"use client"

import { cn } from "@/lib/utils"
import { clamp, random, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const DROPS = 40
const inks = ["#1b2a8f", "#ff5a36", "#fff4dc", "#4aa8ff", "#ffc02e", "#1b2a8f", "#ff8fb3"]

interface Drop { ink: string; points: number[] }

function scene(seed: number): Scene {
  const next = random(seed)
  const drops: Drop[] = []
  const hands = Array.from({ length: 6 }, (_, i) => {
    const turn = i * 2.4 + next() * 0.8
    return [Math.cos(turn) * (0.12 + i * 0.085), Math.sin(turn) * (0.12 + i * 0.085)]
  })
  // Where each one falls, and how big it gets, as parts of the dish.
  const plan = Array.from({ length: DROPS }, (_, i) => {
    // A few steady hands: drops that fall on the same spot turn into rings.
    const [x, y] = hands[i % hands.length]
    return { x: x + (next() - 0.5) * 0.05, y: y + (next() - 0.5) * 0.05, size: 0.13 + 0.1 * next(), ink: inks[Math.floor(next() * inks.length)] }
  })
  /** How much of its size each has reached, as an area. */
  const grown: number[] = []
  // The same colour twice in one spot would make one big blot.
  plan.forEach((drop, i) => {
    while (drop.ink === plan[i - hands.length]?.ink) drop.ink = inks[Math.floor(next() * inks.length)]
  })
  let fallen = 0
  let combed = 0

  /** Ink never mixes: a new drop pushes everything else aside, and each keeps its area. */
  const push = (points: number[], x: number, y: number, size: number) => {
    for (let i = 0; i < points.length; i += 2) {
      const dx = points[i] - x
      const dy = points[i + 1] - y
      const by = Math.sqrt(1 + (size * size) / Math.max(1e-6, dx * dx + dy * dy))
      points[i] = x + dx * by
      points[i + 1] = y + dy * by
    }
  }
  /** Edges that got stretched need more points to stay round. */
  const refine = (points: number[], most: number) => {
    const fine: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      const [x, y] = [points[i], points[i + 1]]
      const j = (i + 2) % points.length
      const parts = Math.min(6, Math.ceil(Math.hypot(points[j] - x, points[j + 1] - y) / most))
      for (let k = 0; k < parts; k++) fine.push(x + ((points[j] - x) * k) / parts, y + ((points[j + 1] - y) * k) / parts)
    }
    return fine
  }
  /** A needle pulled through the surface drags along what is close to its path. */
  const comb = (at: number, across: boolean, pull: number) => {
    const [side, along] = across ? [1, 0] : [0, 1]
    for (const { points } of drops) for (let i = 0; i < points.length; i += 2) points[i + along] += pull * Math.exp(-Math.abs(points[i + side] - at) * 9)
  }

  return ({ c, w, h, t, dt, p, end, out, touch, calm }) => {
    const r = Math.min(w, h) / 2
    const due = p * DROPS
    // Without motion each drop lands at its full size.
    const first = calm ? 1 : 0.02
    while (fallen < Math.min(DROPS, Math.floor(due) + (p < 1 ? 1 : 0))) {
      const { x, y, size, ink } = plan[fallen++]
      for (const drop of drops) push(drop.points, x, y, size * first)
      const points: number[] = []
      for (let i = 0; i < 72; i++) points.push(x + Math.cos((i / 72) * tau) * size * first, y + Math.sin((i / 72) * tau) * size * first)
      drops.push({ ink, points })
      grown.push((first * size) ** 2)
      for (const drop of drops) if (drop.points.length < 1600) drop.points = refine(drop.points, 0.05)
    }
    // Drops open up over a moment, the way ink does when it touches water.
    drops.forEach((_, i) => {
      const full = plan[i].size ** 2
      if (grown[i] >= full) return
      const more = Math.min(full - grown[i], Math.max(full * 0.004, (full - grown[i]) * (1 - Math.exp(-Math.max(dt, 0.001) * 6))))
      const { x, y } = plan[i]
      for (let k = 0; k < drops.length; k++) {
        if (k !== i) push(drops[k].points, x, y, Math.sqrt(more))
        else {
          const by = Math.sqrt((grown[i] + more) / grown[i])
          const own = drops[k].points
          for (let j = 0; j < own.length; j += 2) {
            own[j] = x + (own[j] - x) * by
            own[j + 1] = y + (own[j + 1] - y) * by
          }
        }
      }
      grown[i] += more
    })
    if (touch.on && (touch.dx || touch.dy)) {
      const [x, y] = [(touch.x - w / 2) / r, (touch.y - h / 2) / r]
      const [mx, my] = [clamp(touch.dx / r, -0.2, 0.2), clamp(touch.dy / r, -0.2, 0.2)]
      for (const { points } of drops) for (let i = 0; i < points.length; i += 2) {
        const near = Math.exp(-Math.hypot(points[i] - x, points[i + 1] - y) * 6)
        points[i] += mx * near
        points[i + 1] += my * near
      }
    }
    // The ending: nine needles, up and down in turn, draw the drops into feathers.
    if (end) {
      if (!combed) for (const drop of drops) drop.points = refine(drop.points, 0.025)
      const goal = smooth(0, 1.3, end)
      const by = goal - combed
      combed = goal
      for (let i = -4; i <= 4; i++) comb(i * 0.23, true, (i % 2 ? 1 : -1) * by * 0.42)
    }

    c.translate(w / 2, h / 2)
    c.scale(r, r)
    c.beginPath()
    c.arc(0, 0, 0.98, 0, tau)
    c.clip()
    c.globalAlpha = 1 - smooth(0, 1, out)
    c.scale(1 + out * 0.5, 1 + out * 0.5)
    for (const { ink, points } of drops) {
      c.fillStyle = ink
      c.beginPath()
      for (let i = 0; i < points.length; i += 2) {
        // The dish is never quite still.
        const x = points[i] + Math.sin(points[i + 1] * 3 + t * 0.7) * 0.022
        const y = points[i + 1] + Math.cos(points[i] * 3.4 + t * 0.6) * 0.022
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.fill()
    }
  }
}

/** Ink dropped on water. Each drop pushes the others aside, and a comb turns them into marbled paper. Pull a finger through it. */
export function Marbling({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 11, ending: 1.7, leave: 0.9 })
  return (
    <div data-slot="marbling" {...box} className={cn("relative touch-pan-y size-64 overflow-hidden rounded-full bg-[#dff1ff]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
