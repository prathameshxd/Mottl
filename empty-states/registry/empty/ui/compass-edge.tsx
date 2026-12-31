"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, place, Spring, tau, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, ground, raised, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
const [W, H, ROUND] = [272, 212, 30]

/** The dashes of the edge: where each one is, and how it lies. */
const dashes = (() => {
  const [a, b, arc] = [W - 2 * ROUND, H - 2 * ROUND, (ROUND * tau) / 4]
  const whole = 2 * (a + b) + 4 * arc
  const count = 56
  return Array.from({ length: count }, (_, i) => {
    let d = (i / count) * whole
    // Side, corner, side, corner, clockwise from the top left.
    for (const [n, long] of [a, b, a, b].entries()) {
      const turn = (n * tau) / 4
      const [c, k] = [Math.cos(turn), Math.sin(turn)]
      // In the frame of this side, whose middle is up.
      const [half, up] = [long / 2, (n % 2 ? W : H) / 2]
      const spot = (x: number, y: number, more: number) => [Math.round((WIDE / 2 + x * c - y * k) * 100) / 100, Math.round((HIGH / 2 + x * k + y * c) * 100) / 100, turn + more] as const
      if (d < long) return spot(d - half, -up, 0)
      d -= long
      if (d < arc) return spot(half + Math.sin(d / ROUND) * ROUND, -up + ROUND - Math.cos(d / ROUND) * ROUND, d / ROUND)
      d -= arc
    }
    return [WIDE / 2, HIGH / 2, 0] as const
  })
})()

function Picture() {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const file = React.useRef<HTMLDivElement>(null)
  const needles = React.useRef<(HTMLSpanElement | null)[]>([])
  const s = React.useRef({ t: 0, taps: 0, from: [WIDE / 2, -40] as readonly [number, number], x: new Spring(0, 90, 12), y: new Spring(0, 90, 12), turns: dashes.map(([, , a]) => ({ a: new Spring(a, 120, 9), out: new Spring(0, 150, 13) })) }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st] = [box.current, stage.current]
    if (!el || !st) return
    const [fx, fy] = place(st, el, WIDE, HIGH, finger)
    if (s.taps !== finger.tapped) Object.assign(s, { taps: finger.tapped, t: 0, from: [fx, fy] })
    s.t = calm ? 99 : s.t + dt
    let busy = 0
    dashes.forEach(([x, y, home], i) => {
      const needle = needles.current[i]
      const { a, out } = s.turns[i]
      if (!needle) return
      const [dx, dy] = [fx - x, fy - y]
      const far = Math.hypot(dx, dy)
      if (calm) [a.now, out.now] = [home, 0]
      else {
        // A shock runs along the edge, at the start and from every press.
        const wave = s.t * 420 - Math.hypot(x - s.from[0], y - s.from[1])
        if (wave > 0 && wave < 420 * dt + 0.01) a.speed += 15
        // All of them point to a finger, by the shortest way.
        let goal = finger.over ? Math.atan2(dy, dx) : home
        goal += Math.round((a.now - goal) / Math.PI) * Math.PI
        a.to(goal, dt)
        out.to(finger.over ? clamp(1 - far / 90) : 0, dt)
      }
      const [push, long] = [out.now * 9, 1 + out.now * 0.5]
      needle.style.transform = `translate(${x - (dx / (far || 1)) * push}px, ${y - (dy / (far || 1)) * push}px) rotate(${a.now}rad) scaleX(${long})`
      busy += Math.abs(a.speed) + Math.abs(out.speed)
    })
    if (file.current) {
      const [x, y] = calm ? [0, 0] : [s.x.to(finger.over ? (fx - WIDE / 2) * 0.1 : 0, dt), s.y.to(finger.over ? (fy - HIGH / 2) * 0.1 : 0, dt)]
      file.current.style.transform = `translate(${x}px, ${y}px) rotate(${x * 0.35}deg)`
      busy += Math.abs(s.x.speed) + Math.abs(s.y.speed)
    }
    return s.t > 2 && !finger.over && busy < 0.05
  }, null)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        {dashes.map(([x, y, a], i) => <span key={i} ref={(n) => { needles.current[i] = n }} className="absolute -left-[5px] -top-[1.25px] h-[2.5px] w-2.5 rounded-full bg-foreground/60" style={{ transform: `translate(${x}px, ${y}px) rotate(${a.toFixed(4)}rad)` }} />)}
        <div ref={file} className="absolute inset-0 grid place-items-center">
          <div className={cn("relative grid h-[92px] w-[72px] place-items-center rounded-[12px]", raised)}>
            <span className="absolute right-0 top-0 size-[22px] rounded-bl-[8px] rounded-tr-[12px] bg-muted-foreground/25" />
            <svg viewBox="0 0 24 24" className="mt-3 size-7 text-foreground" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
          </div>
        </div>
      </div>
    </div>
  )
}

/** No files: the dashes of the drop area are needles. They point to a finger, make way for it, and fall back into line. */
export function CompassEdge(props: EmptyStateProps) {
  return <EmptyState alt="An empty drop area with a dashed edge" picture={<Picture />} {...props} />
}
