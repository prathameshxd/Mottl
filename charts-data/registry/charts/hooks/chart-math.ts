export type Point = [x: number, y: number]

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

/** A smooth line through every point. It never swings past a value to make a prettier curve. */
export function curve(points: Point[]) {
  const n = points.length
  if (n < 2) return n ? `M${points[0]}` : ""
  const step = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0] || 1))
  const lean = points.map((_, i) => {
    if (i === 0) return step[0]
    if (i === n - 1) return step[n - 2]
    const [a, b] = [step[i - 1], step[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  let path = `M${points[0][0].toFixed(2)},${points[0][1].toFixed(2)}`
  for (let i = 1; i < n; i++) {
    const [x0, y0] = points[i - 1]
    const [x1, y1] = points[i]
    const third = (x1 - x0) / 3
    path += `C${(x0 + third).toFixed(2)},${(y0 + lean[i - 1] * third).toFixed(2)} ${(x1 - third).toFixed(2)},${(y1 - lean[i] * third).toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)}`
  }
  return path
}

/** Round numbers from 0 to just past the top: 0, 200, 400. */
export function ticks(top: number, count = 3) {
  if (!(top > 0)) return [0, 1]
  const rough = top / count
  const size = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].find((n) => n * size >= rough)! * size
  return Array.from({ length: Math.ceil(top / step - 1e-9) + 1 }, (_, i) => i * step)
}

/** A slice of a ring. Angles are in turns: 0 is the top, 0.25 is three o'clock. */
export function slice(inner: number, outer: number, from: number, to: number) {
  const span = Math.min(to - from, 0.9999)
  const at = (r: number, turn: number) => `${(r * Math.sin(turn * 2 * Math.PI)).toFixed(2)},${(-r * Math.cos(turn * 2 * Math.PI)).toFixed(2)}`
  const big = span > 0.5 ? 1 : 0
  return `M${at(outer, from)}A${outer},${outer} 0 ${big} 1 ${at(outer, from + span)}L${at(inner, from + span)}A${inner},${inner} 0 ${big} 0 ${at(inner, from)}Z`
}

export const colour = (i: number) => `var(--chart-${(i % 5) + 1})`
/** The text colour that reads well on a chart colour. Any other colour gets white. */
export const ink = (color: string) => (/^var\(--chart-[1-5]\)$/.test(color) ? color.replace(")", "-ink)") : "#fff")
