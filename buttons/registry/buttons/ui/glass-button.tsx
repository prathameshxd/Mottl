"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface GlassButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  /** Etched into the glass. */
  label: string
  /** Shown behind the glass once it is broken. */
  brokenLabel: string
  /** How many presses it takes. */
  hits?: number
  onBreak?: () => void
  /** Puts in a new pane after this many milliseconds. Leave out to keep it broken. */
  resetAfter?: number
}

type P = [number, number]
const ROOM = 130
const ARMS = 13

/** Real glass. It cracks where you hit it, and the last hit brings it down. */
export function GlassButton({ label, brokenLabel, hits = 3, onBreak, resetAfter, className, ...props }: GlassButtonProps) {
  const [count, setCount] = React.useState(0)
  const button = React.useRef<HTMLButtonElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const web = React.useRef<{ x: number; y: number; at: P[][] } | null>(null)
  const frame = React.useRef(0)
  const broken = count >= hits

  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])
  React.useEffect(() => {
    if (!broken || !resetAfter) return
    const t = setTimeout(() => {
      cancelAnimationFrame(frame.current)
      const el = canvas.current
      el?.getContext("2d")?.clearRect(0, 0, el.width, el.height)
      web.current = null
      setCount(0)
    }, resetAfter)
    return () => clearTimeout(t)
  }, [broken, resetAfter])

  const hit = (x: number, y: number) => {
    const el = button.current
    const draw = canvas.current?.getContext("2d")
    if (!el || !draw || broken) return
    const w = el.offsetWidth
    const h = el.offsetHeight
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const now = count + 1
    if (!web.current) {
      draw.canvas.width = (w + ROOM * 2) * ratio
      draw.canvas.height = (h + ROOM * 2) * ratio
      // Cracks run out from the first hit, joined by uneven rings.
      const rings = [0, 13, 30, 56, 92, 145, 220, Math.hypot(w, h) + 80]
      const arms = Array.from({ length: ARMS }, (_, i) => ((i + Math.random() * 0.7) / ARMS) * Math.PI * 2)
      web.current = { x, y, at: arms.map((a) => rings.map((r, k) => { const far = r * (k ? 0.78 + Math.random() * 0.44 : 0); const bend = a + (Math.random() - 0.5) * 0.16; return [x + Math.cos(bend) * far, y + Math.sin(bend) * far] as P })) }
    }
    const { at } = web.current
    const inside = () => {
      draw.beginPath()
      draw.roundRect(0, 0, w, h, Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0))
    }
    draw.setTransform(ratio, 0, 0, ratio, ROOM * ratio, ROOM * ratio)
    draw.clearRect(-ROOM, -ROOM, w + ROOM * 2, h + ROOM * 2)
    setCount(now)
    if (now < hits) {
      const reach = Math.max(2, Math.round((now / (hits - 1)) * 7))
      draw.save()
      inside()
      draw.clip()
      draw.lineJoin = "round"
      const lines = (dx: number, colour: string, width: number) => {
        draw.strokeStyle = colour
        draw.lineWidth = width
        draw.beginPath()
        at.forEach((arm, i) => {
          const long = Math.max(2, reach - (i % 3 === 1 && now < hits - 1 ? 1 : 0))
          arm.slice(0, long + 1).forEach(([px, py], k) => (k ? draw.lineTo(px + dx, py + dx) : draw.moveTo(px + dx, py + dx)))
          const next = at[(i + 1) % ARMS]
          for (let k = 1; k < long; k++) {
            if ((i * 7 + k * 3) % 5 === 0) continue
            draw.moveTo(arm[k][0] + dx, arm[k][1] + dx)
            draw.lineTo(next[k][0] + dx, next[k][1] + dx)
          }
        })
        draw.stroke()
      }
      lines(0.9, "rgb(20 60 90 / 0.4)", 1)
      lines(0, "rgb(255 255 255 / 0.95)", 1.1)
      draw.restore()
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        el.animate({ transform: ["none", "translate(-4px, 2px) rotate(-0.6deg)", "translate(4px, -1px) rotate(0.5deg)", "translate(-2px, 0)", "none"] }, 260)
      return
    }
    onBreak?.()
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    // Every shard keeps its own piece of the pane.
    const pane = document.createElement("canvas")
    pane.width = w * ratio
    pane.height = h * ratio
    const p = pane.getContext("2d")
    if (!p) return
    p.scale(ratio, ratio)
    const tint = p.createLinearGradient(0, 0, w, h)
    ;["#e6f7ff", "#a9d8f0", "#d8f1fc", "#8fc6e4"].forEach((c, i) => tint.addColorStop(i / 3, c))
    p.fillStyle = tint
    p.roundRect(0, 0, w, h, Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0))
    p.fill()
    const look = getComputedStyle(el)
    p.fillStyle = "#0c3a54"
    p.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`
    p.textAlign = "center"
    p.textBaseline = "middle"
    p.fillText(label, w / 2, h / 2 + 1)

    const shards = at.flatMap((arm, i) => {
      const next = at[(i + 1) % ARMS]
      return arm.slice(1).map((outer, k) => {
        const points: P[] = k ? [arm[k], outer, next[k + 1], next[k]] : [arm[0], outer, next[1]]
        const cx = points.reduce((s, q) => s + q[0], 0) / points.length
        const cy = points.reduce((s, q) => s + q[1], 0) / points.length
        const far = Math.hypot(cx - x, cy - y) || 1
        const push = 260 / (far + 45)
        return { points, cx, cy, vx: ((cx - x) / far) * push + (Math.random() - 0.5), vy: ((cy - y) / far) * push * 0.7 - 1.2 - Math.random() * 1.6, spin: (Math.random() - 0.5) * 0.16, flip: 0.04 + Math.random() * 0.1, late: far * 0.03, dx: 0, dy: 0, turn: 0 }
      })
    }).filter((s) => s.points.some(([px, py]) => px > 0 && px < w && py > 0 && py < h) || (s.cx > 0 && s.cx < w && s.cy > 0 && s.cy < h))
    let tick = 0
    const paint = () => {
      tick++
      draw.clearRect(-ROOM, -ROOM, w + ROOM * 2, h + ROOM * 2)
      for (const s of shards) {
        if (tick > s.late) {
          s.dx += s.vx
          s.dy += s.vy
          s.vy += 0.34
          s.turn += s.spin
        }
        draw.save()
        draw.globalAlpha = Math.max(0, Math.min(0.94, 1.6 - tick / 34))
        draw.translate(s.cx + s.dx, s.cy + s.dy)
        draw.rotate(s.turn)
        draw.scale(1, Math.cos(Math.max(0, tick - s.late) * s.flip))
        draw.translate(-s.cx, -s.cy)
        draw.beginPath()
        s.points.forEach(([px, py], k) => (k ? draw.lineTo(px, py) : draw.moveTo(px, py)))
        draw.closePath()
        draw.save()
        draw.clip()
        draw.drawImage(pane, 0, 0, w, h)
        draw.restore()
        if (tick > s.late) {
          draw.clip()
          inside()
          draw.clip()
          draw.beginPath()
          s.points.forEach(([px, py], k) => (k ? draw.lineTo(px, py) : draw.moveTo(px, py)))
          draw.closePath()
          draw.strokeStyle = "#fff"
          draw.lineWidth = 2
          draw.stroke()
        }
        draw.restore()
      }
      if (tick < 56) frame.current = requestAnimationFrame(paint)
      else draw.clearRect(-ROOM, -ROOM, w + ROOM * 2, h + ROOM * 2)
    }
    paint()
  }

  return (
    <button
      ref={button}
      type="button"
      data-slot="glass-button"
      data-hits={count}
      aria-disabled={broken || undefined}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        // A keyboard press lands near the middle.
        if (e.detail === 0) hit(e.currentTarget.offsetWidth * 0.42, e.currentTarget.offsetHeight * 0.45)
        else hit(e.clientX - box.left, e.clientY - box.top)
      }}
      className={cn(
        "relative inline-grid h-24 min-w-72 select-none place-items-center rounded-[1.75rem] bg-[#e11d12] px-12 text-xl font-semibold tracking-[-0.01em] text-white outline-none",
        "shadow-[inset_0_5px_14px_rgb(90_0_0/0.6)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    >
      <span aria-hidden={!broken} className={cn("[grid-area:1/1]", broken ? "ui-pop" : "opacity-0")}>{brokenLabel}</span>
      <span aria-hidden={broken} className={cn("[grid-area:1/1]", "invisible")}>{label}</span>
      {broken ? null : (
        <span className="ui-pop absolute inset-0 grid place-items-center rounded-[inherit] bg-[linear-gradient(118deg,#e6f7ff,#a9d8f0_30%,#d8f1fc_31%,#b7e0f4_52%,#9dd0ea_53%,#8fc6e4)] text-[#0c3a54] shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.8),inset_0_-8px_14px_-8px_rgb(12_80_120/0.5),0_18px_30px_-20px_rgb(12_60_90/0.9)]">
          <span className="[text-shadow:0_1px_0_rgb(255_255_255/0.8)]">{label}</span>
        </span>
      )}
      <canvas ref={canvas} aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: `calc(100% + ${ROOM * 2}px)`, height: `calc(100% + ${ROOM * 2}px)` }} className="pointer-events-none absolute z-10 max-w-none" />
      <span role="status" className="sr-only">{broken ? brokenLabel : count ? `Cracked. ${hits - count} more to break it.` : ""}</span>
    </button>
  )
}
