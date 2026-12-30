import { tau } from "@/registry/empty/hooks/use-scene"

/* The scissors that all the scenes are cut with: flat shapes, round ends and bent limbs. */

type C = CanvasRenderingContext2D

/** Fills a rounded shape through a list of x and y. `tight` keeps it closer to its corners. */
export function blob(c: C, color: string, p: number[], tight = 0) {
  const n = p.length
  const k = (1 - tight) / 6
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 0; i < n; i += 2) {
    const [a, b, d, e] = [(i - 2 + n) % n, i, (i + 2) % n, (i + 4) % n]
    c.bezierCurveTo(p[b] + (p[d] - p[a]) * k, p[b + 1] + (p[d + 1] - p[a + 1]) * k, p[d] - (p[e] - p[b]) * k, p[d + 1] - (p[e + 1] - p[b + 1]) * k, p[d], p[d + 1])
  }
  c.fillStyle = color
  c.fill()
}
/** Fills a shape with corners. */
export function poly(c: C, color: string, p: number[]) {
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
}
export function oval(c: C, color: string, x: number, y: number, rx: number, ry = rx, turn = 0) {
  c.beginPath()
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, tau)
  c.fillStyle = color
  c.fill()
}
export function rect(c: C, color: string, x: number, y: number, w: number, h: number, r: number | number[] = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = color
  c.fill()
}
/** A line through points, rounded unless there are only two. */
export function line(c: C, color: string, w: number, p: number[], round = true) {
  c.beginPath()
  c.moveTo(p[0], p[1])
  if (!round || p.length < 6) for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  else {
    for (let i = 2; i < p.length - 2; i += 2) {
      const end = i === p.length - 4
      c.quadraticCurveTo(p[i], p[i + 1], end ? p[i + 2] : (p[i] + p[i + 2]) / 2, end ? p[i + 3] : (p[i + 1] + p[i + 3]) / 2)
    }
  }
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
/** Where the knee is, for a limb of a fixed length between two points. `bend` is 1 or -1. */
export function knee(x: number, y: number, tx: number, ty: number, length: number, bend: number) {
  const far = Math.hypot(tx - x, ty - y) || 0.001
  const out = (Math.sqrt(Math.max(0, length * length - far * far)) / 2) * bend
  return [(x + tx) / 2 + ((ty - y) / far) * out, (y + ty) / 2 - ((tx - x) / far) * out] as const
}
/** Draws with its own middle, turn and size. */
export function put(c: C, x: number, y: number, turn: number, size: number, draw: () => void) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  if (size !== 1) c.scale(size, size)
  draw()
  c.restore()
}
/** An eye that looks at a point. `open` is 0 for shut. */
export function eye(c: C, x: number, y: number, r: number, to: { x: number; y: number }, open = 1, ink = "#1d1233", white = "#fff6e6") {
  if (open < 0.12) return line(c, ink, r * 0.45, [x - r * 0.8, y, x, y + r * 0.35, x + r * 0.8, y])
  oval(c, white, x, y, r, r * open)
  const far = Math.max(12, Math.hypot(to.x - x, to.y - y))
  oval(c, ink, x + ((to.x - x) / far) * r * 0.42, y + ((to.y - y) / far) * r * 0.42 * open, r * 0.52, r * 0.52 * Math.min(1, open * 1.2))
}
/** Open most of the time, with a quick blink now and then. */
export const blink = (t: number, every = 3.7) => {
  const at = t % every
  return at < 0.16 ? Math.abs(at / 0.08 - 1) : 1
}
