"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, smooth, spring, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** Seconds one jump takes, with the landing. */
const beat = 0.62
/** The corners of a tick, from left to right. */
const tick = [[-1.35, 0.1], [-0.4, 1], [1.45, -1]]

function scene(): Scene {
  return ({ c, w, h, t, p, known, end, ink, calm }) => {
    const r = Math.min(w / 9.4, h / 6)
    const gap = r * 3.1
    // When it is done the game stops where it was, and the dots walk to their corners.
    const time = calm ? 0 : t - end
    const jump = Math.floor(time / beat)
    const n = time / beat - jump
    const over = smooth(0.14, 0.8, n)
    const floor = h / 2 + r * 1.9
    const go = calm && end ? 1 : spring(clamp(end / 0.75))
    const at: number[][] = []
    c.fillStyle = c.strokeStyle = ink
    for (let k = 0; k < 3; k++) {
      const place = (((k - jump) % 3) + 3) % 3
      const jumper = place === 0
      const x = jumper ? mix(-1, 1, over) : place - 1 - over
      const up = jumper ? Math.sin(Math.PI * over) : 0
      // It crouches first, stretches in the air and lands heavily. The others duck when it passes over them.
      const crouch = jumper ? smooth(0, 0.12, n) * (1 - smooth(0.12, 0.24, n)) + smooth(0.76, 0.84, n) * (1 - smooth(0.84, 1, n)) : 0
      const speed = jumper ? Math.abs(Math.cos(Math.PI * over)) * Math.sin(Math.PI * clamp((n - 0.14) / 0.66)) : 0
      const duck = jumper ? 0 : Math.max(0, 1 - Math.abs(over * 2 - 1 - x) * 1.5) * Math.sin(Math.PI * over)
      const flat = (1 - crouch * 0.34 - duck * 0.3 + speed * 0.22) * (1 - go) + go
      const corner = tick[jumper ? (over > 0.5 ? 2 : 0) : clamp(Math.round(x) + 1, 0, 2)]
      const px = mix(w / 2 + x * gap, w / 2 + corner[0] * r * 1.9, go)
      const py = mix(floor - up * r * 2.6 - r * flat, h / 2 + corner[1] * r * 1.45, go)
      at.push([px, py])
      c.globalAlpha = known ? mix(0.25, 1, clamp(p * 3 - k)) : 1
      c.beginPath()
      c.ellipse(px, py, r / Math.sqrt(flat), r * flat, 0, 0, 7)
      c.fill()
    }
    // One line joins the three corners.
    const line = calm && end ? 1 : smooth(0.3, 0.68, end)
    if (!line) return
    at.sort((a, b) => a[0] - b[0])
    c.globalAlpha = 1
    c.lineWidth = r * 2
    c.lineCap = c.lineJoin = "round"
    c.beginPath()
    c.moveTo(at[0][0], at[0][1])
    const [first, second] = [clamp(line / 0.35), clamp((line - 0.35) / 0.65)]
    c.lineTo(mix(at[0][0], at[1][0], first), mix(at[0][1], at[1][1], first))
    if (second) c.lineTo(mix(at[1][0], at[2][0], second), mix(at[1][1], at[2][1], second))
    c.stroke()
  }
}

/** Three dots that jump over each other. When it's done they become the three corners of a tick. For a line of text or a chat. */
export function Leapfrog({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 0.95, still: { t: 0, p: 1 } })
  return (
    <div data-slot="leapfrog" {...box} className={cn("relative h-7 w-10 shrink-0", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
