"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const FLIES = 46

function scene(seed: number): Scene {
  const next = random(seed)
  const flies = Array.from({ length: FLIES }, () => ({
    x: 0.04 + next() * 0.92, y: 0.1 + next() * 0.68, near: 0.55 + next() * 0.65, wander: next() * tau, pace: 0.5 + next(), phase: next() * tau, beat: tau * (0.72 + (next() - 0.5) * 0.34), px: 0, py: 0,
  }))
  const blades = Array.from({ length: 90 }, (_, i) => ({ x: (i + next()) / 90, tall: 0.1 + next() ** 2 * 0.24, lean: (next() - 0.5) * 0.09, back: i % 2 === 0, sway: next() * tau }))
  const glow = document.createElement("canvas")
  glow.width = glow.height = 128
  const pen = glow.getContext("2d")!
  const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
  light.addColorStop(0, "rgb(250 255 200 / 1)")
  light.addColorStop(0.07, "rgb(236 255 120 / 0.95)")
  light.addColorStop(0.2, "rgb(205 245 60 / 0.42)")
  light.addColorStop(0.5, "rgb(150 220 50 / 0.12)")
  light.addColorStop(1, "rgb(120 200 40 / 0)")
  pen.fillStyle = light
  pen.fillRect(0, 0, 128, 128)

  return ({ c, w, h, t, dt, p, known, end, touch, calm }) => {
    // Each one hears the others. The nearer to done, the better it listens (Kuramoto's model, 1975).
    let [sx, sy] = [0, 0]
    for (const fly of flies) {
      sx += Math.cos(fly.phase)
      sy += Math.sin(fly.phase)
    }
    const together = Math.hypot(sx, sy) / FLIES
    const beat = Math.atan2(sy, sx)
    const listen = end ? 14 : known || p ? 0.2 + 6.5 * smooth(0.1, 0.92, p) : 2.6 + 2.6 * Math.sin(t * 0.42 - 1.2)
    const unit = Math.min(w, h)
    let bright = 0
    c.globalCompositeOperation = "source-over"

    for (const fly of flies) {
      fly.phase += (fly.beat * (end ? 1.35 : 1) + listen * together * Math.sin(beat - fly.phase)) * dt
      const n = ((fly.phase % tau) + tau) % tau / tau
      const flash = calm ? (Math.sin(fly.wander * 9) > 0.1 - p ? 0.85 : 0) : Math.min(1, n * 14) * Math.exp(-n * 5.2) * 1.5
      bright += flash / FLIES
      let [x, y] = [fly.x * w + Math.sin(t * 0.37 * fly.pace + fly.wander) * unit * 0.085 + Math.sin(t * 0.9 * fly.pace + fly.wander * 3) * unit * 0.025, fly.y * h + Math.cos(t * 0.43 * fly.pace + fly.wander * 2) * unit * 0.075]
      // They come to a finger.
      const pull = touch.on ? 1 - Math.exp(-dt * 1.8) : 1 - Math.exp(-dt * 0.9)
      fly.px += ((touch.on ? (touch.x - x) * 0.72 : 0) - fly.px) * pull
      fly.py += ((touch.on ? (touch.y - y) * 0.72 : 0) - fly.py) * pull
      x += fly.px
      y += fly.py
      const size = unit * 0.3 * fly.near * (1 + smooth(0.6, 1.4, end) * 5)
      c.fillStyle = "#55704a"
      c.beginPath()
      c.arc(x, y, Math.max(0.8, unit * 0.0052 * fly.near), 0, tau)
      c.fill()
      c.globalCompositeOperation = "lighter"
      c.globalAlpha = clamp(flash)
      c.drawImage(glow, x - size / 2, y - size / 2, size, size)
      c.globalAlpha = 1
      c.globalCompositeOperation = "source-over"
    }

    // The meadow lights up with them.
    const lit = clamp(bright * 1.5)
    for (const back of [true, false]) {
      c.fillStyle = back ? `rgb(${mix(13, 62, lit)} ${mix(62, 122, lit)} ${mix(66, 62, lit)})` : `rgb(${mix(6, 24, lit)} ${mix(34, 70, lit)} ${mix(42, 46, lit)})`
      c.beginPath()
      for (const blade of blades) {
        if (blade.back !== back) continue
        const x = blade.x * w
        const tall = blade.tall * h * (back ? 1.25 : 0.85)
        const tip = x + (blade.lean + Math.sin(t * 0.8 + blade.sway + blade.x * 4) * 0.018) * h * (tall / h) * 5
        const wide = Math.max(1.4, unit * 0.013)
        c.moveTo(x - wide, h + 1)
        c.quadraticCurveTo(x - wide * 0.4, h - tall * 0.6, tip, h - tall)
        c.quadraticCurveTo(x + wide * 0.9, h - tall * 0.55, x + wide, h + 1)
      }
      c.fill()
    }
    // The last flash fills everything.
    if (end) {
      const grow = smooth(0.75, 1.5, end)
      if (grow) {
        c.globalAlpha = grow ** 1.5
        c.fillStyle = "#f3ff9c"
        c.fillRect(0, 0, w, h)
        c.globalAlpha = 1
      }
    }
  }
}

/** Fireflies that each blink in their own time. As loading nears its end they fall into step, the way real ones do, until one flash fills the view. */
export function Fireflies({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.55, still: { t: 3, p: 0.6 } })
  return (
    <div data-slot="fireflies" {...box} className={cn("relative h-72 w-full overflow-hidden rounded-3xl bg-[#062a3a]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
