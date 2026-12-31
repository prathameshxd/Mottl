"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { chance, ink, paper, type Point } from "@/registry/empty/hooks/engrave"
import { clamp, fit, mix, smooth, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

// One hole, the wood beside it, and the board with the name under it.
const [WIDE, HIGH, SIDE, BOARD, DEEP] = [50, 38, 4, 11, 40]
const [LONG, TALL] = [38, 25]
const FULL = 4

interface Letter {
  id: number
  hole: number
  /** Seconds since it set off. */
  t: number
  /** It heads for your hole first. */
  wrong: boolean
  from: Point
  lift: Spring
}
const flight = 1.05

function Picture({ name }: { name: string }) {
  const box = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const s = React.useRef({ letters: [] as Letter[], columns: 0, wait: 0.5, count: 0, taps: 0, mine: 0 }).current

  usePicture(box, (dt, finger, calm) => {
    const el = canvas.current
    const c = el?.getContext("2d")
    if (!el || !c) return
    const [w, h, k] = fit(el, 2.5)
    // A small picture gets fewer holes, so that they stay large enough.
    const columns = w < 170 ? 3 : 4
    const rows = 3
    const total = columns * rows
    const mine = columns + 1
    const [W, H] = [columns * WIDE + (columns + 1) * SIDE, rows * HIGH + (rows + 1) * BOARD]
    const post = (hole: number, wrong = false, t = 0) => s.letters.push({ id: ++s.count, hole, t, wrong, from: [chance(s.count * 3.3) > 0.5 ? W + 70 : -90, -70 - chance(s.count) * 50], lift: new Spring(0, 220, 18) })
    if (s.columns !== columns) {
      Object.assign(s, { columns, letters: [], count: 0, mine: 0 })
      for (let i = 0; i < total; i++) if (i !== mine) for (let n = Math.floor(chance(i + 2.5) * 3); n >= 0; n--) post(i, false, 99)
    }
    const others = Array.from({ length: total }, (_, i) => i).filter((i) => i !== mine)
    if (calm) for (const l of s.letters) l.t = 99
    else {
      const asked = s.taps !== finger.tapped
      s.taps = finger.tapped
      s.wait -= dt
      if (s.wait < 0 || asked) {
        // The one with the fewest letters, so the rack fills evenly. Every third letter tries yours first.
        const wrong = asked || ++s.mine % 3 === 0
        const beside = [mine - 1, mine + 1, mine - columns, mine + columns].filter((i) => others.includes(i))
        const load = (i: number) => s.letters.filter((l) => l.hole === i).length + chance(s.count * 7.7 + i) * 1.5
        post((wrong ? beside : others).sort((a, b) => load(a) - load(b))[0], wrong)
        s.wait = wrong ? 2.4 : 1.15 + chance(s.count * 1.7) * 0.7
      }
      for (const l of s.letters) l.t += dt
      // The oldest one goes once a hole is full. By then the others hide it.
      for (const i of others) {
        const here = s.letters.filter((l) => l.hole === i && l.t > flight * 2.5)
        if (here.length > FULL) s.letters.splice(s.letters.indexOf(here[0]), 1)
      }
    }

    const scale = Math.min(w / (W + 54), h / (H + 52))
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, w, h)
    c.setTransform(k * scale, 0, 0, k * scale, (w / 2) * k, (h / 2) * k)
    c.translate(-W / 2 - 7, H / 2 + 4)
    c.lineJoin = c.lineCap = "round"
    const hair = Math.max(0.55, 0.72 / scale)
    const small = scale < 0.7
    // x to the right, y up, z away from you.
    const at = (x: number, y: number, z = 0): Point => [x + z * 0.34, -y - z * 0.24]
    const { color, ground, mark, font, path, plate, stroke } = ink(c, hair)
    const corner = (i: number): Point => [SIDE + (i % columns) * (WIDE + SIDE), BOARD + (rows - 1 - Math.floor(i / columns)) * (HIGH + BOARD)]
    const wall = (x0: number, y0: number, x1: number, y1: number, z = 0) => [at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)]

    // The right side and the top of the case.
    plate([at(W, 0), at(W, 0, DEEP), at(W, H, DEEP), at(W, H)], hair * 1.2)
    for (let i = 1; i < 26; i++) stroke([at(W, 1, (i / 26) * DEEP), at(W, H - 1, (i / 26) * DEEP)], hair * (0.5 + 0.6 * (i / 26)), 0.65)
    plate([at(-3, H), at(W + 3, H), at(W + 3, H, DEEP), at(-3, H, DEEP)], hair * 1.2)
    for (let i = 1; i < 7; i++) stroke([at(-3 + i * 2, H, (i / 7) * DEEP), at(W + 3 - chance(i) * 40, H, (i / 7) * DEEP)], hair * 0.6, 0.5)
    // The front.
    plate(wall(0, 0, W, H), hair * 1.7)

    // The grain runs along the boards.
    if (!small) {
      for (let b = 0; b <= rows; b++) for (let i = 1; i < 5; i++) stroke([at(1 + chance(b * 9 + i) * 14, b * (HIGH + BOARD) + i * 2.2), at(W - 1 - chance(b * 5 + i) * 26, b * (HIGH + BOARD) + i * 2.2)], hair * (0.45 + chance(b + i * 3) * 0.4), 0.5)
    }

    // An envelope: where its lower left corner is, how far in, how it is turned, and how large.
    const envelope = (id: number, x: number, y: number, z: number, turn: number, size = 1) => {
      const [ox, oy] = at(x, y, z)
      c.save()
      c.translate(ox + (LONG * size) / 2, oy)
      c.rotate(turn)
      c.scale(size, size)
      c.translate(-LONG / 2, -TALL)
      plate([[0, 0], [LONG, 0], [LONG, TALL], [0, TALL]], (hair * 1.15) / size)
      const fine = (hair * 0.75) / size
      if (!small) {
        // A stamp with its postmark, and the address.
        c.lineWidth = fine
        c.strokeRect(LONG - 9, 3, 6, 7)
        for (let i = 0; i < 3; i++) stroke([[LONG - 17, 4.5 + i * 1.8], [LONG - 11, 4 + i * 1.8], [LONG - 7, 4.8 + i * 1.8]], fine * 0.8, 0.6)
        for (let i = 0; i < 3; i++) stroke([[7, 13 + i * 3.4], [7 + 10 + chance(id * 3 + i) * 12, 13 + i * 3.4]], fine * (i ? 1 : 1.6), 0.8)
      } else stroke([[8, 14], [24, 14]], fine * 1.4)
      c.restore()
    }

    const over = finger.over && !calm ? others.concat(mine).find((i) => {
      const [x, y] = [(finger.x * w - w / 2) / scale + W / 2 + 7, -((finger.y * h - h / 2) / scale - H / 2 - 4)]
      const [x0, y0] = corner(i)
      return x > x0 && x < x0 + WIDE && y > y0 && y < y0 + HIGH
    }) : undefined
    const flying: (() => void)[] = []
    for (let i = 0; i < total; i++) {
      const [x, y] = corner(i)
      const you = i === mine
      c.save()
      path(wall(x, y, x + WIDE, y + HIGH))
      c.clip()
      // The back, the floor and the left wall. The shade is heavier the emptier it is.
      const lines = small ? 9 : 17
      for (let n = 0; n <= lines; n++) {
        const up = y + (n / lines) * (HIGH + 12)
        stroke([at(x - 14, up, DEEP), at(x + WIDE, up, DEEP)], hair * (you ? 1.35 : 0.75), you ? 1 : 0.6)
        if (you) stroke([at(x - 14 + n * 4.2, y - 2, DEEP), at(x + 8 + n * 4.2, y + HIGH + 8, DEEP)], hair * 0.6, 0.7)
      }
      plate([at(x, y), at(x, y, DEEP), at(x, y + HIGH + 12, DEEP), at(x, y + HIGH + 12)], hair * 0.9)
      for (let n = 1; n < (small ? 5 : 9); n++) stroke([at(x, y, (n / (small ? 5 : 9)) * DEEP), at(x, y + HIGH + 12, (n / (small ? 5 : 9)) * DEEP)], hair * (0.4 + n * 0.09), 0.75)
      plate([at(x, y), at(x + WIDE, y), at(x + WIDE, y, DEEP), at(x, y, DEEP)], hair * 0.9)
      for (let n = 1; n < 4; n++) stroke([at(x + n * 7, y, (n / 4) * DEEP), at(x + WIDE, y, (n / 4) * DEEP)], hair * 0.6, 0.5)

      const here = s.letters.filter((l) => l.hole === i)
      here.forEach((l, n) => {
        // Where it stands once it is in: leaning on the wall or on the others.
        const seat = here.length - 1 - n
        const [r1, r2] = [chance(l.id * 5.1), chance(l.id * 2.3)]
        const [sx, sz, st] = [x + 3 + r1 * (WIDE - LONG - 6), 8 + seat * 6, (r2 - 0.5) * 0.2]
        l.lift.to(calm ? 0 : over === i && l.t > flight * 2.5 ? 1 : 0, dt)
        const detour = l.wrong ? 1.25 : 0
        const [mx, my] = corner(mine)
        const inside = l.t - detour - flight
        if (inside > 0) {
          const go = smooth(0, 0.34, inside)
          const land = Math.sin(clamp((inside - 0.3) / 0.3) * Math.PI) * 0.7
          envelope(l.id, sx - l.lift.now * 1.5, y + (1 - go) * 5 + land + l.lift.now * (3 + n), mix(-12, sz, go) - l.lift.now * 5, st * go)
          return
        }
        // Still on its way, in front of everything.
        flying.push(() => {
          const first = smooth(0, flight, l.t)
          const [tx, ty] = l.wrong ? [mx + 6, my + 4] : [sx, y + 5]
          let [fx, fy] = [mix(l.from[0], tx, first), mix(l.from[1], ty, 1 - (1 - first) ** 2)]
          let turn = (1 - first) * (l.from[0] < 0 ? -0.7 : 0.7)
          let size = mix(1.5, 1.06, first)
          if (l.wrong && l.t > flight) {
            // It looks at the name, and goes next door.
            const t = l.t - flight
            const on = smooth(0.7, 1.25, t)
            const look = Math.sin(clamp(t / 0.7) * Math.PI)
            fx = mix(fx, sx, on)
            fy = mix(fy + look * 2.5, y + 5, on) + Math.sin(on * Math.PI) * 9
            turn = look * -0.1 + Math.sin(on * Math.PI) * Math.sign(sx - fx || 1) * 0.16
            size += Math.sin(on * Math.PI) * 0.1
          }
          envelope(l.id, fx, fy, -12, turn, size)
        })
      })
      c.restore()
      path(wall(x, y, x + WIDE, y + HIGH))
      c.lineWidth = hair * 1.4
      c.strokeStyle = color
      c.stroke()

      // The name under it.
      const [lx, ly] = at(x + WIDE / 2, y - BOARD / 2)
      c.beginPath()
      c.roundRect(lx - 15, ly - 3.7, 30, 7.4, 1.2)
      c.fillStyle = you ? mark : ground
      c.fill()
      c.lineWidth = hair * 0.9
      c.strokeStyle = you ? mark : color
      c.stroke()
      if (you && !small) {
        c.fillStyle = ground
        c.font = `600 6px ${font}`
        c.textAlign = "center"
        c.fillText(name.length > 7 ? name.slice(0, 6) + "…" : name, lx, ly + 2)
      } else if (!small) stroke([[lx - 9 - chance(i) * 3, ly], [lx + 5 + chance(i + 9) * 6, ly]], hair * 1.5, 0.85)
    }
    for (const draw of flying) draw()
  }, name)

  return (
    <div ref={box} className="size-full touch-pan-y">
      <canvas ref={canvas} aria-hidden="true" className={cn("size-full", paper)} />
    </div>
  )
}

export interface PigeonholesProps extends EmptyStateProps {
  /** On the label of the empty hole. Up to seven letters. */
  name?: string
}

/** No messages: the post is sorted into everybody's pigeonholes but yours. A press sends a letter that nearly is for you. */
export function Pigeonholes({ name = "You", ...props }: PigeonholesProps) {
  return <EmptyState alt={`A rack of pigeonholes with letters in all of them but one, marked ${name}`} picture={<Picture name={name} />} {...props} />
}
