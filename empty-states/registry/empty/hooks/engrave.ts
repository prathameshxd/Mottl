export type Point = readonly [number, number]

/** Paper, ink and one red, in light and dark. The canvas reads them from its own style. */
export const paper = "bg-[oklch(0.948_0.013_88)] font-mono text-[oklch(0.24_0.02_270)] [--mark:#d6401f] dark:bg-[oklch(0.215_0.01_270)] dark:text-[oklch(0.9_0.012_90)] dark:[--mark:#ff7a55]"

/** A pen for engravings: fine lines, and shapes that cover what is behind them. `hair` is its finest line. */
export function ink(c: CanvasRenderingContext2D, hair: number) {
  const css = getComputedStyle(c.canvas)
  const [color, ground, mark, font] = [css.color, css.backgroundColor, css.getPropertyValue("--mark"), css.fontFamily]
  const path = (p: Point[], closed = true) => {
    c.beginPath()
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (closed) c.closePath()
  }
  const plate = (p: Point[], weight = hair) => {
    path(p)
    c.fillStyle = ground
    c.fill()
    c.lineWidth = weight
    c.strokeStyle = color
    c.stroke()
  }
  const stroke = (p: Point[], weight = hair, alpha = 1) => {
    path(p, false)
    c.globalAlpha = alpha
    c.lineWidth = weight
    c.strokeStyle = color
    c.stroke()
    c.globalAlpha = 1
  }
  return { color, ground, mark, font, path, plate, stroke }
}

/** Always the same "random" number, from 0 to 1. */
export const chance = (n: number) => (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1
