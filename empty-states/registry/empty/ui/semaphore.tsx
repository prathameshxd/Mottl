"use client"

import * as React from "react"

import { blink, blob, eye, knee, line, oval, poly, put, rect } from "@/registry/empty/hooks/shapes"
import { clamp, ring, smooth, Spring, tau, type Scene } from "@/registry/empty/hooks/use-scene"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [ink, cream, red, gold, sea, navy, skin] = ["#1d1233", "#fff3dc", "#f4432a", "#ffc42e", "#2a45f0", "#17206e", "#e08a5a"]

/* The real flag alphabet, as you see it from the front: where the flag on the left points, then the one on the right.
   In eighths of a turn from straight down: 1 is down and to the left, 2 is left, 4 is up, 6 is right, 7 is down and to the right. */
const flags: Record<string, [number, number]> = {
  a: [1, 0], b: [2, 0], c: [3, 0], d: [4, 0], e: [0, 5], f: [0, 6], g: [0, 7],
  h: [2, 1], i: [3, 1], k: [1, 4], l: [1, 5], m: [1, 6], n: [1, 7],
  o: [2, 3], p: [2, 4], q: [2, 5], r: [2, 6], s: [2, 7],
  t: [3, 4], u: [3, 5], y: [3, 6], j: [4, 6], v: [4, 7], w: [5, 6], x: [5, 7], z: [7, 6],
}
const rest: [number, number] = [0.35, -0.35]
const LETTER = 1.05

/** The nearest way round to an angle. */
const near = (from: number, to: number) => to + Math.round((from - to) / tau) * tau

function scene(live: React.RefObject<{ message: string; online: boolean }>): Scene {
  const arms = [0, 1].map(() => ({ turn: new Spring(0, 130, 13), lag: new Spring(0, 90, 7) }))
  const lift = new Spring(0, 60, 6.5)
  let [text, clock, was, blow, sinceOnline] = ["", 0, 99, 99, 99]
  let wasOnline = live.current.online

  return (m) => {
    const { c, t, dt, w, h } = m
    const now = live.current
    if (now.message !== text) [text, clock] = [now.message, 0]
    if (now.online !== wasOnline) [wasOnline, sinceOnline] = [now.online, 0]
    sinceOnline += dt
    if (m.tap < was) blow = 0
    was = m.tap
    blow += dt
    if (now.online && sinceOnline > 0.25 && sinceOnline - dt <= 0.25) blow = 0
    // It breathes by itself now and then.
    if (blow > 13) blow = -0.6
    // A finger nearby hurries the sailor up.
    clock += dt * (1 + m.near * 0.7)
    const letters = [...text]
    const total = letters.length + 2
    const at = m.calm ? Math.max(0, letters.findIndex((l) => flags[l])) : Math.floor(clock / LETTER) % total
    const letter = letters[at]
    const pose = flags[letter ?? ""] ?? rest
    const party = now.online

    const swell = m.calm ? 0 : Math.sin(t * 1.3) * 1.3
    const spout = m.calm ? 0 : smooth(0, 0.18, blow) * (1 - smooth(1.5, 2.1, blow))
    const up = lift.to(spout * 9, dt)
    const tilt = m.calm ? 0 : Math.sin(t * 1.3 + 0.8) * 0.025 + Math.sin(t * 11) * 0.03 * spout
    const back = 21 + swell

    c.fillStyle = "#ff9ac8"
    c.fillRect(-w, -h, w * 2, h * 2)
    // A low sun, and stripes of it on the water.
    oval(c, "#ff6f4d", -42, 18, 17)
    const wave = (color: string, y: number, high: number, speed: number, wide: number) => {
      c.beginPath()
      c.moveTo(-w - 2, h + 2)
      const shift = (t * speed) % wide
      for (let x = -w - wide * 2 + shift; x < w + wide; x += wide) {
        c.lineTo(x, y)
        c.quadraticCurveTo(x + wide * 0.5, y + high * 2, x + wide, y)
      }
      c.lineTo(w + 2, h + 2)
      c.fillStyle = color
      c.fill()
    }
    wave("#5b7bff", 19, 1.5, 3, 17)

    // The rock is not a rock.
    const tail = smooth(0.2, 0.7, blow) * (1 - smooth(1.9, 2.6, blow)) * (m.calm ? 0 : 1)
    put(c, 47, 34 - tail * 13, 0.12 + Math.sin(t * 5) * 0.08 * tail, 1, () => {
      line(c, navy, 6, [0, 16, 0, -2], false)
      blob(c, navy, [0, 0, -5, -9, -15, -11, -8, -1, 0, 4, 8, -1, 15, -11, 5, -9], 0.1)
    })
    put(c, 0, back, tilt * 0.6, 1, () => {
      blob(c, navy, [-47, 22, -43, 8, -26, 0.5, 0, -1, 22, 1, 40, 9, 50, 22, 0, 32])
      blob(c, "#2a3590", [-40, 7.5, -25, 1.8, -4, 0.6, -20, 5.4])
    })
    const open = m.calm ? 1 : blow < 1.6 ? 1.15 : blink(t, 4.3)
    eye(c, -33, back + 9.5, 3, m.near > 0.3 ? m.at : { x: 0, y: -40 }, open)

    // The jet of water, which carries whoever stands on it.
    if (up > 0.6) {
      rect(c, cream, -5.5 + Math.sin(t * 37) * 0.6, back - up, 11, up + 3, 3)
      for (let i = 0; i < 10; i++) {
        const s = (t * 1.9 + i / 10) % 1
        const way = i % 2 ? 1 : -1
        oval(c, cream, way * (5 + s * (13 + (i % 4) * 4)), back - up + 1 - Math.sin(s * Math.PI) * (7 + (i % 3) * 3) + s * 15, (2.6 - s * 1.6) * spout)
      }
    }

    const jumping = party && !m.calm ? Math.abs(Math.sin(t * 7)) * 6 : 0
    put(c, 0, back - up - jumping, tilt, 0.9, () => {
      // Which way the flags go. Glad ones go everywhere.
      const angles = arms.map((arm, i) => {
        const eighth = party ? (i ? 5 : 3) + Math.sin(t * 13 + i) * 0.7 : pose[i]
        const goal = near(arm.turn.now, (eighth / 8) * tau)
        if (m.calm) arm.turn.now = goal
        else arm.turn.to(goal, dt)
        arm.lag.to(clamp(-arm.turn.speed * 0.09, -1.2, 1.2), dt)
        return arm.turn.now
      })
      const busy = Math.min(1, (Math.abs(arms[0].turn.speed) + Math.abs(arms[1].turn.speed)) * 0.06)
      const dip = busy * 1.6

      // Trousers as wide as they come.
      for (const s of [-1, 1]) {
        const swish = Math.sin(t * 3 + s) * 0.5 + arms[0].lag.now * 0.8
        poly(c, cream, [s * 0.2, -22 + dip, s * 6.6, -22 + dip, s * 9.6 + swish, -1.6, s * 1 + swish, -1.6])
        rect(c, ink, s > 0 ? 1.6 : -9.6, -2, 8, 2.8, [2, 2, 0.5, 0.5])
      }
      line(c, "#e9cfa4", 0.9, [0, -18 + dip, 0, -3], false)
      // The shirt, with stripes.
      const top = -39 + dip
      c.save()
      c.beginPath()
      c.roundRect(-8.4, top, 16.8, 18.6, [6, 6, 2, 2])
      c.fillStyle = cream
      c.fill()
      c.clip()
      for (let i = 0; i < 5; i++) rect(c, sea, -10, top + 2.4 + i * 3.8, 20, 1.9)
      c.restore()

      const arm = (i: number) => {
        const a = angles[i]
        const s = i ? 1 : -1
        const [sx, sy] = [s * 6.4, top + 4]
        // Straight down is 0, and it turns to the left first.
        const [dx, dy] = [-Math.sin(a), Math.cos(a)]
        const reach = 14.5
        const [hx, hy] = [sx + dx * reach, sy + dy * reach]
        const [kx, ky] = knee(sx, sy, hx, hy, 15.2 + busy, s)
        line(c, sea, 5, [sx, sy, kx, ky, hx, hy])
        // The stick, and a flag that follows it a little late.
        put(c, hx, hy, Math.atan2(dy, dx), 1, () => {
          line(c, "#7a2a1c", 1.7, [-3, 0, 21, 0], false)
          const side = i ? 1 : -1
          const out = 14.5
          const lag = arms[i].lag.now * side
          const f = (n: number, k: number): [number, number] => {
            // k goes along the stick, n goes away from it.
            const flutter = Math.sin(t * 7 - n * 4 + i) * 0.9 * n
            return [6.5 + k * 14 + lag * 6 * n * n + flutter, side * -1 * n * out * (1 - Math.abs(lag) * 0.1)]
          }
          const edge: number[] = []
          for (let n = 0; n <= 4; n++) edge.push(...f(n / 4, 0))
          for (let n = 4; n >= 0; n--) edge.push(...f(n / 4, 1))
          poly(c, gold, edge)
          const half: number[] = []
          for (let n = 0; n <= 4; n++) half.push(...f(n / 4, n / 4))
          for (let n = 4; n >= 0; n--) half.push(...f(n / 4, 1))
          poly(c, red, half)
        })
        oval(c, skin, hx, hy, 3)
      }
      arm(0)
      // The head looks along the flag that moves.
      const lookX = m.near > 0.3 && t % 4 < 1.6 ? clamp((m.at.x) / 40, -1, 1) : clamp(-(Math.sin(angles[0]) + Math.sin(angles[1])) * 0.9, -1, 1)
      const nod = m.calm ? 0 : lookX
      const hy = top - 7.5
      rect(c, "#b9643c", -3, top - 4, 6, 6, 2)
      oval(c, skin, 0, hy, 8, 8.4)
      oval(c, "#b9643c", -8 + nod * 0.6, hy + 0.8, 1.9, 2.4)
      oval(c, "#b9643c", 8 + nod * 0.6, hy + 0.8, 1.9, 2.4)
      const shut = m.calm ? 1 : blink(t, 2.9)
      const gaze = { x: nod * 60, y: -10 }
      eye(c, nod * 3 - 2.7, hy - 1.2, 2.1, gaze, shut)
      eye(c, nod * 3 + 2.7, hy - 1.2, 2.1, gaze, shut)
      // A moustache that has seen some weather.
      const m1 = nod * 3.6
      blob(c, ink, [m1, hy + 2, m1 - 5, hy + 2.6, m1 - 8.6, hy + 0.8 - (party ? 2 : 0), m1 - 5, hy + 5.8, m1, hy + 4.6, m1 + 5, hy + 5.8, m1 + 8.6, hy + 0.8 - (party ? 2 : 0), m1 + 5, hy + 2.6])
      oval(c, "#c96a40", nod * 4.4, hy + 1.6, 2, 1.7)
      // The cap comes off a little in a jump.
      put(c, 0, hy - 5.6 - jumping * 0.35 - Math.max(0, lift.speed) * 0.03, nod * 0.1 - 0.06, 1, () => {
        rect(c, cream, -9.6, -7.4, 19.2, 6.4, 3.2)
        rect(c, sea, -8, -2.6, 16, 3.4, 1.4)
        oval(c, red, 0, -8, 2.1)
      })
      arm(1)
    })

    wave("#3d5cff", 33 + swell * 0.4, 1.9, -5, 23)
    wave(sea, 39 + swell * 0.2, 1.9, 8, 29)

    // What has been said so far.
    if (m.px > 1.5 && letters.length) {
      const shown = letters.slice(0, 40)
      const gap = Math.min(8.4, (Math.min(w, 74) * 1.8) / shown.length)
      c.font = `700 ${Math.min(7.4, gap * 0.95)}px ${getComputedStyle(c.canvas).fontFamily || "sans-serif"}`
      c.textAlign = "center"
      c.textBaseline = "middle"
      shown.forEach((l, i) => {
        const here = i === at && !party
        c.fillStyle = here ? gold : "#ffffff"
        c.globalAlpha = here || party || m.calm ? 1 : i < at ? 0.95 : 0.42
        c.fillText(l.toUpperCase(), (i - (shown.length - 1) / 2) * gap, 46 - (here && !m.calm ? 1.2 : 0) - (party ? Math.max(0, ring(sinceOnline - i * 0.05, 9, 3)) * 5 : 0))
      })
      c.globalAlpha = 1
    }
  }
}

export interface SemaphoreProps extends EmptyStateProps {
  /** What the sailor signals, letter by letter, in the real flag alphabet. Letters from a to z. */
  message?: string
  /** Set it when the connection is back, and there is a party. */
  online?: boolean
}

/** Offline: with no connection left, somebody has to stand on a whale and wave. */
export function Semaphore({ message = "Anyone there", online = false, ...props }: SemaphoreProps) {
  const text = message.toLowerCase().replace(/[^a-z]+/g, " ").trim()
  const latest = React.useRef({ message: text, online })
  React.useEffect(() => {
    latest.current = { message: text, online }
  }, [text, online])
  return <EmptyState make={() => scene(latest)} redraw={text + online} alt="A sailor on a whale who signals with two flags" colors={{ top: "#ff9ac8", ground: sea, words: "#ffffff" }} {...props} />
}
