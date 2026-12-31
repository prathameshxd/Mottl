"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix, place, Spring, tau, usePicture } from "@/registry/empty/hooks/use-picture"
import { bone, EmptyState, ground, raised, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
const [CX, CY, FLOOR, THICK] = [180, 134, 224, 15]
/**
 * From the outer arc to the inner one: its radius, how tight it swings, and how far it drops. A gap stays, so that
 * the arcs can be told apart. */
const arcs = [[82, 5.4, 0], [56, 6.6, 7], [30, 8.4, 14]]
const DOT = 10
/** When the switch goes off, and then the arcs, one by one. */
const [OFF, EACH] = [0.9, 0.24]
const arc = (r: number) => {
  const n = Math.round(r * Math.SQRT1_2 * 100) / 100
  return `M${-n} ${-n}A${r} ${r} 0 0 1 ${n} ${-n}`
}

function Picture({ online }: { online: boolean }) {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const paths = React.useRef<(SVGPathElement | null)[]>([])
  const dot = React.useRef<SVGCircleElement>(null)
  const knob = React.useRef<HTMLSpanElement>(null)
  const lamp = React.useRef<HTMLSpanElement>(null)
  const s = React.useRef({ t: 0, taps: 0, online, was: 0.5, push: 0, on: new Spring(1, 320, 26), arcs: arcs.map(() => ({ a: 0, v: 0, y: new Spring(0, 240, 13) })), dot: { a: 0, v: 0, y: new Spring(0, 240, 13) } }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st] = [box.current, stage.current]
    if (!el || !st) return
    place(st, el, WIDE, HIGH, finger)
    // A press tries again. It holds for a moment.
    if (s.taps !== finger.tapped || s.online !== online) {
      const tried = s.taps !== finger.tapped
      Object.assign(s, { taps: finger.tapped, online, t: online || tried ? -0.9 : OFF - 0.2 })
    }
    s.t = calm ? 99 : s.t + dt
    const up = online || s.t < OFF
    const push = finger.over ? clamp((finger.x - s.was) / dt / 5, -1.5, 1.5) : 0
    s.was = finger.x

    const on = calm ? (s.on.now = up ? 1 : 0) : s.on.to(up ? 1 : 0, dt)
    if (knob.current) knob.current.style.transform = `translateX(${on * 18}px)`
    if (lamp.current) lamp.current.style.opacity = String(clamp(on))

    let busy = Math.abs(s.on.speed)
    arcs.forEach(([, tight, drop], i) => {
      const p = s.arcs[i]
      const holds = up ? s.t > -0.9 + (arcs.length - 1 - i) * 0.12 || online : s.t < OFF + 0.12 + i * EACH
      if (calm) Object.assign(p, { a: up ? 0 : Math.PI, v: 0 })
      else {
        for (let left = dt; left > 0; left -= 0.008) {
          const step = Math.min(left, 0.008)
          if (holds) {
            // Back to the top, by the shortest way.
            const top = Math.round(p.a / tau) * tau
            p.v += ((top - p.a) * 190 - p.v * 19) * step
          } else {
            // It slides round its own circle, and swings at the bottom.
            if (Math.abs(Math.sin(p.a)) < 0.02 && Math.cos(p.a) > 0 && Math.abs(p.v) < 0.5) p.v = i % 2 ? -1.1 : 1.1
            p.v += (tight * tight * Math.sin(p.a) - p.v * 0.95 - push * 34 * Math.sign(-Math.cos(p.a) || 1)) * step
          }
          p.a += p.v * step
        }
      }
      const down = !holds && Math.cos(p.a) < -0.55
      const y = calm ? (p.y.now = up ? 0 : drop) : p.y.to(down ? drop : 0, dt)
      paths.current[i]?.setAttribute("transform", `translate(${CX} ${CY + y}) rotate(${(p.a * 360) / tau})`)
      busy += Math.abs(p.v) + Math.abs(p.y.speed) * 0.1 + (holds ? Math.abs(Math.sin(p.a)) : Math.abs(Math.sin(p.a)) + (Math.cos(p.a) > 0 ? 1 : 0))
    })

    // The dot stays until the last arc is under it. Then it rolls in that like a ball in a bowl.
    const d = s.dot
    const bowl = s.arcs[2]
    const falls = !up && (calm || s.t > OFF + 0.12 + 2 * EACH + 0.55)
    const y = calm ? (d.y.now = falls ? 1 : 0) : d.y.to(falls ? 1 : 0, dt)
    if (!falls || calm) Object.assign(d, { a: 0, v: 0 })
    else for (let left = dt; left > 0; left -= 0.008) {
      const step = Math.min(left, 0.008)
      // The bowl takes it along a little.
      d.v += (-90 * Math.sin(d.a) - d.v * 1.3 - bowl.v * 7 + push * 60) * step
      d.a = clamp(d.a + d.v * step, -0.75, 0.75)
      if (Math.abs(d.a) === 0.75) d.v *= -0.4
    }
    const reach = arcs[2][0] - THICK / 2 - DOT - 4
    dot.current?.setAttribute("transform", `translate(${CX + Math.sin(d.a) * reach * y} ${mix(CY, CY + arcs[2][2] + Math.cos(d.a) * reach, y)})`)
    busy += Math.abs(d.v) + Math.abs(d.y.speed)
    return s.t > OFF + 1.6 && !finger.over && busy < 0.02
  }, online)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        <div className={cn("absolute inset-x-14 bottom-5 top-5 rounded-[24px]", raised)}>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-foreground/8 px-5" style={{ top: FLOOR - 20 }}>
            <span className="flex flex-col gap-1.5"><span className="h-2 w-20 rounded-full bg-muted-foreground/35" /><span className={cn("h-1.5 w-12 rounded-full", bone)} /></span>
            <span className="relative h-7 w-[46px] rounded-full bg-muted-foreground/25">
              <span ref={lamp} className="absolute inset-0 rounded-full bg-foreground" />
              <span ref={knob} className="absolute left-[3px] top-[3px] size-[22px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)] dark:bg-[oklch(0.42_0.004_100)]" style={{ transform: "translateX(18px)" }} />
            </span>
          </div>
        </div>
        <svg viewBox={`0 0 ${WIDE} ${HIGH}`} className="absolute inset-0 size-full text-foreground" fill="none">
          {arcs.map(([r], i) => <path key={i} ref={(n) => { paths.current[i] = n }} d={arc(r)} transform={`translate(${CX} ${CY})`} stroke="currentColor" strokeWidth={THICK} strokeLinecap="round" />)}
          <circle ref={dot} r={DOT} transform={`translate(${CX} ${CY})`} fill="currentColor" />
        </svg>
      </div>
    </div>
  )
}

export interface LooseSignalProps extends EmptyStateProps {
  /** Puts the symbol back together. */
  online?: boolean
}

/** Offline: the switch goes off, and the arcs of the signal lose their hold. They swing round to the bottom, one in the other, and the dot rolls in them. A press tries again. */
export function LooseSignal({ online = false, ...props }: LooseSignalProps) {
  return <EmptyState alt={online ? "A full wireless signal" : "A wireless signal that has come apart and lies upside down"} picture={<Picture online={online} />} {...props} />
}
