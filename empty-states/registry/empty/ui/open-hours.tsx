"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix, place, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { bone, EmptyState, ground, raised, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
const [FROM, TO, TOP, GAP] = [84, 312, 92, 29]
const LINES = 7
/** How long the red line takes to run through the day. */
const DAY = 4.6

function Picture({ first }: { first: number }) {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const now = React.useRef<HTMLDivElement>(null)
  const strings = React.useRef<(SVGPathElement | null)[]>([])
  const names = React.useRef<(HTMLSpanElement | null)[]>([])
  const s = React.useRef({ t: -0.4, taps: 0, first, fx: 0, fy: 0, over: false, lines: Array.from({ length: LINES }, (_, i) => ({ bend: new Spring(0, 3600 - i * 330, 4.2), x: 200, held: 0 })) }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st] = [box.current, stage.current]
    if (!el || !st || !now.current) return
    const [fx, fy] = place(st, el, WIDE, HIGH, finger)
    // A press or another day runs it again.
    if (s.taps !== finger.tapped || s.first !== first) Object.assign(s, { taps: finger.tapped, first, t: s.t > DAY ? -0.2 : s.t })
    const before = s.t
    s.t = calm ? DAY * 0.45 : Math.min(DAY + 1, s.t + dt)
    // The day runs by, and stays at a quarter past the last but one.
    const at = (t: number) => TOP - 14 + (GAP * (LINES - 1.25) + 14) * (1 - (1 - clamp(t / DAY)) ** 1.5)
    const y = at(s.t)
    now.current.style.transform = `translateY(${y}px)`
    now.current.style.opacity = String(calm ? 1 : clamp((s.t + 0.3) * 4))

    const inside = finger.over && fx > FROM - 6 && fx < TO + 6
    s.lines.forEach((line, i) => {
      const home = TOP + i * GAP
      // The red line plucks each hour as it goes by.
      if (!calm && at(before) < home && y >= home) {
        line.x = FROM + 5
        line.bend.speed += 600
      }
      // So does a finger: it takes the line along, until it slips off.
      if (inside && s.over && !line.held && (s.fy - home) * (fy - home) <= 0 && s.fy !== fy) line.held = Math.sign(fy - s.fy)
      if (line.held) {
        const pull = (fy - home) * line.held
        if (!inside || pull < -1 || pull > 15) {
          if (pull > 15) line.bend.now = 15 * line.held
          line.held = 0
        } else {
          line.x = clamp(fx, FROM + 6, TO - 6)
          Object.assign(line.bend, { now: Math.max(0, pull) * line.held, speed: 0 })
        }
      }
      if (calm) line.bend.now = 0
      else if (!line.held) {
        // Fine steps, since a tight line swings fast.
        for (let left = dt; left > 0; left -= 0.003) line.bend.to(0, Math.min(left, 0.003))
        // The bend runs to the middle, where a line swings widest.
        line.x = mix(line.x, (FROM + TO) / 2, 1 - Math.exp(-dt * 7))
      }
      const [b, x] = [line.bend.now, line.x]
      const soft = line.held ? 0.12 : 0.45
      strings.current[i]?.setAttribute("d", `M${FROM} ${home}C${mix(x, FROM, soft)} ${home + b * 1.15} ${mix(x, FROM, soft * 0.3)} ${home + b} ${x} ${home + b}S${mix(x, TO, 1 - soft)} ${home + (line.held ? b * 0.3 : b * 0.6)} ${TO} ${home}`)
      const name = names.current[i]
      if (name) name.style.opacity = String(0.55 + clamp(Math.abs(b) / 8) * 0.45)
    })
    Object.assign(s, { fx, fy, over: inside })
    return s.t > DAY && !finger.over && s.lines.every((l) => Math.abs(l.bend.now) + Math.abs(l.bend.speed) * 0.02 < 0.04)
  }, first)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        <div className={cn("absolute inset-x-8 bottom-6 top-6 rounded-[20px]", raised)}>
          <div className="flex h-12 items-center justify-between px-5"><span className="h-2.5 w-20 rounded-full bg-muted-foreground/35" /><span className="flex gap-1.5"><span className={cn("size-4 rounded-full", bone)} /><span className={cn("size-4 rounded-full", bone)} /></span></div>
        </div>
        {Array.from({ length: LINES }, (_, i) => (
          <span key={i} ref={(n) => { names.current[i] = n }} className="absolute left-9 w-9 text-right font-mono text-[10px] leading-none tabular-nums" style={{ top: TOP + i * GAP - 5, opacity: 0.55 }}>{String((first + i) % 24).padStart(2, "0")}:00</span>
        ))}
        <svg viewBox={`0 0 ${WIDE} ${HIGH}`} className="absolute inset-0 size-full" fill="none">
          {Array.from({ length: LINES }, (_, i) => <path key={i} ref={(n) => { strings.current[i] = n }} d={`M${FROM} ${TOP + i * GAP}H${TO}`} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" className="text-foreground/30" />)}
        </svg>
        <div ref={now} className="absolute left-0 top-0 h-0 opacity-0">
          <span className="absolute -top-px h-0.5 rounded-full bg-[#e0452a]" style={{ left: FROM, width: TO - FROM }} />
          <span className="absolute -top-[5px] size-2.5 rounded-full bg-[#e0452a]" style={{ left: FROM - 4 }} />
        </div>
      </div>
    </div>
  )
}

export interface OpenHoursProps extends EmptyStateProps {
  /** The hour at the top, from 0 to 23. */
  first?: number
}

/** Nothing planned: with no events on them, the hours of the day are strings. The line of now plucks them as it goes by, and so does a finger. */
export function OpenHours({ first = 9, ...props }: OpenHoursProps) {
  return <EmptyState alt="A calendar day with nothing planned" picture={<Picture first={first} />} {...props} />
}
