"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix, random, smooth, spring, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** The finest tiles: this many across and down. */
const fine = 32

interface Tile {
  x: number
  y: number
  size: number
  colour: number[]
  /** How uneven the picture is inside it. */
  busy: number
  /** When it falls apart into four, from 0 to 1. */
  at: number
  /** How far apart it is. */
  open: number
  parts?: Tile[]
}

/** Cuts a picture into four, and each part into four. The busiest parts go first, so faces and edges get sharp before the sky does. */
function cut(pixels: ArrayLike<number> | undefined, next: () => number) {
  const make = (x: number, y: number, size: number): Tile => {
    const parts = size > 1 ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => make(x + (a * size) / 2, y + (b * size) / 2, size / 2)) : undefined
    const i = (y * fine + x) * 4
    const colour = parts ? [0, 1, 2].map((k) => parts.reduce((sum, part) => sum + part.colour[k], 0) / 4) : pixels ? [pixels[i], pixels[i + 1], pixels[i + 2]] : [0, 0, 0]
    const busy = parts ? parts.reduce((sum, part) => sum + part.busy + part.size ** 2 * part.colour.reduce((d, v, k) => d + (v - colour[k]) ** 2, 0), 0) : 0
    return { x, y, size, colour: pixels || size > 1 ? colour : [next(), 0, 0], busy, at: 2, open: 0, parts }
  }
  const root = make(0, 0, fine)
  const waiting = [root]
  const order: Tile[] = []
  while (waiting.length) {
    let best = 0
    for (let i = 1; i < waiting.length; i++) if (waiting[i].busy + waiting[i].size > waiting[best].busy + waiting[best].size) best = i
    const [tile] = waiting.splice(best, 1)
    order.push(tile)
    for (const part of tile.parts ?? []) if (part.parts) waiting.push(part)
  }
  order.forEach((tile, i) => (tile.at = 0.03 + 0.93 * (Math.log(i + 1) / Math.log(order.length + 1))))
  return root
}

interface Pictures {
  small?: HTMLImageElement
  full?: HTMLImageElement
}

const scene = (pictures: React.RefObject<Pictures>) => (seed: number): Scene => {
  const next = random(seed)
  let root: Tile | undefined
  let made = ""
  const cover = (c: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number) => {
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight)
    const [iw, ih] = [image.naturalWidth * scale, image.naturalHeight * scale]
    c.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih)
  }
  return ({ c, w, h, t, dt, p, known, end, ink, calm }) => {
    const { small, full } = pictures.current
    const image = small ?? full
    const key = `${image?.src ?? ""}|${(w / h).toFixed(2)}`
    if (!root || key !== made) {
      let pixels: ArrayLike<number> | undefined
      if (image) {
        const board = document.createElement("canvas")
        board.width = board.height = fine
        const pen = board.getContext("2d", { willReadFrequently: true })!
        // The box can have any shape, so squeeze it into a square: the tiles stretch back later.
        pen.scale(fine / w, fine / h)
        cover(pen, image, w, h)
        try {
          pixels = pen.getImageData(0, 0, fine, fine).data
        } catch {
          // A picture from another site may be shown but not read. It then comes in grey tiles.
        }
      }
      const old = root
      root = cut(pixels, next)
      made = key
      // Keep what was already apart.
      const same = (a?: Tile, b?: Tile) => {
        if (!a || !b) return
        b.open = a.open
        a.parts?.forEach((part, i) => same(part, b.parts?.[i]))
      }
      same(old, root)
      if (!pixels) root.colour = []
    }
    const plain = !root.colour.length
    // Nobody knows how long: it keeps looking for the picture, finer and coarser.
    const goal = end || p === 1 ? 1 : known || p > 0.001 ? p : 0.5 + 0.2 * Math.sin(t * 1.5) + 0.06 * Math.sin(t * 4.1)
    const gap = Math.min(1.5, w / 160) * (1 - smooth(0.5, 1, end))
    const turned = end && full ? new Path2D() : undefined
    const unit = [w / fine, h / fine]
    const draw = (tile: Tile, x: number, y: number, tw: number, th: number, from: number[]) => {
      const colour = plain ? [0, 0, 0] : tile.colour
      if (tile.parts) {
        const want = goal >= tile.at ? 1 : 0
        tile.open = calm ? want : clamp(tile.open + ((want ? 1 : -1) * dt) / 0.45)
        if (tile.open > 0) {
          tile.parts.forEach((part, i) => {
            const late = clamp(tile.open * 1.45 - i * 0.15)
            const pop = 0.8 + 0.2 * (late < 1 ? spring(late) : 1)
            const [pw, ph] = [tw / 2, th / 2]
            const [px, py] = [x + (i % 2) * pw, y + (i > 1 ? ph : 0)]
            const tint = colour.map((v, k) => mix(v, plain ? 0 : part.colour[k], smooth(0, 0.7, late)))
            draw(part, px + (pw * (1 - pop)) / 2, py + (ph * (1 - pop)) / 2, pw * pop, ph * pop, tint)
          })
          return
        }
      }
      if (plain) {
        c.fillStyle = ink
        c.globalAlpha = 0.07 + 0.09 * (0.5 + 0.5 * Math.sin(tile.x * 12.9 + tile.y * 78.2 + t * 1.2))
      } else c.fillStyle = `rgb(${from.map(Math.round).join()})`
      const [iw, ih] = [Math.max(0.5, tw - gap), Math.max(0.5, th - gap)]
      if (Math.min(iw, ih) > 9) {
        c.beginPath()
        c.roundRect(x + gap / 2, y + gap / 2, iw, ih, Math.min(7, iw * 0.12) * (gap ? 1 : 0))
        c.fill()
      } else c.fillRect(x + gap / 2, y + gap / 2, iw, ih)
      if (turned) {
        // The real picture opens inside every tile, from the middle outwards.
        const far = Math.hypot((tile.x + tile.size / 2) / fine - 0.5, (tile.y + tile.size / 2) / fine - 0.5)
        const grown = calm ? 1 : smooth(far * 0.75, far * 0.75 + 0.35, end)
        if (grown) turned.rect(x + (tw * (1 - grown)) / 2, y + (th * (1 - grown)) / 2, tw * grown + 0.3, th * grown + 0.3)
      }
    }
    draw(root, 0, 0, unit[0] * fine, unit[1] * fine, root.colour)
    c.globalAlpha = 1
    if (turned && full) {
      c.clip(turned)
      cover(c, full, w, h)
    }
  }
}

export interface MosaicProps extends Omit<LoaderProps, "done" | "label"> {
  /** The picture. Leave it out while there is none yet, for example while a model paints it. */
  src?: string
  alt: string
  /** A tiny version, such as a blur placeholder. The tiles take their colours from it. */
  preview?: string
}

/** One tile falls apart into four, and those into four, busiest parts first, until it is a picture. */
export function Mosaic({ src, alt, preview, progress, onFinished, className, ...props }: MosaicProps) {
  const pictures = React.useRef<Pictures>({})
  const [make] = React.useState(() => scene(pictures))
  const [loaded, setLoaded] = React.useState("")
  const [shown, setShown] = React.useState("")
  React.useEffect(() => {
    pictures.current.small = undefined
    if (!preview) return
    const image = new Image()
    image.onload = () => (pictures.current.small = image)
    image.src = preview
    return () => void (image.onload = null)
  }, [preview])
  React.useEffect(() => {
    pictures.current.full = undefined
    setLoaded("")
    setShown("")
    if (!src) return
    const image = new Image()
    image.onload = () => {
      pictures.current.full = image
      setLoaded(src)
    }
    image.src = src
    return () => void (image.onload = null)
  }, [src])
  const done = Boolean(src) && loaded === src
  const { box, canvas } = useLoader(make, { progress, done, label: `Loading ${alt}`, onFinished: () => { setShown(src ?? ""); onFinished?.() } }, { ending: 1.15, still: { t: 0, p: 0.55 } })
  const over = done && shown === src
  return (
    <div data-slot="mosaic" className={cn("relative aspect-[4/3] w-full overflow-hidden rounded-3xl", className)} {...props}>
      <div {...box} aria-hidden={over || undefined} className={cn("absolute inset-0", over && "invisible")}><canvas {...canvas} /></div>
      {done ? <img src={src} alt={alt} className={cn("absolute inset-0 size-full object-cover", !over && "opacity-0")} /> : null}
    </div>
  )
}
