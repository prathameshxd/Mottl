"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { place, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, ground, raised, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
const bars = [58, 86, 70, 112, 92, 126, 102, 74, 44]
/** How wide a bar is, how far it is to the next one, and where the first one ends. */
const [BAR, STEP, START] = [15, 24, 33]
const FLAT = Math.PI / 2
const HOLD = 1

/** How far a bar can fall until it touches the next one, which leans by `a` itself. */
function reach(i: number, a: number) {
  const [tall, next] = [bars[i], bars[i + 1]]
  if (!next) return FLAT
  const touches = (b: number) => {
    // The tip of this one inside the next one,
    const [x, y] = [Math.sin(b) * tall - STEP, Math.cos(b) * tall]
    const [u, v] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
    if (u > -BAR && v < next && v > 0) return true
    // or the corner of the next one inside this one.
    const [cx, cy] = [STEP - BAR * Math.cos(a) + next * Math.sin(a), BAR * Math.sin(a) + next * Math.cos(a)]
    const [p, q] = [cx * Math.cos(b) - cy * Math.sin(b), cx * Math.sin(b) + cy * Math.cos(b)]
    return p < 0 && q < tall && q > 0
  }
  let [low, high] = [0, FLAT]
  if (!touches(high)) return high
  for (let n = 0; n < 14; n++) {
    const middle = (low + high) / 2
    if (touches(middle)) high = middle
    else low = middle
  }
  return low
}

function Picture({ value }: { value: number }) {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const sum = React.useRef<HTMLSpanElement>(null)
  const sticks = React.useRef<(HTMLSpanElement | null)[]>([])
  const s = React.useRef({ t: 0, taps: 0, rise: false, falls: bars.map(() => ({ a: 0, v: 0 })), up: bars.map(() => new Spring(0, 170, 15)) }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st] = [box.current, stage.current]
    if (!el || !st) return
    place(st, el, WIDE, HIGH, finger)
    // A press stands them up again, from the last one to the first.
    if (s.taps !== finger.tapped) {
      Object.assign(s, { taps: finger.tapped, t: -1.1, rise: true })
      s.falls.forEach((f, i) => Object.assign(s.up[i], { now: f.a, speed: 0 }))
    }
    s.t = calm ? 99 : s.t + dt
    let still = s.t > HOLD + 1
    if (s.rise) {
      s.falls.forEach((f, i) => {
        f.v = 0
        if (s.t > -1.1 + (bars.length - 1 - i) * 0.055) f.a = Math.max(0, s.up[i].to(0, dt))
      })
      if (s.t > HOLD) s.rise = false
    } else if (calm) for (let i = bars.length - 1; i >= 0; i--) s.falls[i].a = reach(i, s.falls[i + 1]?.a ?? 0)
    else if (s.t > HOLD) {
      if (!s.falls[0].v && s.falls[0].a < 0.01) s.falls[0].v = 1.1
      for (let left = dt; left > 0; left -= 0.008) {
        const step = Math.min(left, 0.008)
        for (let i = bars.length - 1; i >= 0; i--) {
          const f = s.falls[i]
          const next = s.falls[i + 1]
          if (f.v || f.a > 0.01) f.v += (1500 / bars[i]) * Math.sin(f.a) * step
          f.a += f.v * step
          const most = reach(i, next?.a ?? 0)
          if (f.a < most) continue
          // It hits the next one, or the ground.
          if (next && next.a < FLAT - 0.02 && f.v > next.v) next.v = Math.max(next.v, f.v * 0.72)
          Object.assign(f, { a: most, v: next ? Math.min(f.v, next.v) : f.v > 1.2 ? -f.v * 0.2 : 0 })
        }
      }
      still = s.t > HOLD + 4
    }
    let standing = 0
    bars.forEach((_, i) => {
      standing += Math.max(0, 1 - s.falls[i].a / 0.6) / bars.length
      const stick = sticks.current[i]
      if (stick) stick.style.transform = `rotate(${s.falls[i].a}rad)`
    })
    if (sum.current) sum.current.textContent = Math.round(standing * value).toLocaleString("en-IN")
    return still && !s.rise
  }, value)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        <div className={cn("absolute inset-x-8 bottom-9 top-8 rounded-[20px]", raised)}>
          <div className="absolute left-5 top-4 flex flex-col items-start gap-1.5"><span className="h-2 w-16 rounded-full bg-muted-foreground/25" /><span ref={sum} className="text-[26px] font-semibold leading-none tabular-nums tracking-[-0.03em]">0</span></div>
          <div className="absolute inset-x-5 bottom-8">
            {[1, 2, 3].map((i) => <span key={i} className="absolute inset-x-0 h-px bg-foreground/6" style={{ bottom: i * 34 }} />)}
            {bars.map((tall, i) => (
              <span key={i} ref={(n) => { sticks.current[i] = n }} className="absolute bottom-0 origin-bottom-right rounded-[3px] bg-foreground shadow-[-1px_0_0_rgb(255_255_255/0.35)] dark:shadow-[-1px_0_0_rgb(0_0_0/0.4)]" style={{ left: START - 20 + i * STEP - BAR + 2, width: BAR, height: tall }} />
            ))}
            <span className="absolute inset-x-0 -bottom-px h-px bg-foreground/20" />
          </div>
          <div className="absolute inset-x-5 bottom-4 flex justify-between px-1">{[14, 18, 14, 18].map((w, i) => <span key={i} className="h-1.5 rounded-full bg-muted-foreground/20" style={{ width: w }} />)}</div>
        </div>
      </div>
    </div>
  )
}

export interface DominoBarsProps extends EmptyStateProps {
  /** What the number above the bars counts down from. */
  value?: number
}

/** No data yet: the first bar tips over and takes the rest of the chart with it, and the number runs down to nothing. A press stands them up again. */
export function DominoBars({ value = 1284, ...props }: DominoBarsProps) {
  return <EmptyState alt="A bar chart whose bars have fallen over like dominoes" picture={<Picture value={value} />} {...props} />
}
