import * as React from "react"

import { cn } from "@/lib/utils"
import { to } from "./go"
import { packages, total } from "./packages"

/* A flight through the library. Scrolling is the engine: components come at you
   out of a tunnel of dots, and somebody is waiting in the light at the end. */

const LENS = 900
const STEP = 520
const FOG = 2700
const all = packages.flatMap((pack) => pack.items.map((item) => ({ pack, item })))
const tiles = ["juggle", "pull-wave", "day-clock", "pull-eyes", "event-card", "jelly-button", "bubbles", "paid-dots", "folder-tabs", "line-chart", "turn-bar", "slinky"]
  .flatMap((id) => all.filter((e) => e.item.id === id))
/** What you fly through: one of these, then four components, and so on. */
const words = [
  `${total} components`,
  "They wobble, roll, flip and pour",
  "All of them do a real job",
  "Your agent can add every one",
]
const GROUP = 4
const LEG = GROUP + 1.7
const wordAt = (i: number) => (i * LEG + 1) * STEP
const tileAt = (i: number) => (Math.floor(i / GROUP) * LEG + (i % GROUP) + 2.3) * STEP
const END = wordAt(words.length - 1) + 1.9 * STEP
/** The next section slides over the light at the end, by this share of the screen. */
const OVERLAP = 0.9
/** Where each one hangs, as a share of the screen from its middle. */
const spot = (i: number, narrow: boolean) => {
  const side = i % 2 ? 1 : -1
  return narrow
    ? { x: side * 0.03, y: (i % 4 < 2 ? -1 : 1) * 0.1 }
    : { x: side * (0.27 + (i % 3) * 0.035), y: [-0.1, 0.09, 0.05, -0.08, 0.12][i % 5] }
}
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))

export function Flight() {
  const track = React.useRef<HTMLElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const things = React.useRef<(HTMLElement | null)[]>([])
  const says = React.useRef<(HTMLElement | null)[]>([])
  const door = React.useRef<HTMLDivElement>(null)
  const pupils = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(0)
  // The components and their photos load when you get close, not with the first screen.
  const [close, setClose] = React.useState(false)
  const [calm] = React.useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)

  React.useEffect(() => {
    if (calm) return
    const el = canvas.current!
    const pen = el.getContext("2d")!
    let [w, h, frame, cam, last, was] = [0, 0, 0, -1, 0, 0]
    const aim = { x: 0, y: 0 }
    const eye = { x: 0, y: 0 }
    let ink = ""
    const size = () => {
      const scale = Math.min(2, devicePixelRatio || 1)
      w = el.clientWidth
      h = el.clientHeight
      el.width = w * scale
      el.height = h * scale
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      ink = getComputedStyle(el).color
    }
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
      last = now
      const box = track.current!.getBoundingClientRect()
      const goal = clamp(-box.top / (box.height - h * (1 + OVERLAP))) * (END + LENS * 0.97)
      cam = cam < 0 ? goal : cam + (goal - cam) * (1 - Math.exp(-dt * 11))
      const speed = (cam - was) / Math.max(dt, 0.001)
      was = cam
      eye.x += (aim.x - eye.x) * 0.07
      eye.y += (aim.y - eye.y) * 0.07
      // Steering: far things swing more than near ones, like turning your head.
      const steer = (z: number) => ({ x: eye.x * z * 0.075, y: eye.y * z * 0.05 })
      const narrow = w < 768
      // Everything else goes quiet while a line is in front of you.
      const loud = Math.max(...words.map((_, i) => clamp(1.7 - Math.abs(cam - wordAt(i) + 130) / 380)))
      const hush = 1 - loud * 0.92

      things.current.forEach((t, i) => {
        if (!t) return
        const z = cam - tileAt(i)
        const on = z > -FOG && z < LENS * 0.72
        t.style.visibility = on ? "" : "hidden"
        if (!on) return
        const { x, y } = spot(i, narrow)
        const s = steer(z)
        // They bank away as you pass them.
        const pass = clamp((z + 200) / 700)
        t.style.transform = `translate(-50%,-50%) translate3d(${x * w * (1 + pass * 0.5) + s.x}px,${y * h + s.y}px,${z}px) rotateY(${-Math.sign(x) * (narrow ? 5 : 16) * (1 - pass)}deg) rotateZ(${Math.sin(i * 2.4) * 5 * clamp(-z / 900)}deg)`
        t.style.opacity = String(clamp((z + FOG) / 900) * clamp((LENS * 0.72 - z) / 260) * (z < 0 || narrow ? hush : 1))
        t.style.zIndex = String(Math.round(5000 + z))
        t.inert = z < -1100 || z > 420
      })
      says.current.forEach((t, i) => {
        if (!t) return
        const z = cam - wordAt(i)
        const on = z > -FOG && z < LENS * 0.8
        t.style.visibility = on ? "" : "hidden"
        if (!on) return
        const s = steer(z)
        t.style.transform = `translate(-50%,-50%) translate3d(${s.x}px,${s.y}px,${z}px)`
        t.style.opacity = String(clamp((z + 800) / 350) * clamp(((narrow ? 190 : 430) - z) / 260))
        t.style.zIndex = "9500"
      })
      const dz = cam - END
      const s = steer(Math.min(0, dz))
      const grow = LENS / Math.max(1, LENS - dz)
      door.current!.style.transform = `translate(-50%,-50%) translate(${s.x * grow}px,${s.y * grow}px) scale(${grow})`
      door.current!.style.opacity = String(hush)
      door.current!.style.zIndex = String(Math.round(clamp(5000 + dz, 1, 9000)))
      pupils.current!.style.transform = `translate(${eye.x * 34}%,${eye.y * 30}%)`
      pupils.current!.style.opacity = String(clamp((LENS * 0.72 - dz) / 200))

      // The tunnel. Each ring is a row of dots, and speed stretches them.
      pen.clearRect(0, 0, w, h)
      pen.strokeStyle = ink
      pen.lineCap = "round"
      const gap = 170
      const first = Math.floor((cam - LENS * 0.9) / gap)
      const wide = Math.max(w, h * 0.9) * 0.62
      const tall = h * 0.72
      const stretch = clamp(speed / 26, -170, 170)
      for (let r = first + 26; r > first; r--) {
        const z = cam - r * gap
        if (z > LENS * 0.88) continue
        const k = LENS / (LENS - z)
        const k2 = LENS / (LENS - Math.min(LENS * 0.88, z + stretch))
        const s = steer(z)
        pen.globalAlpha = clamp((z + 26 * gap - LENS) / 1700) * 0.75
        pen.lineWidth = Math.max(0.8, 5.5 * k)
        pen.beginPath()
        for (let a = 0; a < 44; a++) {
          const turn = ((a + (r % 2) / 2) / 44) * Math.PI * 2 + r * 0.02
          const [x, y] = [Math.cos(turn) * wide + s.x, Math.sin(turn) * tall + s.y]
          const [px, py] = [w / 2 + x * k, h / 2 + y * k]
          if (px < -60 || px > w + 60 || py < -60 || py > h + 60) continue
          pen.moveTo(px, py)
          pen.lineTo(w / 2 + x * k2 + 0.01, h / 2 + y * k2)
        }
        pen.stroke()
      }
      setNear(tiles.filter((_, i) => cam - tileAt(i) > LENS * 0.72).length)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      aim.x = (e.clientX / innerWidth - 0.5) * 2
      aim.y = (e.clientY / innerHeight - 0.5) * 2
    }
    const fit = new ResizeObserver(size)
    fit.observe(el)
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (e.isIntersecting) { size(); frame = requestAnimationFrame(loop) }
    }, { rootMargin: "200px" })
    watch.observe(track.current!)
    const soon = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setClose(true); soon.disconnect() } }, { rootMargin: "1200px" })
    soon.observe(track.current!)
    addEventListener("pointermove", move, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      fit.disconnect()
      watch.disconnect()
      soon.disconnect()
      removeEventListener("pointermove", move)
    }
  }, [calm])

  const heading = <h2 id="flight" className="sr-only">{words.join(". ")}.</h2>
  if (calm) return (
    <section aria-labelledby="flight" className="mt-28 bg-foreground py-20 text-background lg:mt-40">
      {heading}
      <p aria-hidden="true" className="mx-auto max-w-[16ch] px-4 text-center font-display text-5xl font-semibold leading-[1.05] tracking-[-0.035em] lg:text-7xl">{words[0]}. {words[3]}.</p>
      <ul className="mx-auto mt-14 grid max-w-[84rem] gap-4 px-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.slice(0, 6).map((t) => <li key={t.item.id} className="min-w-0"><Tile {...t} /></li>)}
      </ul>
    </section>
  )
  return (
    <section ref={track} aria-labelledby="flight" style={{ height: `calc(${Math.round((END + LENS) * 0.56)}px + ${100 + OVERLAP * 100}svh)`, marginBottom: `${-OVERLAP * 100}svh` }} className="relative mt-28 lg:mt-40">
      {heading}
      <div style={{ perspective: LENS }} className="sticky top-0 isolate h-svh overflow-hidden bg-foreground text-background">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        <div ref={door} aria-hidden="true" className="absolute left-1/2 top-1/2 grid size-[70rem] place-items-center rounded-full bg-background will-change-transform">
          <div ref={pupils} className="flex gap-[9rem]">
            {[0, 1].map((i) => <span key={i} className="h-[20rem] w-[12rem] animate-[site-blink_4.6s_infinite] rounded-full bg-foreground" />)}
          </div>
        </div>
        {words.map((s, i) => (
          <p key={s} ref={(el) => { says.current[i] = el }} aria-hidden="true" style={{ visibility: "hidden" }} className="pointer-events-none absolute left-1/2 top-1/2 w-[92vw] max-w-[11em] text-balance text-center font-display text-[clamp(2.4rem,11.5vw,4.5rem)] font-bold leading-[0.95] tracking-[-0.045em] [text-shadow:0_0_60px_var(--foreground)] md:text-[8vw]">{s}</p>
        ))}
        {tiles.map((t, i) => (
          <div key={t.item.id} ref={(el) => { things.current[i] = el }} style={{ visibility: "hidden" }} className="absolute left-1/2 top-1/2 w-[min(27rem,80vw)] will-change-transform">
            {close && i >= near && i <= near + 4 && <Tile {...t} />}
          </div>
        ))}
      </div>
    </section>
  )
}

function Tile({ pack, item }: (typeof all)[number]) {
  return (
    <div className="text-foreground">
      <div className="flex h-[28rem] flex-col overflow-hidden rounded-[2rem] [&>*]:flex-1"><item.Demo /></div>
      <a href={to(`${pack.id}-${item.id}`)} className={cn("mt-3 inline-flex min-h-11 items-center rounded-full bg-background px-5 text-[17px] font-semibold outline-none transition-[scale] duration-500 ease-bounce hover:scale-105 focus-visible:ring-2 focus-visible:ring-signal-solid motion-reduce:transition-none")}>{item.name}</a>
    </div>
  )
}
