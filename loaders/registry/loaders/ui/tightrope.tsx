"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

function scene(): Scene {
  let walked = 0
  let was = -1
  let stall = 0

  return ({ c, w, h, t, dt, p, known, end }) => {
    if (was < 0) was = p
    const u = Math.min(h * 0.47, w * 0.31)
    const pad = Math.max(u * 0.62, w * 0.08)
    const ground = h * 0.74
    const room = w - pad * 2
    // Without a number there is no other side yet: the rope just goes on, until it is done.
    const x = known ? pad * 0.74 + (w - pad * 1.48) * p : w * mix(0.42, 0.5, smooth(0, 1, p))
    const speed = known ? (dt ? ((p - was) * room) / dt : 0) : u * 0.95 * (1 - smooth(0.9, 1, p))
    was = p
    walked += dt ? speed * dt : 0
    stall = Math.abs(speed) < u * 0.05 && !end && p > 0.02 && p < 0.98 ? Math.min(1, stall + dt * 0.45) : Math.max(0, stall - dt * 1.4)

    const right = known ? w - pad : mix(w * 1.35, x + u * 0.16, smooth(0, 1, p))
    const left = known ? pad : pad - walked - w * 0.2
    const along = clamp((x - left) / (right - left))
    const on = known ? smooth(0, 0.07, along) * smooth(1, 0.93, along) : 1 - smooth(0.7, 1, p)
    const sag = known ? h * 0.13 * 4 * along * (1 - along) : h * 0.075 * on
    const bounce = Math.abs(Math.sin((walked / (u * 0.6)) * tau)) * u * 0.012 * on
    const feet = ground + sag + bounce
    const navy = "#14235f"
    const cream = "#fff3dc"

    // Little flags far behind show how fast it goes.
    c.fillStyle = "#ffffff"
    c.globalAlpha = 0.3
    const step = u * 0.42
    const shift = (known ? p * room * 0.25 : walked * 0.4) % step
    for (let i = -1; i < w / step + 1; i++) {
      const fx = i * step - shift
      const fy = h * 0.1 + Math.sin((fx / w) * Math.PI) * h * 0.05
      c.beginPath()
      c.moveTo(fx, fy)
      c.lineTo(fx + step * 0.62, fy + step * 0.02)
      c.lineTo(fx + step * 0.31 + Math.sin(t * 2 + i) * step * 0.05, fy + step * 0.5)
      c.fill()
    }
    c.globalAlpha = 1

    const tower = (at: number, flip: number) => {
      const wide = pad * 1.15
      const from = flip > 0 ? at - wide : at
      c.fillStyle = cream
      c.fillRect(from, ground, wide, h)
      c.fillStyle = "#1e9d8b"
      for (let y = ground + u * 0.1; y < h; y += u * 0.2) c.fillRect(from, y, wide, u * 0.1)
      c.fillStyle = navy
      c.beginPath()
      c.roundRect(from - u * 0.04, ground - u * 0.035, wide + u * 0.08, u * 0.085, u * 0.03)
      c.fill()
    }
    c.strokeStyle = navy
    c.lineWidth = Math.max(1.5, u * 0.032)
    c.lineCap = c.lineJoin = "round"
    c.beginPath()
    c.moveTo(Math.max(-w, left), ground)
    c.quadraticCurveTo(mix(left, x, 0.75), mix(ground, feet, 0.9), x, feet)
    c.quadraticCurveTo(mix(x, right, 0.25), mix(ground, feet, 0.9), right, ground)
    c.stroke()
    if (left > -pad * 2) tower(left, 1)
    if (right < w + pad) tower(right, -1)

    // The walker. The longer nothing happens, the more it wobbles.
    const shaky = (0.035 + 0.2 * smooth(0.1, 1, stall)) * on
    const lean = Math.sin(t * 2.1) * shaky + Math.sin(t * 5.3) * shaky * 0.4 + clamp(speed / (u * 30), -0.05, 0.08)
    const hop = end ? Math.abs(Math.sin(clamp(end / 1.1) * Math.PI * 2)) * (1 - clamp(end / 1.3)) * u * 0.34 : 0
    const cheer = end ? smooth(0, 0.18, end) : 0
    c.save()
    c.translate(x, feet - hop - u * 0.035)
    c.rotate(lean)
    c.scale(u, u)
    const stride = 0.13 * Math.min(1, known ? 0.35 + Math.abs(speed) / (u * 0.4) : 1) * (1 - cheer)
    const pace = walked / (u * 0.13 * 2) * 0.6
    const hip = [0, mix(-0.47, -0.492, cheer) + Math.sin(pace * tau * 2) * 0.008]
    const leg = (offset: number, colour: string) => {
      const n = (((pace + offset) % 1) + 1) % 1
      const swing = clamp((n - 0.6) / 0.4)
      const fx = n < 0.6 ? mix(stride, -stride, n / 0.6) : mix(-stride, stride, smooth(0, 1, swing))
      const fy = -Math.sin(swing * Math.PI) * 0.09 * Math.min(1, stride / 0.09) + (hop ? 0.03 : 0)
      // The knee is where two bones of the same length meet, always in front.
      const [dx, dy] = [fx - hip[0], fy - 0.02 - hip[1]]
      const d = Math.min(0.478, Math.hypot(dx, dy))
      const bend = Math.sqrt(Math.max(0, 0.24 * 0.24 - (d / 2) ** 2))
      const [kx, ky] = [hip[0] + dx / 2 + (dy / d) * bend, hip[1] + dy / 2 - (dx / d) * bend]
      c.strokeStyle = colour
      c.lineWidth = 0.082
      c.beginPath()
      c.moveTo(hip[0], hip[1])
      c.lineTo(kx, ky)
      c.lineTo(fx, fy - 0.02)
      c.stroke()
      c.strokeStyle = cream
      c.lineWidth = 0.05
      c.beginPath()
      c.moveTo(fx - 0.01, fy - 0.012)
      c.lineTo(fx + 0.055, fy - 0.008)
      c.stroke()
    }
    leg(0.5, "#0c1742")
    leg(0, navy)
    // A striped shirt, a round head and a red cap.
    c.save()
    c.beginPath()
    c.roundRect(-0.085, -0.77, 0.17, 0.33, 0.08)
    c.fillStyle = cream
    c.fill()
    c.clip()
    c.fillStyle = "#1e9d8b"
    for (let y = -0.72; y < -0.42; y += 0.09) c.fillRect(-0.1, y, 0.2, 0.045)
    c.restore()
    const nod = -lean * 0.7
    c.save()
    c.translate(0, -0.79)
    c.rotate(nod)
    c.fillStyle = "#8a4b2a"
    c.beginPath()
    c.arc(0.012, -0.085, 0.098, 0, tau)
    c.fill()
    c.fillStyle = "#ffc93c"
    c.beginPath()
    c.arc(0.006, -0.1, 0.104, Math.PI * 0.98, tau * 0.995)
    c.lineTo(0.19, -0.097)
    c.quadraticCurveTo(0.2, -0.075, 0.17, -0.075)
    c.lineTo(-0.09, -0.08)
    c.fill()
    c.fillStyle = navy
    c.beginPath()
    c.arc(0.07, -0.05, 0.012, 0, tau)
    c.fill()
    c.restore()
    // The pole tips against the lean. At the end it goes up in the air, round once, and back in the hands.
    const toss = clamp((end - 0.12) / 0.85)
    const lift = Math.sin(toss * Math.PI) * 0.62
    const spin = toss * tau - lean * 2.6 + Math.sin(t * 1.3) * 0.03
    const hold = -0.6 - cheer * 0.42
    c.strokeStyle = "#8a4b2a"
    c.lineWidth = 0.05
    for (const side of [-1, 1]) {
      const [ax, ay] = [side * 0.2, hold + side * Math.sin(-lean * 2.6) * 0.2 * (1 - cheer)]
      c.beginPath()
      c.moveTo(side * 0.055, -0.7)
      c.quadraticCurveTo(side * 0.17, mix(-0.62, -0.78, cheer), ax, ay)
      c.stroke()
    }
    c.save()
    c.translate(0, hold - lift)
    c.rotate(spin)
    c.strokeStyle = navy
    c.lineWidth = 0.028
    c.beginPath()
    c.moveTo(-0.52, 0.03)
    c.quadraticCurveTo(0, -0.025, 0.52, 0.03)
    c.stroke()
    c.restore()
    c.restore()
  }
}

/** Someone small walks the rope from 0 to 100. If loading gets stuck they stop and wobble, and you hold your breath. */
export function Tightrope({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.4, still: { t: 0, p: 0.5 } })
  return (
    <div data-slot="tightrope" {...box} className={cn("relative h-52 w-full overflow-hidden rounded-3xl bg-[#ff6b3d]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
