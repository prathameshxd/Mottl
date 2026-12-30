"use client"

import { cn } from "@/lib/utils"
import { clamp, mix, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

const FINE = 5

function scene(): Scene {
  let across = 0
  let down = 0
  let high = new Float32Array(0)
  let speed = new Float32Array(0)
  let goal = new Float32Array(0)
  let shown = ""
  let pressed = -9
  let head: HTMLCanvasElement | undefined
  let headSize = 0
  /** All the pins that stay in, drawn once. */
  let board: HTMLCanvasElement | undefined

  /** Presses a word into the pins: how much ink lies over each pin is how far it comes out. */
  const press = (text: string, font: string) => {
    const paper = document.createElement("canvas")
    paper.width = across * FINE
    paper.height = down * FINE
    const pen = paper.getContext("2d", { willReadFrequently: true })!
    pen.textAlign = "center"
    pen.textBaseline = "middle"
    pen.lineCap = pen.lineJoin = "round"
    if (text === "tick") {
      const u = paper.height
      pen.lineWidth = u * 0.17
      pen.beginPath()
      pen.moveTo(paper.width / 2 - u * 0.29, u * 0.53)
      pen.lineTo(paper.width / 2 - u * 0.07, u * 0.74)
      pen.lineTo(paper.width / 2 + u * 0.31, u * 0.28)
      pen.stroke()
    } else {
      pen.font = `700 ${Math.min(paper.height * 0.78, paper.width * (text.length > 2 ? 0.48 : 0.66))}px ${font}`
      pen.fillText(text, paper.width / 2, paper.height * 0.54)
    }
    const ink = pen.getImageData(0, 0, paper.width, paper.height).data
    for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
      let sum = 0
      for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) sum += ink[((y * FINE + j) * paper.width + x * FINE + i) * 4 + 3]
      goal[y * across + x] = clamp((sum / (255 * FINE * FINE)) * 2 - 0.5)
    }
  }
  /** One polished pin head, drawn once. */
  const polish = (size: number) => {
    head = document.createElement("canvas")
    head.width = head.height = size
    headSize = size
    const pen = head.getContext("2d")!
    const r = size / 2
    const shine = pen.createRadialGradient(r * 0.68, r * 0.58, r * 0.05, r, r, r)
    shine.addColorStop(0, "#ffffff")
    shine.addColorStop(0.5, "#eef1f7")
    shine.addColorStop(0.8, "#b4bccd")
    shine.addColorStop(1, "#5c6479")
    pen.fillStyle = shine
    pen.beginPath()
    pen.arc(r, r, r * 0.96, 0, tau)
    pen.fill()
  }

  return ({ c, w, h, t, dt, p, known, end, font, touch, calm }) => {
    const gap = Math.max(5, Math.min(w / 36, h / 23))
    const [cols, rows] = [Math.floor(w / gap) - 1, Math.floor(h / gap) - 1]
    if (cols !== across || rows !== down) {
      ;[across, down, shown] = [cols, rows, ""]
      high = new Float32Array(cols * rows)
      speed = new Float32Array(cols * rows)
      goal = new Float32Array(cols * rows)
      board = undefined
    }
    if (headSize !== Math.ceil(gap * 2)) polish(Math.ceil(gap * 2))
    const ratio = c.getTransform().a || 1
    const text = end ? "tick" : known ? String(Math.round(p * 100)) : ""
    // A number needs a moment to be read, so it doesn't follow every single step.
    if (text !== shown && (end || !text || !shown || calm || t - pressed > 0.6)) {
      if (text) press(text, font)
      ;[shown, pressed] = [text, t]
    }
    const [left, top] = [(w - (cols - 1) * gap) / 2, (h - (rows - 1) * gap) / 2 + gap * 0.5]
    const ripple = end * 34
    if (!board || board.width !== Math.round(w * ratio) || board.height !== Math.round(h * ratio)) {
      board = document.createElement("canvas")
      board.width = Math.round(w * ratio)
      board.height = Math.round(h * ratio)
      const pen = board.getContext("2d")!
      pen.scale(ratio, ratio)
      for (let i = 0; i < cols * rows; i++) {
        const [x, y] = [left + (i % cols) * gap, top + Math.floor(i / cols) * gap]
        pen.fillStyle = "rgb(0 0 0 / 0.2)"
        pen.beginPath()
        pen.arc(x + gap * 0.09, y + gap * 0.12, gap * 0.27, 0, tau)
        pen.fill()
        pen.globalAlpha = 0.45
        pen.drawImage(head!, x - gap * 0.23, y - gap * 0.23, gap * 0.46, gap * 0.46)
        pen.globalAlpha = 1
      }
    }
    c.drawImage(board, 0, 0, w, h)

    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x
      const [a, b] = [x - (cols - 1) / 2, y - (rows - 1) / 2]
      let to = goal[i]
      if (!shown) {
        // Nothing to count: something soft moves about behind the pins.
        const one = Math.hypot(a - Math.sin(t * 0.9) * cols * 0.3, (b - Math.cos(t * 1.24) * rows * 0.24) * 1.05)
        const two = Math.hypot(a - Math.sin(t * 0.7 + 2.4) * cols * 0.34, b - Math.sin(t * 1.06) * rows * 0.26)
        const reach = rows * 0.27
        to = clamp(1.25 * (Math.exp(-((one / reach) ** 2)) + Math.exp(-((two / (reach * 0.8)) ** 2))))
        to = to * to * (3 - 2 * to)
      }
      if (end) to = Math.max(to, 0.75 * Math.exp(-(((Math.hypot(a, b) - ripple) / 2.2) ** 2)))
      if (touch.on) to = Math.max(to, Math.exp(-((Math.hypot(left + x * gap - touch.x, top + y * gap - touch.y) / (gap * 2.6)) ** 2)))
      if (calm) high[i] = to
      speed[i] += ((to - high[i]) * 260 - speed[i] * 19) * dt
      high[i] += speed[i] * dt
    }
    // Shadows first, so that no pin stands in its own.
    c.strokeStyle = "rgb(0 0 0 / 0.26)"
    c.lineCap = "round"
    c.lineWidth = gap * 0.6
    c.beginPath()
    for (let i = 0; i < high.length; i++) {
      const lift = high[i]
      if (lift < 0.04) continue
      const [x, y] = [left + (i % cols) * gap, top + Math.floor(i / cols) * gap]
      c.moveTo(x + gap * 0.12, y + gap * 0.16)
      c.lineTo(x + gap * (0.12 + lift * 1.15), y + gap * (0.16 + lift * 0.8))
    }
    c.stroke()
    // Row by row from the back, so that each row stands in front of the last.
    c.strokeStyle = "#474d66"
    c.lineWidth = gap * 0.52
    for (let y = 0; y < rows; y++) {
      c.beginPath()
      for (let x = 0; x < cols; x++) {
        const lift = high[y * cols + x]
        if (lift < 0.04) continue
        c.moveTo(left + x * gap, top + y * gap)
        c.lineTo(left + (x - lift * 0.26) * gap, top + (y - lift * 1.1) * gap)
      }
      c.stroke()
      for (let x = 0; x < cols; x++) {
        const lift = high[y * cols + x]
        if (lift < 0.04) continue
        const size = gap * (0.46 + lift * 0.46)
        c.globalAlpha = mix(0.42, 1, clamp(lift * 1.6))
        c.drawImage(head!, left + (x - lift * 0.26) * gap - size / 2, top + (y - lift * 1.1) * gap - size / 2, size, size)
      }
      c.globalAlpha = 1
    }
  }
}

/** A field of steel pins that the number pushes out from behind. Press your finger into it. */
export function PinArt({ progress, done, label, onFinished, className, ...props }: LoaderProps) {
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.4, still: { t: 1, p: 0.5 } })
  return (
    <div data-slot="pin-art" {...box} className={cn("relative touch-pan-y aspect-[3/2] w-80 max-w-full rounded-3xl bg-[#ff4a6b]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
