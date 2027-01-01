"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface CrushButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  crushed: boolean
  onCrushedChange: (crushed: boolean) => void
  offLabel: string
  onLabel: string
  /** The size before and after. The press counts from one to the other as it comes down. */
  from: number
  to: number
  format?: (size: number) => string
}

const W = 284
const H = 190
/** Where the block stands, and how high it is, whole and crushed. */
const FLOOR = 172
const WHOLE = 76
const FLAT = 27
/** Where the head waits. */
const REST = 84
const MID = W / 2
/** The block's picture has room around it, for when it bulges. */
const PW = 268
const PH = WHOLE + 14
const SIDE = 106
const FOLDS = 4
const SHARP = 2
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const plain = (size: number) => `${size.toFixed(1)} MB`

/** Paints the tin. It starts as a smooth enamelled block, and folds up like one as it gets lower. */
function tin(ink: CanvasRenderingContext2D) {
  const [w, h] = [PW * SHARP, PH * SHARP]
  const picture = ink.createImageData(w, h)
  const px = picture.data
  const wave = new Float32Array(w)
  const dent = Array.from({ length: FOLDS + 3 }, () => new Float32Array(w))
  const slope = Array.from({ length: FOLDS + 3 }, () => new Float32Array(w))
  for (let i = 0; i < w; i++) {
    const u = i / SHARP
    wave[i] = 0.24 * Math.sin(u * 0.043 + 1.3) + 0.15 * Math.sin(u * 0.101 + 4) + 0.07 * Math.sin(u * 0.27)
    dent.forEach((d, n) => {
      const [a, b] = [u * 0.085 + n * 2.3, u * 0.21 + n * 4.1]
      d[i] = Math.sin(a) + 0.45 * Math.sin(b)
      slope[n][i] = 0.085 * Math.cos(a) + 0.095 * Math.cos(b)
    })
  }
  const out = [3, -5, 4, -2, 5, -4, 2, 3]
  return (high: number, strain: number) => {
    const fold = gsap.utils.clamp(0, 1, (WHOLE - high) / (WHOLE - FLAT))
    const top = PH - high
    const each = high / FOLDS
    const deep = 7.5 * Math.pow(fold, 0.7)
    const round = Math.min(13 - fold * 7, high / 2)
    px.fill(0)
    for (let j = 0; j < h; j++) {
      const y = (j + 0.5) / SHARP - top
      if (y < 0 || y > high) continue
      const v = y / high
      const near = Math.min(y, high - y)
      const corner = near < round ? round - Math.sqrt(round * round - (round - near) ** 2) : 0
      const belly = Math.sin(Math.PI * v) * (strain * 7 + fold * 3) - corner
      const lid = Math.exp(-y / 2.4)
      const foot = Math.exp(-(high - y) / 5)
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / SHARP - PW / 2
        const at = v * FOLDS + wave[i] * fold + 1
        const n = at | 0
        const f = at - n
        const ridge = 1 - (2 * f - 1) ** 2
        const wide = SIDE + belly + fold * (ridge * 5 + (u < 0 ? out[n] : out[n + 2]))
        const inside = wide - Math.abs(u)
        if (inside <= -0.5) continue
        // Which way the metal faces here.
        const edge = inside < 12 ? (1 - inside / 12) ** 2 : 0
        const nx = (u < 0 ? -1 : 1) * edge * 1.2 - slope[n][i] * 6 * fold
        const ny = ((2 * f - 1) * 4 * deep) / Math.max(5, each) / 2.6 + (foot - lid * 1.2) * 0.9
        const nz = 1 / Math.sqrt(nx * nx + ny * ny + 1)
        const light = Math.max(0, (-nx * 0.32 - ny * 0.66 + 0.68) * nz)
        const shine = Math.pow(Math.max(0, (-nx * 0.2 - ny * 0.46 + 0.86) * nz), 46)
        const crease = fold * Math.exp(-ridge * 9)
        // The enamel chips off along the sharpest folds.
        const chip = fold > 0.35 && ridge < 0.16 && dent[(n + 2) % dent.length][i] > 0.62 ? 1 : 0
        const shade = (0.3 + light * 0.98) * (1 - crease * 0.62)
        const k = (j * w + i) * 4
        px[k] = (chip ? 188 : 214) * shade + shine * 205
        px[k + 1] = (chip ? 184 : 62) * shade + shine * 190
        px[k + 2] = (chip ? 180 : 40) * shade + shine * 176
        px[k + 3] = Math.min(1, inside + 0.5) * 255
      }
    }
    ink.putImageData(picture, 0, 0)
  }
}

/** Compress a file. A hydraulic press comes down and folds the block to its new size. Pull the head down by hand, or press. */
export function CrushButton({ crushed, onCrushedChange, offLabel, onLabel, from, to, format = plain, className, ...props }: CrushButtonProps) {
  const id = React.useId()
  const root = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(crushed)
  const act = React.useRef({ go: (_: boolean) => {}, pull: (_: number) => {}, drop: () => {} })
  const hand = React.useRef<{ y: number; by: number; moved: boolean; done: boolean } | null>(null)
  const size = React.useRef({ from, to, format })
  React.useLayoutEffect(() => {
    size.current = { from, to, format }
  })

  React.useLayoutEffect(() => {
    const el = root.current
    const ink = el?.querySelector("canvas")?.getContext("2d")
    if (!el || !ink) return
    const part = <T extends Element = HTMLElement>(name: string) => el.querySelector<T>(`[data-${name}]`)!
    const [head, needle, off, on, meter, shade] = [part<SVGGElement>("head"), part<SVGGElement>("needle"), part("off"), part("on"), part("meter"), part("shade")]
    const bits = [...el.querySelectorAll<HTMLElement>("[data-bit]")]
    const paint = tin(ink)
    const s = { head: REST, high: shown.current ? FLAT : WHOLE, strain: 0, load: 0 }
    let last = ""
    const draw = () => {
      // The head can never be inside the block: it pushes the block, or the block pushes it.
      const face = Math.min(s.head, FLOOR - s.high)
      head.setAttribute("transform", `translate(0 ${face.toFixed(2)})`)
      needle.setAttribute("transform", `rotate(${(-120 + s.load * 230).toFixed(1)})`)
      const now = `${s.high.toFixed(1)} ${s.strain.toFixed(2)}`
      if (now !== last) {
        last = now
        paint(s.high, s.strain)
        const middle = FLOOR - s.high / 2
        off.style.transform = `translateY(${middle}px) translateY(-50%) scaleY(${(s.high / WHOLE).toFixed(3)})`
        shade.style.transform = `scaleX(${1 + s.strain * 0.04 + (1 - s.high / WHOLE) * 0.08})`
        const gone = gsap.utils.clamp(0, 1, (WHOLE - s.high) / (WHOLE - FLAT))
        meter.textContent = size.current.format(size.current.from + (size.current.to - size.current.from) * gone)
      }
    }
    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => {
        const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
        build(tl)
        if (calm()) {
          tl.progress(1)
          draw()
        }
      })
    }
    /** While it is under the head, the block is as high as the head lets it be. */
    const squeeze = () => void (s.high = Math.min(s.high, FLOOR - s.head))
    const burst = () => {
      if (calm()) return
      bits.forEach((bit, i) => {
        const way = i % 2 ? 1 : -1
        const x = MID + way * gsap.utils.random(84, 112)
        const y = FLOOR - gsap.utils.random(8, 44)
        scope.add(() => {
          gsap.killTweensOf(bit)
          gsap.timeline()
            .set(bit, { x, y, opacity: 1, scale: gsap.utils.random(0.5, 1.2), rotation: gsap.utils.random(0, 360) })
            .to(bit, { x: x + way * gsap.utils.random(20, 78), duration: 0.9, ease: "power2.out", rotation: `+=${gsap.utils.random(-500, 500)}` }, 0)
            .to(bit, { y: y - gsap.utils.random(6, 46), duration: 0.26, ease: "power2.out" }, 0)
            .to(bit, { y: FLOOR + 14, duration: 0.5, ease: "bounce.out" }, 0.26)
            .to(bit, { opacity: 0, duration: 0.35 }, 0.95)
        })
      })
    }
    act.current = {
      go: (down) =>
        run((tl) => {
          if (!down) {
            // It gathers itself, and bangs back into shape.
            tl.to(s, { high: FLAT - 6, strain: 0.6, duration: 0.18, ease: "power2.out" }, 0)
              .to(s, { high: WHOLE, duration: 0.95, ease: "elastic.out(1, 0.42)" }, 0.18)
              .to(s, { strain: 0, duration: 0.6, ease: "elastic.out(1.4, 0.4)" }, 0.24)
              .to(s, { head: REST, load: 0, duration: 0.5, ease: "power2.out" }, 0)
              .to(on, { autoAlpha: 0, filter: "blur(4px)", duration: 0.16 }, 0)
              .to(off, { autoAlpha: 1, filter: "blur(0px)", duration: 0.3 }, 0.28)
            return
          }
          const touch = FLOOR - WHOLE
          // The head drops, takes the load, and nothing gives. Then everything does.
          tl.to(s, { head: Math.max(touch, s.head), duration: s.head < touch ? 0.26 : 0.01, ease: "power2.in" }, 0)
            .to(el, { keyframes: { y: [0, 1.6, 0] }, duration: 0.16 }, 0.26)
            .to(s, { head: `+=${10}`, duration: 0.72, ease: "power1.out", onUpdate: squeeze }, 0.28)
            .to(s, { strain: 1, duration: 0.72, ease: "power2.in" }, 0.28)
            .to(s, { load: 0.86, duration: 0.72, ease: "power2.out" }, 0.28)
            .to(el, { keyframes: { x: [0, 0.4, -0.5, 0.7, -0.8, 1, -1.1, 1.2, -1.2, 1.3, 0] }, duration: 0.72, ease: "none" }, 0.28)
            .call(burst, [], 1)
            .to(s, { head: FLOOR - FLAT - 10, duration: 0.13, ease: "power2.in", onUpdate: squeeze }, 1)
            .to(s, { strain: 0.25, load: 0.35, duration: 0.13 }, 1)
            .to(el, { y: 4, duration: 0.06, ease: "power2.out" }, 1.1)
            .to(el, { y: 0, duration: 0.6, ease: "elastic.out(1.1, 0.35)" }, 1.16)
            .to(off, { autoAlpha: 0, duration: 0.1 }, 1.02)
            // One more squeeze, to be sure.
            .to(s, { head: FLOOR - FLAT + 5, duration: 0.5, ease: "power3.out", onUpdate: squeeze }, 1.16)
            .to(s, { load: 1, duration: 0.45, ease: "power2.out" }, 1.16)
            .to(el, { keyframes: { x: [0, 0.6, -0.7, 0.6, -0.5, 0.4, 0] }, duration: 0.45, ease: "none" }, 1.18)
            .to(s, { head: REST, duration: 0.7, ease: "power2.inOut" }, 1.74)
            .to(s, { load: 0, duration: 0.5, ease: "power2.inOut" }, 1.74)
            .to(s, { high: FLAT, strain: 0, duration: 0.7, ease: "elastic.out(1.2, 0.35)" }, 1.78)
            .fromTo(on, { autoAlpha: 0, filter: "blur(5px)", y: 14 }, { autoAlpha: 1, filter: "blur(0px)", y: 0, duration: 0.6, ease: "back.out(1.8)" }, 2.12)
        }),
      pull: (by) => {
        story?.kill()
        // Free until it touches, and very stiff after that.
        const free = FLOOR - (shown.current ? FLAT : WHOLE) - REST
        s.head = REST + Math.min(by, free) + Math.max(0, by - free) * 0.2
        if (!shown.current) {
          const press = gsap.utils.clamp(0, 1, (by - free) / 60)
          s.high = Math.min(WHOLE, FLOOR - s.head)
          s.strain = press
          s.load = press * 0.8
        } else s.head = Math.min(s.head, FLOOR - FLAT)
        draw()
      },
      drop: () =>
        run((tl) => {
          tl.to(s, { head: REST, load: 0, duration: 0.5, ease: "back.out(1.6)" }, 0)
            .to(s, { high: shown.current ? FLAT : WHOLE, strain: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" }, 0)
        }),
    }
    gsap.set(off, { autoAlpha: shown.current ? 0 : 1 })
    gsap.set(on, { autoAlpha: shown.current ? 1 : 0 })
    draw()
    return () => {
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (shown.current === crushed) return
    shown.current = crushed
    act.current.go(crushed)
  }, [crushed])

  const drop = () => {
    if (hand.current?.moved && !hand.current.done) act.current.drop()
  }
  const steel = `url(#${id}-steel)`
  return (
    <button
      ref={root}
      type="button"
      data-slot="crush-button"
      aria-pressed={crushed}
      aria-label={crushed ? onLabel : offLabel}
      onPointerDown={(e) => {
        hand.current = null
        if (e.button) return
        hand.current = { y: e.clientY, by: 0, moved: false, done: false }
        // Only the head can be pulled, so a page still scrolls from everywhere else.
        if (e.clientY - e.currentTarget.getBoundingClientRect().top < REST + 6) e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h || h.done || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        h.by = Math.max(0, e.clientY - h.y)
        if (!h.moved && h.by < 5) return
        h.moved = true
        act.current.pull(h.by)
        if (crushed || h.by < 74) return
        h.done = true
        onCrushedChange(true)
      }}
      onPointerUp={drop}
      onPointerCancel={() => {
        drop()
        hand.current = null
      }}
      onClick={() => {
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) onCrushedChange(!crushed)
      }}
      style={{ width: W, height: H }}
      className={cn("relative isolate inline-block touch-manipulation select-none rounded-2xl text-[17px] font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f4f5f7" /><stop offset="0.16" stopColor="#c9ccd1" /><stop offset="0.7" stopColor="#989da5" /><stop offset="1" stopColor="#636871" /></linearGradient>
          <linearGradient id={`${id}-iron`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#5c6068" /><stop offset="0.12" stopColor="#40434a" /><stop offset="1" stopColor="#22242a" /></linearGradient>
          <linearGradient id={`${id}-chrome`}><stop stopColor="#5d626b" /><stop offset="0.18" stopColor="#dfe2e6" /><stop offset="0.34" stopColor="#ffffff" /><stop offset="0.5" stopColor="#8e939c" /><stop offset="0.72" stopColor="#4b4f57" /><stop offset="0.9" stopColor="#b9bdc4" /><stop offset="1" stopColor="#6d727b" /></linearGradient>
          <clipPath id={`${id}-under`}><rect x="0" y="34" width={W} height={H} /></clipPath>
        </defs>
        {[22, W - 22].map((x) => <rect key={x} x={x - 5} y="24" width="10" height="152" fill={`url(#${id}-chrome)`} />)}
        <g className="[filter:drop-shadow(0_10px_12px_rgb(20_22_28/0.35))]">
          <rect x="0" y={FLOOR} width={W} height="18" rx="5" fill={`url(#${id}-iron)`} />
          <rect x="5" y={FLOOR + 0.6} width={W - 10} height="1.2" rx="0.6" fill="#fff" opacity="0.35" />
        </g>
      </svg>
      <span data-shade="" aria-hidden="true" style={{ top: FLOOR - 5, left: MID - SIDE - 6, width: SIDE * 2 + 12 }} className="absolute h-2.5 rounded-full bg-black/55 blur-[3px]" />
      <canvas width={PW * SHARP} height={PH * SHARP} style={{ width: PW, height: PH, left: MID - PW / 2, top: FLOOR - PH }} className="pointer-events-none absolute max-w-none" />
      <span data-off="" className="absolute inset-x-0 top-0 origin-center whitespace-nowrap [text-shadow:0_1px_2px_rgb(90_10_0/0.55)]">{offLabel}</span>
      {/* In the room the block gave up. */}
      <span data-on="" style={{ top: REST }} className="invisible absolute inset-x-0 grid h-[61px] place-items-center whitespace-nowrap text-foreground">{onLabel}</span>
      <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <g clipPath={`url(#${id}-under)`}>
          <g data-head="" transform={`translate(0 ${REST})`}>
            <rect x={MID - 15} y="-150" width="30" height="120" fill={`url(#${id}-chrome)`} />
            <path d={`M${MID - 42} -21L${MID - 34} -33H${MID + 34}L${MID + 42} -21Z`} fill={steel} />
            <rect x="8" y="-22" width={W - 16} height="22" rx="4" fill={steel} />
            <path d={`M12 -21.2H${W - 12}`} stroke="#fff" strokeWidth="1" opacity="0.85" />
            {[-16, -12.5, -9, -5.5].map((y, i) => <path key={y} d={`M${44 + i * 9} ${y}H${W - 50 - ((i * 37) % 40)}`} stroke={i % 2 ? "#fff" : "#3c4048"} strokeWidth="0.5" opacity="0.28" />)}
            <rect x="8" y="-3" width={W - 16} height="3" rx="1.5" fill="#3b3f47" opacity="0.65" />
            {[22, W - 22].map((x) => <rect key={x} x={x - 9} y="-27" width="18" height="30" rx="4" fill={steel} stroke="#4c5059" strokeOpacity="0.4" strokeWidth="0.6" />)}
          </g>
        </g>
        <g className="[filter:drop-shadow(0_4px_5px_rgb(20_22_28/0.3))]">
          <rect x={MID - 27} y="28" width="54" height="12" rx="3" fill={`url(#${id}-chrome)`} />
          <rect x="0" y="0" width={W} height="31" rx="8" fill={`url(#${id}-iron)`} />
          <path d={`M8 0.9H${W - 8}`} stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity="0.28" />
        </g>
        <rect x="14" y="6.5" width="82" height="18" rx="4.5" fill="#0c0d10" stroke="#fff" strokeOpacity="0.1" />
        <g transform={`translate(${W - 24} 15.5)`}>
          <circle r="11.5" fill={steel} />
          <circle r="9.4" fill="#f6f4ee" />
          <path d="M4.3 -6.1A7.5 7.5 0 0 1 7 2.6" fill="none" stroke="#d8432c" strokeWidth="2" />
          {[-120, -74, -28, 18, 64, 110].map((a) => <path key={a} d="M0 -7.8V-6" stroke="#2a2c31" strokeWidth="0.8" transform={`rotate(${a})`} />)}
          <g data-needle="" transform="rotate(-120)"><path d="M0 2.4V-6.6" stroke="#16171a" strokeWidth="1.3" strokeLinecap="round" /></g>
          <circle r="1.7" fill="#16171a" />
          <path d="M-6.4 -4.6A8 8 0 0 1 2 -7.7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.9" />
        </g>
      </svg>
      {/* A finger here pulls the head, and does not scroll the page. */}
      <span aria-hidden="true" style={{ top: REST - 34, height: 42 }} className="absolute inset-x-0 cursor-grab touch-none active:cursor-grabbing" />
      <span data-meter="" aria-hidden="true" className="absolute left-[14px] top-[6.5px] grid h-[18px] w-[82px] place-items-center font-mono text-[11px] font-medium tabular-nums text-[#ffb65c] [text-shadow:0_0_6px_rgb(255_150_40/0.55)]" />
      <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
        {Array.from({ length: 14 }, (_, i) => <span key={i} data-bit="" className={cn("absolute -left-[3px] -top-[2px] h-1 w-1.5 rounded-[1px] opacity-0", i % 3 ? "bg-[#cf3f28]" : "bg-[#c9ccd1]")} />)}
      </span>
    </button>
  )
}
