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
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const n = (v: number) => v.toFixed(1)

/** A present. Tug the ribbon: the bow comes undone, the ribbon whips away and the wrapping opens. Press again to wrap it up. */
export function BowButton({ open, onOpenChange, label, children, className, ...props }: BowButtonProps) {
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
    const [knot] = all<SVGRectElement>("knot")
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
      const sides = ["", ""]
      for (let i = 0; i < edge.length - 1; i++) {
        const [a, b] = [edge[i], edge[i + 1]]
        sides[turn(i + 0.5) > 0 ? 0 : 1] += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${b[2]} ${b[3]}L${a[2]} ${a[3]}Z`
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
      className={cn("relative isolate my-9 inline-block touch-manipulation select-none rounded-[20px] text-lg font-medium text-[#1b1340] outline-none [perspective:900px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <span className="absolute inset-0 grid place-items-center rounded-[20px] bg-[#fff8ea] shadow-[inset_0_0_0_1px_rgb(60_40_120/0.12)]">
        <span data-inside="" aria-hidden={!open} className="invisible flex items-center gap-2.5 [&_svg]:size-5">{children}</span>
      </span>
      {/* The wrapping meets along the middle. Each half carries its half of the words. */}
      {[0, 1].map((i) => (
        <span key={i} data-flap={i} aria-hidden={open} className={cn("absolute inset-x-0 h-1/2 [transform-style:preserve-3d]", i ? "bottom-0 origin-bottom" : "top-0 origin-top")}>
          <span className={cn("absolute inset-0 overflow-hidden bg-[#b9a5ff] [backface-visibility:hidden]", i ? "rounded-b-[20px] shadow-[inset_0_1px_0_rgb(40_20_110/0.22)]" : "rounded-t-[20px]")}>
            <span aria-hidden={i === 1} style={{ height: H, width: BAND - 24 }} className={cn("absolute left-0 grid place-items-center pl-3", i ? "bottom-0" : "top-0")}>{label}</span>
          </span>
          <span className={cn("absolute inset-0 bg-[#ded4ff] [backface-visibility:hidden] [transform:rotateX(180deg)]", i ? "rounded-b-[10px] rounded-t-[20px]" : "rounded-b-[20px] rounded-t-[10px]")} />
        </span>
      ))}
      <svg aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} className="pointer-events-none absolute z-10 max-w-none">
        <g transform={`translate(${ROOM + BAND} ${ROOM + H / 2})`}>
          <path data-band="" d="M0 0" stroke="#ff4a26" strokeWidth={WIDE} />
          <g data-bow="" className="[filter:drop-shadow(0_3px_3px_rgb(40_10_60/0.28))]">
            {[0, 1].map((i) => <path key={i} data-tail="" d="M0 0" fill="#f03a17" />)}
            {[0, 1].map((i) => <React.Fragment key={i}><path data-loop="" d="M0 0" fill="#ff4a26" /><path data-back="" d="M0 0" fill="#b9230a" /></React.Fragment>)}
            <rect data-knot="" x="-8.5" y="-8.5" width="17" height="17" rx="5.5" fill="#ff6a48" />
          </g>
          {["#ff4a26", "#b9230a"].map((fill) => <path key={fill} data-loose="" d="M0 0" fill={fill} stroke={fill} strokeWidth="0.8" strokeLinejoin="round" opacity="0" />)}
        </g>
      </svg>
      <span role="status" className="sr-only">{open ? children : null}</span>
    </button>
  )
}
