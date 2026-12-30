"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** Room around the card for the bump, in pixels. */
const room = 18

const scene = (radius: number, line: string) => (): Scene => {
  let run = 0
  let swell = 0
  return ({ c, w, h, t, dt, p, known, end, ink, calm }) => {
    const [W, H] = [w - room * 2, h - room * 2]
    const r = Math.min(radius, W / 2, H / 2)
    const [flatX, flatY, arc] = [W - r * 2, H - r * 2, (r * tau) / 4]
    const round = 2 * (flatX + flatY) + arc * 4
    /** A place on the edge, clockwise from the middle of the top, and which way is out. */
    const edge = (n: number) => {
      let s = (((n % 1) + 1) % 1) * round + flatX / 2
      if (s >= round) s -= round
      for (let side = 0; side < 4; side++) {
        const flat = side % 2 ? flatY : flatX
        const turn = (side * tau) / 4
        const [ux, uy] = [Math.cos(turn), Math.sin(turn)]
        const corner = [[r, 0], [W, r], [W - r, H], [0, H - r]][side]
        if (s <= flat) return [corner[0] + ux * s, corner[1] + uy * s, uy, -ux]
        s -= flat
        if (s <= arc) {
          const a = turn - tau / 4 + s / r
          const middle = [[W - r, r], [W - r, H - r], [r, H - r], [r, r]][side]
          return [middle[0] + Math.cos(a) * r, middle[1] + Math.sin(a) * r, Math.cos(a), Math.sin(a)]
        }
        s -= arc
      }
      return [r, 0, 0, -1]
    }
    if (!known && !end) run += dt * mix(0.1, 0.34, 0.5 + 0.5 * Math.sin(t * 1.7)) * clamp(900 / round, 0.5, 1.6)
    const head = known || (end && !run) ? p : run
    // It sinks back in at the end, and the whole card breathes out once.
    swell = calm ? 0 : mix(swell, end ? 0 : 1, 1 - Math.exp(-dt * (end ? 14 : 6)))
    const high = Math.min(room - 6, 11) * swell * (1 + 0.12 * Math.sin(t * 9))
    const wide = 15
    const sigh = end ? 5 * Math.sin(clamp(end / 0.5) * Math.PI) * (1 - clamp(end / 0.5) * 0.4) : 0
    const place = (n: number) => {
      let far = Math.abs(n - head) % 1
      far = Math.min(far, 1 - far) * round
      const [x, y, ox, oy] = edge(n)
      const out = high * Math.exp(-((far / wide) ** 2)) + sigh
      return [room + x + ox * out, room + y + oy * out]
    }
    const steps = Math.ceil(round / 3)
    const outline = new Path2D()
    for (let i = 0; i < steps; i++) {
      const [x, y] = place(i / steps)
      if (i) outline.lineTo(x, y)
      else outline.moveTo(x, y)
    }
    outline.closePath()
    c.fillStyle = ink
    c.fill(outline)
    // What it has been past is marked along the edge.
    c.lineWidth = 3
    c.lineCap = c.lineJoin = "round"
    c.strokeStyle = line
    const fade = calm && end ? 0 : 1 - smooth(0.25, 0.8, end)
    const stroke = (from: number, to: number) => {
      const many = Math.max(1, Math.ceil(((to - from) * round) / 3))
      c.beginPath()
      for (let i = 0; i <= many; i++) {
        const [x, y] = place(mix(from, to, i / many))
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.stroke()
    }
    if (known || end) {
      c.globalAlpha = fade
      if (p > 0.002) stroke(end && !known ? head - p : 0, end && !known ? head : p)
    } else for (let i = 0; i < 10; i++) {
      c.globalAlpha = (1 - i / 10) ** 1.6
      stroke(head - ((i + 1) * 15) / round, head - (i * 15) / round)
    }
  }
}

export interface RugCardProps extends Omit<LoaderProps, "children"> {
  children?: React.ReactNode
  /** The colour of the card, as a text colour class. */
  surface?: string
  /** The colour of the line along the edge. */
  line?: string
  /** The roundness of the corners, in pixels. */
  radius?: number
}

/** A card with something running round under its edge while it works. */
export function RugCard({ progress, done, label, onFinished, surface = "text-card", line = "#2f6bff", radius = 28, className, children, ...props }: RugCardProps) {
  const make = React.useMemo(() => scene(radius, line), [radius, line])
  const { box, canvas } = useLoader(make, { progress, done, label, onFinished }, { ending: 0.85, still: { t: 0, p: 0.4 } })
  return (
    <div data-slot="rug-card" aria-busy={!done} className={cn("relative isolate p-6", className)} {...props}>
      <div {...box} className="absolute -z-10" style={{ inset: -room }}>
        <canvas {...canvas} className={cn(canvas.className, surface)} />
      </div>
      {children}
    </div>
  )
}
