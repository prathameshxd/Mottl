"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface HalftoneItem {
  id: string
  title: string
  /** The address of a picture. It has to allow use from your site, or every dot is the same size. */
  src: string
  /** The part to keep in view when it is cropped, from 0 to 1 on each axis. */
  focus?: [x: number, y: number]
}

export interface HalftoneProps {
  label: string
  items: HalftoneItem[]
  value: string
  onValueChange: (id: string) => void
  /** The space between two dots, in pixels. */
  cell?: number
  className?: string
}

interface Picture {
  canvas: HTMLCanvasElement
  /** How big each dot is, from its brightness. */
  size: Float32Array
}

const wrap = (n: number, by: number) => ((n % by) + by) % by
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const smooth = (n: number) => n * n * (3 - 2 * n)

/**
 * Pictures seen through a screen of dots. A tap sends a wave through it, and
 * the dots close on one picture and open on the next.
 */
export function Halftone({ label, items, value, onValueChange, cell = 11, className }: HalftoneProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const count = items.length
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const now = React.useRef(at)
  const list = React.useRef(items)
  list.current = items
  const engine = React.useRef({
    to: (_next: number, _x: number, _y: number) => {},
    pull: (_by: number, _x: number, _y: number) => {},
    let: (_done: boolean) => {},
  })

  React.useLayoutEffect(() => {
    const el = root.current
    const face = canvas.current
    const pen = face?.getContext("2d")
    if (!el || !face || !pen) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const loaded = new Map<string, HTMLImageElement>()
    const ready = new Map<string, Picture>()
    const layer = document.createElement("canvas")
    const ink = layer.getContext("2d")!
    const dots: { x: number; y: number }[] = []
    let across = 0
    let width = 0
    let height = 0
    let scale = 1
    let frame = 0
    let last = 0
    // The wave: which pictures, how far it is, and how far away each dot is from its start.
    let old = now.current
    let next = now.current
    let front = 1
    let goal = 1
    let held = false
    let far = new Float32Array()
    const lens = { x: 0, y: 0, on: 0, want: 0 }
    let live = true

    const prepare = (i: number) => {
      const item = list.current[wrap(i, count)]
      if (!item) return
      const done = ready.get(item.id)
      if (done) return done
      const image = loaded.get(item.id)
      if (!image) {
        const fresh = new Image()
        fresh.crossOrigin = "anonymous"
        fresh.onload = () => {
          if (!live) return
          loaded.set(item.id, fresh)
          wake()
        }
        fresh.src = item.src
        return
      }
      if (!width) return
      const page = document.createElement("canvas")
      page.width = face.width
      page.height = face.height
      const c = page.getContext("2d", { willReadFrequently: true })!
      const fit = Math.max(page.width / image.width, page.height / image.height)
      const [fx, fy] = item.focus ?? [0.5, 0.5]
      const w = image.width * fit
      const h = image.height * fit
      c.drawImage(image, (page.width - w) * fx, (page.height - h) * fy, w, h)
      const size = new Float32Array(dots.length).fill(0.6)
      try {
        // A tiny copy gives the average colour of every cell in one read.
        const small = document.createElement("canvas")
        const rows = Math.ceil(height / (cell * 0.866)) + 1
        small.width = across
        small.height = rows
        const s = small.getContext("2d", { willReadFrequently: true })!
        s.drawImage(page, 0, 0, across, rows)
        const { data } = s.getImageData(0, 0, across, rows)
        for (let d = 0; d < dots.length; d++) {
          const light = (data[d * 4] * 0.35 + data[d * 4 + 1] * 0.45 + data[d * 4 + 2] * 0.2) / 255
          size[d] = 0.24 + Math.sqrt(light) * 0.62
        }
      } catch {
        // A picture from elsewhere can be drawn but not read.
      }
      const picture = { canvas: page, size }
      ready.set(item.id, picture)
      return picture
    }

    const screen = (picture: Picture, radius: (i: number) => number) => {
      ink.globalCompositeOperation = "source-over"
      ink.clearRect(0, 0, layer.width, layer.height)
      ink.beginPath()
      for (let i = 0; i < dots.length; i++) {
        const r = radius(i) * cell * 0.62 * scale
        if (r < 0.3) continue
        const x = dots[i].x * scale
        const y = dots[i].y * scale
        ink.moveTo(x + r, y)
        ink.arc(x, y, r, 0, 6.2832)
      }
      ink.fill()
      ink.globalCompositeOperation = "source-in"
      ink.drawImage(picture.canvas, 0, 0)
      pen.drawImage(layer, 0, 0)
    }
    const draw = () => {
      const a = prepare(old)
      const b = prepare(next)
      const top = front >= 1 ? b : a
      if (!top) return
      pen.clearRect(0, 0, face.width, face.height)
      if (front >= 1 && lens.on < 0.01) return void pen.drawImage(top.canvas, 0, 0)
      const under = (i: number) => {
        if (lens.on < 0.01) return 0
        const d = Math.hypot(dots[i].x - lens.x, dots[i].y - lens.y)
        return smooth(clamp(1.5 - d / 95)) * lens.on
      }
      // A full dot is wide enough to touch the ones around it, so no gap is left.
      const seen = (p: Picture, i: number, open: number) => {
        const loose = Math.max(under(i), 1 - open)
        return open <= 0 ? 0 : (1.06 + (p.size[i] - 1.06) * Math.min(1, loose * 1.7)) * Math.min(1, open * 2.2)
      }
      const reach = 0.42
      const local = (i: number) => clamp((front * (1 + reach) - far[i]) / reach)
      if (front < 1 && a) screen(a, (i) => seen(a, i, 1 - clamp(local(i) * 2)))
      if (b && front > 0) screen(b, front >= 1 ? (i) => seen(b, i, 1) : (i) => seen(b, i, clamp(local(i) * 2 - 1)))
      if (front <= 0 && !a && b) pen.drawImage(b.canvas, 0, 0)
    }
    const loop = (time: number) => {
      const dt = Math.min(0.034, (time - last) / 1000)
      last = time
      if (held) front += (goal - front) * Math.min(1, dt * 20)
      else if (front !== goal) {
        const ahead = goal - front
        front += Math.sign(ahead) * Math.min(Math.abs(ahead), dt * 1.05)
        if (front === goal) {
          if (goal === 0) next = old
          front = 1
          old = next
          goal = 1
        }
      }
      lens.on += (lens.want - lens.on) * Math.min(1, dt * 9)
      if (Math.abs(lens.want - lens.on) < 0.01) lens.on = lens.want
      draw()
      frame = front !== goal || lens.on !== lens.want ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const spread = (x: number, y: number) => {
      const most = Math.max(Math.hypot(x, y), Math.hypot(width - x, y), Math.hypot(x, height - y), Math.hypot(width - x, height - y))
      far = Float32Array.from(dots, (d) => Math.hypot(d.x - x, d.y - y) / most)
    }
    engine.current = {
      to(where, x, y) {
        old = next
        next = where
        held = false
        if (calm.matches) {
          front = goal = 1
          old = next
          return wake()
        }
        spread(x, y)
        front = 0
        goal = 1
        wake()
      },
      pull(by, x, y) {
        const where = now.current + Math.sign(by)
        if (!held) {
          old = now.current
          spread(x, y)
          front = 0
        }
        next = where
        held = true
        goal = Math.min(0.94, Math.abs(by))
        wake()
      },
      let(done) {
        held = false
        goal = done ? 1 : 0
        if (calm.matches) front = 0.999
        wake()
      },
    }
    const measure = () => {
      width = el.clientWidth
      height = el.clientHeight
      if (!width) return
      scale = Math.min(2, devicePixelRatio || 1)
      face.width = layer.width = Math.round(width * scale)
      face.height = layer.height = Math.round(height * scale)
      dots.length = 0
      ready.clear()
      across = Math.ceil(width / cell) + 1
      const rows = Math.ceil(height / (cell * 0.866)) + 1
      for (let r = 0; r < rows; r++) for (let c = 0; c < across; c++) dots.push({ x: c * cell + (r % 2 ? cell / 2 : 0), y: r * cell * 0.866 })
      spread(width / 2, height / 2)
      draw()
      wake()
    }
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    list.current.forEach((_, i) => prepare(i))
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || calm.matches) return
      const box = el.getBoundingClientRect()
      lens.x = e.clientX - box.left
      lens.y = e.clientY - box.top
      lens.want = 1
      if (!frame) draw()
      wake()
    }
    const leave = () => {
      lens.want = 0
      wake()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      sized.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
    }
  }, [cell, count])

  React.useEffect(() => {
    const by = Math.round(wrap(at - now.current + count / 2, count) - count / 2)
    if (!by) return
    now.current += by
    const el = root.current!
    engine.current.to(now.current, by > 0 ? el.clientWidth : 0, el.clientHeight / 2)
  }, [at, count])

  const point = (x: number, y: number) => {
    const box = root.current!.getBoundingClientRect()
    return [x - box.left, y - box.top] as const
  }
  const tell = () => {
    const next = items[wrap(now.current, count)]
    if (next && next.id !== value) onValueChange(next.id)
  }
  const go = (by: number, x: number, y: number) => {
    now.current += by
    engine.current.to(now.current, x, y)
    tell()
  }
  const start = React.useRef([0, 0] as readonly [number, number])
  const pulled = (dx: number) => -dx / ((root.current?.clientWidth ?? 1) * 0.7)
  useDrag(root, {
    axis: "x",
    claim: (d) => void (start.current = point(d.x - d.dx, d.y - d.dy)),
    move: (d) => engine.current.pull(pulled(d.dx) || 0.001, ...start.current),
    end: (d) => {
      const by = pulled(d.dx)
      const done = Math.abs(by) > 0.3 || Math.abs(d.vx) > 400
      if (done) now.current += Math.sign(by)
      engine.current.let(done)
      tell()
    },
  })

  return (
    <div
      ref={root}
      data-slot="halftone"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={at + 1}
      aria-valuetext={`${items[at]?.title}, ${at + 1} of ${count}`}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
        if (!by) return
        e.preventDefault()
        const el = e.currentTarget
        go(by, by > 0 ? el.clientWidth : 0, el.clientHeight / 2)
      }}
      onClick={(e) => go(1, ...point(e.clientX, e.clientY))}
      className={cn("relative isolate aspect-[4/5] w-full cursor-pointer touch-pan-y select-none overflow-hidden rounded-[2rem] bg-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:aspect-[16/10]", className)}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      <span key={items[at]?.id} aria-hidden="true" className="ui-pop absolute bottom-5 left-5 origin-left rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{items[at]?.title}</span>
    </div>
  )
}
