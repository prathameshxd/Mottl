"use client"

import { blink, blob, eye, line, oval, poly, put, rect } from "@/registry/empty/hooks/shapes"
import { clamp, mix, ring, smooth, Spring, tau, type Scene } from "@/registry/empty/hooks/use-scene"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

type C = CanvasRenderingContext2D
const [ink, cream, red, gold, leg, floor] = ["#1d1233", "#fff3dc", "#f4432a", "#ffc42e", "#ff7d5e", "#9b7cfa"]
const coats = [
  { body: "#3f4d8c", belly: "#5d6db0", wing: "#2c3768", head: "#2c3768" },
  { body: "#8b98d6", belly: "#b3bdea", wing: "#5d6db0", head: "#4a589c" },
  { body: "#f3e6d8", belly: "#fffaf0", wing: "#c99b7a", head: "#a8694a" },
]

interface Bird {
  coat: (typeof coats)[number]
  /** Where the head points, from -1 to 1, and how far it leans and sinks. */
  turn: number
  lean: number
  sink: number
  open: number
  look: { x: number; y: number }
  /** How high it stands up, from 0 to 1. */
  up: number
  /** The wing on the right, from 0 at its side to 1 at the cap. */
  salute: number
  cap: number
  capTurn: number
  breath: number
  slump: number
}

const SEAT = 17
/** The front half of a pigeon that sits like people do. The legs come later, in front of what it holds. */
function pigeon(c: C, b: Bird) {
  const y = SEAT - b.up * 9
  const { coat } = b
  // Tail, body, belly.
  blob(c, coat.wing, [-6, y - 4, -15, y + 1, -13, y + 4, -2, y + 2])
  put(c, 0, y, b.slump * 0.09, 1, () => {
    const s = b.breath
    blob(c, coat.body, [0, 2, -13 - s, -1, -14.5 - s, -13, -8, -27, 0, -31, 8, -27, 14.5 + s, -13, 13 + s, -1])
    blob(c, coat.belly, [0, 1, -8.5 - s, -2, -9 - s, -12, 0, -20, 9 + s, -12, 8.5 + s, -2])
  })
  const hx = b.lean * 9 + b.slump * 2
  const hy = y - 35 + b.sink * 8
  // The neck shines green and pink, as it does.
  line(c, "#13b07a", 11.5, [0, y - 25, hx * 0.5, (y - 25 + hy) / 2, hx, hy + 2])
  put(c, mix(0, hx, 0.4), mix(y - 25, hy, 0.4), b.lean * 0.4, 1, () => line(c, "#ff5fae", 4, [-6.4, 0, 0, 2.6, 6.4, 0]))
  put(c, hx, hy, b.lean * 0.45, 1, () => {
    oval(c, coat.head, 0, 0, 8, 7.8)
    const t = b.turn
    // Far apart, and never quite in agreement.
    eye(c, t * 4 - 5.4 * (1 - Math.max(0, -t) * 0.25), -1.2, 2.9 - Math.max(0, -t) * 0.6, b.look, b.open, ink, "#ffb03a")
    eye(c, t * 4 + 5.4 * (1 - Math.max(0, t) * 0.25), -1.2, 2.9 - Math.max(0, t) * 0.6, b.look, b.open, ink, "#ffb03a")
    oval(c, "#ffffff", t * 6.4 - 1.2, 1, 2, 1.5)
    oval(c, "#ffffff", t * 6.4 + 1.2, 1, 2, 1.5)
    poly(c, ink, [t * 6.4 - 2, 2, t * 6.4 + 2, 2, t * 9.4, 8])
    // The cap of the post.
    put(c, t * 1.4, -6 - b.cap, b.capTurn + t * 0.06, 1, () => {
      rect(c, gold, -7.4, -5.6, 14.8, 6.2, [4, 4, 1, 1])
      rect(c, red, -7.4, -1.6, 14.8, 2.2)
      blob(c, ink, [-7 + t * 3, 0.4, t * 5, -0.4, 7 + t * 3, 0.4, 5 + t * 4.5, 3, -5 + t * 4.5, 3], 0.2)
      oval(c, cream, t * 4.4, -3.2, 1.3)
    })
  })
  return { y, hx, hy }
}
function wing(c: C, color: string, side: number, y: number, tx: number, ty: number) {
  const x = side * 11
  const [mx, my] = [(x + tx) / 2 + side * 6, (y - 20 + ty) / 2 + 2]
  line(c, color, 6.8, [x, y - 20, mx, my, tx, ty])
  for (const i of [-1, 0, 1]) line(c, color, 2.6, [tx, ty, tx + i * 2.6 - side * 1, ty + (ty < y - 20 ? -4.4 : 4.4) - Math.abs(i) * -0.8], false)
}
/** Thin legs. Crossed when it has time, side by side when it stands. */
function legs(c: C, up: number, tap: number) {
  const claw = (x: number, y: number, turn: number) => put(c, x, y, turn, 1, () => {
    for (const a of [-4.4, -0.4, 3.6]) line(c, leg, 1.9, [0, 0, a, 2.2], false)
  })
  const down = 40.5
  const y = SEAT - 1 - up * 9
  line(c, leg, 2.5, [-4, y, -4 - (1 - up) * 1.5, y + 8, -3.5, down], true)
  claw(-3.5, down - 1.4, 0)
  const kneeX = mix(1.5, 4, up)
  const [fx, fy] = [mix(-9.5, 4, up), mix(30 - tap * 2.4, down - 1.4, up)]
  line(c, leg, 2.5, [4.5, y, kneeX + (1 - up) * 3, y + mix(3.4, 12, up), fx, fy], true)
  claw(fx, fy, (1 - up) * (0.5 - tap * 0.34))
}

function scene(): Scene {
  const heads = [0, 1, 2].map(() => ({ turn: new Spring(0, 900, 44), lean: new Spring(0, 420, 32), up: new Spring(0, 190, 15), salute: new Spring(0, 210, 16), cap: new Spring(0, 240, 11), goal: 0, next: 0 }))
  const page = new Spring(0, 60, 11)
  let [was, pageAt, cooled] = [99, 3, 99]

  return (m) => {
    const { c, t, dt, w, h } = m
    if (m.tap < was) cooled = 0
    was = m.tap
    cooled += dt
    // "Was that the post?" They stand up at once, one just after the other. It was not the post.
    const call = (i: number) => (m.calm ? 0 : smooth(0.02 + i * 0.07, 0.08 + i * 0.07, m.tap) * (1 - smooth(1.7 + i * 0.22, 1.8 + i * 0.22, m.tap)))
    const watching = m.near > 0.4 && !m.calm

    c.fillStyle = "#d3bfff"
    c.fillRect(-w, -h, w * 2, h * 2)
    // A clock with nothing to do either.
    put(c, 47, -33, 0, 1, () => {
      oval(c, cream, 0, 0, 9.5)
      line(c, ink, 1.7, [0, 0, Math.sin(t * 0.02 + 2) * 4.6, -Math.cos(t * 0.02 + 2) * 4.6], false)
      line(c, ink, 1.4, [0, 0, Math.sin(t * 0.24) * 7, -Math.cos(t * 0.24) * 7], false)
      const tick = Math.floor(t) + smooth(0, 0.12, t % 1) + ring((t % 1) - 0.1, 60, 14) * 0.2
      line(c, red, 0.9, [0, 0, Math.sin((tick * tau) / 60) * 7.6, -Math.cos((tick * tau) / 60) * 7.6], false)
    })
    c.fillStyle = floor
    c.fillRect(-w, 33, w * 2, h)
    oval(c, "#8261e6", 0, 43, 64, 3.6)

    // The bench.
    for (const x of [-56, 53]) rect(c, "#9c1f18", x, 18, 4, 25, 1)
    rect(c, "#d1301f", -62, -8, 124, 8, 3)
    rect(c, "#d1301f", -62, 3, 124, 8, 3)
    rect(c, red, -65, 14.5, 130, 7, 3)

    const look = (x: number, y: number) => (watching ? { x: m.at.x - x, y: m.at.y - y } : { x: 0, y: 4 })
    heads.forEach((b, i) => {
      const x = [-41, 0, 41][i]
      const called = call(i)
      b.up.to(called, dt)
      b.salute.to(called > 0.5 && m.tap > 0.2 + i * 0.07 ? 1 : 0, dt)
      b.cap.to(0, dt)
      if (called > 0.5 && m.tap - dt < 0.05 + i * 0.07) b.cap.speed = 90
      // A pigeon moves its head in jerks, and then holds it still.
      if (t > b.next) {
        b.next = t + 0.35 + Math.random() * 1.7
        b.goal = i === 0 ? [0.15, 0.3, 0.45, -0.1][Math.floor(Math.random() * 4)] : [-0.9, -0.4, 0, 0.5, 0.95][Math.floor(Math.random() * 5)]
      }
      const toYou = clamp((m.at.x - x) / 34, -1, 1)
      const sleepy = i === 1 && !watching && called < 0.1 && cooled > 2.6
      // The one in the middle falls asleep, sinks onto its neighbour, and starts up again.
      const nap = sleepy ? (m.calm ? 0.8 : (t * 0.17) % 1) : 0
      const deep = m.calm ? 0.85 : nap < 0.72 ? smooth(0.08, 0.72, nap) : 1 - smooth(0.72, 0.745, nap)
      const start = !m.calm && sleepy && nap > 0.72 && nap < 0.86
      const turn = b.turn.to(called > 0.2 ? 0 : watching ? toYou : sleepy ? (start ? -0.5 : 0.1 + deep * 0.4) : b.goal, dt)
      const lean = b.lean.to(called > 0.2 ? 0 : sleepy ? deep * 0.95 + Math.sin(t * 2) * 0.03 : watching ? toYou * 0.35 : b.goal * 0.25, dt)
      const breath = m.calm ? 0 : Math.sin(t * (sleepy ? 1.8 : 2.4) + i) * 0.7
      const open = called > 0.2 || watching || start ? 1.12 : sleepy ? (deep > 0.45 ? 0 : 1 - deep * 1.6) : m.calm ? 0.8 : blink(t + i * 1.3, 2.7 + i * 0.6) * 0.72

      put(c, x, 0, 0, 1, () => {
        const eyes = called > 0.2 ? { x: 0, y: -4 } : watching ? look(x, -18) : i === 0 ? { x: 2, y: 30 } : { x: turn * 40, y: 6 }
        const at = pigeon(c, {
          coat: coats[i], turn: m.calm ? [0.25, 0.3, -0.6][i] : turn, lean: m.calm ? [0, 0.8, 0][i] : lean, sink: sleepy ? deep * 0.75 : 0.12 - b.up.now * 0.12, open, look: eyes,
          up: b.up.now, salute: b.salute.now, cap: Math.max(0, b.cap.now), capTurn: sleepy ? deep * 0.35 : b.cap.now * 0.02, breath, slump: sleepy ? deep : 0,
        })
        const tapping = i === 2 && !m.calm ? Math.max(0, Math.sin(t * 12)) * (t % 5 < 2.6 ? 1 : 0) : 0
        legs(c, clamp(b.up.now), tapping)
        const color = coats[i].wing
        const s = clamp(b.salute.now, 0, 1.15)
        if (i === 0) {
          // The newspaper has been read twice already.
          const low = b.up.now * 11 + (watching ? 5 : 0)
          if (!m.calm && t > pageAt) {
            pageAt = t + 4.5 + Math.random() * 2
            page.now = 1
          }
          const flip = m.calm ? 0 : page.to(0, dt)
          const y = at.y - 12 + low
          put(c, 0, y, Math.sin(t * 0.9) * 0.02 - b.up.now * 0.12, 1, () => {
            poly(c, "#fffaf0", [0, -9, -17, -11.5, -18, 9, 0, 11.5])
            poly(c, "#efe0c8", [0, -9, 17, -11.5, 18, 9, 0, 11.5])
            for (const side of [-1, 1]) {
              rect(c, ink, side < 0 ? -14.5 : 3, -7.4, 11.5, 2.6, 0.5)
              for (let l = 0; l < 4; l++) line(c, "#a99ab8", 0.95, [side * 3, -1.4 + l * 2.7, side * (l === 3 ? 9 : 14.4), -1.9 + l * 2.6], false)
            }
            if (flip > 0.02) poly(c, "#fffaf0", [0, -9, Math.cos((1 - flip) * Math.PI) * 17, -11 - Math.sin(flip * Math.PI) * 6, Math.cos((1 - flip) * Math.PI) * 18, 9 - Math.sin(flip * Math.PI) * 6, 0, 11.5])
          })
          wing(c, color, -1, at.y, -16, y + 2)
          wing(c, color, 1, at.y, mix(16, at.hx + 7, s), mix(y + 2, at.hy - 5, s))
        } else {
          wing(c, color, -1, at.y, mix(-8, -11, clamp(b.up.now)), at.y - 3)
          // The third one checks the bag. Still nothing in it.
          const lift = i === 2 && !m.calm && called < 0.1 && !watching ? smooth(0.2, 1, t % 9) * (1 - smooth(4.4, 5, t % 9)) : 0
          const shake = lift * Math.sin(t * 15) * 0.13
          if (i === 2) {
            const [bx, by] = [mix(17.5, 17, lift), mix(36, 7, lift)]
            put(c, bx, by, lift * 2.72 + shake, 1, () => {
              line(c, "#8a4a22", 1.8, [-6, -5, 0, -14 + (1 - lift) * 5, 6, -5])
              blob(c, "#c9763a", [-8, -5.5, 8, -5.5, 9, 6, -9, 6], 0.55)
              blob(c, "#8a4a22", [-8.6, -6, 8.6, -6, 7, 0.6, 0, 2.6, -7, 0.6], 0.4)
              oval(c, gold, 0, 0.4, 1.3)
            })
            // One small feather.
            const f = (t % 9) - 2.1
            if (!m.calm && f > 0 && f < 3.4) put(c, 17 + Math.sin(f * 4) * 5, 14 + f * 8, Math.cos(f * 4) * 0.7, 1, () => blob(c, cream, [-4, 0, 0, -1.5, 4, 0, 0, 1.3]))
          }
          wing(c, color, 1, at.y, mix(mix(8, 15, lift), at.hx + 7, s), mix(mix(at.y - 3, at.y - 17, lift), at.hy - 5, s))
        }
        if (sleepy && !m.calm && deep > 0.5 && m.px > 1.2) for (let z = 0; z < 2; z++) {
          const s = (t * 0.45 + z / 2) % 1
          c.globalAlpha = Math.sin(s * Math.PI)
          put(c, at.hx + 10 + s * 7, at.hy - 9 - s * 12, 0.1, 0.6 + s * 0.6, () => line(c, ink, 1.6, [-2.6, -2.6, 2.6, -2.6, -2.6, 2.6, 2.6, 2.6], false))
          c.globalAlpha = 1
        }
      })
    })
  }
}

/** No messages: the pigeons of the post have the day off. */
export function IdlePost(props: EmptyStateProps) {
  return <EmptyState make={scene} alt="Three pigeons of the post on a bench with nothing to deliver" colors={{ top: "#d3bfff", ground: floor, words: ink }} {...props} />
}
