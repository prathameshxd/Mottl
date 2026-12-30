"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const REACH = 50
const SIDE = REACH * 2 + 3
const CELLS = SIDE * SIDE
/** The six neighbours on a grid of hexagons. */
const beside = [1, -1, SIDE, -SIDE, SIDE - 1, 1 - SIDE]

/** How damp the air is, and how much new water arrives. Every pair grows another kind of flake. */
const weather = [[0.46, 0.0002], [0.5, 0.0005], [0.7, 0.001], [0.7, 0.004], [0.45, 0.002], [0.71, 0.0002], [0.55, 0.003], [0.73, 0.002], [0.69, 0.003]]

/**
 * Grows the way ice does (Reiter's model, 2005): a cell next to ice keeps the water that reaches it, all others pass
 * theirs on. The weather decides between plates, ferns and stars.
 */
function crystal(seed: number) {
  const next = random(seed)
  const [damp, gain] = weather[Math.floor(next() * weather.length)]
  const air = damp + (next() - 0.5) * 0.012
  const water = new Float32Array(CELLS).fill(air)
  const flow = new Float32Array(CELLS)
  const near = new Uint8Array(CELLS)
  const middle = (REACH + 1) * SIDE + REACH + 1
  const list: { x: number; y: number; far: number; cell: number }[] = []
  const inside: number[] = []
  for (let row = 1; row < SIDE - 1; row++) for (let col = 1; col < SIDE - 1; col++) {
    const [a, b] = [col - REACH - 1, row - REACH - 1]
    if (Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)) <= REACH) inside.push(row * SIDE + col)
  }
  let far = 0
  const freeze = (cell: number) => {
    const [a, b] = [(cell % SIDE) - REACH - 1, Math.floor(cell / SIDE) - REACH - 1]
    const [x, y] = [a + b / 2, b * 0.866]
    const out = Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b))
    far = Math.max(far, out)
    list.push({ x, y, far: Math.hypot(x, y), cell })
  }
  const ice = new Uint8Array(CELLS)
  ice[middle] = 1
  water[middle] = 1
  freeze(middle)
  const step = () => {
    near.fill(0)
    for (const { cell } of list) {
      near[cell] = 1
      for (const n of beside) near[cell + n] = 1
    }
    for (const cell of inside) {
      let sum = 0
      for (const n of beside) sum += near[cell + n] ? 0 : water[cell + n]
      flow[cell] = (near[cell] ? 0 : water[cell]) * 0.5 + sum / 12
    }
    for (const cell of inside) {
      water[cell] = near[cell] ? water[cell] + gain + flow[cell] : flow[cell]
      if (water[cell] >= 1 && !ice[cell]) {
        ice[cell] = 1
        freeze(cell)
      }
    }
  }
  return { list, water, step, far: () => far }
}

function scene(seed: number): Scene {
  const flake = crystal(seed)
  let turn = 0
  return ({ c, w, h, t, dt, p, end, out, dark, calm }) => {
    const goal = 1 + p * (REACH - 3)
    for (let i = 0; i < (calm ? 1400 : 9) && flake.far() < goal; i++) flake.step()
    const size = Math.min(w, h)
    turn += dt * (0.12 + out * 2)
    const melt = smooth(0, 1, out)
    const unit = (size * 0.47) / REACH
    c.translate(w / 2, h / 2 + melt * melt * size * 0.3)
    c.rotate(turn)
    // It tips a little, so that the light runs over it.
    const tip = 0.94 + 0.06 * Math.cos(t * 0.8)
    c.scale(tip * (1 - melt), 1 - melt)
    const gleam = end ? mix(-1.3, 1.6, smooth(0, 1.1, end)) * REACH : -1e3
    const shades: Path2D[] = Array.from({ length: 6 }, () => new Path2D())
    const cell = Math.max(unit * 0.62, 0.5)
    for (const { x, y, cell: id } of flake.list) {
      // Ice that has had more time is thicker, and thicker ice is brighter.
      // Where cells touch on all sides there is a rib.
      let shade = clamp((flake.water[id] - 1) * 1.1) * 2.2
      let sides = 0
      for (const n of beside) sides += flake.water[id + n] >= 1 ? 1 : 0
      if (sides > 3) shade += 1
      if (sides > 5) shade += 1
      if (Math.abs(x + y * 0.4 - gleam) < 5) shade = 5
      shades[Math.min(5, Math.round(shade))].rect(x * unit - cell, y * unit - cell, cell * 2, cell * 2)
    }
    const tones = dark ? ["#5f8fd6", "#83b4ee", "#a9d2fb", "#cfe8ff", "#eaf6ff", "#ffffff"] : ["#62a5f6", "#3d86f2", "#2568e8", "#184fce", "#113ca6", "#a8e6ff"]
    shades.forEach((path, i) => {
      c.fillStyle = tones[i]
      c.fill(path)
    })
    if (end && end < 1) {
      c.fillStyle = dark ? "#ffffff" : "#2a6be6"
      for (let i = 0; i < 6; i++) {
        const far = REACH * unit * 1.02
        const s = Math.sin(clamp((end - 0.35) / 0.6) * Math.PI) * size * 0.022
        c.save()
        c.rotate((i / 6) * tau)
        c.translate(far, 0)
        c.beginPath()
        c.moveTo(s * 2, 0)
        c.quadraticCurveTo(0, 0, 0, s * 2)
        c.quadraticCurveTo(0, 0, -s * 2, 0)
        c.quadraticCurveTo(0, 0, 0, -s * 2)
        c.quadraticCurveTo(0, 0, s * 2, 0)
        c.fill()
        c.restore()
      }
    }
  }
}

/** A snowflake that grows by the rules of real ice. No two waits get the same one. */
export function Snowflake({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { loop: 8, ending: 1.3, leave: 0.9, still: { t: 0, p: 0.8 } })
  return (
    <div data-slot="snowflake" {...box} className={cn("relative size-64", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
