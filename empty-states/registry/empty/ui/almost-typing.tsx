"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, place, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { bone, EmptyState, ground, raised, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
/** The chat, and in it the field that the dots land on. */
const [LEFT, RIGHT, FLOOR] = [62, 298, 226]
const R = 7
const seat = (i: number) => [96 + i * 21, 172] as const
/** When the bubble comes, and when the first dot falls out of it. */
const [COME, DROP] = [0.35, 2.7]

function Picture() {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const bubble = React.useRef<HTMLDivElement>(null)
  const dots = React.useRef<(HTMLSpanElement | null)[]>([])
  const s = React.useRef({ t: 0, taps: 0, size: new Spring(0, 260, 17), dots: [0, 1, 2].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, turn: 0, free: false })) }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st] = [box.current, stage.current]
    if (!el || !st || !bubble.current) return
    const [fx, fy] = place(st, el, WIDE, HIGH, finger)
    // A press, and somebody starts to type again.
    if (s.taps !== finger.tapped) {
      Object.assign(s, { taps: finger.tapped, t: 0 })
      s.dots.forEach((d) => (d.free = false))
    }
    s.t = calm ? 99 : s.t + dt
    const last = DROP + 2 * 0.34
    const here = s.t > COME && s.t < last + 0.22
    if (calm) s.size.now = 0
    else s.size.to(here ? 1 : 0, dt)
    const size = Math.max(0, s.size.now)
    bubble.current.style.transform = `scale(${size}, ${size * (1 + clamp(s.size.speed * 0.02, -0.15, 0.15))})`

    s.dots.forEach((d, i) => {
      const [x, y] = seat(i)
      const el = dots.current[i]
      if (!el) return
      if (calm) Object.assign(d, { free: true, x: 236 + i * 17, y: FLOOR - R, vx: 0, vy: 0, turn: 0 })
      else if (!d.free) {
        // Three waves, as if a message were on its way.
        const wave = Math.max(0, Math.sin((s.t - COME) * 7.4 - i * 0.75)) * clamp((DROP - 0.35 - s.t) * 5)
        Object.assign(d, { x, y: y - wave * 6, vx: 0, vy: 0 })
        if (s.t > DROP + i * 0.34) Object.assign(d, { free: true, vx: 74 + i * 14, vy: -40 })
      } else {
        for (let left = dt; left > 0; left -= 0.008) {
          const step = Math.min(left, 0.008)
          d.vy += 1300 * step
          d.x += d.vx * step
          d.y += d.vy * step
          if (d.y > FLOOR - R) {
            d.y = FLOOR - R
            d.vy = d.vy > 60 ? -d.vy * 0.52 : 0
            d.vx *= Math.exp(-step * 0.75)
            if (Math.abs(d.vx) < 3) d.vx = 0
          }
          if (d.x > RIGHT - 14 - R && d.vx > 0) d.vx *= -0.35
          if (d.x < LEFT + 14 + R && d.vx < 0) d.vx *= -0.35
          d.x = clamp(d.x, LEFT + 14 + R, RIGHT - 14 - R)
          // They knock each other along.
          for (const o of s.dots) {
            if (o === d || !o.free) continue
            const [dx, dy] = [d.x - o.x, d.y - o.y]
            const far = Math.hypot(dx, dy) || 1
            if (far >= R * 2) continue
            const give = (R * 2 - far) / 2
            d.x += (dx / far) * give
            o.x -= (dx / far) * give
            if ((d.vx - o.vx) * dx < 0) [d.vx, o.vx] = [o.vx * 0.9, d.vx * 0.9]
          }
        }
        // A finger rolls them along.
        const near = finger.over && Math.abs(fy - d.y) < 34 ? d.x - fx : 99
        if (Math.abs(near) < 22) d.vx += Math.sign(near || 1) * (22 - Math.abs(near)) * 90 * dt
      }
      const shown = d.free ? 1 : clamp(size)
      el.style.transform = `translate(${d.x - R}px, ${d.y - R}px) scale(${shown})`
    })
    return s.t > last + 1 && !finger.over && s.dots.every((d) => !d.vx && !d.vy) && Math.abs(s.size.speed) < 0.01
  }, null)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        <div className={cn("absolute bottom-7 top-7 flex flex-col rounded-[24px]", raised)} style={{ left: LEFT, width: RIGHT - LEFT }}>
          <div className="flex h-14 shrink-0 items-center gap-3 border-b border-foreground/6 px-4">
            <span className={cn("size-8 rounded-full", bone)} />
            <span className="flex flex-col gap-1.5"><span className="h-2 w-20 rounded-full bg-muted-foreground/35" /><span className="h-1.5 w-12 rounded-full bg-muted-foreground/12" /></span>
          </div>
          <div className="absolute inset-x-3.5 flex h-9 items-center justify-between rounded-full bg-muted pl-4 pr-1.5 dark:bg-black/25" style={{ top: FLOOR - 28 }}>
            <span className={cn("h-2 w-16 rounded-full", bone)} />
            <span className="grid size-6 place-items-center rounded-full bg-muted-foreground/25"><svg viewBox="0 0 12 12" className="size-3 text-card" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" /></svg></span>
          </div>
        </div>
        <div ref={bubble} className="absolute left-[78px] top-[153px] h-[38px] w-[78px] origin-bottom-left rounded-[19px] rounded-bl-[5px] bg-[oklch(0.93_0.002_100)] dark:bg-[oklch(0.36_0.004_100)]" style={{ transform: "scale(0)" }} />
        {[0, 1, 2].map((i) => <span key={i} ref={(n) => { dots.current[i] = n }} className="absolute left-0 top-0 rounded-full bg-foreground/70" style={{ width: R * 2, height: R * 2, transform: "scale(0)" }} />)}
      </div>
    </div>
  )
}

/** No messages: somebody seems to type, and then the three dots fall out of the bubble. Roll them with a finger, or press to raise hope again. */
export function AlmostTyping(props: EmptyStateProps) {
  return <EmptyState alt="A chat with no messages. Three typing dots have rolled out of their bubble" picture={<Picture />} {...props} />
}
