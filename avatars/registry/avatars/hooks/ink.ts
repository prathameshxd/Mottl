import { clamp, mix, tau } from "@/registry/avatars/hooks/use-avatar"

/* A pen that a hand holds. Its line starts thin, leans on the way down, trembles, and never closes a circle quite right. */

/** A list of x and y: the points a line goes through. */
export type Points = number[]

const spot = (seed: number, i: number) => {
  let n = Math.imul((i | 0) ^ Math.imul(seed | 0, 374761393), 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}
/** A soft line of chance between -1 and 1. */
export const drift = (seed: number, at: number) => {
  const i = Math.floor(at)
  const n = at - i
  return mix(spot(seed, i), spot(seed, i + 1), n * n * (3 - 2 * n))
}

/** Rounds a list of points into a curve, with a step of about `gap` between its points. */
export function curve(p: Points, closed: boolean, gap: number): Points {
  const n = p.length / 2
  const out: Points = []
  const at = (i: number) => (closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)) * 2
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const steps = Math.max(1, Math.ceil(Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1]) / gap))
    for (let s = 0; s < steps; s++) {
      const u = s / steps
      for (const k of [0, 1]) {
        const [q, r, v, w] = [p[a + k], p[b + k], p[c + k], p[d + k]]
        out.push(0.5 * (2 * r + (v - q) * u + (2 * q - 5 * r + 4 * v - w) * u * u + (3 * r - q - 3 * v + w) * u * u * u))
      }
    }
  }
  out.push(p[at(last)], p[at(last) + 1])
  return out
}

interface Line {
  /** How thick, in parts of 100. */
  w?: number
  color?: string
  closed?: boolean
  /** Straight pieces from point to point, for corners. */
  sharp?: boolean
  /** How much the hand trembles. */
  shake?: number
}

export class Pen {
  /** Which of the drawings of the flipbook this is. */
  private page = 0
  private count = 0
  private key = 0
  private base = 0
  private total = 110
  private shown = 1
  constructor(private seed: number, private c: CanvasRenderingContext2D = null!, private px = 1, public ink = "#1a1511") {}

  /** `page` changes a few times a second: the same drawing, drawn again. `shown` goes from 0 to 1 while it is first drawn. */
  begin(c: CanvasRenderingContext2D, px: number, page: number, shown: number) {
    if (this.count) this.total = this.count
    Object.assign(this, { c, px, page, shown, count: 0, key: 0, base: 0 })
  }
  /** Starts a part of the drawing. Its lines keep their character, whatever came and went in the parts before. */
  part(number: number) {
    this.key = this.base + number * 100
  }
  /** Moves on to another group of parts, which count from 0 again. */
  start(group: number) {
    this.base = this.key = group * 20000
  }
  /** How much of the next line is there. */
  private turn() {
    const i = this.count++
    this.key++
    return this.shown >= 1 ? 1 : clamp((this.shown * (this.total + 6) - i) / 6)
  }

  line(points: Points, { w = 2.35, color = this.ink, closed = false, sharp = false, shake = 1 }: Line = {}) {
    const id = this.seed + this.key * 31
    const part = this.turn()
    if (part <= 0) return
    const gap = clamp(1.7 / this.px, 1.2, 4)
    let p: Points
    if (sharp) {
      p = []
      const all = closed ? [...points, points[0], points[1]] : points
      for (let i = 0; i < all.length - 2; i += 2) {
        const steps = Math.max(1, Math.ceil(Math.hypot(all[i + 2] - all[i], all[i + 3] - all[i + 1]) / gap))
        for (let s = 0; s < steps; s++) p.push(mix(all[i], all[i + 2], s / steps), mix(all[i + 1], all[i + 3], s / steps))
      }
      p.push(all[all.length - 2], all[all.length - 1])
    } else p = curve(points, closed, gap)
    // A closed line runs on a little past its start.
    if (closed) p.push(...p.slice(2, 2 + Math.min(p.length, Math.round(5 / gap) * 2)))
    const n = p.length / 2
    const thick = Math.max(w, 1.15 / this.px)
    const length = n * gap
    const end = Math.max(1, Math.floor((n - 1) * part))
    const left: Points = []
    const right: Points = []
    const amount = Math.min(1, length / 26) * shake
    for (let i = 0; i <= end; i++) {
      const [a, b] = [Math.max(0, i - 1) * 2, Math.min(n - 1, i + 1) * 2]
      let [dx, dy] = [p[b] - p[a], p[b + 1] - p[a + 1]]
      const far = Math.hypot(dx, dy) || 1
      ;[dx, dy] = [dx / far, dy / far]
      const s = i * gap
      // The hand itself, the same on every page, and what differs from page to page.
      let off = (drift(id, s / 15) * 0.95 + drift(id + 7, s / 5) * 0.28 + drift(id + 13 + this.page * 101, s / 10) * 0.42) * amount
      if (closed) off += (i / n - 0.5) * 1.5 * shake
      const [x, y] = [p[i * 2] - dy * off, p[i * 2 + 1] + dx * off]
      const ends = Math.min(1, 0.42 + Math.min(s, length - s) / (thick * 2.6))
      const lean = 0.86 + 0.26 * dy + 0.2 * drift(id + 3, s / 8)
      const half = (thick / 2) * ends * lean
      const rough = this.px > 0.8 ? thick * 0.075 : 0
      const l = half + drift(id + 21 + this.page, s / 1.3) * rough
      const r = half + drift(id + 22 + this.page, s / 1.1) * rough
      left.push(x - dy * l, y + dx * l)
      right.push(x + dy * r, y - dx * r)
    }
    const c = this.c
    c.fillStyle = color
    c.beginPath()
    c.moveTo(left[0], left[1])
    for (let i = 2; i < left.length; i += 2) c.lineTo(left[i], left[i + 1])
    for (let i = right.length - 2; i >= 0; i -= 2) c.lineTo(right[i], right[i + 1])
    c.closePath()
    c.fill()
    // Round ends.
    c.beginPath()
    for (const i of [0, left.length - 2]) {
      const [x, y] = [(left[i] + right[i]) / 2, (left[i + 1] + right[i + 1]) / 2]
      const r = Math.hypot(left[i] - right[i], left[i + 1] - right[i + 1]) / 2
      c.moveTo(x + r, y)
      c.arc(x, y, r, 0, tau)
    }
    c.fill()
  }

  /** The outline of a shape as it is filled in: near the line, but not on it. */
  shape(points: Points, sharp = false, slip = 1): Path2D {
    const id = this.seed + this.key * 31 + 5
    const p = sharp ? points : curve(points, true, clamp(3 / this.px, 2, 5))
    const path = new Path2D()
    const [ox, oy] = [1.1 * slip, 0.8 * slip]
    for (let i = 0; i < p.length; i += 2) {
      const [x, y] = [p[i] + ox + drift(id, i / 9) * 0.8 * slip, p[i + 1] + oy + drift(id + 1, i / 9) * 0.8 * slip]
      if (i) path.lineTo(x, y)
      else path.moveTo(x, y)
    }
    path.closePath()
    return path
  }

  /** Fills a shape with a broad marker. The strokes show, and the colour slips out of the lines. */
  wash(points: Points, color: string, { sharp = false, slip = 1, marks = true }: { sharp?: boolean; slip?: number; marks?: boolean } = {}) {
    const path = this.shape(points, sharp, slip)
    const part = this.turn()
    if (part <= 0) return
    const c = this.c
    c.globalAlpha *= part
    c.fillStyle = color
    c.fill(path)
    if (marks && this.px > 0.7) {
      let [x0, y0, x1, y1] = [1e3, 1e3, -1e3, -1e3]
      for (let i = 0; i < points.length; i += 2) {
        x0 = Math.min(x0, points[i])
        x1 = Math.max(x1, points[i])
        y0 = Math.min(y0, points[i + 1])
        y1 = Math.max(y1, points[i + 1])
      }
      c.save()
      c.clip(path)
      c.strokeStyle = "rgb(60 20 0 / 0.06)"
      c.lineWidth = 3.4
      c.lineCap = "round"
      c.beginPath()
      const high = y1 - y0
      for (let x = x0 - high * 0.5, i = 0; x < x1 + 4; x += 6.3, i++) {
        c.moveTo(x + drift(this.seed, i) * 1.4, y1 + 2)
        c.lineTo(x + high * 0.5 + drift(this.seed + 1, i) * 1.4, y0 - 2)
      }
      c.stroke()
      c.restore()
    }
    c.globalAlpha /= part
  }

  /** A filled dot that isn't quite round. */
  dot(x: number, y: number, r: number, color = this.ink) {
    const id = this.seed + this.key * 31
    const part = this.turn()
    if (part <= 0) return
    const c = this.c
    c.fillStyle = color
    const at = (i: number) => {
      const far = r * part * (1 + 0.1 * spot(id + this.page * 3, i % 7))
      return [x + Math.cos((i / 7) * tau) * far, y + Math.sin((i / 7) * tau) * far * 1.05]
    }
    c.beginPath()
    for (let i = 0; i <= 7; i++) {
      const [a, b] = [at(i), at(i + 1)]
      const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      if (i) c.quadraticCurveTo(a[0], a[1], mx, my)
      else c.moveTo(mx, my)
    }
    c.fill()
  }
}
