"use client"

import { cn } from "@/lib/utils"
import { mix, smooth, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** How many pictures are cut into strips and mixed into one. */
const POSES = 5

/** A greyhound at full speed. `n` runs from 0 to 1 over one leap, and the ground is at 0. */
function hound(c: CanvasRenderingContext2D, n: number) {
  const a = n * tau
  const reach = Math.cos(a)
  const rise = Math.sin(a * 2 + 0.6) * 0.025
  const [sx, sy] = [0.27 + reach * 0.03, -0.6 - rise + reach * 0.015]
  const [hx, hy] = [-0.29 - reach * 0.05, -0.6 - rise * 0.6 - reach * 0.01]
  const arch = 0.05 - reach * 0.055
  c.lineCap = c.lineJoin = "round"
  const leg = (x: number, y: number, fx: number, fy: number, knee: number, thick: number) => {
    const [dx, dy] = [fx - x, fy - y]
    const d = Math.min(0.66, Math.hypot(dx, dy))
    const bend = Math.sqrt(Math.max(0, 0.335 ** 2 - (d / 2) ** 2)) * knee
    const [kx, ky] = [x + dx / 2 + (dy / d) * bend, y + dy / 2 - (dx / d) * bend]
    c.lineWidth = thick
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(kx, ky)
    c.stroke()
    c.lineWidth = thick * 0.5
    c.beginPath()
    c.moveTo(kx, ky)
    c.lineTo(fx, fy)
    c.lineTo(fx + 0.045, fy + 0.004)
    c.stroke()
  }
  for (const late of [0.55, 0]) {
    const front = a - late
    const back = a - late * 0.8 + 0.2
    leg(sx + 0.02, sy + 0.08, 0.25 + 0.37 * Math.cos(front), -0.02 - Math.max(0, -Math.sin(front)) * 0.24, -0.8, 0.075)
    leg(hx, hy + 0.05, -0.27 - 0.37 * Math.cos(back), -0.02 - Math.max(0, Math.sin(back)) * 0.2, 0.85, 0.1)
  }
  // Deep chest, thin waist, and a back that folds and stretches.
  c.beginPath()
  c.moveTo(hx - 0.1, hy + 0.02)
  c.quadraticCurveTo(hx - 0.05, hy - 0.12, hx + 0.1, hy - 0.11)
  c.quadraticCurveTo((hx + sx) / 2, (hy + sy) / 2 - 0.13 - arch, sx, sy - 0.12)
  c.quadraticCurveTo(sx + 0.13, sy - 0.12, sx + 0.14, sy)
  c.quadraticCurveTo(sx + 0.1, sy + 0.19, sx - 0.05, sy + 0.18)
  c.quadraticCurveTo((hx + sx) / 2, (hy + sy) / 2 + 0.05 - arch, hx + 0.08, hy + 0.12)
  c.quadraticCurveTo(hx - 0.08, hy + 0.14, hx - 0.1, hy + 0.02)
  c.fill()
  const nod = Math.sin(a + 0.7) * 0.03
  const [ex, ey] = [sx + 0.36, sy - 0.2 + nod]
  c.beginPath()
  c.moveTo(sx - 0.02, sy - 0.11)
  c.quadraticCurveTo(sx + 0.16, sy - 0.16, ex - 0.08, ey - 0.055)
  c.quadraticCurveTo(ex - 0.03, ey - 0.09, ex + 0.03, ey - 0.055)
  c.lineTo(ex + 0.16, ey + 0.01)
  c.quadraticCurveTo(ex + 0.18, ey + 0.035, ex + 0.14, ey + 0.045)
  c.lineTo(ex, ey + 0.05)
  c.quadraticCurveTo(sx + 0.22, sy - 0.04, sx + 0.12, sy + 0.05)
  c.fill()
  c.beginPath()
  c.moveTo(ex - 0.03, ey - 0.06)
  c.quadraticCurveTo(ex - 0.12, ey - 0.13 + nod, ex - 0.17, ey - 0.07 + nod * 2)
  c.quadraticCurveTo(ex - 0.1, ey - 0.03, ex - 0.03, ey - 0.02)
  c.fill()
  c.lineWidth = 0.032
  c.beginPath()
  c.moveTo(hx - 0.07, hy - 0.03)
  c.quadraticCurveTo(hx - 0.25, hy + 0.06 + reach * 0.05, hx - 0.42, hy - 0.05 - Math.sin(a) * 0.07)
  c.stroke()
}

function scene(): Scene {
  let mixed: HTMLCanvasElement | undefined
  let key = ""
  let slid = 0

  /** Takes every sixth strip from each picture. On its own the result is only a tangle of lines. */
  const cut = (w: number, h: number, strip: number, unit: number, ratio: number) => {
    const page = () => {
      const paper = document.createElement("canvas")
      paper.width = Math.round(w * ratio)
      paper.height = Math.round(h * ratio)
      return paper
    }
    mixed = page()
    const pen = mixed.getContext("2d")!
    for (let i = 0; i < POSES; i++) {
      const one = page()
      const ink = one.getContext("2d")!
      ink.scale(ratio, ratio)
      ink.translate(w / 2 - unit * 0.02, h / 2 + unit * 0.45)
      ink.scale(unit, unit)
      ink.fillStyle = ink.strokeStyle = "#17140f"
      hound(ink, i / POSES)
      const s = strip * ratio
      for (let x = i * s; x < one.width; x += s * POSES) pen.drawImage(one, x, 0, s, one.height, x, 0, s, one.height)
    }
  }

  return ({ c, w, h, t, dt, p, known, end, calm }) => {
    const ratio = c.getTransform().a || 1
    // Strips are whole pixels on the screen, or they would shimmer.
    const strip = Math.max(2, Math.round((Math.min(w / 210, h / 130) * ratio))) / ratio
    const unit = Math.min(w / 1.75, h / 1.3)
    const now = `${w} ${h} ${ratio}`
    if (now !== key) {
      key = now
      cut(w, h, strip, unit, ratio)
    }
    slid += dt * strip * 11
    const edge = h * 0.11
    const off = smooth(0, 0.5, end)
    if (off < 1) {
      c.globalAlpha = 1 - smooth(0.1, 0.45, end)
      c.drawImage(mixed!, 0, 0, w, h)
      c.globalAlpha = 1
      // The film has one thin slit for every five strips. Through them you see one pose, and one step on, the next.
      const covered = known && !end ? w * p : w
      const from = off * w * 1.05
      c.save()
      c.beginPath()
      c.rect(from, edge, Math.max(0, covered - from), h - edge * 2)
      c.clip()
      c.fillStyle = "#ffbd12"
      const step = strip * POSES
      for (let x = (slid % step) - step; x < w; x += step) c.fillRect(x + strip, edge, step - strip, h - edge * 2)
      c.restore()
      if (known && !end && p > 0) {
        c.fillStyle = "#17140f"
        c.fillRect(covered - Math.max(2, strip * 0.8), edge * 0.62, Math.max(2, strip * 0.8), h - edge * 1.24)
      }
    }
    // Free at last, it runs off the page.
    if (end) {
      const run = calm ? 0 : Math.max(0, end - 0.75)
      const x = w / 2 - unit * 0.04 + run * run * w * 0.9
      c.save()
      c.translate(x, h / 2 + unit * 0.45)
      c.scale(unit, unit)
      c.globalAlpha = smooth(0.05, 0.3, end)
      c.fillStyle = c.strokeStyle = "#17140f"
      hound(c, (t * 2.2) % 1)
      c.restore()
      c.fillStyle = "#17140f"
      for (let i = 0; i < 7; i++) {
        const age = run - i * 0.07
        if (age <= 0 || age > 0.5) continue
        c.globalAlpha = 0.35 * (1 - age * 2)
        c.beginPath()
        c.arc(w / 2 + (i * 0.07) ** 2 * w * 0.9 - unit * (0.35 + age * 0.3), h / 2 + unit * (0.4 - age * 0.12), unit * (0.02 + age * 0.07) * mix(0.7, 1.2, (i * 0.37) % 1), 0, tau)
        c.fill()
      }
    }
  }
}

/** Five drawings cut into strips and mixed up. Only when a striped film slides over them does the greyhound start to run. */
export function SlitFilm({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.9, still: { t: 0, p: 0.7 } })
  return (
    <div data-slot="slit-film" {...box} className={cn("relative aspect-[8/5] w-96 max-w-full overflow-hidden rounded-3xl bg-[#ffd23f]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
