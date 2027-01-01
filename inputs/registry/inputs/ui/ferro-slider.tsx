"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FerroSliderProps {
  label: string
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Turns a value into words for screen readers, such as "60 per cent". */
  format?: (value: number) => string
  className?: string
}

/** Room at both ends, so the whole drop fits in the dish. */
const PAD = 46
const TALL = 150
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** The drop, and how far apart its spikes stand. */
const DROP = 32
const GAP = 10.6
const LIGHT = { x: -0.56, y: -0.83 }
const ease = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const jitter = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
/** Two shapes that run into each other, the way drops do. */
const join = (a: number, b: number, soft: number) => Math.max(a, b) + ((Math.max(0, soft - Math.abs(a - b)) ** 2) / (4 * soft)) * ease(0, 7, Math.min(a, b) + Math.max(a, b) * 0.4)
/** Drops stay behind at every tenth of the way. */
const BEADS = 11
interface Liquid { at: number; near: number; far: number; beads: number[]; high: number; lean: number; fast: number }

function pour(ink: CanvasRenderingContext2D, width: number, { at, near, far, beads, high, lean, fast }: Liquid) {
  const long = DROP * (1 + fast * 0.3)
  const flat = (DROP - 2 - fast * 5) * 0.9
  const mid = TALL / 2
  ink.clearRect(0, 0, width, TALL)
  ink.save()
  ink.translate(0, mid)
  ink.lineCap = ink.lineJoin = "round"

  // The outline: how far the liquid reaches above and below the middle of the dish, all along it.
  const round = (x: number, c: number, r: number, tall = r) => tall * Math.sqrt(Math.max(0, 1 - ((x - c) / r) ** 2))
  const reach = (x: number) => join(join(round(x, far, 9, 7.5), round(x, near, 15, 12), 8), round(x, at, long, flat), 14)
  const [from, to] = [Math.min(far - 9, near - 15, at - long), Math.max(far + 9, near + 15, at + long)]
  const edge = Array.from({ length: 121 }, (_, i) => (from + to - (to - from) * Math.cos((i / 120) * Math.PI)) / 2).map((x) => [x, reach(x)])
  const body = (c: CanvasRenderingContext2D) => {
    c.beginPath()
    for (const [x, y] of edge) c.lineTo(x, -y)
    for (let i = edge.length - 1; i >= 0; i--) c.lineTo(edge[i][0], edge[i][1])
    c.closePath()
  }
  // What the drop leaves behind, and picks up again on its way back.
  beads.forEach((r, i) => {
    const x = PAD + (i / (BEADS - 1)) * (width - PAD * 2)
    ink.fillStyle = "rgba(40,44,60,0.16)"
    ink.beginPath()
    ink.arc(x, 0, 1.8, 0, 7)
    ink.fill()
    if (r < 0.4) return
    const shade = ink.createRadialGradient(x + 1, r * 0.75, r * 0.4, x + 1, r * 0.75, r * 1.7)
    shade.addColorStop(0, "rgba(18,20,34,0.42)")
    shade.addColorStop(1, "rgba(18,20,34,0)")
    ink.fillStyle = shade
    ink.fillRect(x - r * 2, -r * 2, r * 4, r * 5)
    const wet = ink.createRadialGradient(x - r * 0.3, -r * 0.45, 0, x, 0, r)
    wet.addColorStop(0, "#3d424d")
    wet.addColorStop(0.45, "#0d0e12")
    wet.addColorStop(0.86, "#08090b")
    wet.addColorStop(1, "#3a4254")
    ink.fillStyle = wet
    ink.beginPath()
    ink.ellipse(x, 0, r, r * 0.92, 0, 0, 7)
    ink.fill()
    ink.fillStyle = "rgba(255,255,255,0.94)"
    ink.beginPath()
    ink.ellipse(x - r * 0.3, -r * 0.46, r * 0.34, r * 0.17, -0.5, 0, 7)
    ink.fill()
    ink.fillStyle = "rgba(150,172,214,0.5)"
    ink.beginPath()
    ink.ellipse(x + r * 0.22, r * 0.6, r * 0.4, r * 0.11, -0.25, 0, 7)
    ink.fill()
  })
  ink.save()
  ink.shadowColor = "rgba(18,20,34,0.5)"
  ink.shadowBlur = 16 * (ink.canvas.width / width)
  ink.shadowOffsetY = 9 * (ink.canvas.width / width)
  body(ink)
  ink.fillStyle = "#0b0c10"
  ink.fill()
  ink.restore()

  // Wet and black: nearly all you see is what it mirrors.
  const skin = ink.createLinearGradient(0, -flat, 0, flat)
  for (const [k, c] of [[0, "#4b505c"], [0.16, "#16181d"], [0.5, "#060709"], [0.84, "#101217"], [1, "#333a49"]] as const) skin.addColorStop(k, c)
  body(ink)
  ink.fillStyle = skin
  ink.fill()
  ink.save()
  ink.clip()
  const glow = (x: number, y: number, w: number, h: number, alpha: number, rgb = "255,255,255") => {
    ink.save()
    ink.translate(x, y)
    ink.scale(w, h)
    const g = ink.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, `rgba(${rgb},${alpha})`)
    g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.72})`)
    g.addColorStop(1, `rgba(${rgb},0)`)
    ink.fillStyle = g
    ink.fillRect(-1, -1, 2, 2)
    ink.restore()
  }
  const smooth = 1 - ease(3, 16, high)
  glow(near - 1, -6.5, 8, 2.6, 0.75)
  glow(at - long * 0.3, -flat * 0.54, long * 0.5, flat * 0.24, 0.3 + smooth * 0.68)
  glow(at + long * 0.2, flat * 0.72, long * 0.62, flat * 0.2, 0.4, "150,172,214")
  ink.restore()

  // The spikes stand in a honeycomb that stays where the field is, so they rise and sink as the drop runs over it.
  const spikes: { x: number; y: number; tx: number; ty: number; high: number; foot: number }[] = []
  const row = GAP * 0.866
  const shift = at * 0.62
  for (let j = -4; j <= 4; j++)
    for (let i = Math.floor((shift - DROP) / GAP) - 1; i <= Math.ceil((shift + DROP) / GAP) + 1; i++) {
      const x = (i + (j & 1) / 2) * GAP - shift
      const y = j * row
      const off = Math.hypot(x, y) / DROP
      const grown = 1 - ease(0.72, 1.06, off)
      if (!grown) continue
      const h = high * grown * (1.06 - off * 0.34) * (0.8 + jitter(i, j) * 0.42)
      // They lean out from the middle, and the whole crown trails when it moves.
      const [bx, by] = [at + x * (long / DROP), y * (flat / DROP)]
      spikes.push({ x: bx, y: by, tx: bx + (x / DROP) * h * 0.98 - lean * h * 0.55, ty: by + (y / DROP) * h * 0.8 - h * 0.66, high: h, foot: GAP * 0.62 * (0.55 + grown * 0.45) })
    }
  spikes.sort((a, b) => a.y - b.y)
  for (const s of spikes) {
    if (s.high < 0.6) continue
    const [ax, ay] = [s.tx - s.x, s.ty - s.y]
    const length = Math.hypot(ax, ay) || 1
    const [ux, uy] = [ax / length, ay / length]
    const [px, py] = [-uy, ux]
    const f = s.foot
    // A mound where it comes out of the liquid.
    const mound = ink.createRadialGradient(s.x + LIGHT.x * f * 0.42, s.y + LIGHT.y * f * 0.42, 0, s.x, s.y, f)
    const wet = ease(0.6, 7, s.high)
    mound.addColorStop(0, `rgba(122,130,148,${0.6 * wet})`)
    mound.addColorStop(0.42, `rgba(22,24,30,${0.9 * wet})`)
    mound.addColorStop(1, "rgba(5,6,8,0)")
    ink.fillStyle = mound
    ink.beginPath()
    ink.arc(s.x, s.y, f, 0, 7)
    ink.fill()
    // The spike, hollow sided like a thorn, and sharp.
    const waist = f * 0.2
    const [cx, cy] = [s.x + ax * 0.34, s.y + ay * 0.34]
    const side = (k: number) => [s.x + px * f * 0.86 * k, s.y + py * f * 0.86 * k] as const
    const thorn = () => {
      const [l, r] = [side(1), side(-1)]
      ink.beginPath()
      ink.moveTo(l[0], l[1])
      ink.quadraticCurveTo(cx + px * waist, cy + py * waist, s.tx, s.ty)
      ink.quadraticCurveTo(cx - px * waist, cy - py * waist, r[0], r[1])
      ink.quadraticCurveTo(s.x - ux * f * 0.9, s.y - uy * f * 0.9, l[0], l[1])
      ink.closePath()
    }
    const facing = px * LIGHT.x + py * LIGHT.y
    const lit = facing > 0 ? 1 : -1
    const bright = 0.35 + Math.abs(facing) * 0.65
    const across = ink.createLinearGradient(s.x + px * f * 0.7 * lit, s.y + py * f * 0.7 * lit, s.x - px * f * 0.7 * lit, s.y - py * f * 0.7 * lit)
    across.addColorStop(0, `rgb(${Math.round(40 + bright * 62)},${Math.round(43 + bright * 66)},${Math.round(52 + bright * 74)})`)
    across.addColorStop(0.34, "#14161b")
    across.addColorStop(0.62, "#050608")
    across.addColorStop(0.9, "#12151b")
    across.addColorStop(1, "#3c465a")
    ink.globalAlpha = wet
    thorn()
    ink.fillStyle = across
    ink.fill()
    // The window, pulled into a streak that thins out to the tip.
    const streak = (off: number, a: number, b: number, wide: number, alpha: number, rgb: string) => {
      const on = (t: number, k: number) => {
        const w = f * 0.86 * (1 - t) ** 2 + 2 * waist * t * (1 - t)
        return [s.x + ax * (0.68 * t * (1 - t) + t * t) + px * w * (off + k), s.y + ay * (0.68 * t * (1 - t) + t * t) + py * w * (off + k)] as const
      }
      ink.beginPath()
      for (let k = 0; k <= 8; k++) ink.lineTo(...on(a + ((b - a) * k) / 8, wide))
      for (let k = 8; k >= 0; k--) ink.lineTo(...on(a + ((b - a) * k) / 8, -wide))
      ink.fillStyle = `rgba(${rgb},${alpha})`
      ink.fill()
    }
    if (length > 4) {
      streak(0.46 * lit, 0.14, 0.97, 0.15, 0.3 + bright * 0.62, "255,255,255")
      streak(-0.72 * lit, 0.1, 0.8, 0.09, 0.34, "150,172,214")
    }
    ink.globalAlpha = wet * 0.9
    ink.beginPath()
    ink.arc(s.tx, s.ty, 0.55, 0, 7)
    ink.fillStyle = "#fff"
    ink.fill()
    ink.globalAlpha = 1
  }
  ink.restore()
}

interface Pull { value: number; to: number; speed: number }
/** Moves a value towards its goal the way a weight on a spring does. */
function swing(p: Pull, stiffness: number, damping: number, dt: number) {
  for (let i = 0; i < 4; i++) {
    p.speed += ((p.to - p.value) * stiffness - p.speed * damping) * (dt / 4)
    p.value += p.speed * (dt / 4)
  }
  return Math.abs(p.to - p.value) > 0.01 || Math.abs(p.speed) > 0.05
}

/** Black magnetic liquid in a white dish. A drop follows your finger, and the higher the value, the longer its spikes. */
export function FerroSlider({ label, value, onValueChange, min = 0, max = 100, step = 1, format = String, className }: FerroSliderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const part = (value - min) / (max - min || 1)
  const goal = React.useRef({ part, held: false, wake: () => {} })

  React.useLayoutEffect(() => {
    const el = root.current
    const view = canvas.current
    const ink = view?.getContext("2d")
    if (!el || !view || !ink) return
    let width = 0
    const x = () => PAD + goal.current.part * (width - PAD * 2)
    const tall = () => 3 + goal.current.part * 33 + (goal.current.held ? 5 : 0)
    const pull = (v: number): Pull => ({ value: v, to: v, speed: 0 })
    let [drop, near, far, high, lean]: Pull[] = []
    let beads: Pull[] = []
    /** How big each drop wants to be: nothing, until the big one has passed it. */
    const left = (i: number) => (PAD + (i / (BEADS - 1)) * (width - PAD * 2) < drop.value - DROP * 1.15 ? 4 + i * 0.34 : 0)
    let [frame, then] = [0, 0]
    const rest = () => {
      ;[drop, near, far, high, lean] = [x(), x(), x(), tall(), 0].map(pull)
      beads = Array.from({ length: BEADS }, (_, i) => pull(left(i)))
    }
    const draw = () =>
      pour(ink, width, {
        at: drop.value,
        near: near.value,
        far: far.value,
        beads: beads.map((b) => b.value),
        high: Math.max(0, high.value),
        lean: Math.max(-1, Math.min(1, lean.value)),
        fast: Math.min(1, Math.abs(drop.speed) / 900),
      })
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - (then || now - 16)) / 1000)
      then = now
      drop.to = x()
      high.to = tall()
      // The drop leads, and the rest of the liquid is dragged along behind it.
      const busy = [swing(drop, 260, 21, dt), swing(high, 210, 9, dt)]
      near.to = drop.value
      far.to = near.value
      // It stretches, but it never tears.
      near.value = drop.value + Math.max(-40, Math.min(40, near.value - drop.value))
      far.value = near.value + Math.max(-20, Math.min(20, far.value - near.value))
      lean.to = drop.speed / 620
      busy.push(swing(near, 130, 15, dt), swing(far, 90, 12, dt), swing(lean, 240, 11, dt))
      beads.forEach((b, i) => {
        b.to = left(i)
        busy.push(swing(b, b.to ? 260 : 700, b.to ? 11 : 50, dt))
      })
      // Held in the field, it never quite stands still.
      if (goal.current.held) high.value += Math.sin(now * 0.045) * 0.22
      draw()
      if (goal.current.held || busy.some(Boolean)) frame = requestAnimationFrame(tick)
      else frame = then = 0
    }
    goal.current.wake = () => {
      if (!width) return
      if (calm()) {
        rest()
          draw()
      } else if (!frame) frame = requestAnimationFrame(tick)
    }
    const fit = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      view.width = width * ratio
      view.height = TALL * ratio
      ink.setTransform(ratio, 0, 0, ratio, 0, 0)
      rest()
      draw()
    })
    fit.observe(el)
    return () => {
      fit.disconnect()
      cancelAnimationFrame(frame)
      goal.current.wake = () => {}
    }
  }, [])

  React.useEffect(() => {
    goal.current.part = part
    goal.current.wake()
  }, [part])
  const hold = (held: boolean) => () => {
    goal.current.held = held
    goal.current.wake()
  }

  return (
    <div ref={root} data-slot="ferro-slider" className={cn("relative h-[92px] w-full select-none", className)}>
      {/* The dish. */}
      <span aria-hidden="true" className="absolute inset-0 rounded-full bg-[linear-gradient(180deg,#d9dadf,#f4f4f6_38%,#fdfdfe)] shadow-[inset_0_7px_14px_-3px_rgb(40_44_60/0.34),inset_0_1px_2px_rgb(40_44_60/0.3),inset_0_-2px_3px_#fff,0_0_0_5px_#eeeef1,0_0_0_6px_rgb(40_44_60/0.1),0_18px_26px_-8px_rgb(40_44_60/0.4)] dark:bg-[linear-gradient(180deg,#a9abb3,#c9cad1_38%,#dadbe0)] dark:shadow-[inset_0_7px_14px_-3px_rgb(20_22_34/0.55),inset_0_1px_2px_rgb(20_22_34/0.5),inset_0_-2px_3px_rgb(255_255_255/0.7),0_0_0_5px_#b9bac2,0_0_0_6px_rgb(0_0_0/0.3),0_18px_26px_-8px_rgb(0_0_0/0.7)]" />
      <canvas ref={canvas} aria-hidden="true" style={{ height: TALL, top: (92 - TALL) / 2 }} className="pointer-events-none absolute inset-x-0 w-full" />
      <input
        type="range" aria-label={label} aria-valuetext={format(value)} min={min} max={max} step={step} value={value}
        onChange={(e) => onValueChange(Number(e.target.value))}
        onPointerDown={hold(true)}
        onPointerUp={hold(false)}
        onPointerCancel={hold(false)}
        onBlur={hold(false)}
        className="absolute inset-y-0 left-2.5 m-0 h-full w-[calc(100%-20px)] cursor-grab touch-pan-y appearance-none rounded-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#3b6cff] active:cursor-grabbing [&::-moz-range-thumb]:h-20 [&::-moz-range-thumb]:w-[72px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-20 [&::-webkit-slider-thumb]:w-[72px] [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  )
}
