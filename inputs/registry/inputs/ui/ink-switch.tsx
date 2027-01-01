"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface InkSwitchProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  dark: boolean
  /** Called at the moment the ink covers everything, so change the theme right here. */
  onDarkChange: (dark: boolean) => void
  /** What fills with ink. Without it, the whole window does. It has to be `position: relative`. */
  within?: React.RefObject<HTMLElement | null>
  /** The background of your dark theme, so the ink ends in exactly that colour. */
  ink?: [number, number, number]
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** A small tank of water, seen from the front. The ink moves with the water and the water curls. */
class Tank {
  /** How fast the water goes, on a coarse grid. */
  u: Float32Array
  v: Float32Array
  /** How much ink there is, on a finer one. */
  dye: Float32Array
  curl: Float32Array
  press: Float32Array
  gap: Float32Array
  spare: [Float32Array, Float32Array, Float32Array]
  image: ImageData
  canvas = document.createElement("canvas")
  paint: CanvasRenderingContext2D
  constructor(readonly w: number, readonly h: number, readonly fine: number, full: boolean, readonly ink: [number, number, number]) {
    const [n, m] = [w * h, w * fine * h * fine]
    this.u = new Float32Array(n)
    this.v = new Float32Array(n)
    this.curl = new Float32Array(n)
    this.press = new Float32Array(n)
    this.gap = new Float32Array(n)
    this.dye = new Float32Array(m).fill(full ? 1.3 : 0)
    this.spare = [new Float32Array(n), new Float32Array(n), new Float32Array(m)]
    this.canvas.width = w * fine
    this.canvas.height = h * fine
    this.paint = this.canvas.getContext("2d")!
    this.image = this.paint.createImageData(w * fine, h * fine)
  }
  /** Pushes the water around a point. */
  push(x: number, y: number, r: number, fx: number, fy: number) {
    for (let j = Math.max(1, Math.floor(y - r * 2)); j < Math.min(this.h - 1, y + r * 2); j++)
      for (let i = Math.max(1, Math.floor(x - r * 2)); i < Math.min(this.w - 1, x + r * 2); i++) {
        const k = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (r * r))
        this.u[j * this.w + i] += fx * k
        this.v[j * this.w + i] += fy * k
      }
  }
  drip(x: number, y: number, r: number, much: number) {
    const f = this.fine
    const wide = this.w * f
    for (let j = Math.max(0, Math.floor((y - r) * f)); j < Math.min(this.h * f, (y + r) * f); j++)
      for (let i = Math.max(0, Math.floor((x - r) * f)); i < Math.min(wide, (x + r) * f); i++) {
        const d = Math.hypot(i / f - x, j / f - y) / r
        if (d < 1) this.dye[j * wide + i] = Math.max(this.dye[j * wide + i], much * (1 - d * d))
      }
  }
  /** One step. `flow` is how much comes out of, or goes into, the point `sx`, `sy`. */
  step(dt: number, sx: number, sy: number, flow: number, swirl: number, curling: number, heavy: number) {
    const { w, h, u, v, curl, press, gap, fine } = this
    // Little whirls are lost on a grid this coarse. This gives them back.
    for (let j = 1; j < h - 1; j++) for (let i = 1, k = j * w + 1; i < w - 1; i++, k++) curl[k] = (v[k + 1] - v[k - 1] - u[k + w] + u[k - w]) * 0.5
    for (let j = 2; j < h - 2; j++)
      for (let i = 2, k = j * w + 2; i < w - 2; i++, k++) {
        const gx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1])
        const gy = Math.abs(curl[k + w]) - Math.abs(curl[k - w])
        const long = Math.sqrt(gx * gx + gy * gy) + 1e-4
        u[k] += (gy / long) * curl[k] * curling * dt
        v[k] -= (gx / long) * curl[k] * curling * dt
        // Ink is heavier than water, so it sinks.
        if (heavy) v[k] += this.dye[(j * fine * w + i) * fine] * heavy * dt
      }
    const around = (x: number, y: number) => {
      const [dx, dy] = [x - sx, y - sy]
      const k = flow / (dx * dx + dy * dy + 9)
      const s = swirl / (dx * dx + dy * dy + 60)
      return [dx * k - dy * s, dy * k + dx * s]
    }
    const [nu, nv, nd] = this.spare
    const fade = 1 - dt * 0.35
    for (let j = 0, k = 0; j < h; j++)
      for (let i = 0; i < w; i++, k++) {
        const [ax, ay] = around(i, j)
        const x = clamp(i - (u[k] + ax) * dt, 0, w - 1.001)
        const y = clamp(j - (v[k] + ay) * dt, 0, h - 1.001)
        const [x0, y0] = [x | 0, y | 0]
        const [fx, fy] = [x - x0, y - y0]
        const o = y0 * w + x0
        const [a, b, c, d] = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy]
        nu[k] = (u[o] * a + u[o + 1] * b + u[o + w] * c + u[o + w + 1] * d) * fade
        nv[k] = (v[o] * a + v[o + 1] * b + v[o + w] * c + v[o + w + 1] * d) * fade
      }
    u.set(nu)
    v.set(nv)
    // Water cannot pile up anywhere, and that is what makes it roll.
    for (let j = 1; j < h - 1; j++) for (let i = 1, k = j * w + 1; i < w - 1; i++, k++) gap[k] = (u[k + 1] - u[k - 1] + v[k + w] - v[k - w]) * 0.5
    for (let turn = 0; turn < 12; turn++)
      for (let odd = 0; odd < 2; odd++)
        for (let j = 1; j < h - 1; j++)
          for (let i = 1 + ((j + odd) & 1), k = j * w + i; i < w - 1; i += 2, k += 2) press[k] += ((press[k - 1] + press[k + 1] + press[k - w] + press[k + w] - gap[k]) * 0.25 - press[k]) * 1.6
    for (let j = 1; j < h - 1; j++)
      for (let i = 1, k = j * w + 1; i < w - 1; i++, k++) {
        u[k] -= (press[k + 1] - press[k - 1]) * 0.5
        v[k] -= (press[k + w] - press[k - w]) * 0.5
      }
    // The ink goes where the water goes.
    const [W, H, dye] = [w * fine, h * fine, this.dye]
    for (let j = 0, k = 0; j < H; j++) {
      const gy = Math.min(h - 1.001, j / fine)
      const y0 = gy | 0
      const fy = gy - y0
      for (let i = 0; i < W; i++, k++) {
        const gx = Math.min(w - 1.001, i / fine)
        const x0 = gx | 0
        const fx = gx - x0
        const o = y0 * w + x0
        const uu = (u[o] * (1 - fx) + u[o + 1] * fx) * (1 - fy) + (u[o + w] * (1 - fx) + u[o + w + 1] * fx) * fy
        const vv = (v[o] * (1 - fx) + v[o + 1] * fx) * (1 - fy) + (v[o + w] * (1 - fx) + v[o + w + 1] * fx) * fy
        const [dx, dy] = [gx - sx, gy - sy]
        const q = dx * dx + dy * dy
        const a = flow / (q + 9)
        const s = swirl / (q + 60)
        const x = i - (uu + dx * a - dy * s) * dt * fine
        const y = j - (vv + dy * a + dx * s) * dt * fine
        if (x < 0 || y < 0 || x >= W - 1.001 || y >= H - 1.001) {
          // Past the edge of the tank there is clear water.
          nd[k] = flow < 0 ? 0 : dye[k]
          continue
        }
        const xi = x | 0
        const yi = y | 0
        const px = x - xi
        const py = y - yi
        const p = yi * W + xi
        nd[k] = (dye[p] * (1 - px) + dye[p + 1] * px) * (1 - py) + (dye[p + W] * (1 - px) + dye[p + W + 1] * px) * py
      }
    }
    dye.set(nd)
  }
  /** Thin ink is blue and clear. Thick ink is black. */
  draw() {
    const d = this.image.data
    const [r, g, b] = this.ink
    for (let k = 0, o = 0; k < this.dye.length; k++, o += 4) {
      const t = this.dye[k]
      if (t < 0.012) {
        d[o + 3] = 0
        continue
      }
      const thick = t > 1 ? 1 : t
      const deep = thick * thick * (3 - 2 * thick)
      d[o] = 44 + (r - 44) * deep
      d[o + 1] = 52 + (g - 52) * deep
      d[o + 2] = 128 + (b - 128) * deep
      d[o + 3] = 255 * (1 - Math.exp(-t * 4.6)) * 1.01
    }
    this.paint.putImageData(this.image, 0, 0)
  }
  full() {
    let least = 0
    for (let k = 0; k < this.dye.length; k += 37) if (this.dye[k] < 0.8) least++
    return least === 0
  }
}

/** Light and dark, by a drop of ink. It falls into the page and billows until all of it is dark. Press again and it is drawn back up. */
export function InkSwitch({ dark, onDarkChange, within, ink = [14, 14, 13], className, "aria-label": label = "Dark mode", ...props }: InkSwitchProps) {
  const id = React.useId()
  const button = React.useRef<HTMLButtonElement>(null)
  const stop = React.useRef<(() => void) | null>(null)
  const tell = React.useRef(onDarkChange)
  /** How full the bulb is, apart from the theme, because it empties before the page is dark. */
  const level = React.useRef({ now: dark ? 0 : 1, speed: 0, to: dark ? 0 : 1, slosh: 0, sloshSpeed: 0 })
  React.useEffect(() => {
    tell.current = onDarkChange
  })
  React.useEffect(() => () => stop.current?.(), [])

  const drawBulb = React.useCallback(() => {
    const el = button.current
    if (!el) return
    const l = level.current
    const y = 53 - l.now * 42
    const tip = l.slosh * 5
    el.querySelector("[data-ink]")!.setAttribute("d", `M-4 ${y - tip}C10 ${y - tip * 1.6 + 1} 18 ${y - tip} 28 ${y}S46 ${y + tip * 1.6 - 1} 60 ${y + tip}V80H-4Z`)
    el.querySelector("[data-rim]")!.setAttribute("d", `M-4 ${y - tip}C10 ${y - tip * 1.6 + 1} 18 ${y - tip} 28 ${y}S46 ${y + tip * 1.6 - 1} 60 ${y + tip}`)
    el.querySelector<SVGElement>("[data-glow]")!.style.opacity = String(clamp(1 - l.now * 1.5))
  }, [])
  React.useLayoutEffect(() => {
    // The theme was changed from somewhere else.
    if (!stop.current) {
      level.current.now = level.current.to = dark ? 0 : 1
      drawBulb()
    }
  }, [dark, drawBulb])

  const run = () => {
    if (stop.current) return
    const to = !dark
    const box = within?.current ?? null
    if (calm()) {
      tell.current(to)
      return
    }
    const area = box ? box.getBoundingClientRect() : new DOMRect(0, 0, window.innerWidth, window.innerHeight)
    const from = button.current!.getBoundingClientRect()
    const nozzle = { x: from.left + from.width / 2 - area.left, y: from.top + from.height - 3 - area.top }
    // About as many cells for a phone as for a big screen.
    const cell = Math.max(3.2, Math.sqrt((area.width * area.height) / 15000))
    const [gw, gh] = [Math.ceil(area.width / cell) + 2, Math.ceil(area.height / cell) + 2]
    const tank = new Tank(gw, gh, 3, !to, ink)
    const sheet = document.createElement("canvas")
    const sharp = Math.min(2, window.devicePixelRatio || 1)
    sheet.width = Math.round(area.width * sharp)
    sheet.height = Math.round(area.height * sharp)
    sheet.ariaHidden = "true"
    sheet.dataset.slot = "ink"
    sheet.style.cssText = `position:${box ? "absolute" : "fixed"};inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;border-radius:inherit`
    ;(box ?? document.body).append(sheet)
    const c = sheet.getContext("2d")!
    c.scale(sharp, sharp)
    c.imageSmoothingQuality = "high"
    const colour = `rgb(${ink.join()})`

    const fall = clamp(area.height * 0.16, 46, 130)
    const landing = nozzle.y + fall
    const [sx, sy] = [nozzle.x / cell, landing / cell]
    const reach = Math.max(...[[0, 0], [area.width, 0], [0, area.height], [area.width, area.height]].map(([x, y]) => Math.hypot(x / cell - sx, y / cell - sy)))
    const l = level.current
    const drop = { y: 0, speed: 0, size: 0 }
    let [time, last, hit, done, covered, frame, filled] = [0, performance.now(), 0, 0, false, 0, 0]
    const end = () => {
      cancelAnimationFrame(frame)
      sheet.remove()
      stop.current = null
    }
    stop.current = end

    const blob = (x: number, y: number, r: number, long: number) => {
      c.fillStyle = colour
      c.beginPath()
      c.moveTo(x, y - r * (1 + long))
      c.bezierCurveTo(x + r * 0.25, y - r * (0.5 + long * 0.4), x + r, y - r * 0.5, x + r, y + r * 0.1)
      c.arc(x, y + r * 0.1, r, 0, Math.PI)
      c.bezierCurveTo(x - r, y - r * 0.5, x - r * 0.25, y - r * (0.5 + long * 0.4), x, y - r * (1 + long))
      c.fill()
      c.fillStyle = "rgba(180,196,255,0.75)"
      c.beginPath()
      c.ellipse(x - r * 0.38, y - r * 0.1, r * 0.13, r * 0.3, 0.3, 0, 7)
      c.fill()
    }
    const bulb = (dt: number) => {
      l.speed += ((l.to - l.now) * 60 - l.speed * 13) * dt
      l.now += l.speed * dt
      l.sloshSpeed += (-l.slosh * 190 - l.sloshSpeed * 5) * dt
      l.slosh += l.sloshSpeed * dt
      drawBulb()
    }
    if (!to) {
      // The page is light again under the ink, and the ink leaves.
      tell.current(false)
      for (let i = 0; i < 26; i++) tank.push(Math.random() * gw, Math.random() * gh, 5 + Math.random() * 9, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60)
    }
    const loop = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.03)
      last = now
      time += dt
      c.clearRect(0, 0, area.width, area.height)
      if (to) {
        // A drop swells under the bulb, lets go and falls.
        if (!hit) {
          l.to = 0.72
          drop.size = clamp(time / 0.34)
          if (time > 0.3) {
            drop.speed += 1500 * dt
            drop.y += drop.speed * dt
          }
          const r = 3 + drop.size * 6.5
          blob(nozzle.x, nozzle.y + r * 0.6 + drop.y, r, time > 0.3 ? clamp(drop.speed / 420, 0.5, 1.5) : 0.5 + drop.size * 0.4)
          if (drop.y >= fall - r) {
            hit = time
            l.to = 0
            l.sloshSpeed = 16
          }
        } else {
          const t = time - hit
          // First it shoots down and rolls up like a mushroom. Then there is more and more of it.
          if (t < 0.3) {
            tank.push(sx, sy + 1, 3.4, (Math.random() - 0.5) * 60, 620 * (1 - t / 0.34) * dt * 9)
            tank.drip(sx, sy, 2.2 + t * 7, 1.5)
          }
          const grow = clamp((t - 0.16) / 0.9) ** 2
          const flow = ((reach * reach) / 1.15) * grow
          filled += flow * dt
          // The front of the cloud is stirred as fast as it moves, so it rolls and frays and is never a plain circle.
          const front = Math.sqrt(filled * 2) + 5
          const pace = Math.min(260, flow / front)
          if (t > 0.1 && front < reach * 1.1)
            for (let i = 0; i < 7; i++) {
              const a = Math.random() * Math.PI * 2
              const far = front * (0.72 + Math.random() * 0.5)
              const [fx, fy] = [Math.cos(a), Math.sin(a)]
              const [out, side] = [(Math.random() - 0.42) * (pace * 1.1 + 22), (Math.random() - 0.5) * (pace * 1.5 + 30)]
              tank.push(sx + fx * far, sy + fy * far, 2.4 + Math.random() * (2 + front * 0.07), fx * out - fy * side, fy * out + fx * side)
            }
          if (t > 0.16) tank.drip(sx, sy, 2.5 + grow * 5, 1.6)
          tank.step(dt, sx, sy, flow, 0, 9, 46 * (1 - grow))
          tank.draw()
          c.drawImage(tank.canvas, 0, 0, gw * cell, gh * cell)
          if (!covered && (t > 2.3 || (t > 0.9 && tank.full()))) {
            covered = true
            done = time
            tell.current(true)
          }
        }
      } else {
        l.to = clamp((time - 0.3) / 0.9)
        const pull = clamp(time / 0.45) ** 1.5
        const tip = [nozzle.x / cell, nozzle.y / cell]
        if (time < 1.1) for (let i = 0; i < 2; i++) tank.push(Math.random() * gw, Math.random() * gh, 4 + Math.random() * 7, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70)
        const far = Math.max(...[[0, 0], [gw, 0], [0, gh], [gw, gh]].map(([x, y]) => Math.hypot(x - tip[0], y - tip[1])))
        tank.step(dt, tip[0], tip[1], -((far * far) / 1.5) * pull, ((far * far) / 1.9) * pull, 8, 0)
        tank.draw()
        c.drawImage(tank.canvas, 0, 0, gw * cell, gh * cell)
        if (!covered && time > 1.5) {
          covered = true
          done = time
          l.to = 1
          l.sloshSpeed = -18
        }
      }
      if (covered) {
        const out = clamp((time - done) / 0.5)
        if (to) {
          // The last light spots go, then the ink clears over the dark page.
          c.fillStyle = `rgba(${ink.join()},${clamp((time - done) / 0.07)})`
          c.fillRect(0, 0, area.width, area.height)
          sheet.style.opacity = String(1 - clamp((out - 0.2) / 0.8) ** 1.5)
        } else sheet.style.opacity = String(1 - out)
      }
      bulb(dt)
      if (covered && time - done > 0.55 && Math.abs(l.speed) + Math.abs(l.sloshSpeed) < 0.15) return end()
      if (covered && time - done > 2) return end()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
  }

  return (
    <button
      ref={button}
      type="button"
      role="switch"
      data-slot="ink-switch"
      aria-checked={dark}
      aria-label={label}
      onClick={run}
      className={cn("group/ink relative inline-block size-14 shrink-0 select-none rounded-full outline-none transition-[scale] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background active:scale-[0.94] motion-reduce:transition-none", className)}
      {...props}
    >
      <svg aria-hidden="true" viewBox="0 0 56 56" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <clipPath id={`${id}-in`}><circle cx="28" cy="28" r="23.6" /></clipPath>
          <radialGradient id={`${id}-glass`} cx="0.5" cy="0.42" r="0.56"><stop offset="0.55" stopColor="#dfe6f5" stopOpacity="0.1" /><stop offset="0.86" stopColor="#a9b4cf" stopOpacity="0.34" /><stop offset="1" stopColor="#65708f" stopOpacity="0.72" /></radialGradient>
          <linearGradient id={`${id}-deep`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#30377e" /><stop offset="0.3" stopColor="#151836" /><stop offset="1" stopColor="#07080f" /></linearGradient>
          <radialGradient id={`${id}-lamp`}><stop stopColor="#fff6d8" /><stop offset="0.28" stopColor="#ffd98a" stopOpacity="0.85" /><stop offset="0.6" stopColor="#ffb54a" stopOpacity="0.28" /><stop offset="1" stopColor="#ff9a2e" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="28" cy="28" r="25" className="fill-white/35 dark:fill-white/5" />
        <g data-glow="" opacity="0">
          <circle cx="28" cy="27" r="42" fill={`url(#${id}-lamp)`} opacity="0.55" />
          <circle cx="28" cy="27" r="20" fill={`url(#${id}-lamp)`} />
          <path d="M21 33C21 26 23.5 23 25 27S27 31 28 27S30 23 31 27S35 26 35 33" fill="none" stroke="#fffbe9" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <g clipPath={`url(#${id}-in)`}>
          <path data-ink="" fill={`url(#${id}-deep)`} />
          <path data-rim="" fill="none" stroke="#7f8bff" strokeOpacity="0.75" strokeWidth="1.3" />
        </g>
        <circle cx="28" cy="28" r="26" fill={`url(#${id}-glass)`} stroke="#6f7a99" strokeOpacity="0.55" strokeWidth="0.8" />
        <path d="M11.5 20C13.5 12.5 18.5 8.2 25.5 7.2C20 10.5 16.5 15 15.3 21.5C14.8 24 10.8 23.2 11.5 20Z" fill="#fff" opacity="0.85" />
        <path d="M45.5 30C44.5 36 41.5 40 37 42.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
      </svg>
    </button>
  )
}
