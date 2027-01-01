"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface SandButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  /** What it says while the sand runs, with the seconds that are left. */
  runningLabel: (seconds: number) => string
  doneLabel: string
  /** How long the sand runs. */
  seconds?: number
  onStart?: () => void
  onDone?: () => void
  /** Turned back before the sand was through. */
  onCancel?: () => void
}

const W = 284
const H = 72
/** The glass, in grains. One grain is this many pixels. */
const GX = 56
const GY = 98
const GRAIN = 0.7
const GLASS = 50
const NECK = GY / 2
const COUNT = 880
/** Eight ways for a grain to go, clockwise from right. */
const WAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
const TONES = [[236, 196, 128], [224, 178, 106], [246, 214, 152], [206, 156, 86], [232, 188, 118]]
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Half the width of the glass at this height, in grains. */
function half(y: number) {
  const q = Math.min(1, Math.abs(y + 0.5 - NECK) / NECK)
  const t = Math.min(1, q / 0.8)
  const end = Math.max(0, (q - 0.84) / 0.16)
  return 1.7 + 23 * t * t * (3 - 2 * t) - 6 * (1 - Math.sqrt(1 - end * end))
}

const outline = (() => {
  const side = Array.from({ length: GY + 1 }, (_, y) => [half(Math.min(GY - 1, y)) * GRAIN + 1, (y - NECK) * GRAIN])
  return `M${side.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}L${side.reverse().map(([x, y]) => `${(-x).toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`
})()

/** Remind me later. The glass turns over, and real grains run until the time is up. Press again to call it off. */
export function SandButton({ label, runningLabel, doneLabel, seconds = 10, onStart, onDone, onCancel, className, ...props }: SandButtonProps) {
  const id = React.useId()
  const [state, setState] = React.useState<"idle" | "running" | "done">("idle")
  const [left, setLeft] = React.useState(seconds)
  const root = React.useRef<HTMLButtonElement>(null)
  const act = React.useRef({ start: () => {}, stop: () => {}, turn: (_: number) => {}, settle: () => {} })
  const hand = React.useRef<{ x: number; moved: boolean; by: number } | null>(null)
  const tell = React.useRef({ setLeft, done: () => {}, seconds })
  React.useEffect(() => {
    tell.current = {
      setLeft,
      seconds,
      done: () => {
        setState("done")
        onDone?.()
      },
    }
  })

  React.useLayoutEffect(() => {
    const el = root.current
    const canvas = el?.querySelector("canvas")
    const ink = canvas?.getContext("2d")
    if (!el || !canvas || !ink) return
    const glass = el.querySelector<HTMLElement>("[data-glass]")!
    const s = { turn: 0 }
    let base = 0
    const wide = Array.from({ length: GY }, (_, y) => half(y))
    const room = new Uint8Array(GX * GY)
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) room[y * GX + x] = Math.abs(x + 0.5 - GX / 2) < wide[y] ? 1 : 0
    // 0 is empty, and anything else is a grain's colour.
    const grid = new Uint8Array(GX * GY)
    const at = new Int32Array(COUNT)
    const fill = (upside: boolean) => {
      grid.fill(0)
      let n = 0
      for (let k = 0; k < GY && n < COUNT; k++) {
        const y = upside ? k : GY - 1 - k
        if (upside ? y > NECK - 1 : y < NECK) break
        for (let x = 0; x < GX && n < COUNT; x++) {
          const i = y * GX + x
          if (!room[i]) continue
          grid[i] = 1 + ((x * 7 + y * 13 + ((x * y) % 11)) % TONES.length)
          at[n++] = i
        }
      }
    }
    fill(false)
    const picture = ink.createImageData(GX, GY)
    const draw = () => {
      glass.style.transform = `rotate(${s.turn.toFixed(2)}deg)`
      const px = picture.data
      px.fill(0)
      for (let n = 0; n < COUNT; n++) {
        const i = at[n]
        const [x, y] = [i % GX, (i / GX) | 0]
        // Round like the glass: darker where it curves away from you.
        const out = (x + 0.5 - GX / 2) / Math.max(4, wide[y])
        const light = 1.06 - out * out * 0.42 - (out > 0 ? out * 0.1 : 0)
        const tone = TONES[grid[i] - 1]
        const j = i * 4
        for (let c = 0; c < 3; c++) px[j + c] = tone[c] * light
        px[j + 3] = 255
      }
      ink.putImageData(picture, 0, 0)
    }

    // How many grains may pass the neck. It goes up evenly, so the glass keeps time.
    let [pass, through, run] = [0, 0, 0]
    let phase: "still" | "turning" | "running" = "still"
    let side = 1
    const step = () => {
      const down = Math.PI / 2 - (s.turn * Math.PI) / 180
      let moved = 0
      const start = (Math.random() * COUNT) | 0
      for (let k = 0; k < COUNT; k++) {
        const n = (start + k * 397) % COUNT
        const i = at[n]
        const [x, y] = [i % GX, (i / GX) | 0]
        const way = Math.round(down / (Math.PI / 4) + (Math.random() - 0.5) * 0.9)
        const turn = Math.random() < 0.5 ? 1 : -1
        // Sand that cannot fall creeps sideways now and then, so it settles level.
        for (const t of Math.random() < 0.16 ? [0, turn, -turn, turn * 2] : [0, turn, -turn]) {
          const [dx, dy] = WAYS[(((way + t) % 8) + 8) % 8]
          const [nx, ny] = [x + dx, y + dy]
          if (nx < 0 || ny < 0 || nx >= GX || ny >= GY) continue
          const j = ny * GX + nx
          if (!room[j] || grid[j]) continue
          const crosses = y < NECK !== ny < NECK
          if (crosses) {
            if (phase !== "running" || pass < 1 || dy !== side) continue
            pass--
            through++
          }
          grid[j] = grid[i]
          grid[i] = 0
          at[n] = j
          moved++
          break
        }
      }
      return moved
    }
    let awake = false
    let quiet = 0
    let told = -1
    const tick = (_: number, delta: number) => {
      const ms = Math.min(50, delta)
      if (phase === "running") {
        run += ms / 1000
        const all = tell.current.seconds
        // The last grains need a moment to fall.
        pass = Math.min(COUNT, (run / (all - 0.5)) * COUNT) - through
        const rest = Math.max(1, Math.ceil(all - run))
        if (rest !== told) tell.current.setLeft((told = rest))
        if (run >= all) {
          phase = "still"
          pass = 0
          over()
          tell.current.done()
        }
      }
      let moved = 0
      for (let k = 0; k < (phase === "turning" ? 5 : 4); k++) moved += step()
      draw()
      quiet = moved < 60 && phase === "still" && !story?.isActive() && !hand.current ? quiet + 1 : 0
      if (quiet > 15) {
        awake = false
        gsap.ticker.remove(tick)
      }
    }
    const wake = () => {
      quiet = 0
      if (awake) return
      awake = true
      gsap.ticker.add(tick)
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    const play = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => build((story = gsap.timeline({ defaults: { immediateRender: false } }))))
      wake()
    }
    const over = () =>
      play((tl) => {
        // Time is up, and it lets you know.
        if (calm()) return
        tl.to(glass, { y: -7, duration: 0.14, ease: "power2.out" }, 0)
          .to(glass, { y: 0, duration: 0.7, ease: "bounce.out" }, 0.14)
          .to(el, { keyframes: { rotate: [0, -2.2, 2, -1.6, 1.1, -0.6, 0] }, duration: 0.6, ease: "none" }, 0)
      })
    const flip = (then: () => void) => {
      base += 180
      phase = "turning"
      play((tl) => {
        tl.to(s, { turn: base, duration: 0.95, ease: "back.inOut(1.25)" }, 0)
          .to(glass, { scale: 1.14, duration: 0.4, ease: "power2.out" }, 0)
          .to(glass, { scale: 1, duration: 0.5, ease: "back.out(2)" }, 0.5)
          .to(el, { rotate: -1.4, duration: 0.35, ease: "sine.inOut" }, 0.05)
          .to(el, { rotate: 0, duration: 0.9, ease: "elastic.out(1.2, 0.35)" }, 0.55)
          .call(then, [], 0.86)
        if (calm()) {
          tl.progress(1)
        }
      })
    }
    act.current = {
      start: () => {
        told = -1
        flip(() => {
          side = (base / 180) % 2 ? -1 : 1
          ;[pass, through, run] = [0, 0, 0]
          phase = "running"
        })
      },
      stop: () => flip(() => (phase = "still")),
      turn: (by) => {
        story?.kill()
        s.turn = base + by
        wake()
      },
      settle: () => play((tl) => tl.to(s, { turn: base, duration: 0.9, ease: "elastic.out(1, 0.45)" }, 0)),
    }
    draw()
    return () => {
      gsap.ticker.remove(tick)
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (state !== "done") return
    const t = setTimeout(() => setState("idle"), 2200)
    return () => clearTimeout(t)
  }, [state])

  const go = () => {
    if (state === "running") {
      setState("idle")
      act.current.stop()
      onCancel?.()
      return
    }
    setLeft(seconds)
    setState("running")
    act.current.start()
    onStart?.()
  }
  const text = state === "running" ? runningLabel(left) : state === "done" ? doneLabel : label
  const back = () => {
    const h = hand.current
    if (!h?.moved) return
    if (Math.abs(h.by) > 70) go()
    else act.current.settle()
  }
  const cap = (at: number) => (
    <g transform={`translate(0 ${at})`}>
      <ellipse cy={at < 0 ? 3.4 : -3.4} rx="17" ry="1.6" fill="#1d0e05" opacity="0.35" />
      <rect x="-23" y="-4" width="46" height="8" rx="3.4" fill={`url(#${id}-wood)`} />
      <path d="M-21 -2.6H21" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.3" />
      <path d="M-19 0.6C-8 -0.2 6 1.6 20 0.3M-14 2.2C-4 1.5 8 2.9 17 1.9" stroke="#3a1c0c" strokeWidth="0.5" fill="none" opacity="0.45" />
    </g>
  )
  return (
    <button
      ref={root}
      type="button"
      data-slot="sand-button"
      data-state={state}
      aria-label={text}
      onPointerDown={(e) => {
        hand.current = null
        const from = e.clientX - e.currentTarget.getBoundingClientRect().left
        if (e.button || state === "running" || Math.abs(from - GLASS) > 32) return
        hand.current = { x: e.clientX, moved: false, by: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h) return
        const by = e.clientX - h.x
        if (!h.moved && Math.abs(by) < 6) return
        h.moved = true
        h.by = gsap.utils.clamp(-150, 150, by * 1.5)
        act.current.turn(h.by)
      }}
      onPointerUp={back}
      onPointerCancel={() => {
        if (hand.current?.moved) act.current.settle()
        hand.current = null
      }}
      onClick={() => {
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) go()
      }}
      style={{ width: W, height: H }}
      className={cn("relative isolate my-3 inline-block touch-pan-y select-none rounded-full text-[17px] font-medium text-[#3a2a1c] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      {/* Unglazed clay. */}
      <span className="absolute inset-0 rounded-full bg-[linear-gradient(180deg,#efd9c4,#e2c3a8_55%,#d0aa8b)] shadow-[inset_0_1.5px_2px_rgb(255_250_242/0.85),inset_0_-7px_12px_-3px_rgb(110_60_30/0.35),0_2px_3px_rgb(90_50_25/0.25),0_16px_24px_-8px_rgb(90_50_25/0.42)]" />
      {/* A hollow for the glass to stand in. */}
      <span style={{ left: GLASS - 30 }} className="absolute top-[7px] h-[58px] w-[60px] rounded-full bg-[radial-gradient(circle_at_50%_30%,#a97c5c,#c89f80)] shadow-[inset_0_5px_9px_rgb(80_40_18/0.5),0_1px_1px_rgb(255_250_242/0.7)]" />
      {/* The shadow falls down, whichever way the glass is turned. */}
      <span aria-hidden="true" style={{ left: GLASS, top: H / 2 }} className="pointer-events-none absolute size-0 [filter:drop-shadow(0_6px_6px_rgb(60_30_12/0.35))]">
      <span data-glass="" className="absolute size-0">
        <svg viewBox="-28 -48 56 96" className="absolute -left-7 -top-12 h-24 w-14 overflow-visible">
          <defs>
            <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#a8663a" /><stop offset="0.45" stopColor="#7c4322" /><stop offset="1" stopColor="#4c2510" /></linearGradient>
            <linearGradient id={`${id}-post`}><stop stopColor="#7a5316" /><stop offset="0.35" stopColor="#ffe9ae" /><stop offset="0.6" stopColor="#c48f38" /><stop offset="1" stopColor="#6d4610" /></linearGradient>
            <linearGradient id={`${id}-back`}><stop stopColor="#fff" stopOpacity="0.62" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.28" /><stop offset="1" stopColor="#fff" stopOpacity="0.5" /></linearGradient>
          </defs>
          {[-20.5, 20.5].map((x) => <rect key={x} x={x - 1.2} y="-36" width="2.4" height="72" fill={`url(#${id}-post)`} />)}
          <path d={outline} fill={`url(#${id}-back)`} />
        </svg>
        <canvas width={GX} height={GY} style={{ width: GX * GRAIN, height: GY * GRAIN, left: (-GX * GRAIN) / 2, top: (-GY * GRAIN) / 2 }} className="absolute max-w-none" />
        <svg viewBox="-28 -48 56 96" className="absolute -left-7 -top-12 h-24 w-14 overflow-visible">
          <defs><filter id={`${id}-soft`} x="-100%" y="-20%" width="300%" height="140%"><feGaussianBlur stdDeviation="0.9" /></filter></defs>
          <path d={outline} fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.75" />
          <path d={outline} fill="none" stroke="#7d6a58" strokeWidth="0.6" opacity="0.5" />
          {/* One window, seen in both halves. */}
          {[-1, 1].map((k) => <path key={k} d={`M-11.5 ${k * 29}C-13 ${k * 23} -11 ${k * 17} -6.5 ${k * 11.5}`} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" filter={`url(#${id}-soft)`} />)}
          {[-1, 1].map((k) => <path key={k} d={`M13 ${k * 28}V${k * 21}`} fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" filter={`url(#${id}-soft)`} />)}
          {cap(-38)}
          {cap(38)}
        </svg>
      </span>
      </span>
      <span className="absolute inset-y-0 left-[88px] right-5 grid place-items-center tabular-nums [text-shadow:0_1px_0_rgb(255_248_238/0.55)]">
        <span key={state} className="ui-rise motion-reduce:animate-none">{text}</span>
      </span>
      <span role="status" className="sr-only">{state === "idle" ? "" : state === "done" ? doneLabel : runningLabel(seconds)}</span>
    </button>
  )
}
