"use client"

import * as React from "react"

import { blink, blob, eye, knee, line, oval, poly, put, rect } from "@/registry/empty/hooks/shapes"
import { clamp, hash, mix, ring, smooth, Spring, type Scene } from "@/registry/empty/hooks/use-scene"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

type C = CanvasRenderingContext2D
const [ink, cream, red, pink, blue, green, sky] = ["#1d1233", "#fff3dc", "#f4432a", "#ff9ac8", "#2a45f0", "#0c8a58", "#8fd0ff"]
const [coat, dark, tan] = ["#7a2a1c", "#571a18", "#f0964a"]

/* What it brings back. None of it is what anybody asked for. Each is drawn around the place where the teeth are. */
const finds: ((c: C, t: number) => void)[] = [
  // A boot.
  (c) => {
    blob(c, green, [-6, -4, 7, -5, 8, 12, 9, 22, -4, 23, -17, 23, -19, 16, -8, 12], 0.35)
    rect(c, "#0a6b45", -19, 20.5, 29, 4, 1.5)
    rect(c, cream, -8, -7, 17, 6, 3)
    line(c, cream, 1.4, [-6, 8, 1, 9], false)
  },
  // A lamp, still on.
  (c, t) => {
    const on = Math.sin(t * 31) * Math.sin(t * 7) > 0.75 ? 0.25 : 1
    c.globalAlpha = 0.55 * on
    poly(c, "#fff6b8", [-11, -14, 11, -14, 22, -36, -22, -36])
    c.globalAlpha = 1
    line(c, ink, 2.6, [0, -12, 0, 17], false)
    rect(c, ink, -9, 16, 18, 4, 2)
    poly(c, pink, [-13, -9, 13, -9, 8, -24, -8, -24])
    line(c, red, 1.6, [2, 20, 5, 28, -3, 31, -9, 27], true)
  },
  // A fish that has questions.
  (c, t) => {
    const flap = Math.sin(t * 17) * 0.16
    put(c, 0, 0, flap, 1, () => {
      blob(c, sky, [-23, 1, -12, -9, 4, -7, 14, -1, 4, 7, -12, 10])
      put(c, 12, 0, flap * 3, 1, () => blob(c, blue, [-1, 0, 11, -10, 8, 0, 11, 10], 0.3))
      line(c, blue, 1.5, [-9, -7, -6, 1, -9, 8])
      eye(c, -15, -2, 3.4, { x: -40, y: -30 + Math.sin(t * 2) * 60 })
      oval(c, ink, -22, 3.4, 1.1, 1.5 + Math.sin(t * 9))
    })
  },
  // A traffic cone.
  (c) => {
    poly(c, red, [-4, -15, 4, -15, 11, 15, -11, 15])
    poly(c, cream, [-6.2, -6, 6.2, -6, 8.4, 4, -8.4, 4])
    rect(c, red, -16, 14, 32, 5, 1.5)
  },
  // Half of somebody's garden.
  (c) => {
    rect(c, green, -5.5, -20, 11, 32, 5.5)
    line(c, green, 6, [4, -2, 13, -2, 13, -12], true)
    line(c, green, 6, [-4, -8, -12, -8, -12, -16], true)
    for (const [x, y] of [[-2, -14], [2, -8], [-2, 0], [2, 5], [13, -8], [-12, -13]]) line(c, cream, 1, [x, y, x, y + 2.2], false)
    blob(c, pink, [-4, -20, -6, -25, 0, -23, 6, -25, 4, -20])
    poly(c, red, [-10, 9, 10, 9, 7, 23, -7, 23])
    rect(c, "#c22b1c", -11.5, 8, 23, 5, 1.5)
  },
  // A plunger.
  (c) => {
    line(c, cream, 3.6, [14, -10, -11, 8], false)
    put(c, -14, 10, 0.95, 1, () => blob(c, red, [-9, -4, 0, -8, 9, -4, 10, 6, -10, 6], 0.3))
  },
  // A flamingo from a lawn.
  (c) => {
    line(c, ink, 1.6, [-1, 7, -3, 30], false)
    line(c, ink, 1.6, [4, 7, 5, 30], false)
    blob(c, pink, [-11, -1, 0, -7, 17, -5, 9, 7, -5, 8])
    line(c, pink, 4.6, [-8, 1, -21, -3, -10, -15, -12, -25, -19, -24])
    poly(c, ink, [-20, -26.5, -26, -20, -19, -21])
    oval(c, ink, -16, -25, 0.9)
  },
  // The end of a sausage chain.
  (c, t) => {
    line(c, dark, 1.6, [0, 1, 2, 3, 4].flatMap((i) => [i * 8.5 - 15 + Math.sin(t * 5 - i) * i * 0.4, 1 + i * i * 1.7]), false)
    for (let i = 0; i < 5; i++) {
      const [x, y] = [i * 8.5 - 15 + Math.sin(t * 5 - i) * i * 0.4, 1 + i * i * 1.7]
      put(c, x, y, 0.1 + i * 0.27, 1, () => rect(c, red, -5, -3.4, 10.5, 6.8, 3.4))
    }
  },
]

const [REST, LONG, FLOOR] = [-7, 47, 33]
/** Where a part of the dog is, some time after it was sent off. The back end hears about it later. */
function run(s: number, late: number, home: number) {
  const out = s - 0.22 - late
  if (s < 1.05) return home + smooth(0, 0.2, s) * (late ? -3 : 9) * (1 - smooth(0, 0.1, out)) - 330 * Math.max(0, out) ** 1.7
  const back = clamp((s - 1.15 - late) / 0.62)
  return home + 185 * (1 - back) ** 1.6 - ring(s - 1.77 - late, late ? 8.5 : 11, late ? 3.6 : 5) * (late ? 25 : 7)
}

function scene(query: React.RefObject<string>): Scene {
  let [asked, waited, sent, which, turn] = [query.current, 9, 1.1, hash(query.current) % finds.length, 0]
  let [front, back] = [150, 200]
  const next = (text: string) => (hash(`${text} ${turn}`) % (finds.length - 1) + which + 1) % finds.length
  let coming = which
  const [swing, ear, tilt, stare] = [new Spring(0, 150, 7), new Spring(0, 130, 8), new Spring(0, 90, 12), new Spring(0, 140, 15)]
  let was = 0

  return (m) => {
    const { c, t, dt, w, h } = m
    // Someone types. It listens until they stop, and then it is off again.
    if (query.current !== asked) [asked, waited] = [query.current, 0]
    waited += dt
    const tapped = m.tap < was && sent > 1.9
    was = m.tap
    if ((waited > 0.5 && waited - dt <= 0.5) || tapped) {
      turn++
      coming = next(asked)
      sent = sent > 0.9 && sent < 1.4 ? 1.05 : 0
    }
    if (m.calm) [sent, which] = [99, hash(asked) % finds.length]
    else sent += dt
    if (sent >= 1.02 && !m.calm) which = coming
    const [oldFront, oldBack] = [front, back]
    front = run(sent, 0, REST)
    back = run(sent, 0.17, REST + LONG)
    if (sent < 1.05) back = Math.min(back, front + LONG * 1.75)
    const jump = Math.abs(front - oldFront) > 80
    const [fv, bv] = m.calm || jump ? [0, 0] : [clamp((front - oldFront) / dt, -400, 400), clamp((back - oldBack) / dt, -400, 400)]
    const gone = sent > 0.75 && sent < 1.05
    const listening = !m.calm && waited < 0.5 && sent > 1.6

    c.fillStyle = "#ffc42e"
    c.fillRect(-w, -h, w * 2, h * 2)
    // The door it came through, and the floor.
    rect(c, "#ffb014", -w, 22, w * 2, 2.4)
    c.fillStyle = "#ff8f1f"
    c.fillRect(-w, 24.4, w * 2, h)

    c.save()
    c.translate(0, FLOOR)
    c.scale(1.09, 1.09)
    c.translate(0, -FLOOR)
    // Dust, where it set off and where it stopped.
    for (const [from, x, way] of [[0.24, REST + 30, 1], [1.62, REST - 6, -1]]) {
      const s = sent - from
      if (s > 0 && s < 0.9) for (let i = 0; i < 6; i++) oval(c, "#ffe3a1", x + way * (i * 6 + s * 30 * (0.4 + (i % 3) * 0.4)), FLOOR - 1 - (i % 3) * 3 - s * 7, (4.5 - (i % 3)) * (1 - s / 0.9) ** 0.7 * Math.min(1, s * 14))
    }
    if (gone) return c.restore()

    const far = Math.max(8, back - front)
    const arch = far < LONG ? Math.sqrt(LONG * LONG - far * far) * 0.62 : 0
    const thick = 19 * clamp(Math.sqrt(LONG / far), 0.66, 1.06)
    const rush = clamp(Math.abs(fv) / 130)
    const breath = Math.sin(t * 2.6) * 0.35
    const hop = m.calm ? 0 : Math.max(0, ring(m.tap, 9, 5)) * (sent > 1.9 ? 8 : 0)
    const base = FLOOR - 20 - hop
    oval(c, "#ea7611", (front + back) / 2, FLOOR + 1, far / 2 + 13, 3)

    // Legs. The far two first.
    const leg = (hip: number, v: number, phase: number, behind: boolean) => {
      const go = clamp(Math.abs(v) / 110)
      const a = t * 27 + phase
      const x = hip + (behind ? -3.5 : 2.5)
      const [fx, fy] = [x + Math.cos(a) * 13 * go * Math.sign(-v || 1), FLOOR - 1.5 - Math.max(0, Math.sin(a)) * 9 * go - hop * 0.6]
      const [kx, ky] = knee(x, base + 6, fx, fy, 16, hip === front ? -1 : 1)
      line(c, behind ? dark : coat, 6.4, [x, base + 5, kx, ky, fx, fy])
      oval(c, behind ? "#c46f33" : tan, fx - 2, fy + 0.4, 4.8, 2.6)
    }
    leg(back, bv, 2.4, true)
    leg(front, fv, 0.6, true)

    // The tail says that it did very well.
    const proud = sent > 1.9 && !listening ? 1 : 0.25
    const wag = Math.sin(t * (13 + m.near * 9)) * 5.5 * proud * (m.calm ? 0.4 : 1)
    line(c, coat, 4.2, [back + 4, base - 5, back + 13 + rush * 5, base - 8 + rush * 5, back + 15 + wag + rush * 8, base - 22 + rush * 17])

    // One long body. When the front stops first, the rest of it has to go somewhere.
    const wave = rush * 3.5
    const p: number[] = []
    for (let i = 0; i <= 6; i++) p.push(mix(front, back, i / 6), base - arch * Math.sin((i / 6) * Math.PI) ** 1.2 + Math.sin(t * 27 - i) * wave - (i > 1 && i < 5 ? breath : 0))
    line(c, coat, thick, p)
    c.save()
    c.translate(0, thick * 0.3)
    line(c, tan, thick * 0.32, p.slice(0, 10))
    c.restore()
    leg(back, bv, 3.6, false)
    leg(front, fv, 1.7, false)

    // The head, up high, with the thing in its mouth.
    const ask = listening ? 0.3 : m.near * 0.16 * Math.sin(t * 1.7)
    const nod = tilt.to(ask + rush * 0.12, dt)
    swing.to(clamp(-fv / 190, -1.1, 1.1) + Math.sin(t * 13) * 0.03 * proud, dt)
    ear.to(clamp(-fv / 150, -1.3, 1.3) + (listening ? -0.7 : 0) - hop * 0.07, dt)
    stare.to(m.near, dt)
    const [hx, hy] = [front - 8, base - 21 + rush * 6 + breath]
    line(c, coat, 14, [front + 1, base - 1, front - 4, base - 9, hx + 2, hy + 2])
    line(c, blue, 4, [front - 11, base - 10.5, front - 3, base - 7.5, front + 6, base - 10], true)
    oval(c, "#fff3dc", front - 5, base - 4.6, 2.6)
    put(c, hx, hy, nod, 1, () => {
      const chew = Math.sin(t * 6) * 0.3
      blob(c, dark, [-2, 5, -20, 7.5 + chew, -22, 11 + chew, -8, 12])
      put(c, -21, 8, swing.now, 1, () => finds[which](c, t))
      blob(c, coat, [9, -8, -1, -11, -9, -6, -25, -1.5, -28, 4, -23, 8, -8, 9, 7, 9, 12, 0])
      blob(c, tan, [-12, 0, -25, -0.5, -27.5, 4, -23, 7.6, -11, 7.4])
      oval(c, ink, -27, -0.6, 3.6, 3)
      oval(c, "#ffffff", -28, -1.7, 0.9)
      // It looks at you, and at what it has for you.
      const you = m.calm || (m.near < 0.3 && t % 5 < 3.2) ? { x: 10, y: -8 } : m.near < 0.3 ? { x: -60, y: 30 } : { x: m.at.x / 1.09 - hx, y: m.at.y - hy }
      const open = listening ? 1.12 : blink(t, 3.1)
      eye(c, -8.6, -8.6, 4, you, open)
      eye(c, -1.4, -7.6, 5, you, open)
      line(c, tan, 1.9, [-5.5, -14.4 - stare.now * 2, -1, -15.6 - stare.now * 2.4, 3, -14 - stare.now * 1.4])
      put(c, 7, -6, ear.now * 0.6, 1, () => blob(c, dark, [-4, -2, 4, -4, 9, 6, 8 - ear.now * 3, 19, 1, 20, -3, 9]))
    })
    c.restore()
  }
}

export interface WrongFetchProps extends EmptyStateProps {
  /** What was searched for. With every new search the dog runs off and brings back something else that is wrong. */
  query?: string
}

/** No results: a very long dog did go and look, and it is proud of what it found. */
export function WrongFetch({ query = "", ...props }: WrongFetchProps) {
  const text = query.trim().toLowerCase()
  const latest = React.useRef(text)
  React.useEffect(() => {
    latest.current = text
  }, [text])
  return <EmptyState make={() => scene(latest)} redraw={text} alt="A long dog that brought back the wrong thing" colors={{ top: "#ffc42e", ground: "#ff8f1f", words: ink }} {...props} />
}
