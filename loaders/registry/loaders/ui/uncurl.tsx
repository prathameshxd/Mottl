"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

function scene(): Scene {
  // How straight the strip is: 0 is a ring, 1 is a bar. It moves like a strip of steel.
  let [open, speed] = [0, 0]
  // The inked stretch, as parts of the strip.
  let [tail, head] = [0, 0.2]
  let fresh = true
  return ({ c, w, h, t, dt, p, known, end, ink, calm }) => {
    const thick = clamp(Math.min(w, h) * 0.1, 2.5, 10)
    const length = Math.min(w * 0.97 - thick, (h / 1.22 - thick) * Math.PI)
    if (calm || (fresh && known)) {
      open = known && !end ? 1 : 0
      ;[tail, head] = end ? [0, 1] : known ? [0, p] : [0, 0.3]
    } else if (known || p > 0) {
      // The ink runs home to the start of the strip before the ring opens.
      const home = Math.round(tail)
      const ease = 1 - Math.exp(-dt * 9)
      tail += (home - tail) * ease
      head += (home + p - head) * (open > 0.6 || end ? 1 - Math.exp(-dt * 16) : ease)
    } else if (open < 0.02) {
      tail += dt * (0.75 + 0.55 * Math.sin(t * 3.1))
      head = tail + 0.34 + 0.24 * Math.sin(t * 3.1 + 1.9)
    }
    fresh = false
    if (!calm) {
      const goal = known && !end && Math.abs(tail - Math.round(tail)) < 0.06 ? 1 : 0
      speed += ((goal - open) * (goal ? 95 : 170) - speed * (goal ? 11 : 17)) * dt
      open += speed * dt
      if (open < 0) [open, speed] = [0, -speed * 0.2]
    }
    const bend = (tau / length) * (1 - open)
    const radius = length / tau
    // How far down the middle of the strip has to be, to keep the whole shape in the middle.
    const reach = Math.abs(bend) < 1e-4 ? 0 : (1 - Math.cos(Math.min(Math.PI, Math.abs(bend * length) / 2))) / bend
    const base = h / 2 + reach / 2
    const point = (n: number) => {
      const s = (n - 0.5) * length
      return Math.abs(bend) < 1e-4 ? [w / 2 + s, base] : [w / 2 + Math.sin(s * bend) / bend, base - (1 - Math.cos(s * bend)) / bend]
    }
    const pop = end ? 1 + 0.12 * Math.sin(clamp((end - 0.42) / 0.3) * Math.PI) : 1
    c.translate(w / 2, h / 2)
    c.scale(pop, pop)
    c.translate(-w / 2, -h / 2)
    c.lineCap = c.lineJoin = "round"
    c.lineWidth = thick
    c.strokeStyle = ink
    const line = (from: number, to: number) => {
      c.beginPath()
      const steps = Math.max(2, Math.ceil((to - from) * 72))
      for (let i = 0; i <= steps; i++) {
        const [x, y] = point(mix(from, to, i / steps))
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.stroke()
    }
    c.globalAlpha = 0.16
    line(0, 1)
    c.globalAlpha = 1
    const from = tail - Math.floor(tail + 1e-6)
    const to = from + Math.max(0, head - tail)
    if (to - from > 0.002) {
      line(Math.max(0, from), Math.min(1, to))
      if (to > 1.001) line(0, Math.min(from, to - 1))
    }
    const mark = calm && end ? 1 : smooth(0.4, 0.75, end)
    if (!mark) return
    const size = radius * 0.42 * spring(clamp((end - 0.4) / 0.5) || (calm ? 1 : 0))
    c.lineWidth = Math.min(thick, radius * 0.2)
    c.beginPath()
    c.moveTo(w / 2 - size * 0.95, h / 2 + size * 0.1)
    c.lineTo(w / 2 - size * 0.25, h / 2 + size * 0.75)
    c.lineTo(w / 2 + size, h / 2 - size * 0.7)
    c.stroke()
  }
}

/** A spinner until it knows how far it is. Then the ring snaps open into a progress bar, and curls up again around a tick. */
export function Uncurl({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.1 })
  return (
    <div data-slot="uncurl" {...box} className={cn("relative h-24 w-64 max-w-full shrink-0", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
