/*
 * A small picture for each package, printed in dots like the face in the logo. A picture is a drawing in
 * numbers: for any spot it says how dark the dot there is. So there is nothing to load, and it can move.
 */

/** Dots across and down. */
export const [ACROSS, DOWN] = [17, 11]

/** `x` runs from -8 to 8, `y` from -5 to 5, `t` from 0 to 1 and round again. It rests at 0. */
type Draw = (x: number, y: number, t: number) => number

const clamp = (n: number) => Math.max(0, Math.min(1, n))
/** Turns the distance to an edge into a dot: full inside, gone outside, half on the line. */
const ink = (far: number) => clamp(0.5 - far)
const box = (x: number, y: number, wide: number, tall: number, round: number) => {
  const [a, b] = [Math.abs(x) - wide + round, Math.abs(y) - tall + round]
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - round
}
const line = (far: number, thick = 0.5) => Math.abs(far) - thick
const disc = (x: number, y: number, r: number) => Math.hypot(x, y) - r
const turn = (x: number, y: number, by: number): [number, number] => [x * Math.cos(by) + y * Math.sin(by), y * Math.cos(by) - x * Math.sin(by)]
/** There and back once, starting and ending slowly. */
const sway = (t: number) => (1 - Math.cos(t * Math.PI * 2)) / 2

const drawings: Record<string, Draw> = {
  // A phone, with a sheet you pull up from the bottom.
  mobile: (x, y, t) => {
    const top = 1 - sway(t) * 4
    const sheet = Math.max(box(x, y, 2.5, 3.5, 0.8), top - y - 0.5)
    return Math.max(ink(line(box(x, y, 4, 5, 1.7), 0.5)), ink(sheet))
  },
  // A key that goes down when you press it.
  buttons: (x, y, t) => {
    const down = sway(Math.min(1, t * 1.6)) * 2
    const top = box(x, y + 1.2 - down, 7.5, 3, 3)
    return top < 0.9 ? ink(top) : ink(line(box(x, y - 1.2, 7.5, 3, 3), 0.45))
  },
  // A slider, filled up to its handle.
  inputs: (x, y, t) => {
    const at = 2.5 - sway(t) * 6.5
    return Math.max(ink(disc(x - at, y, 3)), ink(box(x, y, 8, x < at ? 1.05 : 0.15, 0.1)))
  },
  // The front card swings out and settles again.
  cards: (x, y, t) => {
    const s = sway(t)
    const front = box(...turn(x + 2.8 + s * 0.6, y - 0.4, -0.14 - s * 0.3), 3.4, 4.3, 0.8)
    const back = box(...turn(x - 3.4 - s, y + 0.2, 0.2 + s * 0.34), 3.4, 4.3, 0.8)
    return front < 1 ? ink(front) : ink(back) * 0.5
  },
  // The bars dip one after the other.
  charts: (x, y, t) => {
    const bar = Math.floor((x + 7) / 3)
    const tall = [4, 7, 5.5, 9, 11][bar]
    if (!tall || (x + 7) % 3 === 2) return 0
    return clamp(y - 5 + tall * (1 - 0.6 * sway(clamp(t * 1.6 - bar * 0.15))))
  },
  // A ring that fades behind itself.
  loaders: (x, y, t) => {
    const behind = (((t - Math.atan2(y, x) / (Math.PI * 2)) % 1) + 1) % 1
    return ink(line(disc(x, y, 3.8), 1.35)) * (1 - behind * 0.8)
  },
  // A list hangs from its bar, and the chosen line moves down it.
  menus: (x, y, t) => {
    if (y < -3.5) return ink(box(x, y + 4.5, 7.5, 0.6, 0.5))
    const at = -1 + Math.min(2, Math.floor(sway(t) * 2.99)) * 2.5
    const row = [-1, 1.5, 4].find((r) => Math.abs(y - r) < 1.1)
    if (row === undefined) return 0
    return row === at ? ink(box(x + 1.5, y - row, 6, 1.1, 0.8)) : ink(box(x + 2.5, y - row, 5, 0.2, 0.1))
  },
  // Somebody ducks out of the picture and pops up again.
  avatars: (x, y, t) => {
    const down = sway(Math.min(1, t * 1.5)) * 7
    const head = disc(x, y + 1.8 - down, 3.1)
    const eyes = Math.min(...[-1, 1].map((at) => box(x - at, y + 2 - down, 0.4, t > 0.76 && t < 0.86 ? 0.05 : 0.5, 0.1)))
    const body = disc(x, (y - 7.4 - down * 0.5) * 1.1, 5.6)
    return Math.max(clamp(ink(head) - ink(eyes)), ink(body))
  },
  // Three typing dots fall out of their bubble.
  empty: (x, y, t) => {
    const dots = [-1, 0, 1].map((i) => {
      const n = Math.min(1, Math.max(0, (t - 0.35 - i * 0.1) / 0.32))
      return ink(disc(x - i * 3.7, y + 2 - n * n * 14, 1.15))
    })
    return Math.max(ink(line(box(x, y + 2, 7.2, 4, 3), 0.45)), ...dots)
  },
  // The sun goes over the hills and comes up again on the other side.
  illustrations: (x, y, t) => {
    const at = (((t + 0.68) % 1) - 0.5) * 2
    const sun = disc(x - at * 9, y + 2.2 - at * at * 6, 2.1)
    const hill = Math.min(4.2 - y - 3.4 * Math.exp(-(((x + 3.5) / 3.6) ** 2)) + 0.6, 3.8 - y - 2.2 * Math.exp(-(((x - 5) / 3) ** 2)) + 0.8)
    return hill < 0.5 ? ink(hill) : ink(sun)
  },
  // Two bubbles. The upper one gets longer and shorter, like somebody who can't decide what to say.
  chat: (x, y, t) => {
    const wide = 5.4 - sway(t) * 3.2
    const theirs = Math.min(box(x + 8 - wide, y + 2.6, wide, 2.1, 1.8), box(x + 7, y + 1.2, 0.7, 0.8, 0.1))
    const mine = Math.min(box(x - 3.4, y - 2.8, 4.4, 1.9, 1.7), box(x - 7, y - 4, 0.7, 0.7, 0.1))
    return Math.max(ink(theirs), ink(line(mine, 0.45)))
  },
  // Whoever is doing the work looks left, looks right, and blinks.
  agentic: (x, y, t) => {
    const look = Math.sin(t * Math.PI * 2) * 1.6
    const head = Math.min(box(x, y - 1, 6, 4, 2), box(x, y + 4, 0.5, 1.4, 0.1))
    const eyes = [-3, 3].map((at) => box(x - at - look, y, 1.3, t > 0.46 && t < 0.54 ? 0.4 : 1.3, 0.6))
    const mouth = box(x, y - 3, 1.4, 0.45, 0.4)
    return clamp(ink(head) - ink(Math.min(...eyes, mouth)))
  },
}

/** A package without a drawing gets the start of its name. */
function letters(word: string): Draw {
  const fine = 8
  const canvas = document.createElement("canvas")
  canvas.width = ACROSS * fine
  canvas.height = DOWN * fine
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.font = `700 ${DOWN * fine * 1.12}px "Funnel Display Variable", sans-serif`
  c.textAlign = "center"
  const size = c.measureText(word)
  c.setTransform(Math.min(1, canvas.width / size.width), 0, 0, 1, canvas.width / 2, 0)
  c.fillText(word, 0, (canvas.height + size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2)
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height)
  const dark = Array.from({ length: ACROSS * DOWN }, (_, i) => {
    let sum = 0
    for (let n = 0; n < fine * fine; n++) sum += data[(((Math.floor(i / ACROSS) * fine + Math.floor(n / fine)) * ACROSS + (i % ACROSS)) * fine + (n % fine)) * 4 + 3]
    return clamp((sum / 255 / fine / fine) * 1.5 - 0.2)
  })
  // A wave runs through it.
  return (x, y, t) => dark[(y + 5) * ACROSS + x + 8] * (1 - 0.75 * sway(clamp(t * 2 - (x + 8) / 16)))
}

const known = new Map<string, Draw>()
export function drawingFor(id: string, name: string) {
  if (!known.has(id)) known.set(id, drawings[id] ?? letters(name.slice(0, 2)))
  return known.get(id)!
}

/** Each picture is a flat colour and an ink. More packages than colours start again from the first. */
const paints: [string, string][] = [["#ffc22e", "#1d1503"], ["#ff5a26", "#1d0a00"], ["#cfe8f8", "#0b2540"], ["#f7b8d0", "#47091f"], ["#0d5c46", "#ffffff"], ["#c8f03c", "#10150a"], ["#ffe9d6", "#4a1a00"], ["#1b3df5", "#ffffff"], ["#47091f", "#f7b8d0"], ["#d9ccff", "#21124f"]]
export const paintFor = (at: number) => paints[at % paints.length]

/**
 * Fills the canvas with a board of dots, as wide as there is room, with the picture at its right end.
 * `shown` goes from 0, an empty board, to 1: the dots swell from the left.
 */
export function print(canvas: HTMLCanvasElement, draw: Draw, colour: string, t: number, shown: number) {
  const c = canvas.getContext("2d")!
  const sharp = Math.min(3, devicePixelRatio || 1)
  const [wide, tall] = [Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp)]
  if (!wide || !tall) return
  if (canvas.width !== wide || canvas.height !== tall) {
    canvas.width = wide
    canvas.height = tall
  }
  const across = Math.max(ACROSS, Math.round((wide / tall) * DOWN))
  const step = Math.min(wide / across, tall / DOWN)
  // The small dots on the left line up with the name under them. On the right there is room for a big one.
  const [left, right] = [0.12 * step, wide - 0.47 * step]
  c.clearRect(0, 0, wide, tall)
  c.fillStyle = colour
  c.beginPath()
  for (let row = 0; row < DOWN; row++)
    for (let col = 0; col < across; col++) {
      const x = col - across + ACROSS
      const near = clamp(shown * 2 - (col / across + row / DOWN) / 2)
      const r = (0.12 + (x < 0 ? 0 : 0.35 * draw(x - 8, row - 5, t) * near * near * (3 - 2 * near))) * step
      const [cx, cy] = [left + (col / (across - 1)) * (right - left), ((row + 0.5) / DOWN) * tall]
      c.moveTo(cx + r, cy)
      c.arc(cx, cy, r, 0, 7)
    }
  c.fill()
}
