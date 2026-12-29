import * as React from "react"
import { Hammer } from "lucide-react"

import { cn } from "@/lib/utils"
import { HoldButton } from "@/registry/buttons/ui/hold-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { Slider } from "@/registry/inputs/ui/slider"
import { StarRating } from "@/registry/inputs/ui/star-rating"
import { photo } from "../../cards-carousels/src/photos"

/* A component you can wreck. Four small agents, who got loose from the o in Mottl,
   pick up the pieces, change them on the way, and put them back. */

const looks = [
  { photo: "still-lake", name: "Lake house", note: "Two nights, one canoe", stars: "Slept well", tint: ["#0d3b2e", "#ff5a1f", "#ffb3d1", "#ffffff", "#1b3df5"], ink: ["#fff", "#260b00", "#47091f", "#111", "#fff"] },
  { photo: "dune-line", name: "Dune camp", note: "Three nights, no signal", stars: "So many stars", tint: ["#6b2a0c", "#3b1fd1", "#3a1140", "#ffe9d6", "#c4170c"], ink: ["#fff", "#fff", "#fff", "#3a1503", "#fff"] },
  { photo: "blue-stairs", name: "Blue stairs", note: "One night, rooftop bed", stars: "Good breakfast", tint: ["#0a2a8f", "#ff8fc0", "#0b7a4b", "#d9e8ff", "#111111"], ink: ["#fff", "#3d0420", "#fff", "#07194f", "#fff"] },
]
const parts = ["photo", "name", "guests", "stars", "heater", "button"] as const
/** What an agent says when it picks a piece up. */
const lines = ["New photo coming", "Better name", "Room for more", "I liked it too", "Who touched the heater?", "This goes here"]
const oops = ["Hey!", "Not again", "I just did that", "Oh no"]

type Mode = "home" | "drag" | "fall" | "carry" | "toss"
interface Part { x: number; y: number; r: number; vx: number; vy: number; vr: number; mode: Mode; lean: number; t: number; from: [number, number, number]; box: { x: number; y: number; w: number; h: number } }
interface Agent { x: number; up: number; vup: number; face: number; job: number; hold: number; step: number; wait: number; spot: number; talk: number; busy: "walk" | "lift" | "carry" | "" }

const SIZE = 84
const dots = Array.from({ length: 225 }, (_, i) => ({ x: (i % 15) - 7, y: Math.floor(i / 15) - 7 }))
  .filter(({ x, y }) => { const d = Math.hypot(x, y); return d < 7.4 && d > 3.7 })

export function Smash({ headClass }: { headClass: string }) {
  const stage = React.useRef<HTMLDivElement>(null)
  const els = React.useRef<(HTMLDivElement | null)[]>([])
  const slots = React.useRef<HTMLDivElement>(null)
  const crew = React.useRef<(HTMLDivElement | null)[]>([])
  const [look, setLook] = React.useState([0, 0, 0, 0, 0, 0])
  const [guests, setGuests] = React.useState(2)
  const [stars, setStars] = React.useState(4)
  const [heat, setHeat] = React.useState(38)
  const [whole, setWhole] = React.useState(false)
  const [calm] = React.useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)
  const smash = React.useRef(() => {})

  React.useEffect(() => {
    const el = stage.current!
    let [w, h, frame, last, clock] = [0, 0, 0, 0, 0]
    let begun = false
    const look = { x: -1, y: -1 }
    const ps: Part[] = parts.map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, mode: "home", lean: 0, t: 0, from: [0, 0, 0], box: { x: 0, y: 0, w: 0, h: 0 } }))
    const as: Agent[] = crew.current.map((_, i) => ({ x: 0, up: 0, vup: 0, face: 0, job: -1, hold: 0, step: i, wait: i * 0.25, spot: 0, talk: 0, busy: "" }))
    const floor = () => h - 26
    const body = () => (w < 640 ? SIZE * 0.72 : SIZE)

    const measure = () => {
      w = el.clientWidth
      h = el.clientHeight
      els.current.forEach((p, i) => {
        let [x, y, n] = [0, 0, p as HTMLElement | null]
        while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement | null }
        ps[i].box = { x, y, w: p!.offsetWidth, h: p!.offsetHeight }
      })
      as.forEach((a, i) => { a.spot = w * [0.08, 0.3, 0.72, 0.92][i]; if (!a.x) a.x = a.spot })
    }
    const say = (i: number, text: string) => {
      as[i].talk = 1.3
      crew.current[i]!.querySelector("[data-say]")!.textContent = text
    }
    /** How far the middle of a turned piece is from the ground it lies on. */
    const half = (p: Part) => { const a = (p.r * Math.PI) / 180; return (Math.abs(Math.cos(a)) * p.box.h + Math.abs(Math.sin(a)) * p.box.w) / 2 }
    const drop = (i: number) => {
      as.forEach((a, n) => { if (a.job === i) { if (a.busy === "carry") say(n, oops[n]); a.job = -1; a.busy = ""; a.wait = 0.5 } })
      ps[i].lean = (Math.random() - 0.5) * 22
    }
    const draw = () => {
      ps.forEach((p, i) => {
        const e = els.current[i]!
        e.style.transform = p.mode === "home" && !p.x && !p.y && !p.r ? "" : `translate(${p.x}px,${p.y}px) rotate(${p.r}deg)`
        e.style.zIndex = p.mode === "home" ? "1" : p.mode === "drag" ? "30" : p.mode === "fall" ? "5" : "8"
      })
      as.forEach((a, i) => {
        const e = crew.current[i]!
        const k = body() / SIZE
        const going = a.busy === "walk" || a.busy === "carry"
        const [l, r] = e.querySelectorAll<SVGElement>("[data-leg]")
        const arms = e.querySelector<SVGElement>("[data-arms]")!
        const eyes = e.querySelector<SVGElement>("[data-eyes]")!
        const swing = going ? Math.sin(a.step) * 34 : 0
        const bob = going ? Math.abs(Math.cos(a.step)) * 6 : Math.sin(clock * 2.4 + i * 1.7) * 1.6
        e.style.transform = `translate(${a.x - SIZE / 2}px,${floor() - SIZE - 14 - a.up}px) scale(${k})`
        e.querySelector<SVGElement>("[data-body]")!.style.transform = `translateY(${-bob}px) rotate(${going ? a.face * 7 : 0}deg)`
        l.style.transform = `rotate(${a.up > 4 ? 26 : swing}deg)`
        r.style.transform = `rotate(${a.up > 4 ? -26 : -swing}deg)`
        arms.style.opacity = a.busy === "carry" || a.busy === "lift" || a.up > 4 ? "1" : "0"
        // They watch the piece they are after, or you.
        const p = a.job >= 0 ? ps[a.job] : null
        const at = p ? { x: p.box.x + p.box.w / 2 + p.x, y: p.box.y + p.box.h / 2 + p.y } : look.x < 0 ? { x: a.x + Math.sin(clock * 0.6 + i) * 90, y: h * 0.7 } : look
        const [dx, dy] = [at.x - a.x, at.y - (floor() - SIZE / 2)]
        const far = Math.hypot(dx, dy) || 1
        const pull = Math.min(1, far / 90)
        eyes.style.transform = `translate(${(dx / far) * pull * 6}px,${(dy / far) * pull * 6}px) scaleY(${(clock + i * 1.3) % 4.1 > 3.98 ? 0.1 : 1})`
        const bubble = e.querySelector<HTMLElement>("[data-say]")!
        bubble.style.opacity = a.talk > 0 ? "1" : "0"
        bubble.style.scale = a.talk > 0 ? "1" : "0.6"
        const room = bubble.offsetWidth / 2 + 10
        const edge = Math.max(0, room - a.x) - Math.max(0, a.x + room - w)
        bubble.style.translate = `calc(-50% + ${edge}px) 0`
      })
    }
    const step = (dt: number) => {
      clock += dt
      ps.forEach((p, i) => {
        if (p.mode === "fall") {
          p.vy += 2600 * dt
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.r += p.vr * dt
          const [cx, cy] = [p.box.x + p.box.w / 2 + p.x, p.box.y + p.box.h / 2 + p.y]
          const side = Math.min(p.box.w / 2, w / 2 - 4)
          if (cx < side) { p.x += side - cx; p.vx = Math.abs(p.vx) * 0.5 }
          if (cx > w - side) { p.x -= cx - (w - side); p.vx = -Math.abs(p.vx) * 0.5 }
          const under = cy + half(p) - floor()
          if (under > 0) {
            p.y -= under
            p.vy = p.vy > 160 ? -p.vy * 0.34 : 0
            p.vx *= Math.exp(-dt * 9)
            // It rocks until it lies nearly flat.
            const flat = Math.round(p.r / 180) * 180 + p.lean
            p.vr = p.vr * Math.exp(-dt * 10) + (flat - p.r) * dt * 60
          }
        } else if (p.mode === "toss") {
          p.t = Math.min(1, p.t + dt / 0.46)
          const k = 1 - (1 - p.t) ** 2
          p.x = p.from[0] * (1 - k)
          p.y = p.from[1] * (1 - k) - Math.sin(p.t * Math.PI) * 46
          p.r = p.from[2] * (1 - k)
          if (p.t === 1) {
            Object.assign(p, { mode: "home", x: 0, y: 0, r: 0 })
            els.current[i]!.firstElementChild!.animate([{ scale: "1.07 0.9" }, { scale: "0.97 1.04" }, { scale: "1" }], { duration: 420, easing: "cubic-bezier(0.2,0.8,0.2,1)" })
            if (ps.every((q) => q.mode === "home")) {
              setWhole(true)
              as.forEach((a, n) => setTimeout(() => { a.vup = 560 }, n * 90))
              say(1, "Done. Try it")
            }
          }
        }
      })
      as.forEach((a, i) => {
        a.talk -= dt
        a.wait -= dt
        if (a.up > 0 || a.vup > 0) { a.vup -= 2300 * dt; a.up = Math.max(0, a.up + a.vup * dt); if (!a.up) a.vup = 0 }
        const walk = (to: number, speed: number) => {
          const gap = to - a.x
          const move = Math.sign(gap) * Math.min(Math.abs(gap), speed * dt)
          a.x += move
          a.step += Math.abs(move) / 15
          a.face = Math.sign(gap)
          return Math.abs(gap) < 3
        }
        const p = ps[a.job]
        if (!p) {
          if (a.wait > 0 || !begun) return
          // The closest piece that nobody has yet, once it has stopped bouncing.
          let best = Infinity
          ps.forEach((q, n) => {
            if (q.mode !== "fall" || Math.abs(q.vy) > 60 || Math.abs(q.vx) > 60 || as.some((o) => o.job === n)) return
            const far = Math.abs(q.box.x + q.box.w / 2 + q.x - a.x)
            if (far < best) { best = far; a.job = n }
          })
          a.busy = a.job >= 0 ? "walk" : Math.abs(a.spot - a.x) > 4 ? "walk" : ""
          if (a.job < 0 && a.busy) walk(a.spot, 210)
          return
        }
        const [cx, cy] = [p.box.x + p.box.w / 2, p.box.y + p.box.h / 2]
        const top = floor() - body() - 8 - p.box.h / 2
        if (a.busy === "walk") {
          if (p.mode !== "fall") { a.job = -1; return }
          if (walk(cx + p.x, 430)) {
            a.busy = "lift"
            a.hold = 0
            p.mode = "carry"
            p.from = [p.x, p.y, ((p.r + 180) % 360 + 360) % 360 - 180]
            say(i, lines[a.job])
          }
        } else if (a.busy === "lift") {
          a.hold = Math.min(1, a.hold + dt / 0.3)
          const k = 1 - (1 - a.hold) ** 3
          p.y = p.from[1] + (top - cy - p.from[1]) * k
          p.r = p.from[2] * (1 - k)
          if (a.hold === 1) {
            a.busy = "carry"
            const n = a.job
            // It comes back different.
            setLook((l) => l.map((v, m) => (m === n ? (v + 1) % looks.length : v)))
          }
        } else {
          const there = walk(cx, 330)
          p.x = a.x - cx
          p.y = top - cy - Math.abs(Math.cos(a.step)) * 6
          p.r = Math.sin(a.step) * 2.5
          if (there) {
            p.mode = "toss"
            p.t = 0
            p.from = [p.x, p.y, p.r]
            a.vup = 420
            a.job = -1
            a.busy = ""
            a.wait = 0.25
          }
        }
      })
    }
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016)
      last = now
      step(dt)
      draw()
    }
    measure()
    if (calm) { setWhole(true); draw() }
    else ps.forEach((p, i) => {
      // It starts as a heap, so the first thing you see is them building it.
      p.mode = "fall"
      p.lean = [-7, 9, -10, 6, -5, 8][i]
      p.r = p.lean
      p.x = w * [0.2, 0.78, 0.5, 0.36, 0.64, 0.5][i] - p.box.x - p.box.w / 2
      p.y = floor() - half(p) - p.box.y - p.box.h / 2
    })
    draw()
    const fit = new ResizeObserver(() => { measure(); draw() })
    fit.observe(el)

    smash.current = () => {
      setWhole(false)
      ps.forEach((p, i) => {
        drop(i)
        Object.assign(p, { mode: "fall", vx: (Math.random() - 0.5) * 1500, vy: -500 - Math.random() * 800, vr: (Math.random() - 0.5) * 700 })
      })
      as.forEach((a, i) => { a.vup = 380; a.wait = 0.9 + i * 0.12; if (w > 640 || i % 3 === 0) say(i, oops[i]) })
    }

    // Pieces come off in your hand. A press that doesn't move still reaches the component.
    let grab: { i: number; id: number; x: number; y: number; ox: number; oy: number; on: boolean; at: number } | null = null
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      const i = els.current.findIndex((p) => p?.contains(t))
      if (i < 0 || e.button || t.closest("[role=slider],input")) return
      grab = { i, id: e.pointerId, x: e.clientX, y: e.clientY, ox: ps[i].x, oy: ps[i].y, on: false, at: e.timeStamp }
    }
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      if (e.pointerType === "mouse") { look.x = e.clientX - box.left; look.y = e.clientY - box.top }
      if (!grab || e.pointerId !== grab.id) return
      const p = ps[grab.i]
      const [dx, dy] = [e.clientX - grab.x, e.clientY - grab.y]
      if (!grab.on) {
        if (Math.hypot(dx, dy) < 9) return
        grab.on = true
        grab.ox = p.x
        grab.oy = p.y
        el.setPointerCapture(e.pointerId)
        drop(grab.i)
        p.mode = "drag"
        p.vx = p.vy = 0
        setWhole(false)
      }
      const [x, y] = [grab.ox + dx, grab.oy + dy]
      const dt = Math.max(4, e.timeStamp - grab.at) / 1000
      grab.at = e.timeStamp
      p.vx = p.vx * 0.6 + ((x - p.x) / dt) * 0.4
      p.vy = p.vy * 0.6 + ((y - p.y) / dt) * 0.4
      p.x = x
      p.y = y
      p.r += (Math.max(-16, Math.min(16, p.vx / 60)) - p.r) * 0.2
    }
    const up = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return
      if (grab.on) {
        const p = ps[grab.i]
        const cap = (n: number) => Math.max(-1900, Math.min(1900, n))
        Object.assign(p, { mode: "fall", vx: cap(p.vx), vy: cap(p.vy), vr: p.vx / 6 })
        el.addEventListener("click", (c) => { c.preventDefault(); c.stopPropagation() }, { capture: true, once: true, signal: AbortSignal.timeout(60) })
      }
      grab = null
    }
    if (!calm) {
      el.addEventListener("pointerdown", down)
      el.addEventListener("pointermove", move)
      el.addEventListener("pointerup", up)
      el.addEventListener("pointercancel", up)
    }
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (e.isIntersecting && !calm) frame = requestAnimationFrame(loop)
    }, { threshold: 0.1 })
    watch.observe(el)
    // They wait until you can see where the pieces go.
    const arrive = new IntersectionObserver(([e]) => { if (e.isIntersecting) { begun = true; arrive.disconnect() } }, { threshold: 0.55 })
    arrive.observe(slots.current!)
    return () => {
      cancelAnimationFrame(frame)
      fit.disconnect()
      watch.disconnect()
      arrive.disconnect()
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
    }
  }, [calm])

  const tile = (i: number, slot: string, className: string, children: React.ReactNode) => {
    const l = looks[look[i]]
    const [paper, ink] = i === 0 ? ["#ddd", "#111"] : [l.tint[i - 1], l.ink[i - 1]]
    return (
      <div className={cn("rounded-[1.75rem] outline-2 -outline-offset-2 outline-dashed outline-black/25", slot)}>
        <div ref={(el) => { els.current[i] = el }} data-part={parts[i]} className="relative h-full touch-pan-y select-none will-change-transform sm:cursor-grab">
          <div style={{ background: paper, color: ink, "--background": paper, "--card": paper, "--muted": paper, "--foreground": ink, "--card-foreground": ink, "--muted-foreground": ink, "--primary": ink, "--primary-foreground": paper, "--border": ink, "--ring": ink } as React.CSSProperties} className={cn("h-full overflow-hidden rounded-[1.75rem] shadow-[0_18px_30px_-18px_rgb(0_0_0/0.55)] transition-colors duration-300", className)}>{children}</div>
        </div>
      </div>
    )
  }
  const at = (i: number) => looks[look[i]]
  const pic = photo(at(0).photo as Parameters<typeof photo>[0])
  return (
    <div ref={stage} className="relative isolate overflow-hidden rounded-[2rem] bg-[#c8f03c] text-[#10150a] lg:rounded-[2.5rem]">
      <div className="grid gap-x-8 gap-y-8 px-4 pb-40 pt-10 sm:px-10 sm:pb-40 sm:pt-14 lg:grid-cols-12 lg:px-14 lg:pt-14">
        <div className="max-sm:px-2 lg:col-span-5">
          <h2 id="smash" className={cn(headClass, "max-w-[9ch] lg:text-[4.25rem] xl:text-[5.5rem]")}>Smash it. It comes back new.</h2>
          <p className="mt-5 max-w-[34ch] text-pretty text-lg leading-snug sm:text-xl sm:leading-snug">Every component is plain code in your project, so your agents can take it apart, change it and put it back.</p>
          {!calm && (
            <button type="button" onClick={() => smash.current()} className="mt-8 inline-flex h-16 items-center gap-3 rounded-full bg-[#10150a] px-8 text-xl font-semibold text-white outline-none transition-[scale] duration-500 ease-bounce active:scale-90 active:duration-75 focus-visible:ring-2 focus-visible:ring-[#10150a] focus-visible:ring-offset-4 focus-visible:ring-offset-[#c8f03c]">
              <Hammer aria-hidden="true" className="size-6" />Smash it
            </button>
          )}
        </div>
        <div ref={slots} className="grid w-full max-w-[38rem] grid-cols-2 gap-2.5 justify-self-center sm:gap-3 lg:col-span-7 lg:justify-self-end">
          {tile(0, "row-span-2 min-h-[17rem] sm:min-h-[18.5rem]", "", <img src={pic.src} alt="" loading="lazy" draggable={false} style={{ objectPosition: pic.focus }} className="absolute inset-0 size-full rounded-[1.75rem] object-cover" />)}
          {tile(1, "", "flex flex-col justify-between gap-3 p-4 sm:p-5", <><p className="font-display text-[1.7rem] font-semibold leading-[0.95] tracking-[-0.04em] sm:text-[2.6rem]">{at(1).name}</p><p className="text-[15px] leading-snug sm:text-[17px]">{at(1).note}</p></>)}
          {tile(2, "", "grid place-items-center gap-1 p-3 max-sm:[zoom:0.8]", <><p className="text-[15px] font-medium sm:text-[17px]">{guests === 1 ? "Just me" : `${guests} of us`}</p><QuantityButton value={guests} onValueChange={(v) => setGuests(Math.max(1, v))} label="Add a guest" itemName="guests" max={9} /></>)}
          {tile(3, "col-span-2 sm:col-span-1", "grid min-h-32 place-items-center p-4 sm:[zoom:0.86] lg:max-xl:[zoom:0.7]", <StarRating label="Rate the stay" value={stars} onValueChange={setStars} words={["Hm", "Fine", "Nice", at(3).stars, "Moving in"]} />)}
          {tile(4, "col-span-2 sm:col-span-1", "grid min-h-32 place-items-center px-6 pb-4 pt-10", <Slider label="Heater" value={heat} onValueChange={setHeat} ticks={25} format={(v) => `${Math.round(v / 4 + 5)}°`} className="w-full" />)}
          {tile(5, "col-span-2", "grid p-3 [&>button]:w-full", <HoldButton label="Hold to book" confirmedLabel="Booked. Pack a towel" />)}
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[26px] bg-[#10150a]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} ref={(el) => { crew.current[i] = el }} style={{ width: SIZE }} className="absolute left-0 top-0 origin-bottom">
            <span data-say className="absolute bottom-[calc(100%+0.6rem)] left-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[17px] font-semibold text-black opacity-0 shadow-[0_8px_20px_-8px_rgb(0_0_0/0.5)] transition-[opacity,scale] duration-200" />
            <svg viewBox="-42 -42 84 98" width={SIZE} height={SIZE + 14} className="block overflow-visible fill-[#10150a] stroke-[#10150a]">
              <g strokeWidth="6" strokeLinecap="round">
                <g data-arms className="transition-opacity duration-150"><path d="M-33 -14 L-46 -44" /><path d="M33 -14 L46 -44" /></g>
                <path data-leg d="M-13 34 V52" className="[transform-origin:-13px_34px]" />
                <path data-leg d="M13 34 V52" className="[transform-origin:13px_34px]" />
              </g>
              <g data-body stroke="none">
                <circle r="40" className="fill-[#c8f03c]" />
                {dots.map(({ x, y }) => <circle key={`${x},${y}`} cx={x * 5.6} cy={y * 5.6} r="2.55" />)}
                <g data-eyes><ellipse cx="-7" rx="4" ry="6.5" /><ellipse cx="7" rx="4" ry="6.5" /></g>
              </g>
            </svg>
          </div>
        ))}
      </div>
      <p role="status" className="sr-only">{whole ? "The component is in one piece." : "The agents are putting the pieces back."}</p>
    </div>
  )
}
