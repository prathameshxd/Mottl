"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface PlaneButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  icon?: React.ReactNode
  sentLabel?: string
  /** Runs as the plane takes off. */
  onSend?: () => void
  /** Brings the button back after this many milliseconds. Leave out to stay on the sent label. */
  resetAfter?: number
}

type P3 = [number, number, number]
const ROOM = { x: 260, y: 170 }
const TIME = 2300
// Half the length and half the width of the sheet, and the height of the keel.
const L = 54
const H = 34
const K = 11

const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))
const smooth = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** Turns a point around the line through a and b. */
function hinge(p: P3, a: P3, b: P3, angle: number): P3 {
  const n = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const k = [(b[0] - a[0]) / n, (b[1] - a[1]) / n, (b[2] - a[2]) / n]
  const v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const dot = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c)
  return [
    a[0] + v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * dot,
    a[1] + v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * dot,
    a[2] + v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * dot,
  ]
}

/** The sheet at one moment. `nose` folds the front corners in, `wings` folds the rest. */
function sheet(nose: number, wings: number): { points: P3[]; light: number }[] {
  return [1, -1].flatMap((side) => {
    if (wings === 0) {
      const tip: P3 = [L, 0, 0]
      const edge: P3 = [L - H, H * side, 0]
      return [
        { points: [[-L, 0, 0], tip, edge, [-L, H * side, 0]] as P3[], light: 0 },
        { points: [tip, edge, hinge([L, H * side, 0], tip, edge, -Math.PI * nose * side)], light: nose * 0.2 },
      ]
    }
    // The keel drops from the middle line, and the wing turns back up to level.
    const down = wings * 1.42
    const fold = (p: P3): P3 => {
      const y = Math.abs(p[1])
      const flat = Math.max(0, y - K)
      const keel = Math.min(y, K)
      const up = down - wings * 1.56
      return [p[0], side * (keel * Math.cos(down) + flat * Math.cos(up)), -(keel * Math.sin(down) + flat * Math.sin(up))]
    }
    return [
      { points: ([[-L, 0, 0], [L, 0, 0], [L - K * 1.6, K, 0], [-L, K, 0]] as P3[]).map(fold), light: 0.3 },
      // The front edge folds back once more, which makes the long pointed wing.
      { points: ([[-L, K, 0], [L - K * 1.6, K, 0], [mix(L - H, 6 - L, wings), H, 0], [-L, H, 0]] as P3[]).map(fold), light: side > 0 ? 0.02 : 0.14 },
    ]
  })
}

/** Folds itself into a paper plane and flies off with your message. */
export function PlaneButton({ label, icon, sentLabel = "Sent", onSend, resetAfter, className, disabled, ...props }: PlaneButtonProps) {
  const [stage, setStage] = React.useState<"ready" | "flying" | "sent">("ready")
  const button = React.useRef<HTMLButtonElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const send = React.useRef(onSend)
  send.current = onSend

  React.useEffect(() => {
    if (stage === "ready") return
    if (stage === "sent") {
      if (!resetAfter) return
      const t = setTimeout(() => setStage("ready"), resetAfter)
      return () => clearTimeout(t)
    }
    const el = button.current
    const draw = canvas.current?.getContext("2d")
    if (!el || !draw || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      send.current?.()
      setStage("sent")
      return
    }
    const wide = el.offsetWidth
    const tall = el.offsetHeight
    const w = wide + ROOM.x * 2
    const h = tall + ROOM.y * 2
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    draw.canvas.width = w * ratio
    draw.canvas.height = h * ratio
    draw.scale(ratio, ratio)
    const look = getComputedStyle(el)
    const paper = look.getPropertyValue("--paper") || look.backgroundColor
    const ink = look.color
    const trail: [number, number][] = []
    const start = performance.now()
    let frame = 0
    let gone = false

    const paint = (now: number) => {
      const t = Math.min(1, (now - start) / TIME)
      draw.clearRect(0, 0, w, h)
      const shrink = smooth(part(t, 0, 0.13))
      const nose = smooth(part(t, 0.13, 0.31))
      const wings = smooth(part(t, 0.32, 0.47))
      const fly = part(t, 0.56, 1)
      if (fly > 0 && !gone) {
        gone = true
        send.current?.()
      }
      if (shrink < 1) {
        // Still a button, on its way to being a sheet of paper.
        draw.fillStyle = paper
        draw.beginPath()
        const bw = mix(wide, L * 2, shrink)
        const bh = mix(tall, H * 2, shrink)
        draw.roundRect((w - bw) / 2, (h - bh) / 2, bw, bh, (bh / 2) * (1 - shrink))
        draw.fill()
      } else {
        // Leans back, then goes: out to the right, up and over.
        const pull = Math.sin(part(t, 0.47, 0.6) * Math.PI) * 22
        const go = fly ** 1.7
        const x = w / 2 - pull + go * (w / 2 + 90)
        const y = h / 2 + pull * 0.35 + Math.sin(go * Math.PI * 1.15) * 34 - go * go * (h / 2 + 50)
        const turn = -0.42 * wings + Math.sin(go * 5) * 0.22 * (fly > 0 ? 1 : 0)
        const tilt = 0.95 * wings + Math.sin(fly * 9) * 0.35 * fly
        const roll = 0.55 * wings
        const size = 1 + wings * 0.3 + Math.sin(wings * Math.PI) * 0.12 - go * 0.25
        if (fly > 0) trail.push([x - 46 * size, y + 10])
        draw.fillStyle = paper
        trail.forEach(([tx, ty], i) => {
          if (i % 4) return
          draw.globalAlpha = 0.45 * (1 - part(trail.length - i, 0, 46))
          draw.beginPath()
          draw.arc(tx, ty, 1.7, 0, 7)
          draw.fill()
        })
        draw.globalAlpha = 1
        const place = ([px, py, pz]: P3): P3 => {
          const y1 = py * Math.cos(tilt) - pz * Math.sin(tilt)
          const z1 = py * Math.sin(tilt) + pz * Math.cos(tilt)
          const x2 = px * Math.cos(roll) + z1 * Math.sin(roll)
          const z2 = -px * Math.sin(roll) + z1 * Math.cos(roll)
          const deep = (520 / (520 - z2)) * size
          return [x + (x2 * Math.cos(turn) - y1 * Math.sin(turn)) * deep, y + (x2 * Math.sin(turn) + y1 * Math.cos(turn)) * deep, z2]
        }
        const faces = sheet(nose, wings).map((f, i) => {
          const points = f.points.map(place)
          return { ...f, points, z: points.reduce((s, p) => s + p[2], 0) / points.length + i * 0.01 }
        })
        faces.sort((a, b) => a.z - b.z)
        for (const f of faces) {
          draw.beginPath()
          f.points.forEach(([px, py], i) => (i ? draw.lineTo(px, py) : draw.moveTo(px, py)))
          draw.closePath()
          draw.fillStyle = paper
          draw.fill()
          draw.globalAlpha = f.light
          draw.fillStyle = ink
          draw.fill()
          draw.globalAlpha = 0.22
          draw.strokeStyle = ink
          draw.lineWidth = 0.75
          draw.stroke()
          draw.globalAlpha = 1
        }
      }
      if (t < 1) frame = requestAnimationFrame(paint)
      else setStage("sent")
    }
    paint(start)
    frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [stage, resetAfter])

  return (
    <span className="relative inline-grid place-items-center">
      <button
        ref={button}
        type="button"
        data-slot="plane-button"
        data-stage={stage}
        disabled={disabled}
        aria-disabled={stage !== "ready" || undefined}
        onClick={() => stage === "ready" && setStage("flying")}
        className={cn(
          "inline-flex h-16 select-none items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-[#2b59ff] px-9 text-lg font-medium text-white outline-none [grid-area:1/1] [&_svg]:size-5",
          "transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40 motion-reduce:transition-none",
          stage === "ready" ? "ui-pop" : "cursor-default opacity-0",
          className,
        )}
        {...props}
      >
        {label}
        {icon}
      </button>
      {stage === "sent" ? (
        <span aria-hidden="true" className="ui-rise pointer-events-none flex items-center gap-2 text-lg font-medium [grid-area:1/1]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" className="size-5"><path d="m4 12.5 5.2 5.2L20 7" /></svg>
          {sentLabel}
        </span>
      ) : null}
      <canvas ref={canvas} aria-hidden="true" style={{ width: `calc(100% + ${ROOM.x * 2}px)`, height: `calc(100% + ${ROOM.y * 2}px)`, left: -ROOM.x, top: -ROOM.y }} className={cn("pointer-events-none absolute z-10 max-w-none", stage !== "flying" && "hidden")} />
      <span role="status" className="sr-only">{stage === "sent" ? sentLabel : ""}</span>
    </span>
  )
}
