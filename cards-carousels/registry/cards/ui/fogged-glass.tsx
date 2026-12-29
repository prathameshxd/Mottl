"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface FoggedGlassProps extends Omit<React.ComponentProps<"div">, "ref"> {
  /** The address of the picture behind the glass. */
  src: string
  /** What the picture shows. */
  alt: string
  /** Something a finger has drawn on it already: lines of points, from 0 to 1 on each axis. */
  drawing?: [x: number, y: number][][]
  /** Seconds before the fog comes back. */
  returns?: number
}

interface Drop {
  x: number
  y: number
  r: number
  speed: number
  wait: number
}

/** A cold window with a view. Wipe it with a finger, watch the drops run, and it fogs up again. */
export function FoggedGlass({ src, alt, drawing, returns = 5, className, children, ...props }: FoggedGlassProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const engine = React.useRef({ wipe: (_x: number, _y: number, _fresh: boolean) => {}, all: () => {} })
  const first = React.useRef(drawing)

  React.useLayoutEffect(() => {
    const el = root.current
    const face = canvas.current
    const pen = face?.getContext("2d")
    if (!el || !face || !pen) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const fog = document.createElement("canvas")
    const clear = document.createElement("canvas")
    const mist = fog.getContext("2d")!
    const wet = clear.getContext("2d")!
    const image = new Image()
    let drops: Drop[] = []
    let width = 0
    let height = 0
    let scale = 1
    let frame = 0
    let last = 0
    let touched = 0
    let lastFade = 0
    let from: [number, number] | null = null
    let seen = false

    const cover = (c: CanvasRenderingContext2D, w: number, h: number) => {
      const fit = Math.max(w / image.width, h / image.height)
      c.drawImage(image, (w - image.width * fit) / 2, (h - image.height * fit) / 2, image.width * fit, image.height * fit)
    }
    const prepare = () => {
      if (!width || !image.complete || !image.width) return
      // Shrinking a picture and growing it back blurs it in every browser.
      let small = document.createElement("canvas")
      small.width = 28
      small.height = Math.round((28 * height) / width)
      const s = small.getContext("2d")!
      s.imageSmoothingQuality = "high"
      cover(s, small.width, small.height)
      for (let k = 0; k < 3; k++) {
        const more = document.createElement("canvas")
        more.width = small.width * 2
        more.height = small.height * 2
        more.getContext("2d")!.drawImage(small, 0, 0, more.width, more.height)
        small = more
      }
      mist.imageSmoothingQuality = "high"
      mist.globalAlpha = 1
      mist.drawImage(small, 0, 0, fog.width, fog.height)
      mist.fillStyle = "rgb(226 233 238 / 0.46)"
      mist.fillRect(0, 0, fog.width, fog.height)
      // Thousands of droplets too small to run.
      const many = Math.min(9000, (width * height) / 26)
      for (let i = 0; i < many; i++) {
        const x = Math.random() * fog.width
        const y = Math.random() * fog.height
        const r = (0.35 + Math.random() ** 9 * 1.5) * scale
        mist.fillStyle = `rgb(255 255 255 / ${0.07 + Math.random() * 0.13})`
        mist.beginPath()
        mist.arc(x, y, r, 0, 6.3)
        mist.fill()
        mist.fillStyle = "rgb(30 45 60 / 0.09)"
        mist.fillRect(x - r * 0.4, y + r * 0.6, r, r * 0.4)
      }
    }
    const stroke = (x1: number, y1: number, x2: number, y2: number, wide: number) => {
      wet.lineCap = "round"
      for (const [w, a] of [[1.25, 0.3], [1, 0.55], [0.78, 1]]) {
        wet.strokeStyle = `rgb(0 0 0 / ${a})`
        wet.lineWidth = wide * w * scale
        wet.beginPath()
        wet.moveTo(x1 * scale, y1 * scale)
        wet.lineTo(x2 * scale + 0.01, y2 * scale)
        wet.stroke()
      }
    }
    const draw = () => {
      pen.globalCompositeOperation = "source-over"
      pen.clearRect(0, 0, face.width, face.height)
      pen.drawImage(fog, 0, 0)
      pen.globalCompositeOperation = "destination-out"
      pen.drawImage(clear, 0, 0)
      pen.globalCompositeOperation = "source-over"
      for (const d of drops) {
        const x = d.x * scale
        const y = d.y * scale
        const r = d.r * scale
        const light = pen.createRadialGradient(x, y + r * 0.7, r * 0.1, x, y, r * 1.25)
        light.addColorStop(0, "rgb(255 255 255 / 0.55)")
        light.addColorStop(0.55, "rgb(255 255 255 / 0.08)")
        light.addColorStop(0.85, "rgb(10 25 35 / 0.36)")
        light.addColorStop(1, "rgb(10 25 35 / 0)")
        pen.fillStyle = light
        pen.beginPath()
        pen.ellipse(x, y, r, r * 1.25, 0, 0, 6.3)
        pen.fill()
        pen.fillStyle = "rgb(255 255 255 / 0.85)"
        pen.beginPath()
        pen.arc(x - r * 0.32, y - r * 0.5, r * 0.18, 0, 6.3)
        pen.fill()
      }
    }
    const loop = (now: number) => {
      const time = Math.min(0.034, (now - last) / 1000)
      last = now
      drops = drops.filter((d) => {
        d.wait -= time
        if (d.wait > 0) return true
        // They stick, then slip, and get smaller as they leave a trail.
        d.speed += (26 + d.r * 24 - d.speed) * time * 2.2
        if (Math.random() < time * 1.3) d.speed *= 0.12
        const y = d.y + d.speed * time
        const x = d.x + (Math.random() - 0.5) * 0.5
        stroke(d.x, d.y, x, y, d.r * 1.5)
        d.x = x
        d.y = y
        d.r -= time * 0.24
        return d.r > 1.1 && d.y < height + 10
      })
      const idle = now - touched > returns * 1000
      if (idle && now - lastFade > 70) {
        lastFade = now
        wet.globalCompositeOperation = "destination-out"
        wet.fillStyle = "rgb(0 0 0 / 0.028)"
        wet.fillRect(0, 0, clear.width, clear.height)
        wet.globalCompositeOperation = "source-over"
      }
      draw()
      // Fully fogged after a while, then it rests.
      const over = now - touched > returns * 1000 + 9000
      if (over) wet.clearRect(0, 0, clear.width, clear.height)
      if (over) draw()
      frame = drops.length || !over ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      touched = performance.now()
      if (calm.matches) return draw()
      if (frame) return
      last = touched
      frame = requestAnimationFrame(loop)
    }
    const drip = (x: number, y: number) => {
      if (!calm.matches && drops.length < 26) drops.push({ x, y, r: 2.6 + Math.random() * 2.6, speed: 0, wait: 0.15 + Math.random() * 0.9 })
    }
    const greet = () => {
      if (!seen || !width || !first.current) return
      for (const line of first.current) {
        line.forEach(([x, y], i) => {
          const [a, b] = line[Math.max(0, i - 1)]
          stroke(a * width, b * height, x * width, y * height, 17)
        })
        const low = line.reduce((p, q) => (q[1] > p[1] ? q : p))
        drip(low[0] * width, low[1] * height + 8)
      }
      wake()
    }
    engine.current = {
      wipe(x, y, fresh) {
        const [a, b] = fresh || !from ? [x, y] : from
        const speed = Math.hypot(x - a, y - b)
        stroke(a, b, x, y, 40)
        from = [x, y]
        if (Math.random() < 0.05 + speed / 420) drip(x + (Math.random() - 0.5) * 26, y + 18)
        wake()
      },
      all() {
        wet.fillRect(0, 0, clear.width, clear.height)
        wake()
      },
    }
    const measure = () => {
      if (el.clientWidth === width && el.clientHeight === height) return
      width = el.clientWidth
      height = el.clientHeight
      if (!width) return
      scale = Math.min(2, devicePixelRatio || 1)
      for (const c of [face, fog, clear]) {
        c.width = Math.round(width * scale)
        c.height = Math.round(height * scale)
      }
      prepare()
      draw()
      greet()
    }
    image.onload = () => {
      prepare()
      draw()
    }
    image.src = src
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        seen = true
        greet()
      },
      { threshold: 0.4 },
    )
    watch.observe(el)
    return () => {
      image.onload = null
      cancelAnimationFrame(frame)
      sized.disconnect()
      watch.disconnect()
    }
  }, [src, returns])

  const wipe = (x: number, y: number, fresh = false) => {
    const box = root.current!.getBoundingClientRect()
    engine.current.wipe(x - box.left, y - box.top, fresh)
  }
  useDrag(root, {
    axis: "both",
    // A mouse can go any way. A finger moving up or down is scrolling the page.
    claim: (d) => (d.touch && Math.abs(d.dy) > Math.abs(d.dx) ? false : wipe(d.x - d.dx, d.y - d.dy, true)),
    move: (d) => wipe(d.x, d.y),
  })

  return (
    <div
      ref={root}
      data-slot="fogged-glass"
      onPointerDown={(e) => e.pointerType === "mouse" && wipe(e.clientX, e.clientY, true)}
      onClick={(e) => (e.target as Element).tagName !== "BUTTON" && wipe(e.clientX, e.clientY, true)}
      className={cn("relative isolate aspect-[4/5] w-full cursor-crosshair touch-pan-y select-none overflow-hidden rounded-[1.75rem] bg-neutral-800 text-white shadow-[0_30px_50px_-28px_rgb(0_0_0/0.6)]", className)}
      {...props}
    >
      <img src={src} alt={alt} draggable={false} className="absolute inset-0 size-full object-cover" />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35),inset_0_1px_18px_rgb(255_255_255/0.22)]" />
      <div className="pointer-events-none absolute inset-0">{children}</div>
      <button type="button" onClick={() => engine.current.all()} className="absolute left-4 top-4 rounded-full bg-neutral-950 px-4 py-2 font-medium outline-none not-focus-visible:sr-only focus-visible:ring-2 focus-visible:ring-white">
        Clear the glass
      </button>
    </div>
  )
}
