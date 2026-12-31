"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, place, smooth, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { bone, EmptyState, ground, hollow, raised, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
const [PANEL, HEAD, ROW, HOLE] = [220, 40, 35, 62]
/** Where it hangs, and how long the handle is when nothing pulls. */
const [HOOK, LOOP] = [36, 36]
const goods = [[62, 1250], [44, 690], [54, 320]]
/** When the first thing goes, and how long until the next. */
const [FIRST, EACH] = [0.9, 0.62]

function Picture({ currency }: { currency: string }) {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const bag = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const handle = React.useRef<SVGPathElement>(null)
  const rows = React.useRef<(HTMLDivElement | null)[]>([])
  const hole = React.useRef<HTMLDivElement>(null)
  const count = React.useRef<HTMLSpanElement>(null)
  const total = React.useRef<HTMLSpanElement>(null)
  const s = React.useRef({ t: 0, taps: 0, gone: 0, sum: 2260, drop: new Spring(24, 210, 9), a: 0, spin: 0, was: 0.5, tall: goods.map(() => new Spring(ROW, 260, 24)) }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st, p] = [box.current, stage.current, panel.current]
    if (!el || !st || !p || !bag.current) return
    place(st, el, WIDE, HIGH, finger)
    // A press fills it again.
    if (s.taps !== finger.tapped) Object.assign(s, { taps: finger.tapped, t: 0, gone: 0 })
    s.t = calm ? 99 : s.t + dt

    let [height, left, sum] = [HEAD + 44, 0, 0]
    goods.forEach(([, price], i) => {
      const out = s.t - FIRST - i * EACH
      const row = rows.current[i]
      if (out < 0.12) [left, sum] = [left + 1, sum + price]
      const tall = calm ? (s.tall[i].now = 0) : s.tall[i].to(out > 0.2 ? 0 : ROW, dt)
      height += Math.max(0, tall)
      if (!row) return
      // It shoots out to the side.
      const go = clamp(out / 0.26)
      row.style.height = `${Math.max(0, tall)}px`
      row.firstElementChild!.setAttribute("style", `transform: translateX(${go * go * 260}px) rotate(${go * 5}deg)`)
    })
    // The bag loses weight each time, so it jumps, and swings away from where the thing went.
    if (goods.length - left > s.gone && !calm) {
      s.gone = goods.length - left
      s.spin += 0.55
    }
    const open = calm ? 1 : smooth(0, 0.35, s.t - FIRST - goods.length * EACH + 0.35)
    height += open * HOLE
    if (hole.current) Object.assign(hole.current.style, { height: `${open * HOLE}px`, opacity: String(open) })
    const push = finger.over ? clamp((finger.x - s.was) / dt / 5, -1.5, 1.5) : 0
    s.was = finger.x
    const pull = calm ? (s.drop.now = 0) : s.drop.to(left * 8 + (finger.over ? (finger.y - 0.5) * 10 : 0), dt)
    if (calm) s.a = 0
    else {
      s.spin += (-30 * Math.sin(s.a) - s.spin * 1.5 - push * 5) * dt
      s.a += s.spin * dt
    }
    bag.current.style.transform = `rotate(${s.a}rad)`
    const top = HOOK + LOOP + pull
    p.style.transform = `translateY(${top}px)`
    p.style.height = `${height}px`
    // The handle always goes over the hook, so it stretches with the weight.
    const c = (HOOK - top * 0.25) / 0.75
    const half = 44 - pull * 0.35
    handle.current?.setAttribute("d", `M${180 - 44} ${top + 8}C${180 - half} ${c} ${180 + half} ${c} ${180 + 44} ${top + 8}`)
    if (count.current) count.current.textContent = String(left)
    s.sum = calm ? 0 : s.sum + (sum - s.sum) * (1 - Math.exp(-dt * 11))
    if (Math.abs(s.sum - sum) < 1) s.sum = sum
    if (total.current) total.current.textContent = currency + Math.round(s.sum).toLocaleString("en-IN")
    return s.t > FIRST + 4 && !finger.over && Math.abs(s.spin) + Math.abs(s.a) + Math.abs(s.drop.speed) * 0.01 < 0.004
  }, currency)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        <div ref={bag} className="absolute inset-0" style={{ transformOrigin: `180px ${HOOK}px` }}>
          <svg viewBox={`0 0 ${WIDE} ${HIGH}`} className="absolute inset-0 size-full overflow-visible" fill="none">
            <path ref={handle} stroke="currentColor" strokeWidth="7" strokeLinecap="round" className="text-foreground" />
          </svg>
          <div ref={panel} className={cn("absolute top-0 flex flex-col overflow-hidden rounded-[20px]", raised)} style={{ left: (WIDE - PANEL) / 2, width: PANEL, transform: `translateY(${HOOK + LOOP}px)` }}>
            <div className="flex shrink-0 items-center justify-between px-4" style={{ height: HEAD }}>
              <span className="h-2.5 w-16 rounded-full bg-muted-foreground/35" />
              <span ref={count} className="grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1.5 text-[11px] font-semibold leading-none tabular-nums text-background">0</span>
            </div>
            {goods.map(([wide], i) => (
              <div key={i} ref={(n) => { rows.current[i] = n }} className="shrink-0 overflow-hidden" style={{ height: 0 }}>
                <div className="flex h-[35px] items-center gap-3 px-4">
                  <span className={cn("size-7 shrink-0 rounded-lg", bone)} />
                  <span className="flex flex-1 flex-col gap-1.5"><span className={cn("h-2 rounded-full", bone)} style={{ width: `${wide}%` }} /><span className="h-1.5 w-1/3 rounded-full bg-muted-foreground/12" /></span>
                  <span className={cn("h-2 w-8 rounded-full", bone)} />
                </div>
              </div>
            ))}
            <div ref={hole} className={cn("mx-3 shrink-0 rounded-[10px]", hollow)} />
            <div className="mt-auto flex h-11 shrink-0 items-center justify-between px-4">
              <span ref={total} className="text-[17px] font-semibold tabular-nums tracking-[-0.02em]">{currency}0</span>
              <span className="h-6 w-16 rounded-full bg-muted-foreground/25" />
            </div>
          </div>
          <span className="absolute left-1/2 size-3 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff9a7a,#d6401f_60%,#a52c10)] shadow-[1px_3px_3px_rgb(0_0_0/0.35)]" style={{ top: HOOK - 8 }} />
        </div>
      </div>
    </div>
  )
}

export interface LightCartProps extends EmptyStateProps {
  /** Before the total. */
  currency?: string
}

/** An empty cart: a cart that hangs by its handle. Each thing that goes makes it lighter, so it jumps, until the total is nothing. A press fills it again. */
export function LightCart({ currency = "$", ...props }: LightCartProps) {
  return <EmptyState alt="A cart that hangs by its handle, with nothing in it" picture={<Picture currency={currency} />} {...props} />
}
