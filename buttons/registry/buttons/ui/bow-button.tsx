"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface BowButtonProps extends Omit<React.ComponentProps<"button">, "onClick"> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Written on the wrapping. */
  label: string
  /** What is inside. */
  children: React.ReactNode
}

const W = 280
const H = 72
/** Where the ribbon goes round. */
const BAND = 214
const ROOM = 90
const WIDE = 13
/** Paper: fine fibres, lit from above. */
const PAPER = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='p' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.5 .7' numOctaves='3' stitchTiles='stitch'/><feDiffuseLighting lighting-color='#fff' surfaceScale='.7'><feDistantLight azimuth='260' elevation='58'/></feDiffuseLighting></filter><rect width='200' height='200' filter='url(#p)'/></svg>")}")`
/** Satin as it turns, from its dark back to its front. Just before it faces you, it catches the light. */
const SATIN = ["#7d1b0f", "#9c2716", "#c63a24", "#f78f7b", "#e8604a", "#db4c34"]
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const n = (v: number) => v.toFixed(1)

/** A present. Tug the ribbon: the bow comes undone, the ribbon whips away and the wrapping opens. Press again to wrap it up. */
export function BowButton({ open, onOpenChange, label, children, className, ...props }: BowButtonProps) {
  const id = React.useId()
  const root = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(open)
  const act = React.useRef({ go: (_: boolean) => {}, tug: (_x: number, _y: number) => {}, settle: () => {} })
  const hand = React.useRef<{ x: number; y: number; moved: boolean; done: boolean } | null>(null)

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const all = <T extends Element>(name: string) => [...el.querySelectorAll<T>(`[data-${name}]`)]
    const [band] = all<SVGPathElement>("band")
    const loops = all<SVGPathElement>("loop")
    const backs = all<SVGPathElement>("back")
    const tails = all<SVGPathElement>("tail")
    const folds = all<SVGPathElement>("fold")
    const [knot] = all<SVGGElement>("knot")
    const [bow] = all<SVGGElement>("bow")
    const loose = all<SVGPathElement>("loose")
    // loop: how big the loops are. tail: how long the ends. pull: where a hand has the right end.
    const s = { loop: shown.current ? 0 : 1, tail: 1, knot: shown.current ? 0 : 1, sway: 0, band: shown.current ? 0 : 1, x: 0, y: 0 }

    const draw = () => {
      for (const side of [0, 1]) {
        const d = side ? 1 : -1
        const k = Math.max(0, s.loop)
        // Seen from the front, each loop is a strip that goes out, turns over and comes back.
        const [far, up] = [47 * k, 25 * k]
        const tilt = s.sway * 9 * d
        loops[side].setAttribute("d", `M0 -3C${n(d * far * 0.3)} ${n(-up - 5 + tilt)} ${n(d * far * 0.95)} ${n(-up - 6 + tilt)} ${n(d * far)} ${n(-up * 0.35 + tilt)}C${n(d * far * 1.02)} ${n(up * 0.5 + tilt)} ${n(d * far * 0.5)} ${n(up * 0.42 + tilt * 0.4)} 0 4Z`)
        backs[side].setAttribute("d", `M${n(d * far * 0.3)} ${n(-1 + tilt * 0.3)}C${n(d * far * 0.46)} ${n(-up * 0.62 + tilt * 0.7)} ${n(d * far * 0.82)} ${n(-up * 0.72 + tilt)} ${n(d * far * 0.86)} ${n(-up * 0.22 + tilt)}C${n(d * far * 0.84)} ${n(up * 0.2 + tilt)} ${n(d * far * 0.55)} ${n(up * 0.16 + tilt * 0.6)} ${n(d * far * 0.3)} ${n(-1 + tilt * 0.3)}Z`)
        // Creases run from the knot, where the cloth is gathered.
        const crease = (lift: number, reach: number) => `M${n(d * 5)} ${n(-1.5 + lift * 2)}C${n(d * far * 0.3)} ${n(-up * (0.75 + lift * 0.35) + tilt)} ${n(d * far * 0.55)} ${n(-up * (0.9 + lift * 0.25) + tilt)} ${n(d * far * reach)} ${n(-up * (0.86 + lift * 0.3) + tilt)}`
        folds[side * 2].setAttribute("d", k < 0.15 ? "M0 0" : crease(0.1, 0.72))
        folds[side * 2 + 1].setAttribute("d", k < 0.15 ? "M0 0" : crease(-0.5, 0.5))
        // What the loops lose, the ends gain: it is one ribbon.
        const long = s.tail * 31 + (1 - Math.min(1, k)) * (side ? 20 : 12)
        const ex = d * (17 + long * 0.3) + (side ? s.x : s.sway * -7)
        const ey = long + (side ? s.y : 0)
        const bend = s.sway * 12
        const a = Math.atan2(ey - long * 0.45, ex - d * 6 - bend)
        const [cx, cy] = [Math.cos(a), Math.sin(a)]
        const half = WIDE * 0.42
        const mid = [d * 7 + bend, long * 0.5]
        // Cut to a swallowtail, as ribbon ends are.
        tails[side].setAttribute("d", `M${n(-3 * d)} 0Q${n(mid[0] - half)} ${n(mid[1])} ${n(ex - cy * half)} ${n(ey + cx * half)}L${n(ex - cx * 5)} ${n(ey - cy * 5)}L${n(ex + cy * half)} ${n(ey - cx * half)}Q${n(mid[0] + half)} ${n(mid[1] - 3)} ${n(4 * d)} -2Z`)
      }
      knot.setAttribute("transform", `scale(${Math.max(0.001, s.knot).toFixed(3)}) rotate(${n(s.sway * 10)})`)
      bow.style.opacity = s.knot < 0.02 && s.loop < 0.02 ? "0" : "1"
      // The band is cut short from both ends at once.
      band.setAttribute("d", `M0 ${n((-H / 2) * s.band)}V${n((H / 2) * s.band)}`)
    }

    // Once the knot is out, the ribbon is only a strip of cloth in the air.
    const strip = Array.from({ length: 18 }, () => ({ x: 0, y: 0, px: 0, py: 0 }))
    let owed = 0
    const fly = (_: number, delta: number) => {
      owed = Math.min(50, owed + delta)
      while (owed >= 8) {
        owed -= 8
        strip.forEach((p, i) => {
          const [vx, vy] = [(p.x - p.px) * 0.975, (p.y - p.py) * 0.975]
          p.px = p.x
          p.py = p.y
          // The hand keeps pulling one end. Air makes the rest of it wave.
          p.x += vx + (i === 0 ? 0.55 : 0)
          p.y += vy + 0.03 + (i === 0 ? -0.2 : Math.sin(gsap.ticker.time * 9 - i * 0.5) * 0.06)
        })
        for (let k = 0; k < 6; k++)
          for (let i = 0; i < strip.length - 1; i++) {
            const [a, b] = [strip[i], strip[i + 1]]
            const [dx, dy] = [b.x - a.x, b.y - a.y]
            const far = Math.hypot(dx, dy) || 0.001
            const pull = ((far - 8) / far) * 0.5
            a.x += dx * pull
            a.y += dy * pull
            b.x -= dx * pull
            b.y -= dy * pull
          }
      }
      // It twists as it goes. Where it turns its back to you, you see the darker side.
      const turn = (i: number) => Math.cos(i * 0.42 - gsap.ticker.time * 7)
      const edge = strip.map((p, i) => {
        const [a, b] = [strip[Math.max(0, i - 1)], strip[Math.min(strip.length - 1, i + 1)]]
        const far = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const half = (WIDE / 2) * (Math.abs(turn(i)) * 0.9 + 0.1) * Math.sign(turn(i) || 1)
        return [p.x - ((b.y - a.y) / far) * half, p.y + ((b.x - a.x) / far) * half, p.x + ((b.y - a.y) / far) * half, p.y - ((b.x - a.x) / far) * half].map(n)
      })
      const sides = SATIN.map(() => "")
      for (let i = 0; i < edge.length - 1; i++) {
        const [a, b] = [edge[i], edge[i + 1]]
        sides[Math.min(SATIN.length - 1, Math.floor(((turn(i + 0.5) + 1) / 2) * SATIN.length))] += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${b[2]} ${b[3]}L${a[2]} ${a[3]}Z`
      }
      loose.forEach((path, i) => path.setAttribute("d", sides[i] || "M0 0"))
    }
    const release = () => {
      // From the end in the hand, up to the knot and over the top edge.
      strip.forEach((p, i) => {
        const far = i * 8
        const past = far - 82
        Object.assign(p, past < 0 ? { x: 56 * (1 - far / 82), y: 60 * (1 - far / 82) } : { x: Math.sin(past / 16) * 3, y: -past * 0.8 })
        const go = 1 - i / strip.length
        Object.assign(p, { px: p.x - 2.4 * go, py: p.y + 0.9 * go })
      })
      gsap.ticker.remove(fly)
      gsap.ticker.add(fly)
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      gsap.ticker.remove(fly)
      gsap.set(loose, { opacity: 0 })
      scope.add(() => {
        const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
        build(tl)
        if (!calm()) return
        tl.progress(1)
        gsap.ticker.remove(fly)
        gsap.set(loose, { opacity: 0 })
      })
    }
    act.current = {
      go: (next) =>
        run((tl) => {
          if (next) {
            tl.to(s, { x: 34, y: 20, duration: 0.42, ease: "power2.in" }, 0)
              .to(s, { loop: 0, duration: 0.42, ease: "power2.in" }, 0)
              .to(s, { sway: 1, duration: 0.2, ease: "sine.out" }, 0)
              .to(s, { knot: 1.35, duration: 0.12, ease: "power2.out" }, 0.3)
              .to(s, { knot: 0, duration: 0.07, ease: "power2.in" }, 0.42)
              .to(s, { band: 0, duration: 0.08, ease: "power2.in" }, 0.42)
              .call(release, [], 0.49)
              .set(loose, { opacity: 1 }, 0.5)
              .set(s, { tail: 0, x: 0, y: 0 }, 0.5)
              .to(loose, { opacity: 0, duration: 0.45, ease: "power1.in" }, 0.95)
              // Nothing holds the wrapping now.
              .to("[data-flap='0']", { rotateX: 168, duration: 0.95, ease: "back.out(1.15)" }, 0.52)
              .to("[data-flap='1']", { rotateX: -168, duration: 0.95, ease: "back.out(1.15)" }, 0.57)
              .to("[data-flap]", { scaleY: 0.5, duration: 0.6, ease: "power3.inOut" }, 0.92)
              .fromTo("[data-inside]", { scale: 0.55, y: 12, autoAlpha: 0 }, { scale: 1, y: 0, autoAlpha: 1, duration: 1, ease: "elastic.out(1, 0.5)" }, 0.62)
          } else {
            tl.to("[data-flap]", { scaleY: 1, duration: 0.2, ease: "power2.out" }, 0)
              .to("[data-inside]", { scale: 0.7, autoAlpha: 0, duration: 0.24, ease: "power2.in" }, 0.05)
              .to("[data-flap='0']", { rotateX: 0, duration: 0.4, ease: "power3.in" }, 0)
              .to("[data-flap='1']", { rotateX: 0, duration: 0.4, ease: "power3.in" }, 0.05)
              .to(el, { scaleY: 0.94, scaleX: 1.02, duration: 0.06 }, 0.44)
              .to(el, { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1.1, 0.35)" }, 0.5)
              .to(s, { band: 1, duration: 0.24, ease: "power3.out" }, 0.48)
              .fromTo(s, { knot: 0 }, { knot: 1, duration: 0.8, ease: "elastic.out(1.2, 0.4)" }, 0.66)
              .fromTo(s, { tail: 0, x: 0, y: 0 }, { tail: 1, duration: 0.6, ease: "back.out(2)" }, 0.68)
              .fromTo(s, { loop: 0 }, { loop: 1, duration: 1.1, ease: "elastic.out(1.1, 0.38)" }, 0.7)
              .fromTo(s, { sway: -1.4 }, { sway: 0, duration: 1.3, ease: "elastic.out(1, 0.3)" }, 0.7)
          }
        }),
      tug: (x, y) => {
        story?.kill()
        const far = Math.min(1, Math.hypot(x, y) / 90)
        Object.assign(s, { x, y, loop: 1 - far * 0.75, sway: gsap.utils.clamp(-1, 1, x / 60) })
        draw()
      },
      settle: () => run((tl) => tl.to(s, { x: 0, y: 0, loop: 1, sway: 0, duration: 1, ease: "elastic.out(1, 0.35)" }, 0)),
    }
    if (shown.current) {
      gsap.set(all("flap"), { rotateX: (i) => (i ? -168 : 168), scaleY: 0.5 })
      gsap.set(all("inside"), { autoAlpha: 1 })
    }
    draw()
    return () => {
      gsap.ticker.remove(fly)
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (shown.current === open) return
    shown.current = open
    act.current.go(open)
  }, [open])

  const drop = () => {
    const h = hand.current
    if (h?.moved && !h.done) act.current.settle()
  }
  return (
    <button
      ref={root}
      type="button"
      data-slot="bow-button"
      aria-expanded={open}
      onPointerDown={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        hand.current = null
        // Only the bow can be pulled. The rest is there to press.
        if (e.button || open || Math.abs(e.clientX - box.left - BAND) > 50) return
        hand.current = { x: e.clientX, y: e.clientY, moved: false, done: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h || h.done) return
        const [x, y] = [e.clientX - h.x, e.clientY - h.y]
        if (!h.moved && Math.hypot(x, y) < 6) return
        h.moved = true
        if (Math.hypot(x, y) < 64) return act.current.tug(x, y)
        h.done = true
        onOpenChange(true)
      }}
      onPointerUp={drop}
      onPointerCancel={() => {
        drop()
        hand.current = null
      }}
      onClick={() => {
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) onOpenChange(!open)
      }}
      style={{ width: W, height: H }}
      className={cn("relative isolate my-9 inline-block touch-manipulation select-none rounded-[20px] text-lg font-medium text-[#2c2250] outline-none [perspective:900px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <span className="absolute inset-0 grid place-items-center rounded-[20px] bg-[linear-gradient(180deg,#f3ebdf,#fffaf2_45%,#fbf3e7)] shadow-[inset_0_5px_10px_-2px_rgb(70_45_90/0.32),inset_0_0_0_1px_rgb(70_45_90/0.1),0_2px_3px_rgb(45_30_80/0.2),0_18px_26px_-12px_rgb(45_30_80/0.45)]">
        <span data-inside="" aria-hidden={!open} className="invisible flex items-center gap-2.5 [&_svg]:size-5">{children}</span>
      </span>
      {/* The wrapping meets along the middle. Each half carries its half of the words. */}
      {[0, 1].map((i) => (
        <span key={i} data-flap={i} aria-hidden={open} className={cn("absolute inset-x-0 h-1/2 [transform-style:preserve-3d]", i ? "bottom-0 origin-bottom" : "top-0 origin-top")}>
          <span className={cn("absolute inset-0 overflow-hidden [backface-visibility:hidden]", i ? "rounded-b-[20px] bg-[linear-gradient(180deg,#b6a7e6,#a899dd_60%,#8f80c8)] shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-2px_3px_rgb(50_30_110/0.3)]" : "rounded-t-[20px] bg-[linear-gradient(180deg,#d6ccf8,#c3b6ef_35%,#b3a4e5)] shadow-[inset_0_1.5px_1.5px_rgb(255_255_255/0.7),inset_0_-2px_3px_-1px_rgb(50_30_110/0.28)]")}>
            <span style={{ backgroundImage: PAPER }} className="absolute inset-0 opacity-50 mix-blend-soft-light" />
            {/* Folded corners at both ends, as on any parcel. */}
            <span className={cn("absolute inset-0 opacity-60", i ? "bg-[linear-gradient(152deg,rgb(255_255_255/0.35)_7%,rgb(50_30_110/0.16)_7.5%,transparent_13%),linear-gradient(208deg,rgb(255_255_255/0.3)_7%,rgb(50_30_110/0.16)_7.5%,transparent_13%)]" : "bg-[linear-gradient(28deg,rgb(255_255_255/0.45)_7%,rgb(50_30_110/0.14)_7.5%,transparent_13%),linear-gradient(332deg,rgb(255_255_255/0.4)_7%,rgb(50_30_110/0.14)_7.5%,transparent_13%)]")} />
            <span aria-hidden={i === 1} style={{ height: H, width: BAND - 24 }} className={cn("absolute left-0 grid place-items-center pl-3 [text-shadow:0_1px_0_rgb(255_255_255/0.35)]", i ? "bottom-0" : "top-0")}>{label}</span>
          </span>
          <span className={cn("absolute inset-0 bg-[linear-gradient(180deg,#efeaff,#d3c9f4)] shadow-[0_6px_12px_-4px_rgb(45_30_80/0.35)] [backface-visibility:hidden] [transform:rotateX(180deg)]", i ? "rounded-b-[10px] rounded-t-[20px]" : "rounded-b-[20px] rounded-t-[10px]")} />
        </span>
      ))}
      <svg aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} className="pointer-events-none absolute z-10 max-w-none">
        <g transform={`translate(${ROOM + BAND} ${ROOM + H / 2})`}>
          <defs>
            <linearGradient id={`${id}-band`} gradientUnits="userSpaceOnUse" x1={-WIDE / 2} x2={WIDE / 2}><stop stopColor="#a92b1a" /><stop offset="0.14" stopColor="#dd4f37" /><stop offset="0.38" stopColor="#f79280" /><stop offset="0.62" stopColor="#e2553c" /><stop offset="0.9" stopColor="#c63a24" /><stop offset="1" stopColor="#8a1f12" /></linearGradient>
            {[-1, 1].map((d, i) => (
              <React.Fragment key={d}>
                <linearGradient id={`${id}-loop${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="6" x2={d * 46} y2="-20"><stop offset="0.08" stopColor="#8a1f12" /><stop offset="0.26" stopColor="#d2452d" /><stop offset="0.5" stopColor="#f98f7b" /><stop offset="0.66" stopColor="#ec6750" /><stop offset="0.86" stopColor="#d2452d" /><stop offset="1" stopColor="#f07a64" /></linearGradient>
                <linearGradient id={`${id}-tail${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="2" x2={d * 16} y2="44"><stop stopColor="#8a1f12" /><stop offset="0.28" stopColor="#d2452d" /><stop offset="0.52" stopColor="#f58a75" /><stop offset="0.78" stopColor="#d84c34" /><stop offset="1" stopColor="#b93420" /></linearGradient>
              </React.Fragment>
            ))}
            <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#64130a" /><stop offset="0.6" stopColor="#992415" /><stop offset="1" stopColor="#bb3a26" /></linearGradient>
            <linearGradient id={`${id}-knot`} x1="0" y1="0" x2="0.35" y2="1"><stop stopColor="#f58a75" /><stop offset="0.35" stopColor="#ec6750" /><stop offset="1" stopColor="#a92b1a" /></linearGradient>
          </defs>
          <path data-band="" d="M0 0" stroke={`url(#${id}-band)`} strokeWidth={WIDE} className="[filter:drop-shadow(0_1px_2px_rgb(40_15_70/0.45))]" />
          <g data-bow="" className="[filter:drop-shadow(0_1px_1px_rgb(40_10_60/0.3))_drop-shadow(0_7px_6px_rgb(40_10_60/0.3))]">
            {[0, 1].map((i) => <path key={i} data-tail="" d="M0 0" fill={`url(#${id}-tail${i})`} />)}
            {[0, 1].map((i) => (
              <React.Fragment key={i}>
                <path data-loop="" d="M0 0" fill={`url(#${id}-loop${i})`} />
                <path data-back="" d="M0 0" fill={`url(#${id}-back)`} />
                <path data-fold="" d="M0 0" fill="none" stroke="#7a170b" strokeWidth="1.1" strokeLinecap="round" opacity="0.32" />
                <path data-fold="" d="M0 0" fill="none" stroke="#ffd2c7" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
              </React.Fragment>
            ))}
            <g data-knot="">
              <path d="M-6.5 -8.5Q0 -10.5 6.5 -8.5Q9.5 0 6.5 8.5Q0 10.5 -6.5 8.5Q-9.5 0 -6.5 -8.5Z" fill={`url(#${id}-knot)`} />
              <path d="M-3 -8Q-5 0 -3 8M2.6 -8Q4.4 0 2.6 8" fill="none" stroke="#7a170b" strokeWidth="1" opacity="0.35" />
              <path d="M-0.6 -8.4Q0.6 0 -0.6 6" fill="none" stroke="#ffd2c7" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" />
            </g>
          </g>
          {SATIN.map((fill) => <path key={fill} data-loose="" d="M0 0" fill={fill} stroke={fill} strokeWidth="0.8" strokeLinejoin="round" opacity="0" />)}
        </g>
      </svg>
      <span role="status" className="sr-only">{open ? children : null}</span>
    </button>
  )
}
