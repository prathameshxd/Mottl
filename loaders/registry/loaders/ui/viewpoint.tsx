"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, spring, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

export interface ViewpointProps extends LoaderProps {
  /** What the pieces say from the right spot. Short words read best. */
  word?: string
}

const ROWS = 19
const tones = ["#ffffff", "#ffd63d", "#ff9ec2", "#8fe3ff", "#ffffff"]

interface Piece { x: number; y: number; long: number; z: number; tone: string; turn: number }

const compose = (word: string) => (seed: number): Scene => {
  const next = random(seed)
  let pieces: Piece[] = []
  let across = 1
  let made = ""

  /** Cuts the word into short sticks and scatters them from front to back. */
  const cut = (font: string) => {
    const paper = document.createElement("canvas")
    let pen = paper.getContext("2d")!
    const type = `800 ${ROWS * 1.28}px ${font}`
    pen.font = type
    across = Math.ceil(pen.measureText(word).width) + 2
    paper.width = across
    paper.height = ROWS + 8
    pen = paper.getContext("2d", { willReadFrequently: true })!
    pen.font = type
    pen.textBaseline = "alphabetic"
    pen.fillText(word, 1, ROWS + 1)
    const ink = pen.getImageData(0, 0, across, paper.height).data
    pieces = []
    for (let y = 0; y < paper.height; y++) {
      let from = -1
      for (let x = 0; x <= across; x++) {
        const on = x < across && ink[(y * across + x) * 4 + 3] > 120
        if (on && from < 0) from = x
        const long = x - from
        if (from >= 0 && (!on || long >= 3 + next() * 5)) {
          pieces.push({ x: from + long / 2 - across / 2, y: y - ROWS / 2 - 1.5, long: long + 0.12, z: (next() * 2 - 1) * across * 0.62, tone: tones[Math.floor(next() * tones.length)], turn: next() })
          from = on ? x : -1
        }
      }
    }
  }

  return ({ c, w, h, t, p, known, end, font }) => {
    // Cut again when the font arrives.
    const face = `${font} ${document.fonts?.status}`
    if (made !== face) {
      made = face
      cut(font)
    }
    const unit = Math.min((w * 0.8) / across, (h * 0.5) / ROWS)
    // With progress you walk to the one spot where it makes sense. Without, you keep coming close, and never quite get there.
    const settle = end ? smooth(0, 0.35, end) : 0
    const near = known ? 1 - p : 1 - smooth(0, 1, p)
    const yaw = known ? near * 2.15 + near * 0.1 * Math.sin(t * 0.8) : (0.92 - 0.66 * Math.sin(t * 0.8)) * near
    const pitch = known ? near * 0.55 : (0.16 - 0.2 * Math.sin(t * 0.55 + 1)) * near
    const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
    const eye = across * 2.1
    c.translate(w / 2, h / 2)
    const pop = end ? 1 + 0.12 * Math.sin(clamp(end / 0.45) * Math.PI) : 1
    c.scale(pop, pop)

    const seen = pieces.map((piece) => {
      const z = piece.z * (1 - settle)
      // Further pieces are made bigger, so that from the front all look the same size.
      const fit = (eye - z) / eye
      const [x0, y0] = [piece.x * fit, piece.y * fit]
      const x = x0 * cy + z * sy
      const back = z * cy - x0 * sy
      const y = y0 * cx - back * sx
      const deep = y0 * sx + back * cx
      const scale = (eye / Math.max(eye * 0.2, eye - deep)) * unit
      return { piece, x: x * scale, y: y * scale, deep, wide: Math.max(piece.long * Math.abs(cy), 0.55) * fit * scale, high: 1.12 * fit * scale }
    })
    seen.sort((a, b) => a.deep - b.deep)
    for (const { piece, x, y, deep, wide, high } of seen) {
      const far = clamp(0.5 - deep / (across * 1.5))
      c.globalAlpha = mix(1, 0.5, far * (1 - settle))
      c.fillStyle = settle > piece.turn ? "#ffffff" : piece.tone
      c.fillRect(x - wide / 2, y - high / 2, wide, high)
    }
    c.globalAlpha = 1
    // A frame closes around it when you are there.
    if (end) {
      const n = spring(clamp((end - 0.15) / 0.7))
      const [fw, fh] = [across * unit * 0.5 + unit * 3.4, ROWS * unit * 0.72 + unit * 2]
      c.strokeStyle = "#ffd63d"
      c.lineWidth = unit * 0.9
      c.lineCap = "round"
      c.lineJoin = "round"
      const arm = unit * 4 * n
      const out = 1 + (1 - n) * 0.35
      c.beginPath()
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [x, y] = [a * fw * out, b * fh * out]
        c.moveTo(x - a * arm, y)
        c.lineTo(x, y)
        c.lineTo(x, y - b * arm)
      }
      if (n > 0) c.stroke()
    }
  }
}

/** Loose sticks hanging in space. From one single spot they turn out to be a word, and loading walks you there. */
export function Viewpoint({ word = "Ready", progress, done, label, onFinished, className, ...props }: ViewpointProps) {
  const scene = React.useMemo(() => compose(word), [word])
  const { box, canvas } = useLoader(scene, { progress, done, label, onFinished }, { ending: 1.2, still: { t: 0, p: 0.75 } })
  return (
    <div data-slot="viewpoint" {...box} className={cn("relative h-64 w-full overflow-hidden rounded-3xl bg-[#2436e8]", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
