"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface PlugButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  connected: boolean
  onConnectedChange: (connected: boolean) => void
  offLabel: string
  onLabel: string
  /** What is being connected, at the far end of the cable. */
  icon: React.ReactNode
}

const W = 288
const H = 64
/** The button starts here, and the socket is in its left edge. */
const SOCKET = 124
const TAIL = { x: 52, y: H / 2 }
const LINKS = 15
const LENGTH = 62
/** Space around it for the cable to swing in. */
const ROOM = 80
const REST = { x: 89, y: H + 9, turn: 24 }
const IN = { x: SOCKET - 15, y: H / 2, turn: 0 }
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Connect an account. Push the plug in and the button powers up. Pull it out to disconnect. */
export function PlugButton({ connected, onConnectedChange, offLabel, onLabel, icon, className, ...props }: PlugButtonProps) {
  const root = React.useRef<HTMLSpanElement>(null)
  const shown = React.useRef(connected)
  const act = React.useRef({ go: (_: boolean) => {}, hold: (_x: number, _y: number) => {}, settle: () => {} })
  const hand = React.useRef<{ dx: number; dy: number; x: number; y: number; moved: boolean; done: boolean } | null>(null)
  const grip = React.useRef<HTMLSpanElement>(null)

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const one = <T extends Element>(name: string) => el.querySelector<T>(`[data-${name}]`)!
    const plug = one<SVGGElement>("plug")
    const cables = [...el.querySelectorAll<SVGPathElement>("[data-cable]")]
    const arcs = [...el.querySelectorAll<SVGPathElement>("[data-arc]")]
    const p = { ...(shown.current ? IN : REST) }
    // spark: how wild. flow: where the pulse is on the cable. shut: how far the light has closed, first down, then in.
    const power = { spark: 0, flow: 0, shut: 0 }
    const on = one<HTMLElement>("on")
    const pulse = one<SVGPathElement>("pulse")
    const close = () => void (on.style.clipPath = `inset(${Math.min(1, power.shut) * 48}% ${Math.max(0, power.shut - 1) * 50}% round 2px)`)
    // The cable is a real rope: points that fall, held together at a fixed distance.
    const rope = Array.from({ length: LINKS }, (_, i) => {
      const t = i / (LINKS - 1)
      const x = TAIL.x + (p.x - 13 - TAIL.x) * t
      const y = TAIL.y + (p.y - TAIL.y) * t + Math.sin(Math.PI * t) * 16
      return { x, y, px: x, py: y }
    })
    let awake = true

    const step = () => {
      const a = (p.turn * Math.PI) / 180
      const end = { x: p.x - Math.cos(a) * 13, y: p.y - Math.sin(a) * 13 }
      let moving = 0
      for (const r of rope) {
        const [vx, vy] = [(r.x - r.px) * 0.94, (r.y - r.py) * 0.94]
        r.px = r.x
        r.py = r.y
        r.x += vx
        r.y += vy + 0.42
        moving = Math.max(moving, Math.abs(vx) + Math.abs(vy))
      }
      const gap = LENGTH / (LINKS - 1)
      for (let k = 0; k < 14; k++) {
        Object.assign(rope[0], { x: TAIL.x, y: TAIL.y })
        // The cable leaves both ends straight, before it is allowed to bend.
        Object.assign(rope[1], { x: TAIL.x + gap, y: TAIL.y + 0.4 })
        Object.assign(rope[LINKS - 1], end)
        Object.assign(rope[LINKS - 2], { x: end.x - Math.cos(a) * gap, y: end.y - Math.sin(a) * gap })
        for (let i = 0; i < LINKS - 1; i++) {
          const [m, n] = [rope[i], rope[i + 1]]
          const [dx, dy] = [n.x - m.x, n.y - m.y]
          const far = Math.hypot(dx, dy) || 0.001
          const pull = ((far - gap) / far) * 0.5
          m.x += dx * pull
          m.y += dy * pull
          n.x -= dx * pull
          n.y -= dy * pull
        }
      }
      return moving
    }
    const draw = () => {
      plug.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.turn.toFixed(2)})`)
      if (grip.current) grip.current.style.transform = `translate(${p.x - 24}px, ${p.y - 24}px)`
      let d = `M${rope[0].x.toFixed(1)} ${rope[0].y.toFixed(1)}`
      for (let i = 1; i < LINKS - 1; i++) d += `Q${rope[i].x.toFixed(1)} ${rope[i].y.toFixed(1)} ${((rope[i].x + rope[i + 1].x) / 2).toFixed(1)} ${((rope[i].y + rope[i + 1].y) / 2).toFixed(1)}`
      d += `L${rope[LINKS - 1].x.toFixed(1)} ${rope[LINKS - 1].y.toFixed(1)}`
      for (const c of cables) c.setAttribute("d", d)
      pulse.setAttribute("stroke-dashoffset", String(0.22 - 1.27 * power.flow))
      pulse.style.opacity = power.flow > 0 && power.flow < 1 ? "1" : "0"
      // A new bolt every few frames, for as long as it sparks.
      arcs.forEach((arc, i) => {
        arc.style.opacity = String(power.spark)
        if (power.spark < 0.02 || Math.random() > 0.55) return
        const a = -2.5 + i * 1.25 + Math.random() * 0.9
        const far = 15 + Math.random() * 20
        let bolt = `M${SOCKET} ${H / 2 + (i - 1.5) * 4}`
        for (let k = 1; k <= 4; k++) bolt += `L${(SOCKET + Math.cos(a) * far * (k / 4) + (Math.random() - 0.5) * 9).toFixed(1)} ${(H / 2 + Math.sin(a) * far * (k / 4) + (Math.random() - 0.5) * 9).toFixed(1)}`
        arc.setAttribute("d", bolt)
      })
    }
    // The rope runs at one speed on every screen, and sleeps when nothing moves.
    let owed = 0
    let quiet = 0
    const tick = (_: number, delta: number) => {
      owed = Math.min(50, owed + delta)
      let moving = 0
      while (owed >= 8) {
        owed -= 8
        moving = Math.max(moving, step())
      }
      draw()
      quiet = moving < 0.02 && !story?.isActive() && !hand.current ? quiet + 1 : 0
      if (quiet > 20) {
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
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      wake()
      scope.add(() => {
        const tl = (story = gsap.timeline({ defaults: { immediateRender: false } }))
        build(tl)
        if (!calm()) return
        tl.progress(1)
        for (let i = 0; i < 400; i++) step()
        draw()
      })
    }
    act.current = {
      go: (next) =>
        run((tl) => {
          if (next) {
            const far = Math.hypot(IN.x - p.x, IN.y - p.y)
            // Up and round, take aim, then in.
            if (far > 30)
              tl.to(p, { x: IN.x - 15, duration: 0.34, ease: "power2.inOut" }, 0)
                .to(p, { y: IN.y, duration: 0.34, ease: "back.out(1.8)" }, 0)
                .to(p, { turn: 0, duration: 0.34, ease: "back.out(2.2)" }, 0)
                .to(p, { x: IN.x - 22, duration: 0.13, ease: "power2.out" }, 0.33)
            const hit = far > 30 ? 0.54 : 0.1
            tl.to(p, { ...IN, duration: 0.1, ease: "power4.in" }, hit - 0.1)
              .to("[data-body]", { x: 9, duration: 0.06, ease: "power2.out" }, hit)
              .to(p, { x: IN.x + 9, duration: 0.06, ease: "power2.out" }, hit)
              .to("[data-body]", { x: 0, duration: 0.9, ease: "elastic.out(1.1, 0.32)" }, hit + 0.06)
              .to(p, { x: IN.x, duration: 0.9, ease: "elastic.out(1.1, 0.32)" }, hit + 0.06)
              .fromTo(power, { spark: 1 }, { spark: 0, duration: 0.42, ease: "power2.in" }, hit)
              // The current arrives in pulses, and the light stutters before it stays on.
              .fromTo(power, { flow: 0 }, { flow: 1, duration: 0.34, ease: "power1.in", repeat: 2 }, hit + 0.06)
              .fromTo("[data-on]", { clipPath: "circle(14% at 0% 50%)" }, { clipPath: "circle(160% at 0% 50%)", duration: 0.7, ease: "power3.inOut" }, hit + 0.2)
              .fromTo("[data-app]", { scale: 1 }, { scale: 1.14, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1 }, hit + 0.1)
            for (const [at, opacity] of [[0.2, 1], [0.27, 0], [0.33, 1], [0.44, 0], [0.48, 1], [0.57, 0], [0.6, 1]]) tl.set("[data-on]", { opacity }, hit + at)
          } else {
            tl.to("[data-body]", { x: -7, duration: 0.14, ease: "power2.in" }, 0)
              .to(p, { x: IN.x - 7, duration: 0.14, ease: "power2.in" }, 0)
              .set(power, { spark: 1, flow: 0 }, 0.14)
              .to(power, { spark: 0, duration: 0.25, ease: "power2.in" }, 0.16)
              .to("[data-body]", { x: 0, duration: 0.9, ease: "elastic.out(1.2, 0.3)" }, 0.14)
              // Out it flies, and the cable whips after it.
              .to(p, { x: 66, y: -14, turn: -52, duration: 0.2, ease: "power3.out" }, 0.14)
              .to(p, { x: REST.x, duration: 0.75, ease: "power2.inOut" }, 0.34)
              .to(p, { y: REST.y, duration: 0.8, ease: "bounce.out" }, 0.34)
              .to(p, { turn: REST.turn, duration: 1.1, ease: "elastic.out(1, 0.42)" }, 0.36)
              // The light goes the way an old screen does: to a line, then out.
              .fromTo(power, { shut: 0 }, { shut: 1, duration: 0.13, ease: "power3.in", onUpdate: close }, 0.16)
              .to(power, { shut: 2, duration: 0.15, ease: "power3.in", onUpdate: close }, 0.31)
              .set("[data-on]", { opacity: 0 }, 0.47)
          }
        }),
      hold: (x, y) => {
        story?.kill()
        gsap.set(el.querySelector("[data-body]"), { x: 0 })
        // The cable is only so long.
        const [dx, dy] = [x - TAIL.x - 13, y - TAIL.y]
        const far = Math.hypot(dx, dy)
        const k = far > LENGTH ? LENGTH / far : 1
        const near = gsap.utils.clamp(0, 1, 1 - Math.hypot(x - IN.x, y - IN.y) / 60)
        Object.assign(p, { x: TAIL.x + 13 + dx * k, y: TAIL.y + dy * k, turn: gsap.utils.clamp(-60, 60, dy * 0.8) * (1 - near) })
        wake()
      },
      settle: () => run((tl) => tl.to(p, { ...(shown.current ? IN : REST), duration: 0.7, ease: "elastic.out(1, 0.5)" }, 0)),
    }
    gsap.set(on, { opacity: shown.current ? 1 : 0 })
    for (let i = 0; i < 300; i++) step()
    draw()
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (shown.current === connected) return
    shown.current = connected
    act.current.go(connected)
  }, [connected])

  const drop = () => {
    const h = hand.current
    hand.current = null
    if (h?.moved && !h.done) act.current.settle()
  }
  return (
    <span ref={root} data-slot="plug-button" style={{ width: W, height: H }} className="relative isolate mb-7 inline-block select-none">
      <span data-app="" aria-hidden="true" className="absolute left-0 top-1/2 -mt-[27px] grid size-[54px] place-items-center rounded-2xl bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_8px_18px_-10px_rgb(0_0_0/0.4)] dark:bg-accent [&_svg]:size-6">{icon}</span>
      <svg aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} className="pointer-events-none absolute max-w-none text-foreground">
        <g transform={`translate(${ROOM} ${ROOM})`} fill="none">
          <path data-cable="" d="M0 0" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <path data-cable="" data-pulse="" d="M0 0" pathLength="1" stroke="#c6ff3d" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.22 2" opacity="0" />
          <g data-plug="">
            <path d="M12 -5.5H24M12 5.5H24" stroke="#a9a9a5" strokeWidth="4" strokeLinecap="round" />
            <path d="M-13 -4.5H-8V4.5H-13Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <rect x="-8" y="-13" width="21" height="26" rx="6.5" fill="currentColor" />
            <path d="M-2.5 -6V6M2.5 -6V6" className="stroke-background" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
          </g>
        </g>
      </svg>
      <button
        type="button"
        aria-pressed={connected}
        aria-label={connected ? onLabel : offLabel}
        onClick={() => onConnectedChange(!connected)}
        style={{ left: SOCKET }}
        className={cn("absolute inset-y-0 right-0 rounded-l-[1.1rem] rounded-r-[2rem] text-[17px] font-medium outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.97] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none", className)}
        {...props}
      >
        <span data-body="" className="absolute inset-0 block overflow-hidden rounded-[inherit] bg-primary text-primary-foreground">
          <span className="absolute inset-y-0 left-3 right-0 grid place-items-center">{offLabel}</span>
          <span data-on="" className="absolute inset-0 bg-[#c6ff3d] text-[#131a00] opacity-0"><span className="absolute inset-y-0 left-3 right-0 grid place-items-center">{onLabel}</span></span>
          <span className="absolute left-1.5 top-1/2 -mt-3 flex h-6 w-3 flex-col items-center justify-between rounded-[5px] bg-black/85 py-[5px] shadow-[0_0_0_1.5px_rgb(128_128_124/0.55)]"><span className="h-1 w-1.5 rounded-full bg-[#77776f]" /><span className="h-1 w-1.5 rounded-full bg-[#77776f]" /></span>
        </span>
      </button>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none" stroke="#c6ff3d" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        {[0, 1, 2, 3].map((i) => <path key={i} data-arc="" d="M0 0" opacity="0" className="[filter:drop-shadow(0_0_3px_#c6ff3d)]" />)}
      </svg>
      {/* The plug can be taken by hand. The button does the same for everyone else. */}
      <span
        ref={grip}
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.button) return
          const box = root.current!.getBoundingClientRect()
          const at = grip.current!.getBoundingClientRect()
          hand.current = { dx: at.left + 24 - e.clientX - box.left, dy: at.top + 24 - e.clientY - box.top, x: e.clientX, y: e.clientY, moved: false, done: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const h = hand.current
          if (!h || h.done) return
          if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 5) return
          h.moved = true
          const [x, y] = [e.clientX + h.dx, e.clientY + h.dy]
          const far = Math.hypot(x - IN.x, y - IN.y)
          if (connected ? far < 26 : far > 20) {
            // Plugged in, it only gives when it is pulled hard enough.
            if (connected) return act.current.hold(IN.x - Math.min(8, far * 0.3), IN.y)
            return act.current.hold(x, y)
          }
          h.done = true
          onConnectedChange(!connected)
        }}
        onPointerUp={() => {
          if (hand.current && !hand.current.moved) onConnectedChange(!connected)
          drop()
        }}
        onPointerCancel={drop}
        className="absolute left-0 top-0 size-12 cursor-grab touch-none rounded-full active:cursor-grabbing"
      />
    </span>
  )
}
