"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { chooser, clamp, hash, mix, smooth, spring, useAvatar, type AvatarProps, type Scene } from "@/registry/avatars/hooks/use-avatar"

/** The ground, the ink, and whether the ink is the light one. Then lines get thick in the light instead of in the shade. */
const inks: [ground: string, ink: string, light: boolean][] = [
  ["#ff5a2e", "#2a0716", false],
  ["#1b3df5", "#ffe9d6", true],
  ["#ffc22e", "#241203", false],
  ["#0b4a39", "#ffc9dd", true],
  ["#ff9ccb", "#b30f2e", false],
  ["#cdf23c", "#0f3d2e", false],
  ["#2b0f3a", "#ff8a4c", true],
  ["#bfe2ff", "#1430c9", false],
  ["#f4ecdf", "#e0321c", false],
  ["#5b1022", "#ffd34d", true],
]

const GRID = 112
/** The model reaches from -1.3 to 1.3 on both axes. */
const REACH = 1.3
const bell = (n: number) => Math.exp(-n * n)

interface Model {
  /** Five numbers for each spot: how high it is, its slope both ways, how dark it is by itself, and whether it is the head. */
  map: Float32Array
  gap: number
  eye: number
}

/** Shapes one head out of soft hills, once. After that it only gets looked up. */
function sculpt(name: string): Model {
  const { next, from } = chooser(name, "relief")
  const seed = hash(name) % 100
  const wide = 0.56 + next() * 0.09
  const jaw = 0.16 + next() * 0.3
  const long = 0.8 + next() * 0.08
  const noseWide = 0.075 + next() * 0.055
  const noseHigh = 0.17 + next() * 0.1
  const lips = 0.04 + next() * 0.05
  const lipWide = 0.2 + next() * 0.07
  const mood = 0.02 + next() * 0.1
  const brow = 0.25 + next() * 0.5
  const gap = 0.24 + next() * 0.03
  const eye = 0.108 + next() * 0.022
  const style = from(["crop", "afro", "long", "bald", "bun", "waves", "wrap", "cap", "locks", "crop", "long"] as const)
  const beard = style !== "wrap" && next() < 0.34 ? 0.66 + next() * 0.2 : 0
  const glasses = next() < 0.3
  const line = -0.4 - next() * 0.12
  const side = next() < 0.5 ? -1 : 1

  const map = new Float32Array(GRID * GRID * 5)
  const at = (i: number) => (i / (GRID - 1)) * 2 * REACH - REACH
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const [x, y] = [at(i), at(j)]
    const far = Math.abs(x)
    let z = -0.12
    let dark = 0.02
    let head = 0
    // Shoulders and neck.
    const slope = 1 - (x / 1.12) ** 2 - ((y - 1.62) / 0.62) ** 2
    if (slope > 0) {
      z = Math.max(z, 0.42 * Math.sqrt(slope) - 0.12)
      dark = 0.34 + 0.2 * (Math.floor((y + far * 0.35) * 9) % 2 ? 1 : 0)
      head = 1
    }
    const neck = 1 - (x / 0.29) ** 2
    if (neck > 0 && y > 0.4 && y < 1.14 + 0.1 * Math.sqrt(neck)) {
      z = Math.max(z, 0.26 * Math.sqrt(neck) - 0.1)
      // In the shade of the chin.
      dark = 0.2 + 0.62 * smooth(1.02, 0.86, y - far * 0.3)
      head = 1
    }
    // The head, narrower towards the chin.
    const w = wide * (1 - jaw * smooth(0.05, 0.95, y / long) ** 1.4)
    const round = 1 - Math.abs(x / w) ** 2.25 - Math.abs(y / long) ** 2.35
    const ear = 1 - ((far - wide * 0.99) / 0.1) ** 2 - ((y - 0.02) / 0.17) ** 2
    if (ear > 0 && !["long", "wrap", "locks"].includes(style)) {
      z = 0.12 * Math.sqrt(ear) - 0.02
      dark = 0.12
      head = 1
    }
    if (round > 0) {
      head = 1
      dark = 0
      z = 0.62 * round ** 0.5
      const e = Math.hypot((far - gap) / 1.5, y + 0.05)
      z += 0.055 * bell((y + 0.2 - far * 0.05) / 0.07) * bell((far - 0.2) / 0.2)
      z -= 0.1 * bell(Math.hypot((far - gap) / 0.17, (y + 0.05) / 0.11))
      z += 0.05 * bell(e / 0.07)
      const down = clamp((y + 0.16) / 0.42)
      const under = 1 - smooth(0.24, 0.31, y)
      z += (0.05 + noseHigh * down ** 1.3) * bell(x / mix(0.055, noseWide, down)) * under * smooth(-0.24, -0.08, y)
      z += 0.06 * bell((far - noseWide * 1.1) / 0.05) * bell((y - 0.21) / 0.055)
      z += 0.05 * bell(Math.hypot((far - 0.34) / 0.16, (y - 0.2) / 0.16))
      const smile = y + mood * (far / lipWide) ** 2 - mood * 0.3
      z += lips * 1.3 * bell((smile - 0.405) / 0.04) * bell(x / lipWide / 0.85)
      z += lips * 1.7 * bell((smile - 0.545) / 0.055) * bell(x / lipWide / 0.75)
      z += 0.07 * bell(Math.hypot(x / 0.17, (y - 0.72) / 0.09))
      dark += 1.1 * bell((smile - 0.468) / 0.03) * smooth(lipWide * 1.2, lipWide * 0.9, far)
      dark += 0.52 * smooth(1, 0.75, Math.hypot(x / lipWide, (smile - 0.47) / (0.07 + lips))) * smooth(lipWide * 1.1, lipWide * 0.8, far)
      dark += 0.62 * smooth(1, 0.5, Math.hypot((far - noseWide * 0.66) / 0.05, (y - 0.268) / 0.04))
      // Brows and the line of the upper lid. Pupils move, so they come later.
      const arch = -0.245 - 0.05 * bell((far - gap - 0.03) / 0.12)
      dark += (0.35 + brow * 0.6) * bell((y - arch) / 0.042) * smooth(gap + 0.17, gap + 0.11, far) * smooth(gap - 0.17, gap - 0.11, far)
      const lid = -0.05 - eye * 0.72 * Math.sqrt(Math.max(0, 1 - ((far - gap) / (eye * 1.45)) ** 2))
      dark += 0.95 * bell((y - lid) / 0.026) * smooth(eye * 1.6, eye * 1.2, Math.abs(far - gap))
      if (glasses) {
        const ring = Math.abs(Math.hypot((far - gap) / 1.08, (y + 0.03) / 0.98) - 0.19)
        const bridge = Math.abs(y + 0.06) < 0.026 && far < gap - 0.18
        const arm = Math.abs(y + 0.07) < 0.026 && far > gap + 0.2
        if (ring < 0.028 || bridge || arm) {
          z += 0.07
          dark = 1
        }
      }
      if (beard) {
        // Along the jaw and round the mouth, with a moustache.
        const cheek = smooth(-0.04, 0.05, y - 0.52 + far * 0.98 + 0.02 * Math.sin(far * 40))
        const lip = bell((smile - 0.355) / 0.042) * smooth(lipWide * 1.5, lipWide * 1.1, far) * smooth(0.012, 0.03, far)
        const edge = Math.max(lip, cheek * smooth(0.8, 1.05, Math.hypot(x / lipWide / 1.12, (smile - 0.47) / (0.1 + lips))))
        z += 0.06 * edge
        dark = mix(dark, beard + 0.14 * Math.sin(x * 46 + y * 20), edge)
      }
    }
    // Hair is a bigger shape around the head, cut open for the face.
    const wave = (n: number) => Math.sin(n + seed)
    const open = Math.hypot(x / (wide * 0.95), (y - 0.36) / (0.36 - line))
    const over = smooth(0.96, 1.06, open)
    const put = (body: number, high: number, tone: number, cover = over) => {
      if (body <= 0 || cover <= 0) return
      const top = 0.62 * Math.sqrt(body) + high
      if (!head || top > z - 0.2) {
        z = mix(head ? z : -0.12, top, head ? cover : 1)
        dark = mix(head ? dark : tone, tone, cover)
        head = 1
      }
    }
    const angle = Math.atan2(x, -y - 0.2)
    if (style === "crop") put(1 - (x / (wide + 0.05)) ** 2 - ((y + 0.06) / (long + 0.02)) ** 2 - (y > 0.02 ? 9 : 0), 0.03, 0.6 + 0.12 * wave(x * 38 + y * 9), over * smooth(0.06, -0.04, y))
    if (style === "afro") put(1 - (x / 0.94) ** 2 - ((y + 0.32) / 0.8) ** 2, 0.05 * wave(x * 21) * wave(y * 19), 0.66 + 0.1 * wave(x * 17 + 2) * wave(y * 23), smooth(1, 1.12, open))
    if (style === "long") put(y < 0.95 ? 1 - Math.abs(x / (wide + 0.17 + 0.05 * wave(y * 7))) ** (y < 0 ? 2.4 : 4) - Math.abs((y + 0.02) / (y < 0 ? long + 0.1 : 1.15)) ** (y < 0 ? 2.4 : 4) : 0, 0.035 * wave(x * 26 + y * 5), 0.62 + 0.16 * wave(x * 30 + y * 4 * side), smooth(1, 1.05, Math.hypot(x / (wide * 0.9), (y - 0.4) / (0.4 - line))))
    if (style === "bun") {
      put(1 - (x / 0.27) ** 2 - ((y + 0.98) / 0.24) ** 2, 0.02 * wave(x * 34 + y * 22), 0.7)
      put(1 - (x / (wide + 0.04)) ** 2 - ((y + 0.06) / (long + 0.04)) ** 2 - (y > 0.12 ? 9 : 0), 0.03 * wave(angle * 22), 0.62 + 0.12 * wave(angle * 22), over * smooth(0.14, 0, y))
    }
    if (style === "waves") put(1 - (x / (wide + 0.16)) ** 2 - ((y + 0.16) / 0.92) ** 2 - (y > 0.25 ? 9 : 0), 0.06 * wave(y * 13 + x * 5 * side), 0.56 + 0.22 * wave(y * 13 + x * 5 * side + 1.4), smooth(0.98, 1.06, Math.hypot((x + side * 0.1) / (wide * 0.95), (y - 0.36) / (0.42 - line))) * smooth(0.3, 0.16, y))
    if (style === "locks") put(y < 0.7 + 0.08 * wave(Math.floor(x * 9) * 3) ? 1 - Math.abs(x / (wide + 0.2)) ** (y < 0 ? 2.5 : 4) - Math.abs((y + 0.02) / (y < 0 ? long + 0.13 : 1.1)) ** (y < 0 ? 2.5 : 4) : 0, 0.06 * Math.abs(wave(x * 28)), 0.44 + 0.4 * (1 - Math.abs(wave(x * 28))), smooth(1, 1.05, Math.hypot(x / (wide * 0.88), (y - 0.4) / (0.36 - line))))
    if (style === "wrap") put(1 - Math.abs(x / (wide + 0.13)) ** 2.2 - Math.abs((y - 0.08) / 1.02) ** 2.6, 0.05 * wave(angle * 7 + Math.hypot(x, y) * 9), 0.34 + 0.2 * wave(angle * 7 + Math.hypot(x, y) * 9 + 1), smooth(1, 1.05, Math.hypot(x / (wide * 0.86), (y - 0.1) / 0.62)))
    if (style === "cap") {
      put(1 - (x / (wide + 0.06)) ** 2 - ((y + 0.16) / 0.8) ** 2 - (y > -0.34 ? 9 : 0), 0.05, far < 0.02 ? 1 : 0.46, 1)
      const peak = 1 - (x / (wide + 0.02)) ** 2 - ((y + 0.32) / 0.11) ** 2
      if (peak > 0) {
        z = 0.72 + 0.16 * Math.sqrt(peak)
        dark = 0.86
      }
    }
    const k = (j * GRID + i) * 5
    map[k] = z
    map[k + 3] = dark
    map[k + 4] = head
  }
  // The slopes, from the spots next door.
  const step = (2 * REACH) / (GRID - 1)
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const h = (a: number, b: number) => map[(clamp(b, 0, GRID - 1) * GRID + clamp(a, 0, GRID - 1)) * 5]
    const k = (j * GRID + i) * 5
    map[k + 1] = clamp((h(i + 1, j) - h(i - 1, j)) / (2 * step), -2.5, 2.5)
    map[k + 2] = clamp((h(i, j + 1) - h(i, j - 1)) / (2 * step), -2.5, 2.5)
  }
  return { map, gap, eye }
}

function scene(name: string): Scene {
  let model: Model | undefined
  const [, ink, light] = chooser(name, "ink").from(inks)
  const down = GRID * 5
  return ({ c, t, age, tap, look, near, px, dots }) => {
    // Shaped when it is first drawn, so a long list isn't all shaped at once.
    model ??= sculpt(name)
    const { map, gap, eye } = model
    // Pressed, the face sinks into the lines and comes back up.
    const rise = Math.min(age < 1.5 ? spring(age / 1.5) : 1, tap < 1.6 ? 1 - smooth(0, 0.22, tap) + spring((tap - 0.35) / 1.2) : 1)
    const turn = (Math.sin(t * 0.55) * 0.3 + look.x * 0.42) * rise
    const nod = (px < 0.7 ? 0.08 : 0.15) + look.y * 0.22 + Math.sin(t * 0.8) * 0.04
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
    // The light stands on the upper left and leans towards whatever it looks at.
    const [lx, ly, lz] = [-0.56 + look.x * 0.4, -0.2 + look.y * 0.3, 0.8]
    const [sx, sz] = [lx * cos - lz * sin, lx * sin + lz * cos]
    const gapY = Math.max(px > 1.6 ? 1.8 : 2.1, 3.2 / dots, 1.3 / px)
    const steps = Math.round(clamp((100 * px) / 1.9, 34, 84))
    const flow = ((t * (2.6 + near * 9)) % gapY) / gapY
    const shut = Math.max(0, 1 - Math.abs((t % 4.3) - 4.1) / 0.11)
    const [ex, ey] = [look.x * eye * 0.55 + turn * 0.03, -0.045 + look.y * eye * 0.4]
    // Small ones come closer.
    const small = px < 0.7
    const unit = small ? 52 : 46
    const upper: number[] = []
    const lower: number[] = []
    c.fillStyle = ink
    c.beginPath()
    for (let row = -5; row < 100 / gapY + 5; row++) {
      const Y = (row - flow) * gapY
      const y0 = (Y - 50) / unit + (small ? 0.02 : 0.03)
      const v = clamp(((y0 + REACH) / (2 * REACH)) * (GRID - 1), 0, GRID - 1.001)
      const j = Math.floor(v)
      upper.length = lower.length = 0
      for (let i = 0; i <= steps; i++) {
        const x0 = ((i / steps) * 2 - 1) * 1.3
        const u = clamp(((x0 + REACH) / (2 * REACH)) * (GRID - 1), 0, GRID - 1.001)
        const k = (j * GRID + Math.floor(u)) * 5
        // Between four spots of the model.
        const [d, b] = [u % 1, v - j]
        const [q0, q1, q2, q3] = [(1 - d) * (1 - b), d * (1 - b), (1 - d) * b, d * b]
        const at = (n: number) => map[k + n] * q0 + map[k + 5 + n] * q1 + map[k + down + n] * q2 + map[k + down + 5 + n] * q3
        const head = at(4)
        let [z, nx, ny, dark] = head ? [at(0), at(1), at(2), at(3)] : [-0.12, 0, 0, 0]
        const eyeAt = Math.abs(Math.abs(x0) - gap)
        if (eyeAt < eye * 1.5 && Math.abs(y0 + 0.05) < eye) {
          const side = x0 < 0 ? -1 : 1
          const inside = smooth(1.02, 0.8, Math.hypot(eyeAt / (eye * 1.42), (y0 + 0.05) / (eye * 0.78)))
          const pupil = smooth(1.15, 0.8, Math.hypot(x0 - side * gap - ex, y0 - ey) / (eye * 0.56))
          dark = mix(dark, mix(pupil * 1.1, 0.4, shut), inside)
          if (inside > 0.3) nx = ny = 0
        }
        z *= rise
        // A wave runs through the paper around them, and through them when somebody is near.
        const ripple = Math.sin(x0 * 5 + y0 * 3 - t * 2.2) * (0.02 * (1 - head) + 0.03 * near)
        const slope = Math.hypot(nx, ny, 1)
        const lit = (-nx * sx - ny * ly + sz) / slope
        const shade = head > 0.5 ? clamp(dark + (1 - dark) * clamp(0.92 - lit * 1.08, 0, 0.9)) : 0.13 + ripple * 2.4
        const tone = light ? (head > 0.5 ? 1 - shade * 0.97 : 0.07 - ripple * 1.6) : shade
        const thick = gapY * mix(0.3, 0.07 + 0.89 * tone, rise)
        const X = 50 + (x0 * mix(1, cos, head) + z * sin * head) * unit
        const mid = Y - (z * nod + ripple) * unit
        upper.push(X, mid - thick / 2)
        lower.push(X, mid + thick / 2)
      }
      c.moveTo(upper[0], upper[1])
      for (let i = 2; i < upper.length; i += 2) c.lineTo(upper[i], upper[i + 1])
      for (let i = lower.length - 2; i >= 0; i -= 2) c.lineTo(lower[i], lower[i + 1])
      c.closePath()
    }
    c.fill()
  }
}

export type EngravedAvatarProps = Omit<AvatarProps, "contained">

/** A portrait made of nothing but lines, like the ones on banknotes. The lines keep flowing, and the face in them turns to look at you. */
export function EngravedAvatar({ name, label = name, motion = "always", className, style, ...props }: EngravedAvatarProps) {
  const { box, canvas } = useAvatar({ id: name, make: () => scene(name), label, motion, contained: true })
  const ground = React.useMemo(() => chooser(name, "ink").from(inks)[0], [name])
  return (
    <span data-slot="engraved-avatar" {...box} style={{ backgroundColor: ground, ...style }} className={cn("relative inline-block size-12 shrink-0 rounded-full align-middle", className)} {...props}>
      <canvas {...canvas} />
    </span>
  )
}
