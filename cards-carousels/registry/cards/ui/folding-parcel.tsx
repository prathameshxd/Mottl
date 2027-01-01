"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FoldingParcelProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** What the order comes to, such as "₹3,480". */
  total: string
  /** Who it goes to, and where, one line each. Printed on the label. */
  name: string
  address: string[]
  /** Small print on the label, such as the order number. */
  code?: string
  /** The order has been placed. */
  placed: boolean
  onPlace: () => void
  action?: string
  placedText?: string
}

/** The box, in units. The whole piece is 400 wide. */
const L = 184
const D = 128
const T = 62
const THICK = 3.2
/** The sides are a little lower, so that their ears lie under the lid. */
const SIDE = T - 4.6
const EAR = 52
const TUCK = 46
const ROLL = 52

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
/** A length that grows with the card. */
const u = (n: number) => `calc(var(--u) * ${n})`

type Joint = "left" | "right" | "earLeft" | "earRight" | "back" | "front" | "lid" | "tuck"
/** When each flap folds while the tape is pulled, and which way it turns. */
const folds: Record<Joint, { from: number; to: number; on?: Joint; axis: "X" | "Y"; sign: number; dx: number; dy: number }> = {
  left: { from: 0.02, to: 0.3, axis: "Y", sign: 1, dx: 1, dy: 0 },
  right: { from: 0.07, to: 0.35, axis: "Y", sign: -1, dx: -1, dy: 0 },
  back: { from: 0.2, to: 0.46, axis: "X", sign: -1, dx: 0, dy: 1 },
  front: { from: 0.27, to: 0.53, axis: "X", sign: 1, dx: 0, dy: -1 },
  earLeft: { from: 0.36, to: 0.58, on: "left", axis: "Y", sign: 1, dx: 1, dy: 0 },
  earRight: { from: 0.41, to: 0.63, on: "right", axis: "Y", sign: -1, dx: -1, dy: 0 },
  lid: { from: 0.56, to: 0.95, on: "back", axis: "X", sign: -1, dx: 0, dy: 1 },
  tuck: { from: 0.52, to: 0.8, on: "lid", axis: "X", sign: -1, dx: 0, dy: 1 },
}
const joints = Object.keys(folds) as Joint[]
/** Where the light comes from, seen from the box. */
const LAMP = [-0.52, 0.12, 0.84]

/** Cardboard: pressed fibres, darker flecks and the ridges that show through. */
function board(r: number, g: number, b: number) {
  const canvas = document.createElement("canvas")
  const size = (canvas.width = canvas.height = 480)
  const c = canvas.getContext("2d")!
  const image = c.createImageData(size, size)
  const grid = Array.from({ length: 4096 }, () => Math.random())
  const noise = (x: number, y: number) => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - ix, y - iy]
    const [s, t] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)]
    const at = (m: number, n: number) => grid[((m & 63) + ((n & 63) << 6)) & 4095]
    return mix(mix(at(ix, iy), at(ix + 1, iy), s), mix(at(ix, iy + 1), at(ix + 1, iy + 1), s), t)
  }
  for (let y = 0, o = 0; y < size; y++)
    for (let x = 0; x < size; x++, o += 4) {
      const ridge = Math.sin((x / size) * Math.PI * 2 * 34) * 0.011
      const k = 1 + (noise(x / 70, y / 52) - 0.5) * 0.085 + (noise(x / 9, y / 3) - 0.5) * 0.075 + (noise(x / 1.4, y / 1.4) - 0.5) * 0.075 + ridge
      image.data[o] = r * k
      image.data[o + 1] = g * k
      image.data[o + 2] = b * k
      image.data[o + 3] = 255
    }
  c.putImageData(image, 0, 0)
  for (let i = 0; i < 900; i++) {
    const [x, y, a] = [Math.random() * size, Math.random() * size, Math.random() * 6.3]
    const long = 3 + Math.random() * 11
    c.strokeStyle = Math.random() > 0.45 ? `rgba(74,42,14,${0.05 + Math.random() * 0.13})` : `rgba(255,236,204,${0.06 + Math.random() * 0.16})`
    c.lineWidth = 0.5 + Math.random() * 0.7
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + Math.cos(a) * long * 0.5 + 2, y + Math.sin(a) * long * 0.5, x + Math.cos(a + 0.5) * long, y + Math.sin(a + 0.5) * long)
    c.stroke()
  }
  return canvas.toDataURL("image/jpeg", 0.86)
}
let sheets: [outside: string, inside: string] | null = null

const edges = {
  top: { top: 0, left: 0, width: "100%", height: u(THICK), transformOrigin: "top", transform: `translateZ(${u(THICK / 2)}) rotateX(-90deg)` },
  bottom: { bottom: 0, left: 0, width: "100%", height: u(THICK), transformOrigin: "bottom", transform: `translateZ(${u(THICK / 2)}) rotateX(90deg)` },
  left: { top: 0, left: 0, height: "100%", width: u(THICK), transformOrigin: "left", transform: `translateZ(${u(THICK / 2)}) rotateY(90deg)` },
  right: { top: 0, right: 0, height: "100%", width: u(THICK), transformOrigin: "right", transform: `translateZ(${u(THICK / 2)}) rotateY(-90deg)` },
} satisfies Record<string, React.CSSProperties>
type Edge = keyof typeof edges
const crease: Record<Edge, string> = { top: "180deg", bottom: "0deg", left: "90deg", right: "270deg" }

/** One panel of the sheet, with two faces and the edges that were cut. `hinge` is the side it folds on. */
function Flap({ part, w, h, hinge, cut, style, round, out, children }: { part: Joint | "base"; w: number; h: number; hinge?: Edge; cut: Edge[]; style?: React.CSSProperties; round?: string; out?: React.ReactNode; children?: React.ReactNode }) {
  const line = hinge && `linear-gradient(${crease[hinge]}, rgb(70 38 12 / 0.34), rgb(255 232 196 / 0.3) ${u(2)}, transparent ${u(5)})`
  const face = (inside: boolean): React.CSSProperties => ({
    borderRadius: round,
    backfaceVisibility: "hidden",
    backgroundColor: inside ? "#cba676" : "#bb8f5e",
    backgroundImage: [line, `var(--${inside ? "in" : "out"})`].filter(Boolean).join(", "),
    backgroundSize: `100% 100%, ${u(240)}`,
    backgroundPosition: `0 0, ${u(part.length * 23)} ${u(part.charCodeAt(0) * 7)}`,
    transform: inside ? `translateZ(${u(THICK / 2)})` : `translateZ(${u(-THICK / 2)}) rotateX(180deg)`,
  })
  return (
    <div data-part={part} className="absolute" style={{ width: u(w), height: u(h), transformStyle: "preserve-3d", transformOrigin: hinge, ...style }}>
      <div data-in={part} className="absolute overflow-hidden" style={{ ...face(true), inset: u(-0.35) }}>
        <div data-dark="" className="absolute inset-0 bg-[#2a1404] opacity-0" />
      </div>
      <div data-out={part} className="absolute overflow-hidden" style={{ ...face(false), inset: u(-0.35) }}>
        {out}
        <div data-dark="" className="absolute inset-0 bg-[#2a1404] opacity-0" />
      </div>
      {cut.map((side) => (
        <div key={side} className="absolute" style={{ ...edges[side], backgroundColor: "#a67a4b", backgroundImage: `repeating-linear-gradient(${side === "left" || side === "right" ? "180deg" : "90deg"}, #cda577 0, #cda577 ${u(1.7)}, #94693d ${u(2.6)}, #94693d ${u(3.4)}, #cda577 ${u(4.6)})` }} />
      ))}
      {children}
    </div>
  )
}

const ink = "rgb(58 32 12 / 0.74)"
/** This way up, and mind the glass. Printed on the side. */
const Marks = () => (
  <svg viewBox="0 0 60 30" fill="none" stroke={ink} strokeWidth="2.6" aria-hidden="true" className="absolute" style={{ width: u(66), left: "50%", top: "50%", transform: "translate(-50%,-50%) rotate(-90deg)" }}>
    <path d="M8 24V8M3.5 12.5 8 7l4.5 5.5M22 24V8M17.500 12.500 22 7l4.500 5.500M2 27.500h26" />
    <path d="M40 5h12c0 8-1.500 12-6 12s-6-4-6-12ZM46 17v9M41 27h10" />
  </svg>
)
/** Made from the code on the label, so it is always the same one. */
const Bars = ({ code }: { code: string }) => {
  let x = 0
  const bars = Array.from({ length: 30 }, (_, i) => {
    const n = (code.charCodeAt(i % code.length) * (i + 7)) % 5
    const bar = { x, w: 0.8 + (n % 3) * 0.7 }
    x += bar.w + 0.9 + (n > 2 ? 1 : 0)
    return bar
  })
  return (
    <svg viewBox={`0 0 ${x} 16`} preserveAspectRatio="none" aria-hidden="true" className="w-full" style={{ height: u(17) }}>
      {bars.map((bar, i) => <rect key={i} x={bar.x} width={bar.w} height="16" fill="#17130f" />)}
    </svg>
  )
}
const tapeLook = "linear-gradient(90deg, rgb(255 236 200 / 0.26), rgb(255 255 255 / 0) 18%, rgb(255 255 255 / 0.2) 46%, rgb(255 255 255 / 0) 62%, rgb(60 28 4 / 0.16)), rgb(176 112 46 / 0.8)"

/** Pull the tape across to order, and a flat sheet of cardboard folds itself into the parcel as you go. */
export function FoldingParcel({ total, name, address, code = "", placed, onPlace, action = "Pull to order", placedText = "Order placed", className, style, ...props }: FoldingParcelProps) {
  const root = React.useRef<HTMLElement>(null)
  const act = React.useRef({ grab: (_x: number) => {}, pull: (_x: number) => {}, drop: () => {}, go: () => {}, set: (_placed: boolean) => {} })
  const tell = React.useRef(onPlace)
  const begun = React.useRef(placed)
  React.useEffect(() => {
    tell.current = onPlace
  })

  React.useEffect(() => {
    const el = root.current!
    const get = (part: string) => el.querySelector<HTMLElement>(`[data-part="${part}"]`)!
    const quiet = calm()
    sheets ??= [board(196, 151, 101), board(211, 173, 126)]
    el.style.setProperty("--out", `url(${sheets[0]})`)
    el.style.setProperty("--in", `url(${sheets[1]})`)
    const parts = joints.map((key) => ({ key, el: get(key), inside: el.querySelector<HTMLElement>(`[data-in="${key}"] > [data-dark]`)!, outside: el.querySelector<HTMLElement>(`[data-out="${key}"] > [data-dark]`)! }))
    const base = el.querySelector<HTMLElement>('[data-in="base"] > [data-dark]')!
    const [world, cast, flat, roll, strip, lidTape, frontTape, label, words, rail] = ["world", "cast", "flat", "roll", "strip", "lid-tape", "front-tape", "label", "words", "rail"].map(get)

    const done = begun.current
    /** How far the tape is pulled, where it is going, and everything after the last of it. */
    const s = { pull: done ? 1 : 0, want: done ? 1 : 0, seal: done ? 1 : 0, stick: done ? 1 : 0, turn: 0, jump: 0, lift: 0 }
    const angle = Object.fromEntries(joints.map((key) => [key, { at: done ? 1 : 0, speed: 0 }])) as Record<Joint, { at: number; speed: number }>
    const view = { at: done ? 1 : 0, speed: 0 }
    let [over, auto, hand] = [done, false, null as null | number]
    let [frame, last, room] = [0, 0, 1]

    const paint = () => {
      const turned = (key: Joint): number => angle[key].at * 90 + (folds[key].on ? turned(folds[key].on!) : 0)
      for (const p of parts) {
        const f = folds[p.key]
        // A lid that is pushed shut stops at the box.
        p.el.style.transform = `rotate${f.axis}(${(f.sign * Math.min(angle[p.key].at, 1.012) * (p.key === "tuck" ? 98 : 90)).toFixed(2)}deg)`
        const a = (turned(p.key) * Math.PI) / 180
        const facing = f.dx * Math.sin(a) * LAMP[0] + f.dy * Math.sin(a) * LAMP[1] + Math.cos(a) * LAMP[2]
        p.inside.style.opacity = (0.56 * (1 - clamp(0.12 + facing)) + 0.1 * view.at).toFixed(3)
        p.outside.style.opacity = (0.5 * (1 - clamp(0.14 - facing))).toFixed(3)
      }
      const closed = ease(0, 1, (angle.left.at + angle.right.at + angle.front.at + angle.back.at) / 4)
      base.style.opacity = (0.03 + closed * 0.3 + angle.lid.at * 0.3).toFixed(3)
      // Shut, the tuck is inside the box.
      parts.at(-1)!.el.style.visibility = angle.lid.at > 0.97 ? "hidden" : ""
      const v = view.at
      // It steps back while the lid stands up.
      const tall = Math.sin(Math.PI * clamp(v)) ** 1.4
      world.style.transform = `translate3d(${u(mix(-7, 0, v))}, ${u(mix(13, 30, v) + tall * 42)}, 0) rotateX(${mix(49, 57, v).toFixed(2)}deg) rotateZ(${(mix(-27, -37, v) + s.turn).toFixed(2)}deg) scale3d(${[1, 1, 1].map(() => (mix(0.88, 1.3, v) - tall * 0.27).toFixed(4)).join(",")}) translate3d(0, ${u(mix(58, 0, v))}, ${u(mix(0, -12, v) + s.lift)})`
      const near = 1 - clamp(s.lift / 60) * 0.5
      cast.style.opacity = (closed * 0.62 * near).toFixed(3)
      cast.style.transform = `translate3d(${u(closed * 24 + s.lift * 0.5)}, ${u(closed * 3)}, ${u(-THICK / 2 - 0.6 - s.lift)}) scale(${(1 + s.lift / 260).toFixed(3)})`
      flat.style.opacity = (clamp(1 - closed * 2.4) * 0.5).toFixed(3)
      // The tape on the rail, then on the box.
      const along = s.pull * (room - ROLL)
      roll.style.transform = `translate3d(${u(along + ease(0, 0.55, s.seal) * 130)}, 0, 0)`
      roll.style.setProperty("--spin", `${((along * 1.9) % 46).toFixed(1)}%`)
      roll.style.opacity = (1 - ease(0.1, 0.5, s.seal)).toFixed(3)
      strip.style.clipPath = `inset(0 calc(100% - ${u(along + ROLL * 0.5)}) 0 0)`
      strip.style.opacity = (1 - ease(0, 0.4, s.seal)).toFixed(3)
      words.style.opacity = (1 - ease(0, 0.3, s.pull) * (over ? 1 : 0.999)).toFixed(3)
      rail.style.opacity = (1 - ease(0.25, 0.7, s.seal)).toFixed(3)
      lidTape.style.clipPath = `inset(0 0 ${(100 - ease(0.2, 0.62, s.seal) * 100).toFixed(1)}% 0)`
      frontTape.style.clipPath = `inset(0 0 ${(100 - ease(0.58, 0.78, s.seal) * 100).toFixed(1)}% 0)`
      const down = ease(0, 1, s.stick)
      label.style.opacity = clamp(s.stick * 5).toFixed(3)
      label.style.transform = `rotate(${mix(-9, -2.4, down).toFixed(2)}deg) scale(${mix(1.9, 1, down).toFixed(3)})`
    }

    const move = (dt: number) => {
      if (auto) s.want = Math.min(1, s.want + dt * 0.62)
      else if (hand === null && !over) s.want += (0 - s.want) * (1 - Math.exp(-dt * 5))
      const before = s.pull
      s.pull += (s.want - s.pull) * (1 - Math.exp(-dt * (hand === null ? 14 : 28)))
      for (const key of joints) {
        const f = folds[key]
        const a = angle[key]
        const to = ease(f.from, f.to, s.pull)
        // Cardboard is stiff: it follows with a little spring of its own.
        for (let i = 0; i < 2; i++) {
          a.speed += ((to - a.at) * 340 - a.speed * 23) * (dt / 2)
          a.at += a.speed * (dt / 2)
        }
        if (a.at > 1 && a.speed > 0) {
          a.at = 1
          a.speed *= -0.22
        }
        a.at = Math.max(-0.01, a.at)
      }
      view.speed += ((ease(0.05, 0.85, s.pull) - view.at) * 60 - view.speed * 14) * dt
      view.at += view.speed * dt
      if (!over && s.pull > 0.985) {
        over = true
        auto = false
        hand = null
        s.want = 1
        navigator.vibrate?.(14)
        tell.current()
      }
      if (over) {
        const was = s.seal
        s.seal = Math.min(1, s.seal + dt * 1.15)
        if (s.seal > 0.72 && s.stick < 1) {
          const held = s.stick
          s.stick = Math.min(1, s.stick + dt * 5.2)
          if (held < 1 && s.stick === 1) {
            // The label lands, and the box feels it.
            s.jump = 118
            navigator.vibrate?.(20)
          }
        }
        if (was === 1 && s.stick === 1) s.seal = 1
      }
      if (s.jump || s.lift) {
        s.jump -= 620 * dt
        s.lift += s.jump * dt
        if (s.lift < 0) {
          s.lift = 0
          s.jump = s.jump < -70 ? -s.jump * 0.3 : 0
        }
        s.turn = s.lift * 0.12
      }
      const still = Math.abs(s.pull - before) < 1e-5 && hand === null && !auto && (!over || (s.seal === 1 && s.stick === 1)) && !s.lift && !s.jump && Math.abs(view.speed) < 1e-3 && joints.every((key) => Math.abs(angle[key].speed) < 1e-3)
      return !still
    }
    const loop = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.032)
      last = now
      const busy = move(dt)
      paint()
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const jumpTo = (to: number) => {
      s.pull = s.want = s.seal = s.stick = to
      s.lift = s.jump = s.turn = 0
      view.at = to
      view.speed = 0
      over = to === 1
      auto = false
      for (const key of joints) angle[key] = { at: to, speed: 0 }
      paint()
    }
    const measure = () => {
      room = (rail.clientWidth / (el.clientWidth || 1)) * 400
      paint()
    }
    const unit = () => 400 / (el.clientWidth || 400)
    let from = 0
    act.current = {
      grab: (x) => {
        if (over || auto || quiet) return
        hand = x
        from = s.want
        wake()
      },
      pull: (x) => {
        if (hand === null) return
        s.want = clamp(from + ((x - hand) * unit()) / (room - ROLL))
        wake()
      },
      drop: () => {
        if (hand === null) return
        hand = null
        // Nearly shut, it does the rest. Otherwise it opens out again.
        if (s.want > 0.8) auto = true
        wake()
      },
      go: () => {
        if (over || auto) return
        if (quiet) {
          jumpTo(1)
          tell.current()
          return
        }
        auto = true
        wake()
      },
      set: (next) => {
        if (next === over) return
        if (!next) {
          over = false
          s.seal = s.stick = 0
          s.want = 0
          if (quiet) jumpTo(0)
          else wake()
        } else if (quiet) jumpTo(1)
        else {
          auto = true
          wake()
        }
      },
    }
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    measure()
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  React.useEffect(() => act.current.set(placed), [placed])

  const soft = { background: "#1d0d02", position: "absolute" } satisfies React.CSSProperties
  return (
    <section ref={root} data-slot="folding-parcel" className={cn("relative w-full max-w-[25rem] select-none", className)} style={{ containerType: "inline-size", ...style }} {...props}>
      <div style={{ "--u": "calc(100cqw / 400)" } as React.CSSProperties}>
        <div aria-hidden="true" className="relative" style={{ height: u(366), perspective: u(1150), perspectiveOrigin: "50% 36%" }}>
          <div data-part="world" className="absolute left-1/2 top-1/2" style={{ transformStyle: "preserve-3d" }}>
            <div data-part="cast" style={{ ...soft, width: u(L + 12), height: u(D + 10), left: u(-L / 2 - 4), top: u(-D / 2 - 5), filter: `blur(${u(13)})`, opacity: 0, borderRadius: u(10) }} />
            <div data-part="flat" className="absolute" style={{ filter: `blur(${u(4.5)})`, transform: `translate3d(${u(3)}, ${u(4)}, ${u(-THICK / 2 - 0.6)})`, opacity: 0.5 }}>
              <div style={{ ...soft, width: u(L + (T + EAR) * 2), height: u(D), left: u(-L / 2 - T - EAR), top: u(-D / 2) }} />
              <div style={{ ...soft, width: u(L), height: u(D * 2 + T * 2 + TUCK), left: u(-L / 2), top: u(-D * 1.5 - T - TUCK) }} />
            </div>
            <div className="absolute" style={{ transformStyle: "preserve-3d", left: u(-L / 2), top: u(-D / 2) }}>
              <Flap part="base" w={L} h={D} cut={[]}>
                <Flap part="left" w={SIDE} h={D} hinge="right" cut={["top", "bottom"]} style={{ right: "100%", top: 0 }} out={<Marks />}>
                  <Flap part="earLeft" w={EAR} h={D - 8} hinge="right" cut={["top", "bottom", "left"]} style={{ right: "100%", top: u(4) }} round={`${u(9)} 0 0 ${u(9)}`} />
                </Flap>
                <Flap part="right" w={SIDE} h={D} hinge="left" cut={["top", "bottom"]} style={{ left: "100%", top: 0 }}>
                  <Flap part="earRight" w={EAR} h={D - 8} hinge="left" cut={["top", "bottom", "right"]} style={{ left: "100%", top: u(4) }} round={`0 ${u(9)} ${u(9)} 0`} />
                </Flap>
                <Flap part="front" w={L} h={T} hinge="top" cut={["left", "right", "bottom"]} style={{ left: 0, top: "100%" }} out={<div data-part="front-tape" className="absolute left-1/2 top-0 -translate-x-1/2" style={{ width: u(34), height: u(27), background: tapeLook }} />} />
                <Flap part="back" w={L} h={T} hinge="bottom" cut={["left", "right"]} style={{ left: 0, bottom: "100%" }}>
                  <Flap
                    part="lid"
                    w={L}
                    h={D - 1.5}
                    hinge="bottom"
                    cut={["left", "right"]}
                    style={{ left: 0, bottom: "100%" }}
                    out={
                      <>
                        <div data-part="lid-tape" className="absolute left-1/2 top-0 h-full -translate-x-1/2" style={{ width: u(34), background: tapeLook }} />
                        <div data-part="label" className="absolute bg-[#fbf9f4] text-left leading-tight text-[#17130f] opacity-0" style={{ left: u(18), top: u(16), width: u(118), padding: `${u(8)} ${u(9)}`, borderRadius: u(2.5), boxShadow: `0 ${u(1)} ${u(2.5)} rgb(50 24 4 / 0.4)` }}>
                          <p className="truncate font-bold" style={{ fontSize: u(12.5) }}>{name}</p>
                          {address.map((line) => <p key={line} className="truncate font-medium" style={{ fontSize: u(9.5) }}>{line}</p>)}
                          {code && <div style={{ marginTop: u(6) }}><Bars code={code} /><p className="font-semibold tracking-wide" style={{ fontSize: u(7.5), marginTop: u(2) }}>{code}</p></div>}
                        </div>
                      </>
                    }
                  >
                    <Flap part="tuck" w={L - 10} h={TUCK} hinge="bottom" cut={["left", "right", "top"]} style={{ left: u(5), bottom: "100%" }} round={`${u(12)} ${u(12)} 0 0`} />
                  </Flap>
                </Flap>
              </Flap>
            </div>
          </div>
        </div>
        <div className="relative mx-auto" style={{ width: u(340), height: u(60) }}>
          <div data-part="rail" className="absolute inset-0 overflow-hidden bg-foreground/[0.07] shadow-[inset_0_1px_3px_rgb(0_0_0/0.16)]" style={{ borderRadius: u(14) }}>
            <p data-part="words" aria-hidden="true" className="absolute inset-0 grid place-items-center font-semibold text-foreground" style={{ paddingLeft: u(ROLL), fontSize: `max(15px, ${u(17)})` }}>
              <span>{action} <span className="tabular-nums">{total}</span></span>
            </p>
            <div data-part="strip" className="absolute inset-y-[7%] left-0 w-full" style={{ background: `repeating-linear-gradient(90deg, rgb(255 244 220 / 0.05) 0 ${u(3)}, rgb(70 32 4 / 0.05) ${u(5)} ${u(8)}), linear-gradient(180deg, rgb(255 240 210 / 0.3), rgb(255 255 255 / 0) 22%, rgb(255 255 255 / 0.13) 52%, rgb(60 28 4 / 0.13)), rgb(180 117 50 / 0.94)`, clipPath: "inset(0 100% 0 0)" }} />
          </div>
          <button
            type="button"
            data-part="roll"
            disabled={placed}
            aria-label={`${action}, ${total}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              act.current.grab(e.clientX)
            }}
            onPointerMove={(e) => act.current.pull(e.clientX)}
            onPointerUp={() => act.current.drop()}
            onPointerCancel={() => act.current.drop()}
            onClick={(e) => {
              if (!e.detail || calm()) act.current.go()
            }}
            className="absolute left-0 top-0 h-full cursor-grab touch-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            style={{ width: u(ROLL), borderRadius: u(5) }}
          >
            {/* The roll from above: a card core at both ends, and tape wound round it. */}
            <span className="absolute -inset-y-[5%] inset-x-[14%]" style={{ borderRadius: u(3), background: "linear-gradient(90deg, #6d4a2a, #d6b184 34%, #e8cba2 48%, #b98d5c 74%, #5f3e20)" }} />
            <span
              className="absolute inset-y-[3%] inset-x-0"
              style={{
                borderRadius: u(4),
                background: "linear-gradient(90deg, rgb(40 16 0 / 0.62), rgb(40 16 0 / 0) 24%, rgb(255 236 204 / 0.5) 37%, rgb(255 236 204 / 0.06) 50%, rgb(40 16 0 / 0) 64%, rgb(40 16 0 / 0.66)), linear-gradient(90deg, transparent calc(24% + var(--spin, 0%)), rgb(60 26 2 / 0.4) calc(25% + var(--spin, 0%)), transparent calc(27% + var(--spin, 0%))), #a96a2b",
                boxShadow: `0 ${u(6)} ${u(11)} rgb(40 18 2 / 0.38), ${u(3)} 0 ${u(8)} rgb(40 18 2 / 0.25)`,
              }}
            />
          </button>
          <p role="status" className={cn("pointer-events-none absolute inset-0 grid place-items-center font-semibold text-foreground transition-[opacity,translate] delay-500 duration-500 motion-reduce:transition-none", !placed && "translate-y-2 opacity-0 delay-0")} style={{ fontSize: `max(16px, ${u(20)})` }}>{placed ? placedText : ""}</p>
        </div>
      </div>
    </section>
  )
}
