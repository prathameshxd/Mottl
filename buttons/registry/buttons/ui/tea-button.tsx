"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface TeaButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  /** The tea is made. */
  steeped: boolean
  onSteepedChange: (steeped: boolean) => void
  offLabel: string
  onLabel: string
}

const W = 284
const H = 80
/** How far the water is from the rim. */
const TOP = 15
const WALL = 5
/** The bag hangs on a string from above. */
const BAG = { x: 62, up: -24, down: 47, half: 19 }
const ROOM = 90
/** The water is a real fluid, worked out on a small grid and drawn soft. */
const GX = 104
const GY = 24
const RIPPLES = 48
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Take a break. Dunk the bag and the tea spreads through the water. Press again for a fresh glass. */
export function TeaButton({ steeped, onSteepedChange, offLabel, onLabel, className, ...props }: TeaButtonProps) {
  const id = React.useId()
  const root = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(steeped)
  const act = React.useRef({ go: (_: boolean) => {}, hold: (_x: number, _y: number) => {}, drop: () => {} })
  const hand = React.useRef<{ x: number; y: number; moved: boolean; done: boolean } | null>(null)
  const change = React.useRef(onSteepedChange)
  React.useEffect(() => void (change.current = onSteepedChange))

  React.useLayoutEffect(() => {
    const el = root.current
    const [ink, veil] = [...(el?.querySelectorAll("canvas") ?? [])].map((canvas) => canvas.getContext("2d"))
    if (!el || !ink || !veil) return
    const one = <T extends Element>(name: string) => el.querySelector<T>(`[data-${name}]`)!
    const waters = [...el.querySelectorAll<HTMLElement>("[data-water]")]
    const [line, bag, string] = [one<SVGPathElement>("line"), one<SVGGElement>("bag"), one<SVGPathElement>("string")]
    const drops = [...el.querySelectorAll<SVGCircleElement>("[data-drop]")]
    const b = { x: BAG.x, y: shown.current ? BAG.down : BAG.up, turn: 0 }
    const last = { ...b }
    // brew: how even the colour has become. level: 1 is full. words: which label shows.
    const s = { brew: shown.current ? 1 : 0, level: 1, words: shown.current ? 1 : 0 }
    const size = GX * GY
    let [u, v, dye] = [new Float32Array(size), new Float32Array(size), new Float32Array(size)]
    let [u2, v2, dye2] = [new Float32Array(size), new Float32Array(size), new Float32Array(size)]
    const press = new Float32Array(size)
    const swirl = new Float32Array(size)
    const high = new Float32Array(RIPPLES)
    const rise = new Float32Array(RIPPLES)
    const cell = (W - WALL * 2) / GX
    const picture = ink.createImageData(GX, GY)

    const flow = () => {
      const [dx, dy] = [(b.x - last.x) / cell, (b.y - last.y) / cell]
      const speed = Math.hypot(dx, dy)
      // The bag drags water along, and gives off tea, more of it the faster it moves.
      const [left, right] = [(b.x - 14 - WALL) / cell, (b.x + 14 - WALL) / cell]
      const [top, bottom] = [(b.y - BAG.half + 4 - TOP) / cell, (b.y + BAG.half - TOP) / cell]
      for (let y = Math.max(1, Math.floor(top)); y < Math.min(GY - 1, bottom); y++)
        for (let x = Math.max(1, Math.floor(left)); x < Math.min(GX - 1, right); x++) {
          const i = y * GX + x
          u[i] += (dx * 1.1 - u[i]) * 0.5
          v[i] += (dy * 1.1 - v[i]) * 0.5
          // Most of it leaves through the middle of the bag.
          const near = Math.max(0, 1 - Math.hypot((x - (left + right) / 2) / 6.4, (y - (top + bottom) / 2) / 9))
          dye[i] = Math.min(1.5, dye[i] + (0.02 + speed * 0.14) * near)
        }
      for (let y = 1; y < GY - 1; y++)
        for (let x = 1; x < GX - 1; x++) {
          const i = y * GX + x
          // Strong tea is heavier than water, so it sinks and then runs along the bottom.
          v[i] += dye[i] * 0.0055
          swirl[i] = v[i + 1] - v[i - 1] - u[i + GX] + u[i - GX]
        }
      // Keep the small eddies alive. A grid this coarse would smooth them away.
      for (let y = 2; y < GY - 2; y++)
        for (let x = 2; x < GX - 2; x++) {
          const i = y * GX + x
          const gx = Math.abs(swirl[i + 1]) - Math.abs(swirl[i - 1])
          const gy = Math.abs(swirl[i + GX]) - Math.abs(swirl[i - GX])
          const far = Math.hypot(gx, gy) + 1e-5
          u[i] += (gy / far) * swirl[i] * 0.09
          v[i] -= (gx / far) * swirl[i] * 0.09
        }
      // No water appears or disappears.
      press.fill(0)
      for (let k = 0; k < 14; k++)
        for (let y = 1; y < GY - 1; y++)
          for (let x = 1; x < GX - 1; x++) {
            const i = y * GX + x
            const gap = u[i + 1] - u[i - 1] + v[i + GX] - v[i - GX]
            press[i] = (press[x > 1 ? i - 1 : i] + press[x < GX - 2 ? i + 1 : i] + press[y > 1 ? i - GX : i] + press[y < GY - 2 ? i + GX : i] - gap) / 4
          }
      for (let y = 1; y < GY - 1; y++)
        for (let x = 1; x < GX - 1; x++) {
          const i = y * GX + x
          u[i] = x === 1 || x === GX - 2 ? 0 : (u[i] - 0.5 * (press[i + 1] - press[i - 1])) * 0.992
          v[i] = y === 1 || y === GY - 2 ? 0 : (v[i] - 0.5 * (press[i + GX] - press[i - GX])) * 0.992
        }
      // Everything moves to where the water takes it.
      for (let y = 0; y < GY; y++)
        for (let x = 0; x < GX; x++) {
          const i = y * GX + x
          const fx = Math.min(GX - 1.001, Math.max(0, x - u[i]))
          const fy = Math.min(GY - 1.001, Math.max(0, y - v[i]))
          const [ix, iy] = [fx | 0, fy | 0]
          const [tx, ty] = [fx - ix, fy - iy]
          const k = iy * GX + ix
          const mix = (f: Float32Array) => (f[k] * (1 - tx) + f[k + 1] * tx) * (1 - ty) + (f[k + GX] * (1 - tx) + f[k + GX + 1] * tx) * ty
          u2[i] = mix(u)
          v2[i] = mix(v)
          dye2[i] = mix(dye) * 0.9985
        }
      ;[u, u2, v, v2, dye, dye2] = [u2, u, v2, v, dye2, dye]

      // The surface is a row of springs. The bag breaks it on its way in and out.
      const edge = [b.y - BAG.half, b.y + BAG.half].some((y) => Math.abs(y - TOP) < 9)
      for (let i = 0; i < RIPPLES; i++) {
        const x = (i / (RIPPLES - 1)) * W
        if (edge && Math.abs(x - b.x) < 17) rise[i] += (b.y - last.y) * 0.1
        rise[i] += ((high[i ? i - 1 : i] + high[i < RIPPLES - 1 ? i + 1 : i]) / 2 - high[i]) * 0.5 - high[i] * 0.012
      }
      for (let i = 0; i < RIPPLES; i++) high[i] = gsap.utils.clamp(-7, 7, high[i] + (rise[i] *= 0.972))
      Object.assign(last, b)
    }

    const draw = () => {
      const px = picture.data
      for (let y = 0; y < GY; y++)
        for (let x = 0; x < GX; x++) {
          const i = y * GX + x
          const even = s.brew * (1.25 + (y / GY) * 0.5)
          const strong = dye[i] * (1 - s.brew * 0.72) + even
          const full = 1 - Math.exp(-strong * 1.7)
          const j = i * 4
          px[j] = 240 - full * 98
          px[j + 1] = 172 - full * 106
          px[j + 2] = 62 - full * 46
          px[j + 3] = full * 244
        }
      ink.putImageData(picture, 0, 0)
      // The same tea again, thinner, in front of the bag.
      veil.putImageData(picture, 0, 0)
      const drop = (1 - s.level) * (H - TOP)
      let d = ""
      for (let i = 0; i < RIPPLES; i++) d += `${i ? "L" : "M"}${((i / (RIPPLES - 1)) * W).toFixed(1)} ${(TOP + drop + high[i]).toFixed(2)}`
      line.setAttribute("d", d)
      for (const water of waters) water.style.clipPath = `path("${d}L${W} ${H}L0 ${H}Z")`
      bag.setAttribute("transform", `translate(${b.x.toFixed(2)} ${b.y.toFixed(2)}) rotate(${b.turn.toFixed(2)})`)
      const a = (b.turn * Math.PI) / 180
      const [kx, ky] = [b.x + Math.sin(a) * BAG.half, b.y - Math.cos(a) * BAG.half]
      string.setAttribute("d", `M${kx.toFixed(1)} ${ky.toFixed(1)}Q${((kx + BAG.x) / 2 + b.turn * 0.2).toFixed(1)} ${((ky - ROOM) / 2).toFixed(1)} ${BAG.x} ${-ROOM}`)
    }

    let awake = false
    let until = 0
    let owed = 0
    const tick = (time: number, delta: number) => {
      const h = hand.current
      if (h && !h.done) {
        b.x += (goal.x - b.x) * 0.3
        b.y += (goal.y - b.y) * 0.3
        b.turn += ((goal.x - BAG.x) * 0.5 - b.turn) * 0.2
        if (b.y > TOP + 8) dunked += Math.hypot(b.x - last.x, b.y - last.y)
        until = time + 4
        // Enough dunking by hand makes tea too.
        if (dunked > 190) {
          h.done = true
          change.current(true)
        }
      }
      owed = Math.min(34, owed + delta)
      while (owed >= 16) {
        owed -= 16
        flow()
      }
      draw()
      if (time > until) {
        awake = false
        gsap.ticker.remove(tick)
      }
    }
    const wake = (seconds: number) => {
      until = Math.max(until, gsap.ticker.time + seconds)
      if (awake) return
      awake = true
      gsap.ticker.add(tick)
    }
    const goal = { x: BAG.x, y: BAG.up }
    let dunked = 0

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => {
        const tl = (story = gsap.timeline({ defaults: { immediateRender: false } }))
        build(tl)
        if (calm()) {
          tl.progress(1)
          draw()
        } else wake(tl.duration() + 3)
      })
    }
    const splash = (tl: gsap.core.Timeline, at: number, from: number) =>
      drops.slice(from, from + 5).forEach((drop) => {
        const side = gsap.utils.random(-1, 1)
        tl.set(drop, { opacity: 1, attr: { r: gsap.utils.random(1, 2.3) } }, at)
          .fromTo(drop, { x: b.x + side * 14 }, { x: b.x + side * gsap.utils.random(20, 42), duration: 0.5, ease: "none" }, at)
          .fromTo(drop, { y: TOP }, { y: TOP - gsap.utils.random(12, 30), duration: 0.22, ease: "power2.out" }, at)
          .to(drop, { y: TOP + 2, duration: 0.26, ease: "power2.in" }, at + 0.22)
          .set(drop, { opacity: 0 }, at + 0.48)
      })
    act.current = {
      go: (next) =>
        run((tl) => {
          if (next) {
            const wet = b.y > TOP
            tl.to(b, { x: BAG.x, duration: 0.4, ease: "power2.out" }, 0)
            if (!wet) {
              // In, up, in again, and then it stays.
              tl.to(b, { y: BAG.up - 9, duration: 0.16, ease: "power2.out" }, 0)
                .to(b, { y: BAG.down + 3, duration: 0.24, ease: "power2.in" }, 0.16)
                .to(b, { turn: 13, duration: 0.3, ease: "sine.inOut" }, 0.3)
                .to(b, { y: 12, duration: 0.3, ease: "sine.inOut" }, 0.5)
                .to(b, { turn: -10, duration: 0.34, ease: "sine.inOut" }, 0.6)
              splash(tl, 0.3, 0)
              splash(tl, 0.96, 5)
            }
            const at = wet ? 0 : 0.8
            tl.to(b, { y: BAG.down, duration: wet ? 0.4 : 0.26, ease: wet ? "power2.out" : "power2.in" }, at)
              .to(b, { turn: 5, duration: 1.3, ease: "elastic.out(1, 0.4)" }, at + 0.2)
              .to(s, { brew: 1, duration: 1.9, ease: "sine.inOut" }, at + 0.45)
              .to(s, { words: 1, duration: 0.01 }, at + 0.5)
              .to("[data-off]", { autoAlpha: 0, filter: "blur(4px)", duration: 0.5, ease: "power1.in" }, at - 0.1)
              .fromTo("[data-lit]", { autoAlpha: 0, filter: "blur(6px)", y: 5 }, { autoAlpha: 1, filter: "blur(0px)", y: 0, duration: 0.9, ease: "power2.out" }, at + 0.7)
          } else {
            tl.to("[data-lit]", { autoAlpha: 0, filter: "blur(4px)", duration: 0.25 }, 0)
              .to(b, { y: BAG.up, duration: 0.55, ease: "back.out(1.5)" }, 0)
              .to(b, { turn: -9, duration: 0.25, ease: "sine.out" }, 0.1)
              .to(b, { turn: 0, duration: 1.5, ease: "elastic.out(1, 0.3)" }, 0.35)
              // The old tea goes, and clear water comes in.
              .to(s, { level: 0, duration: 0.5, ease: "power2.in" }, 0.14)
              .call(() => {
                for (const f of [u, v, dye]) f.fill(0)
                for (let i = 0; i < RIPPLES; i++) rise[i] = Math.sin(i * 0.33) * 1.1
              }, [], 0.65)
              .set(s, { brew: 0 }, 0.65)
              .to(s, { level: 1, duration: 0.75, ease: "back.out(1.3)" }, 0.68)
              .fromTo("[data-off]", { autoAlpha: 0, filter: "blur(4px)" }, { autoAlpha: 1, filter: "blur(0px)", duration: 0.5, ease: "power2.out" }, 0.95)
          }
        }),
      hold: (x, y) => {
        story?.kill()
        gsap.killTweensOf(b)
        Object.assign(goal, { x: gsap.utils.clamp(BAG.x - 34, BAG.x + 60, BAG.x + x), y: gsap.utils.clamp(BAG.up - 20, BAG.down + 4, BAG.up + y) })
        wake(4)
      },
      drop: () => {
        dunked = 0
        if (!shown.current) run((tl) => tl.to(b, { x: BAG.x, y: BAG.up, duration: 0.8, ease: "elastic.out(1, 0.5)" }, 0).to(b, { turn: 0, duration: 1.2, ease: "elastic.out(1, 0.35)" }, 0))
      },
    }
    gsap.set(el.querySelector("[data-off]"), { autoAlpha: shown.current ? 0 : 1 })
    gsap.set(el.querySelector("[data-lit]"), { autoAlpha: shown.current ? 1 : 0 })
    draw()
    return () => {
      gsap.ticker.remove(tick)
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (shown.current === steeped) return
    shown.current = steeped
    act.current.go(steeped)
  }, [steeped])

  const drop = () => {
    const h = hand.current
    if (h?.moved && !h.done) act.current.drop()
  }
  return (
    <button
      ref={root}
      type="button"
      data-slot="tea-button"
      aria-pressed={steeped}
      aria-label={steeped ? onLabel : offLabel}
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        hand.current = null
        // Only the bag can be taken by hand. The rest is there to press.
        if (e.button || steeped || Math.abs(e.clientX - box.left - BAG.x) > 30) return
        hand.current = { x: e.clientX, y: e.clientY, moved: false, done: true }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h) return
        const [x, y] = [e.clientX - h.x, e.clientY - h.y]
        if (!h.moved) {
          if (Math.hypot(x, y) < 6) return
          Object.assign(h, { moved: true, done: false })
        }
        if (!h.done) act.current.hold(x, y)
      }}
      onPointerUp={() => {
        drop()
        if (hand.current) hand.current.done = true
      }}
      onPointerCancel={() => {
        drop()
        hand.current = null
      }}
      onClick={() => {
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) onSteepedChange(!steeped)
      }}
      style={{ width: W, height: H }}
      className={cn("relative isolate mt-16 inline-block select-none rounded-[28px] text-[17px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      {/* The far side of the glass. */}
      <span className="absolute inset-0 rounded-[28px] bg-[linear-gradient(180deg,rgb(255_255_255/0.5),rgb(214_226_231/0.5))] shadow-[0_2px_3px_rgb(50_70_80/0.16),0_18px_26px_-10px_rgb(50_70_80/0.36)] dark:bg-[linear-gradient(180deg,rgb(255_255_255/0.1),rgb(190_215_225/0.13))]" />
      <span data-water="" className="absolute inset-0 overflow-hidden rounded-[28px]">
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(178_208_220/0.34),rgb(132_172_190/0.42))]" />
        <canvas width={GX} height={GY} style={{ left: WALL - 2, top: TOP - 7, width: W - WALL * 2 + 4, height: H - TOP + 7 }} className="absolute" />
      </span>
      <svg aria-hidden="true" style={{ left: -20, top: -ROOM, width: 200, height: H + ROOM }} className="pointer-events-none absolute max-w-none">
        <defs>
          <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fffdf7" stopOpacity="0.96" /><stop offset="0.55" stopColor="#f1e8d6" stopOpacity="0.93" /><stop offset="1" stopColor="#d9ccb3" stopOpacity="0.95" /></linearGradient>
          <linearGradient id={`${id}-hide`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" /></linearGradient>
          <filter id={`${id}-leaves`} x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0.27  0 0 0 0 0.13  0 0 0 0 0.04  0 0 0 7 -2.9" /><feComposite in2="SourceGraphic" operator="in" /></filter>
          <filter id={`${id}-soft`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.4" /></filter>
          <mask id={`${id}-fade`} maskUnits="userSpaceOnUse" x="0" y={-ROOM} width="200" height={ROOM + H}><rect x="0" y={-ROOM} width="200" height={ROOM + H} fill={`url(#${id}-hide)`} /></mask>
        </defs>
        <g transform={`translate(20 ${ROOM})`}>
          <path data-string="" d="M0 0" fill="none" stroke="#b7aa92" strokeWidth="1.3" strokeLinecap="round" mask={`url(#${id}-fade)`} />
          <g data-bag="" className="[filter:drop-shadow(0_3px_3px_rgb(60_45_20/0.25))]">
            <path d="M-8 -19H8L15 -11V17A2 2 0 0 1 13 19H-13A2 2 0 0 1 -15 17V-11Z" fill={`url(#${id}-paper)`} />
            {/* The leaves, seen through the paper. */}
            <path d="M-12 -2Q-5 -6 0 -3T12 -4V15.5H-12Z" fill="#8a5a2c" opacity="0.45" filter={`url(#${id}-soft)`} />
            <path d="M-12 -3H12V16H-12Z" fill="#000" filter={`url(#${id}-leaves)`} opacity="0.75" />
            <path d="M0 -10V18.5" stroke="#b9a98a" strokeWidth="0.7" opacity="0.7" />
            <path d="M-15 -11H15L8 -19H-8Z" fill="#fffaf0" opacity="0.65" />
            <path d="M-15 -11H15M-8 -19L-15 -11M8 -19L15 -11" stroke="#bfb094" strokeWidth="0.6" opacity="0.8" />
            <rect x="-3.5" y="-16.5" width="7" height="1.5" rx="0.7" fill="#a9a7a2" />
            <path d="M-13.5 -10V17" stroke="#fff" strokeWidth="1" opacity="0.8" />
          </g>
        </g>
      </svg>
      <span data-water="" className="absolute inset-0 overflow-hidden rounded-[28px] opacity-55">
        <canvas width={GX} height={GY} style={{ left: WALL - 2, top: TOP - 7, width: W - WALL * 2 + 4, height: H - TOP + 7 }} className="absolute" />
      </span>
      <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
        <clipPath id={`${id}-in`}><rect x="3" width={W - 6} height={H} rx="26" /></clipPath>
        <g clipPath={`url(#${id}-in)`}>
          <path data-line="" d="M0 0" stroke="#fff" strokeWidth="1.6" opacity="0.8" />
        </g>
        {Array.from({ length: 10 }, (_, i) => <circle key={i} data-drop="" r="1.5" fill="#dfeef3" stroke="#8fb0bd" strokeWidth="0.4" opacity="0" />)}
      </svg>
      <span data-off="" className="absolute inset-y-0 left-[88px] right-4 grid place-items-center pt-3 text-[#25363d] dark:text-[#eef6f8]">{offLabel}</span>
      <span data-lit="" className="invisible absolute inset-y-0 left-[88px] right-4 grid place-items-center pt-3 text-[#fff6e6] [text-shadow:0_1px_2px_rgb(70_25_0/0.6)]">{onLabel}</span>
      {/* The near side: thick edges, and the light that catches on them. */}
      <span className="pointer-events-none absolute inset-0 rounded-[28px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.65),inset_0_0_0_2.5px_rgb(120_150_162/0.22),inset_7px_0_9px_-5px_rgb(255_255_255/0.9),inset_-7px_0_9px_-5px_rgb(255_255_255/0.65),inset_0_-9px_10px_-6px_rgb(255_255_255/0.6),0_0_0_0.75px_rgb(90_120_132/0.35)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.3),inset_7px_0_9px_-5px_rgb(255_255_255/0.4),inset_-7px_0_9px_-5px_rgb(255_255_255/0.28),inset_0_-9px_10px_-6px_rgb(255_255_255/0.28)]" />
      <span className="pointer-events-none absolute left-[13px] top-[20px] h-[38px] w-[5px] rounded-full bg-white/75 blur-[1.5px] dark:bg-white/45" />
      <span className="pointer-events-none absolute right-[12px] top-[26px] h-[24px] w-[3px] rounded-full bg-white/60 blur-[1px] dark:bg-white/35" />
    </button>
  )
}
