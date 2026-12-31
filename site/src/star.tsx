import * as React from "react"
import { Star } from "lucide-react"

import { cn } from "@/lib/utils"
import { count } from "./site"

export const REPO = "https://github.com/prathameshxd/Mottl"
/** Opens it in a new tab. */
export function openRepo() {
  const tab = window.open(REPO, "_blank")
  if (tab) tab.opener = null
  // Popups can be off. A page shown inside another one, such as a preview, stays where it is.
  else if (self === top) location.assign(REPO)
}
const INK = "#1d1503"
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))

interface Point { x: number; y: number; z: number; nx: number; ny: number; nz: number }

/** How far a spot is from the edge of a five pointed star with round tips. Inside is below zero. */
export function edge(px: number, py: number, deep = 0.5, round = 0.12) {
  const r = 0.88
  const [ax, ay] = [0.809017, -0.587785]
  let x = Math.abs(px)
  let y = py
  for (const kx of [ax, -ax]) {
    const d = 2 * Math.max(kx * x + ay * y, 0)
    x -= d * kx
    y -= d * ay
  }
  x = Math.abs(x)
  y -= r
  const [bx, by] = [deep * -ay, deep * ax - 1]
  const h = clamp((x * bx + y * by) / (bx * bx + by * by), 0, r)
  return Math.hypot(x - bx * h, y - by * h) * Math.sign(y * bx - x * by) - round
}
/** How thick the star is there: a pillow with a soft ridge down each arm. */
const thick = (x: number, y: number) => {
  const t = clamp(-edge(x, y) / 0.46)
  return 0.4 * Math.sqrt(1 - (1 - t) ** 2)
}

/** The whole surface of the star as dots on a grid, each knowing which way it faces. Up is minus y. */
function starPoints(gap: number) {
  const list: Point[] = []
  let row = 0
  for (let y = -1.1; y < 1.1; y += gap * 0.866, row++)
    for (let x = -1.1 + (row % 2 ? gap / 2 : 0); x < 1.1; x += gap) {
      if (edge(x, -y) > -0.012) continue
      const e = 0.012
      const z = thick(x, -y)
      const dx = (thick(x + e, -y) - thick(x - e, -y)) / (2 * e)
      const dy = (thick(x, -y - e) - thick(x, -y + e)) / (2 * e)
      const long = Math.hypot(dx, dy, 1)
      for (const side of [1, -1]) list.push({ x, y, z: z * side, nx: -dx / long, ny: -dy / long, nz: side / long })
    }
  return list
}

type Mood = "whole" | "gone"

/**
 * Asks for a star on GitHub with a star. It is made of dots, it watches you, you can spin it and pop it,
 * and it takes off when you go to give one.
 */
export function GiveStar({ headClass }: { headClass: string }) {
  const stage = React.useRef<HTMLElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const spot = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLAnchorElement>(null)
  const launch = React.useRef<(() => void) | null>(null)
  const [back, setBack] = React.useState(false)

  React.useEffect(() => {
    const el = canvas.current!
    const box = stage.current!
    const pen = el.getContext("2d")!
    const still = calm()
    let [w, h, size, homeX, homeY] = [0, 0, 100, 0, 0]
    let [frame, last, clock, shown] = [0, 0, 0, 0]
    let points: Point[] = []
    // Where every dot is now, and how fast it moves, measured from the middle of the star.
    let [at, speed, own] = [new Float32Array(), new Float32Array(), new Float32Array()]
    let mood: Mood = "whole"
    let [loose, left, leaving] = [0, 0, 0]
    let [turn, tilt, spin, tip] = [-0.35, 0.1, 0, 0]
    let [y, vy, squash, vs] = [0, 0, 0, 0]
    let eager = 0
    const pointer = { x: 0, y: 0, on: false }
    let grab: { id: number; x: number; y: number; moved: number } | null = null
    let met = false

    /** Spread over the whole section, like dust after a rocket. */
    const dust = (i: number) => [(own[i * 3] - 0.5) * w * 1.1 + w / 2 - homeX, (own[i * 3 + 1] - 0.5) * h * 1.1 + h / 2 - homeY, (own[i * 3 + 2] - 0.5) * 300]

    const measure = () => {
      const all = box.getBoundingClientRect()
      const mine = spot.current!.getBoundingClientRect()
      if (!all.width) return
      const old = w
      w = all.width
      h = all.height
      size = Math.min(mine.width, mine.height) * 0.45
      homeX = mine.left - all.left + mine.width / 2
      homeY = mine.top - all.top + mine.height / 2
      if (!old || (old < 640) !== (w < 640)) {
        points = starPoints(w < 640 ? 0.068 : 0.052)
        at = new Float32Array(points.length * 3)
        speed = new Float32Array(points.length * 3)
        own = Float32Array.from(points.flatMap(() => [Math.random(), Math.random(), Math.random()]))
        points.forEach((p, i) => at.set(still || met ? [p.x * size, p.y * size, p.z * size] : dust(i), i * 3))
      }
      const scale = Math.min(2, devicePixelRatio || 1)
      el.width = Math.round(w * scale)
      el.height = Math.round(h * scale)
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      step(0)
    }

    /** Knocks the dots away from a spot. */
    const burst = (px: number, py: number, power: number) => {
      loose = 1
      for (let i = 0; i < points.length; i++) {
        const [dx, dy, dz] = [at[i * 3] - px, at[i * 3 + 1] - py, at[i * 3 + 2] + size * 0.15]
        const far = Math.hypot(dx, dy, dz) || 1
        const push = (power * (0.45 + own[i * 3] * 0.9)) / (0.55 + far / size)
        speed[i * 3] += (dx / far) * push + (own[i * 3 + 1] - 0.5) * power * 0.35
        speed[i * 3 + 1] += (dy / far) * push + (own[i * 3 + 2] - 0.5) * power * 0.35 - power * 0.12
        speed[i * 3 + 2] += (dz / far) * push * 0.8
      }
    }

    const arrive = () => {
      if (mood !== "gone") return
      mood = "whole"
      y = -h * 0.2
      vy = 200
      loose = 0.55
      spin = 5
      setBack(true)
    }

    const step = (dt: number) => {
      clock += dt
      const whole = mood === "whole"
      if (dt) {
        // Which way it faces: at you, unless you are spinning it.
        if (!grab) {
          const wantTurn = pointer.on ? clamp((pointer.x - homeX) / 500, -1, 1) * 0.65 : Math.sin(clock * 0.6) * 0.4
          const wantTilt = pointer.on ? clamp((pointer.y - homeY) / 500, -1, 1) * -0.45 : Math.sin(clock * 0.43) * 0.14
          // The short way round, so a hard spin runs out instead of unwinding.
          const gapTurn = Math.atan2(Math.sin(wantTurn - turn), Math.cos(wantTurn - turn))
          const gapTilt = Math.atan2(Math.sin(wantTilt - tilt), Math.cos(wantTilt - tilt))
          const calmer = 1 / (1 + Math.abs(spin) * 1.5)
          spin += (gapTurn * 14 * calmer - spin * 1.7) * dt
          tip += (gapTilt * 26 - tip * 6) * dt
          turn += spin * dt
          tilt += tip * dt
        }
        loose = Math.max(0, loose - dt / 1.5)
        // A little lean towards the button when you are about to press it.
        const want = leaving ? 0.34 : eager * 0.16
        vs += ((want - squash) * 260 - vs * 13) * dt
        squash += vs * dt
        if (leaving && clock > leaving) {
          vy -= h * 9 * dt
          if (y < -h * 1.1) {
            mood = "gone"
            left = clock
            leaving = 0
            y = 0
            vy = 0
          }
        } else if (!leaving) vy += (-y * 70 - vy * 9) * dt
        y += vy * dt
        if (mood === "gone" && clock - left > 6 && document.hasFocus()) arrive()
      }

      const [ct, st, ci, si] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)]
      const rush = clamp(-vy / (h * 4 || 1), 0, 0.7)
      const [sx, sy] = [1 + squash * 0.7 - rush * 0.4, 1 - squash + rush * 0.9]
      const bob = still ? 0 : Math.sin(clock * 1.5) * size * 0.035
      const shiver = leaving ? Math.sin(clock * 90) * size * 0.02 : 0
      const place = (px: number, py: number, pz: number) => {
        const x1 = px * ct + pz * st
        const z1 = pz * ct - px * st
        return [x1, py * ci - z1 * si, z1 * ci + py * si] as const
      }
      const deep = 1100
      const gap = (w < 640 ? 0.068 : 0.052) * size
      pen.clearRect(0, 0, w, h)
      const dark = new Path2D()
      const light = new Path2D()
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const [nx, ny, nz] = place(p.nx, p.ny, p.nz)
        const j = i * 3
        if (whole) {
          const [rx, ry, rz] = place(p.x, p.y, p.z)
          const goal = [rx * size * sx + shiver, (ry * sy + squash) * size + y + bob, rz * size]
          if (!dt && still) at.set(goal, j)
          // Whole, the dots keep up with the star. Blown apart, they drift, then remember where they belong.
          const pull = loose > 0.62 ? 2 : 30 + (1 - loose) ** 3 * 380 * (0.5 + own[j])
          const drag = loose > 0.62 ? 1.6 : 2 * Math.sqrt(pull) * 0.72
          for (let k = 0; k < 3; k++) {
            speed[j + k] += ((goal[k] - at[j + k]) * pull - speed[j + k] * drag) * dt
            at[j + k] += speed[j + k] * dt
          }
        } else {
          const goal = dust(i)
          for (let k = 0; k < 3; k++) {
            speed[j + k] += ((goal[k] + Math.sin(clock * 0.7 + own[j + k] * 40) * 26 - at[j + k]) * 5 - speed[j + k] * 3.4) * dt
            at[j + k] += speed[j + k] * dt
          }
        }
        const z = Math.min(at[j + 2], deep * 0.8)
        const near = deep / (deep - z)
        const px = homeX + at[j] * near
        const py = homeY + at[j + 1] * near
        // The far side stays hidden, except when it is only dust.
        const seen = whole ? clamp(nz * 6 + loose * 3) : 0.4
        if (seen <= 0 || px < -40 || px > w + 40 || py < -40 || py > h + 40) continue
        const lit = clamp(nx * -0.46 + ny * -0.6 + nz * 0.65)
        const bright = lit > 0.8
        const r = gap * near * seen * (bright ? 0.16 + (lit - 0.8) * 1.1 : 0.16 + (0.8 - lit) * 0.52)
        const path = bright ? light : dark
        path.moveTo(px + r, py)
        path.arc(px, py, r, 0, 7)
      }
      pen.fillStyle = INK
      pen.fill(dark)
      pen.fillStyle = "#fff"
      pen.fill(light)

      // The eyes. When the star pops they stay behind and look for the rest of it.
      if (!whole) return
      const alone = clamp(loose * 2.2 - 0.35)
      const [, , facing] = place(0, 0, 1)
      if (facing < 0.12 && !alone) return
      const far = Math.hypot(pointer.x - homeX, pointer.y - homeY) || 1
      const search = [Math.sin(clock * 9), Math.sin(clock * 5.3) * 0.7]
      const goal = eager ? button.current!.getBoundingClientRect() : null
      let look = pointer.on ? [((pointer.x - homeX) / far) * Math.min(1, far / 160), ((pointer.y - homeY) / far) * Math.min(1, far / 160)] : [Math.sin(clock * 0.7) * 0.7, 0.1]
      if (goal) {
        const all = box.getBoundingClientRect()
        const [bx, by] = [goal.left + goal.width / 2 - all.left - homeX, goal.top - all.top - homeY]
        const long = Math.hypot(bx, by) || 1
        look = [bx / long, by / long]
      }
      if (alone > 0.2) look = search
      if (leaving) look = [0, -1]
      const blink = !still && !alone && clock % 4.2 > 4.08 ? 0.1 : 1
      const wide = 1 + alone * 0.25 + (leaving ? 0.25 : eager * 0.12)
      for (const side of [-1, 1]) {
        const [ex, ey, ez] = alone > 0.2 ? [side * 0.17, 0.02, 0.4] : place(side * 0.17, 0.02, 0.42)
        const near = deep / (deep - ez * size)
        const [x, top] = [homeX + (ex * size * sx + shiver) * near, homeY + ((ey * sy + squash) * size + y + bob) * near]
        const [rx, ry] = [size * 0.115 * wide * near * (alone > 0.2 ? 1 : Math.max(0.2, facing)), size * 0.165 * wide * blink * near * sy]
        pen.beginPath()
        pen.ellipse(x, top, rx + size * 0.022, ry + size * 0.022, 0, 0, 7)
        pen.fillStyle = INK
        pen.fill()
        pen.beginPath()
        pen.ellipse(x, top, rx, ry, 0, 0, 7)
        pen.fillStyle = "#fff"
        pen.fill()
        if (blink < 1) continue
        pen.beginPath()
        pen.ellipse(x + look[0] * rx * 0.42, top + look[1] * ry * 0.48, rx * 0.52, ry * 0.46, 0, 0, 7)
        pen.fillStyle = INK
        pen.fill()
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016)
      last = now
      step(dt)
      frame = shown ? requestAnimationFrame(loop) : 0
    }

    const where = (e: PointerEvent) => {
      const all = box.getBoundingClientRect()
      return { x: e.clientX - all.left, y: e.clientY - all.top }
    }
    const over = (p: { x: number; y: number }) => mood === "whole" && Math.hypot(p.x - homeX, p.y - homeY) < size
    const onButton = (e: PointerEvent) => Boolean((e.target as Element).closest?.("a"))
    const down = (e: PointerEvent) => {
      const p = where(e)
      if (e.button || onButton(e) || !over(p) || leaving) return
      grab = { id: e.pointerId, ...p, moved: 0 }
      spin = 0
      tip = 0
    }
    const move = (e: PointerEvent) => {
      const p = where(e)
      if (grab?.id === e.pointerId) {
        const [dx, dy] = [p.x - grab.x, p.y - grab.y]
        grab = { id: grab.id, ...p, moved: grab.moved + Math.hypot(dx, dy) }
        turn += dx / size
        tilt = clamp(tilt - dy / size, -0.9, 0.9)
        spin = clamp(spin * 0.7 + (dx / size) * 60 * 0.3, -16, 16)
      }
      pointer.x = p.x
      pointer.y = p.y
      pointer.on = e.pointerType === "mouse" || Boolean(grab)
      box.style.cursor = grab ? "grabbing" : over(p) && !onButton(e) ? "grab" : ""
    }
    const up = (e: PointerEvent) => {
      if (grab?.id !== e.pointerId) return
      const poke = e.type === "pointerup" && grab.moved < 7
      grab = null
      box.style.cursor = ""
      if (e.pointerType !== "mouse") pointer.on = false
      const p = where(e)
      if (poke) burst(p.x - homeX, p.y - homeY, size * 5)
    }
    const near = () => { eager = 1 }
    const away = () => { eager = 0 }
    const returned = () => { if (!document.hidden) { last = 0; arrive() } }

    launch.current = () => {
      if (mood !== "whole" || leaving) return
      eager = 0
      leaving = clock + 0.3
    }

    const sized = new ResizeObserver(measure)
    sized.observe(box)
    measure()
    if (still) return () => sized.disconnect()
    const watch = new IntersectionObserver(([e]) => {
      shown = Number(e.isIntersecting)
      if (!shown || frame) return
      last = 0
      if (!met) {
        met = true
        loose = 0.75
        spin = 4
      }
      frame = requestAnimationFrame(loop)
    }, { threshold: 0.25 })
    watch.observe(box)
    const link = button.current!
    box.addEventListener("pointerdown", down)
    addEventListener("pointermove", move, { passive: true })
    addEventListener("pointerup", up)
    addEventListener("pointercancel", up)
    for (const on of ["pointerenter", "focus"]) link.addEventListener(on, near)
    for (const off of ["pointerleave", "blur"]) link.addEventListener(off, away)
    document.addEventListener("visibilitychange", returned)
    return () => {
      shown = 0
      cancelAnimationFrame(frame)
      sized.disconnect()
      watch.disconnect()
      box.removeEventListener("pointerdown", down)
      removeEventListener("pointermove", move)
      removeEventListener("pointerup", up)
      removeEventListener("pointercancel", up)
      for (const on of ["pointerenter", "focus"]) link.removeEventListener(on, near)
      for (const off of ["pointerleave", "blur"]) link.removeEventListener(off, away)
      document.removeEventListener("visibilitychange", returned)
      launch.current = null
    }
  }, [])

  function give(e: React.MouseEvent) {
    count("GitHub star", "Landing page")
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm()) return
    // It takes off first, so you get to see it, and then GitHub opens.
    e.preventDefault()
    launch.current?.()
    setTimeout(openRepo, 850)
  }

  return (
    <section ref={stage} aria-labelledby="star" style={{ color: INK }} className="relative mx-auto grid max-w-[96rem] touch-pan-y select-none overflow-hidden bg-[#ffc22e] sm:w-[calc(100%-2rem)] sm:rounded-[2.5rem] lg:min-h-[46rem] lg:grid-cols-12 lg:rounded-[4rem]">
      <div ref={spot} className="h-[25rem] sm:h-[32rem] lg:order-last lg:col-span-7 lg:h-auto" />
      <div className="relative z-10 flex flex-col items-start justify-center px-6 pb-16 sm:px-12 lg:col-span-5 lg:py-20 lg:pl-20 lg:pr-0">
        <h2 id="star" className={cn(headClass, "max-w-[9ch] sm:text-6xl lg:text-[5rem] lg:leading-[0.98]")}>{back ? "It made it home" : "Got a star to spare?"}</h2>
        <p aria-live="polite" className="mt-5 max-w-[34ch] text-pretty text-lg leading-snug sm:text-xl sm:leading-snug">{back ? "If you gave us one, thank you. If not, the door is still open." : "Mottl is free. A star on GitHub helps other people find it."}</p>
        <a
          ref={button}
          href={REPO}
          target="_blank"
          rel="noopener"
          onClick={give}
          className="group mt-8 inline-flex min-h-14 items-center gap-3 whitespace-nowrap rounded-full bg-[#1d1503] px-7 text-[17px] font-semibold text-white outline-none transition-[scale] duration-500 ease-bounce hover:scale-[1.04] active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-[#1d1503] focus-visible:ring-offset-4 focus-visible:ring-offset-[#ffc22e] motion-reduce:transition-none"
        >
          <Star aria-hidden="true" className="size-5 fill-[#ffc22e] text-[#ffc22e] transition-[rotate] duration-700 ease-spring group-hover:rotate-[144deg] motion-reduce:transition-none" />
          Star Mottl on GitHub
        </a>
      </div>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
    </section>
  )
}
