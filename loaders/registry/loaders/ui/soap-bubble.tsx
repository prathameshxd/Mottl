"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** Red, green and blue light, by wavelength in nanometres. */
const waves = [640, 540, 450]
/** Colours of a film by its thickness: light from its front and back wins or loses against itself. */
const film = Uint8ClampedArray.from({ length: 1024 * 3 }, (_, i) => {
  const thick = Math.floor(i / 3)
  return 255 * Math.sin((tau * 1.33 * thick) / waves[i % 3]) ** 2
})

function scene(seed: number): Scene {
  const next = random(seed)
  const skin = document.createElement("canvas")
  const pen = skin.getContext("2d")!
  let image: ImageData | undefined
  let painted = -1
  const drops = Array.from({ length: 60 }, () => ({ turn: next() * tau, speed: 0.4 + next(), size: 0.4 + next() }))
  const shift = next() * 50
  let wobble = 0
  let speed = 0
  let taps = -1

  return ({ c, w, h, t, dt, p, known, end, out, touch, dark, calm }) => {
    if (taps < 0) taps = touch.taps
    if (touch.taps !== taps) {
      taps = touch.taps
      speed += 3.4
    }
    speed += (-wobble * 90 - speed * 2.2) * dt
    wobble += speed * dt
    const size = Math.min(w, h)
    // Real ones go clear just before they burst.
    const thin = smooth(0, 0.75, end)
    const burst = clamp((end - 0.8) / 0.55)
    const grow = known ? mix(0.34, 1, p) : 1
    const r = size * 0.42 * grow * (1 + 0.012 * Math.sin(t * 2.1)) * (1 + thin * 0.05)
    const [x, y] = [w / 2 + Math.sin(t * 0.9) * size * 0.02, h / 2 + Math.sin(t * 1.4) * size * 0.022]

    if (burst < 1) {
      // The colours flow slowly, so 30 pictures a second are plenty, and a small bubble needs few pixels.
      const side = size < 80 ? 56 : 120
      if (skin.width !== side || !image) {
        skin.width = skin.height = side
        image = pen.createImageData(side, side)
        painted = -1
      }
      const data = image.data
      const due = calm || t - painted > 0.03 || t < painted
      if (due) painted = t
      const flow = t * 0.55 + shift
      const [sway, turn] = [0.02 + wobble * 0.5, t * 0.6]
      if (due) for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
        const k = (j * side + i) * 4
        let u = (i + 0.5) / (side / 2) - 1
        let v = (j + 0.5) / (side / 2) - 1
        // Never quite round: it breathes, and shakes when poked.
        const lean = (u * u - v * v) * sway + 0.012 * Math.sin(turn * 2) * u * v
        u *= 1.045 + lean
        v *= 1.045 + lean
        const d = u * u + v * v
        if (d >= 1) {
          data[k + 3] = 0
          continue
        }
        const z = Math.sqrt(1 - d)
        // The film drains to the bottom while currents pull it round.
        const a = Math.sin(u * 2.1 + flow * 1.3 + Math.sin(v * 2.7 - flow) * 1.4)
        const b = Math.sin(v * 3.3 - flow * 0.9 + Math.sin(u * 2.3 + flow * 0.7 + a) * 1.5)
        const thick = clamp((330 + v * 170 + a * 80 + b * 95) * (1 - thin * (0.94 - v * 0.05)) * (0.72 + 0.28 * z), 0, 1023) | 0
        const rim = (1 - z) ** 2.2
        const lamp = Math.max(0, -0.5 * u - 0.62 * v + 0.6 * z) ** 26
        const under = Math.max(0, 0.46 * u + 0.6 * v + 0.65 * z) ** 34 * 0.5
        const shine = Math.min(1, lamp * 1.3 + under)
        const base = thick * 3
        for (let q = 0; q < 3; q++) data[k + q] = mix(film[base + q] * 0.8 + 51, 255, shine)
        const soft = Math.min(1, (1 - d) * side * 0.2)
        data[k + 3] = 255 * soft * clamp((dark ? 0.24 : 0.26) * (1 - thin) + rim * 0.95 * (1 - thin * 0.45) + shine)
      }
      if (due) pen.putImageData(image, 0, 0)
      c.save()
      if (burst) {
        // The hole opens at the top and runs over the skin.
        c.beginPath()
        c.rect(0, 0, w, h)
        c.arc(x + r * 0.3, y - r * 0.85, r * 2.35 * burst, 0, tau, true)
        c.clip()
      }
      const s = out ? 1 - smooth(0, 1, out) : known ? 1 : spring(clamp(t / 0.8))
      c.globalAlpha = Math.min(1, s * 2)
      c.drawImage(skin, x - r * s, y - r * s, r * 2 * s, r * 2 * s)
      c.restore()
    }
    // What is left: a ring of fine drops that fall.
    if (burst) {
      const age = end - 0.8
      for (const drop of drops) {
        const far = r * (1 + (1 - Math.exp(-age * 5)) * 0.24 * drop.speed)
        const size = r * 0.02 * drop.size * (1 - smooth(0.35, 1, age))
        if (size <= 0) continue
        c.fillStyle = `hsl(${drop.turn * 57 + 190} 90% ${dark ? 76 : 60}%)`
        c.beginPath()
        c.arc(x + Math.cos(drop.turn) * far, y + Math.sin(drop.turn) * far + age * age * r * 0.9, size, 0, tau)
        c.fill()
      }
    }
  }
}

/** A soap bubble with the real colours of a thin film. It goes clear just before it bursts. Poke it. */
export function SoapBubble({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.7, still: { t: 3, p: 0.6 } })
  return (
    <div data-slot="soap-bubble" {...box} className={cn("relative size-64", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
