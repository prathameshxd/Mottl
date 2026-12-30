"use client"

import * as React from "react"

import { blink, blob, eye, line, oval, poly, put, rect } from "@/registry/empty/hooks/shapes"
import { clamp, mix, ring, smooth, Spring, tau, type Scene } from "@/registry/empty/hooks/use-scene"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

type C = CanvasRenderingContext2D
const [ink, cream, red, gold, blue, green, pink] = ["#1d1233", "#fff3dc", "#f4432a", "#ffc42e", "#2a45f0", "#0c8a58", "#ff9ac8"]

/** Time since the doors opened, and where the finger is. */
type Room = (c: C, t: number, since: number, look: { x: number; y: number }, calm: boolean) => void

/* What is behind the doors. The space is 56 wide and 66 high, with 0, 0 in the middle of its floor. */
const rooms: Room[] = [
  // Somebody's bathroom.
  (c, t, since, look, calm) => {
    rect(c, "#9fe0d2", -30, -68, 60, 70)
    for (let x = -28; x < 30; x += 9) line(c, "#7fcdbd", 0.8, [x, -68, x, 0], false)
    for (let y = -63; y < 0; y += 9) line(c, "#7fcdbd", 0.8, [-30, y, 30, y], false)
    rect(c, "#e58f5a", -30, -5, 60, 8)
    const shock = calm ? 1 : smooth(0.35, 0.5, since)
    const duck = calm ? 0 : smooth(2.6, 3, since) * (1 - smooth(5, 5.5, since))
    const y = -29 + duck * 21 - ring(since - 0.35, 16, 5) * 4 * (calm ? 0 : 1)
    // The one in the bath.
    const skin = "#c9784c"
    put(c, 2, y, Math.sin(t * 2) * 0.03, 1, () => {
      rect(c, skin, -11, 5, 22, 20, 8)
      oval(c, skin, 0, -4, 9.5, 10)
      oval(c, "#a85c36", -9.4, -3, 2, 2.6)
      oval(c, "#a85c36", 9.4, -3, 2, 2.6)
      eye(c, -3.8, -5, 3.1, look, calm ? 1 : shock < 0.5 ? 0 : blink(t, 3.3))
      eye(c, 3.8, -5, 3.1, look, calm ? 1 : shock < 0.5 ? 0 : blink(t, 3.3))
      oval(c, "#7d1b22", 0, 3, 1.4 + shock * 1.6, 0.7 + shock * 2.3)
      blob(c, pink, [-10.5, -8, -11, -16, -3, -20, 5, -19, 11, -14, 10.5, -8, 0, -10])
      for (const [dx, dy] of [[-5, -14], [2, -16], [6, -12]]) oval(c, "#ffffff", dx, dy, 1.2)
    })
    // The brush keeps going a moment longer than the song.
    const scrub = calm ? 0 : Math.sin(t * 9) * (1 - shock) * 4
    put(c, 17, -29 + duck * 20 + scrub, 0.35, 1, () => {
      line(c, gold, 2.4, [0, 0, 0, 16], false)
      rect(c, gold, -3, -8, 6, 9, 2)
      rect(c, cream, -6.4, -7.4, 3.4, 7.8, 1)
    })
    oval(c, skin, 16, -21 + duck * 18 + scrub, 3)
    rect(c, "#ffffff", -27, -21, 54, 5, 2.5)
    blob(c, "#ffffff", [-25, -19, 25, -19, 21, -3, -21, -3], 0.55)
    line(c, "#d6e9e6", 1.6, [-19, -7, 14, -7], false)
    for (const s of [-1, 1]) rect(c, gold, s * 17 - 2, -4, 4, 5, 1)
    for (let i = 0; i < 9; i++) oval(c, i % 2 ? "#ffffff" : "#dff6ff", -22 + i * 5.4, -21 - Math.abs(Math.sin(i * 2.4)) * 3 + Math.sin(t * 2 + i) * 0.5, 3.6)
    const up = (t * 0.3) % 1
    if (!calm) oval(c, "#dff6ff", -17 + Math.sin(t * 2) * 2, -26 - up * 34, 2 * (1 - up * 0.4))
    put(c, -14, -24.6 + Math.sin(t * 2.2) * 0.8, Math.sin(t * 1.4) * 0.12, 1, () => {
      blob(c, gold, [-6, -1, -3, 2.6, 4, 2.6, 6, -2, 1, -1.4])
      oval(c, gold, -2.6, -3.6, 3)
      poly(c, "#ff7a1f", [-5, -4.2, -8.4, -3, -5, -2.2])
      oval(c, ink, -3.4, -4.4, 0.7)
    })
  },
  // The bottom of the sea. The water stays where it is, for now.
  (c, t, _since, look, calm) => {
    rect(c, "#1733b8", -30, -68, 60, 70)
    for (let i = 0; i < 3; i++) poly(c, "rgb(90 130 255 / 0.28)", [-22 + i * 17, -68, -12 + i * 17, -68, -24 + i * 20 + Math.sin(t * 0.7 + i) * 4, 2, -40 + i * 20, 2])
    blob(c, gold, [-34, 6, -18, -5, 2, -3, 20, -7, 34, 6], 0.2)
    // Its eye fills most of the window.
    const by = -35 + Math.sin(t * 0.9) * 1.6
    blob(c, "#ff7a4a", [44, by - 22, 12, by - 24, -14, by - 12, -22, by + 2, -13, by + 15, 12, by + 22, 44, by + 20])
    blob(c, "#ffb08a", [40, by + 19, 12, by + 21, -12, by + 14, -16, by + 9, 6, by + 12, 30, by + 10])
    const gulp = Math.sin(t * 2.4) * 0.5 + 0.5
    blob(c, "#9c2a24", [-22.5, by + 1, -13, by + 3 - gulp, -11, by + 6, -19, by + 7 + gulp * 2.4])
    eye(c, 2, by - 5, 10.5, look, calm ? 1 : blink(t, 4.1))
    line(c, "#d9532c", 2, [20, by - 13, 15, by, 20, by + 12])
    put(c, 24, by + 3, Math.sin(t * 4) * 0.3, 1, () => blob(c, red, [0, -4, 13, -8, 16, 1, 12, 8, 0, 5]))
    for (const [x, s, n] of [[-23, 1, 0], [-17, 0.7, 1], [23, 0.9, 2]]) line(c, "#17c08a", 3, [x, 2, x + Math.sin(t * 1.3 + n) * 3, -10 * s, x + Math.sin(t * 1.3 + n - 0.8) * 4, -20 * s, x + Math.sin(t * 1.3 + n - 1.6) * 6, -28 * s])
    if (!calm) for (let i = 0; i < 6; i++) {
      const s = (t * 0.32 + i / 6) % 1
      oval(c, "#b9d0ff", -23 + Math.sin(s * 9 + i) * 2 + (i % 3) * 2, by - s * 40, 0.8 + (i % 3) * 0.6)
    }
  },
  // Another lift, with another lift in it.
  (c, _t, since, _look, calm) => {
    const grow = calm ? 0 : (since * 0.09) % 1
    c.save()
    for (let i = 0; i < 7; i++) {
      const s = 0.66 ** (i - grow)
      const y = -26 + 26 * s
      const colors = [red, cream]
      rect(c, i ? colors[i % 2] : colors[0], -50 * s, y - 100 * s, 100 * s, 120 * s)
      rect(c, i % 2 ? "#ffb08a" : "#e8c79a", -50 * s, y - 2 * s, 100 * s, 30 * s)
      rect(c, i % 2 ? "#a81f17" : gold, -31 * s, y - 70 * s, 62 * s, 70 * s)
      oval(c, i % 2 ? "#a81f17" : gold, 39 * s, y - 30 * s, 2.8 * s)
      rect(c, ink, -28 * s, y - 67 * s, 56 * s, 67 * s)
      c.beginPath()
      c.rect(-28 * s, y - 67 * s, 56 * s, 67 * s)
      c.clip()
      const next = 0.66 ** (i + 1 - grow)
      if (i === 6) rect(c, gold, -28 * s, y - 67 * s, 56 * s, 67 * s)
      else rect(c, colors[(i + 1) % 2], -50 * next, -200, 100 * next, 400)
    }
    c.restore()
  },
  // A wall. Somebody has been here before.
  (c, t, since, _look, calm) => {
    rect(c, "#f2a27e", -30, -68, 60, 70)
    for (let r = 0; r < 10; r++) for (let i = -4; i < 4; i++) {
      const x = i * 14 + (r % 2 ? 7 : 0)
      rect(c, ["#c23a24", "#d4472c", "#b8331f"][(i * 5 + r * 3 + 60) % 3], x + 0.6, -r * 7 - 6.4, 12.8, 5.8, 0.8)
    }
    rect(c, "#8a4a22", -30, -1, 60, 4)
    // A mouse comes out of its own, much smaller lift.
    c.save()
    rect(c, gold, 5, -19, 17, 18, [3, 3, 0, 0])
    rect(c, ink, 7, -17, 13, 16, [2, 2, 0, 0])
    c.beginPath()
    c.rect(7, -17, 13, 16)
    c.clip()
    const out = calm ? 1 : smooth(0.9, 1.4, since)
    const peek = calm ? 0 : smooth(1.3, 1.9, since) * (1 - smooth(4.6, 4.9, since))
    c.restore()
    if (out > 0.3) put(c, 13.5 - (calm ? 1 : peek) * 13, -1, 0, 1, () => {
      const step = peek > 0.02 && peek < 0.98 ? Math.sin(t * 30) : 0
      line(c, "#ff9ac8", 1.2, [6, -2, 12, -1 + Math.sin(t * 5) * 1.5, 15, -5], true)
      blob(c, "#8f86a8", [-8, -3, -3, -9, 5, -8, 8, -2, 3, 0, -5, 0])
      oval(c, "#8f86a8", 0.5, -10.4, 3.2)
      oval(c, pink, 0.5, -10.2, 1.8)
      oval(c, ink, -5, -5.4, 0.95, calm ? 0.95 : 0.95 * blink(t, 2.2))
      oval(c, pink, -8.8, -3.4, 1.1)
      for (const x of [-3, 4]) line(c, "#8f86a8", 1.6, [x, -1, x + step * 1.6, 0.6], false)
      // It has brought a suitcase.
      rect(c, blue, -1, -5.6 + Math.abs(step) * 0.5, 7.4, 5.4, 1)
      line(c, blue, 1, [1, -6, 1, -7.4, 4.4, -7.4, 4.4, -6], false)
    })
    if (out > 0) {
      const shut = 1 - out + smooth(5, 5.4, since) * (calm ? 0 : 1)
      if (shut > 0) for (const s of [0, 1]) rect(c, cream, s ? 20 - 6.5 * shut : 7, -17, 6.5 * shut, 16)
    } else rect(c, cream, 7, -17, 13, 16)
    put(c, -11, -44, -0.05, 1, () => {
      rect(c, cream, -12.5, -9, 25, 17, 1)
      line(c, ink, 1.7, [-8, -3.4, 8, -3.4], false)
      line(c, ink, 1.7, [-8, 0.6, 4, 0.6], false)
      oval(c, red, 0, -8, 1.4)
    })
  },
  // Whoever lives up there.
  (c, t, since, look, calm) => {
    rect(c, green, -30, -68, 60, 70)
    const close = calm ? 1 : 0.55 + smooth(0.3, 1.1, since) * 0.45
    put(c, 0, -33, Math.sin(t * 0.8) * 0.03, close, () => {
      for (let i = 0; i < 15; i++) line(c, "#0a6b45", 1.6, [-38 + ((i * 23) % 76), -34 + ((i * 37) % 70), -35 + ((i * 23) % 76), -28 + ((i * 37) % 70)], false)
      const open = calm ? 1 : since < 0.5 ? 0.1 + since * 1.8 : blink(t, 3.4)
      oval(c, "#0a6b45", 0, 0, 27, 24)
      oval(c, cream, 0, 0, 24, 21.5 * open)
      const far = Math.max(30, Math.hypot(look.x, look.y))
      const [px, py] = [(look.x / far) * 10, (look.y / far) * 8 * open]
      if (open > 0.2) {
        oval(c, gold, px, py, 12.6, 12.6 * open)
        for (let i = 0; i < 14; i++) line(c, "#ef9b12", 1.2, [px + Math.cos((i / 14) * tau) * 7, py + Math.sin((i / 14) * tau) * 7 * open, px + Math.cos((i / 14) * tau) * 11, py + Math.sin((i / 14) * tau) * 11 * open], false)
        const wide = 5.4 + Math.sin(t * 0.9) * 0.9
        oval(c, ink, px, py, wide, wide * 1.35 * open)
        oval(c, "#ffffff", px - 4, py - 5 * open, 2, 2 * open)
      }
      for (let i = -3; i <= 3; i++) line(c, ink, 2.4, [i * 6.8, -22.4 * mix(0.5, 1, open) + Math.abs(i) * 1.8, i * 8.8, -30 * mix(0.5, 1, open) + Math.abs(i) * 2.4], false)
    })
  },
]

/** Letters made of lamps, three wide and five high. */
const lamps: Record<string, string> = {
  0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71122", 8: "75757", 9: "75717", "-": "00700",
}

const STAY = 6.4
function scene(live: React.RefObject<string>): Scene {
  let [room, since, was, ride] = [0, 0, 99, 99]
  const door = new Spring(0, 60, 11)
  let landed = false

  return (m) => {
    const { c, t, dt, w, h } = m
    if ((m.tap < was && ride > 1.7) || (since > STAY && m.near < 0.4 && ride > 2)) ride = 0
    was = m.tap
    const before = ride
    ride += dt
    // Doors shut, up it goes, a bell, and it is the wrong floor again.
    if (before < 1.15 && ride >= 1.15) {
      room = (room + 1) % rooms.length
      landed = true
    }
    const shut = ride < 1.7
    since = shut ? 0 : since + dt
    const first = m.age < 0.45
    const open = m.calm ? 1 : door.to(shut || first ? 0 : 1, dt)
    if (landed && open > 0.02 && !shut) landed = false
    const moving = m.calm ? 0 : smooth(0.4, 0.55, ride) * (1 - smooth(1.2, 1.35, ride))
    const shake = moving * Math.sin(t * 55) * 0.35 + ring(ride - 1.3, 40, 9) * 0.9

    c.fillStyle = red
    c.fillRect(-w, -h, w * 2, h * 2)
    // Panels on the wall, as wide as the hall is.
    for (let i = 0; i * 34 < w; i++) for (const s of [-1, 1]) rect(c, "#e23620", s * (59 + i * 34) - 13, -h + 7, 26, h + 18, 3)
    rect(c, "#c62a18", -w, 33, w * 2, 4)
    c.fillStyle = "#ffb08a"
    c.fillRect(-w, 37, w * 2, h)

    const FLOOR = 37
    put(c, shake, FLOOR, 0, 1, () => {
      // Light from the room falls out onto the floor.
      const glow = ["#c8f0e6", "#7f9bff", "#ffd2a8", "#ffcfb0", "#7fd6a8"][room]
      if (open > 0.03) poly(c, glow, [-28 * open, 0, 28 * open, 0, 38 * open, 11, -38 * open, 11])
      rect(c, gold, -33, -71, 66, 71, [5, 5, 0, 0])
      rect(c, "#e79a12", -30.5, -68.5, 61, 68.5, [3, 3, 0, 0])
      c.save()
      c.beginPath()
      c.rect(-28, -66, 56, 66)
      c.clip()
      const gap = clamp(open, 0, 1)
      if (gap > 0.01) {
        const look = m.near > 0.2 ? { x: m.at.x, y: m.at.y + 2 } : { x: Math.sin(t * 0.7) * 30, y: 12 }
        c.save()
        c.beginPath()
        c.rect(-28 * gap, -66, 56 * gap, 66)
        c.clip()
        rooms[room](c, t, m.calm ? 9 : since, look, m.calm)
        c.restore()
      }
      for (const s of [-1, 1]) {
        const x = s * 28 * open
        const left = s < 0 ? x - 28 : x
        rect(c, cream, left, -66, 28, 66)
        rect(c, "#ecd3ae", s < 0 ? left + 24.6 : left, -66, 3.4, 66)
        rect(c, "#ecd3ae", left + 6.5, -58, 14, 21, 7)
        rect(c, "#ecd3ae", left + 6.5, -32, 14, 25, 2)
      }
      c.restore()
      rect(c, "#8f1d12", -33, -0.6, 66, 2.2, 0.6)

      // The floor it says it is.
      const code = live.current
      const wide = code.length * 7.8 + 4.4
      rect(c, ink, -wide / 2, -84, wide, 14, 2.4)
      ;[...code].forEach((digit, i) => {
        const roll = moving > 0.1 ? String(Math.floor(t * 17 + i * 3.7) % 10) : digit
        const rows = lamps[roll] ?? lamps["-"]
        const blinkOff = ride > 1.2 && ride < 1.7 && !m.calm && ride % 0.2 < 0.08
        for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
          const on = (Number(rows[y]) >> (2 - x)) & 1 && !blinkOff
          oval(c, on ? gold : "#33244f", -wide / 2 + 4 + i * 7.8 + x * 2.05, -81.1 + y * 2.05, 0.92)
        }
      })
      // The button. It lights up when somebody presses.
      rect(c, gold, 39.5, -37, 9, 16, 2.4)
      const lit = !m.calm && ride < 1.4
      const press = !m.calm && ride < 0.18 ? 0.5 : 0
      oval(c, lit ? "#ffffff" : cream, 44, -32.4, 2.7 - press)
      poly(c, lit ? red : ink, [42.6, -31.8, 44, -33.8, 45.4, -31.8])
      oval(c, cream, 44, -25.6, 2.7)
      poly(c, ink, [42.6, -26.2, 44, -24.2, 45.4, -26.2])
    })
    // A plant that has seen them all.
    put(c, -48, 43, 0, 1, () => {
      const sway = Math.sin(t * 1.2) * 0.8 + shake
      for (const [a, l] of [[-0.75, 19], [0.7, 20], [-0.32, 28], [0.3, 27], [0, 33]]) {
        const [x, y] = [Math.sin(a) * l + sway, -11 - Math.cos(a) * l]
        put(c, 0, -11, 0, 1, () => blob(c, a > 0 ? "#0c8a58" : "#12a862", [0, 0, x * 0.5 - 3.4, (y + 11) * 0.55, x, y + 11, x * 0.5 + 3.4, (y + 11) * 0.5]))
      }
      poly(c, blue, [-7.4, -13, 7.4, -13, 5.4, 1, -5.4, 1])
      rect(c, "#1c33c4", -8.4, -14, 16.8, 3.6, 1)
    })
  }
}

export interface WrongFloorProps extends EmptyStateProps {
  /** What the lamps over the doors say. Up to four digits. */
  code?: string | number
}

/** Page not found: the lift stops at a floor that isn't there. Press it, and it tries another one. */
export function WrongFloor({ code = 404, ...props }: WrongFloorProps) {
  const text = String(code).slice(0, 4)
  const latest = React.useRef(text)
  React.useEffect(() => {
    latest.current = text
  }, [text])
  return <EmptyState make={() => scene(latest)} redraw={text} alt="A lift that has stopped at the wrong floor" colors={{ top: red, ground: "#ffb08a", words: ink }} {...props} />
}
