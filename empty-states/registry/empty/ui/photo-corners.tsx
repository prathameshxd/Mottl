"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, place, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { bone, EmptyState, ground, hollow, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const [WIDE, HIGH] = [360, 308]
const [ACROSS, DOWN, SIZE, GAP] = [4, 3, 74, 10]
const [LEFT, TOP] = [(WIDE - ACROSS * SIZE - (ACROSS - 1) * GAP) / 2, (HIGH - DOWN * SIZE - (DOWN - 1) * GAP) / 2]
const count = ACROSS * DOWN
const middle = (i: number) => [LEFT + (i % ACROSS) * (SIZE + GAP) + SIZE / 2, TOP + Math.floor(i / ACROSS) * (SIZE + GAP) + SIZE / 2] as const
/** The hills in each picture, which is all that they show. */
const hills = ["M0 46 18 28 34 42 48 32 64 48V64H0Z", "M0 38 22 48 40 30 64 50V64H0Z", "M0 50 16 36 30 46 50 26 64 38V64H0Z"]

function Picture() {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const tiles = React.useRef<(HTMLDivElement | null)[]>([])
  const s = React.useRef({ t: 0, taps: 0, from: [LEFT, TOP] as readonly [number, number], turns: Array.from({ length: count }, () => ({ goal: 0, a: new Spring(0, 95, 11), x: new Spring(0, 130, 13), y: new Spring(0, 130, 13) })) }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st] = [box.current, stage.current]
    if (!el || !st) return
    const [fx, fy] = place(st, el, WIDE, HIGH, finger)
    // From a press, the pictures come back in a ring, and are gone again.
    if (s.taps !== finger.tapped) Object.assign(s, { taps: finger.tapped, t: -1.5, from: [fx, fy] })
    s.t = calm ? 99 : s.t + dt
    let busy = 0
    s.turns.forEach((tile, i) => {
      const el = tiles.current[i]
      if (!el) return
      const [mx, my] = middle(i)
      const late = Math.hypot(mx - s.from[0], my - s.from[1]) / 330
      if (calm) tile.a.now = 180
      else {
        const goal = s.t > 0.9 + late ? 180 : s.t < 0 && s.t < -1.5 + late ? tile.goal : 0
        tile.goal = goal
        tile.a.to(goal, dt)
      }
      // They lean towards a finger.
      const [dx, dy] = [fx - mx, fy - my]
      const near = finger.over && !calm ? Math.exp(-(dx * dx + dy * dy) / 9000) : 0
      const [x, y] = calm ? [0, 0] : [tile.x.to(-clamp(dy / 60, -1, 1) * near * 26, dt), tile.y.to(clamp(dx / 60, -1, 1) * near * 26, dt)]
      const lift = Math.sin((clamp(tile.a.now / 180) || 0) * Math.PI) * 26 + near * 10
      el.style.transform = `perspective(520px) translateZ(${lift}px) rotateX(${x}deg) rotateY(${tile.a.now + y}deg)`
      busy += Math.abs(tile.a.speed) + Math.abs(tile.x.speed) + Math.abs(tile.y.speed)
    })
    return s.t > 2.6 && !finger.over && busy < 0.4
  }, null)

  return (
    <div ref={box} className={ground}>
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        {Array.from({ length: count }, (_, i) => {
          const [x, y] = middle(i)
          return (
            <div key={i} ref={(n) => { tiles.current[i] = n }} className="absolute [transform-style:preserve-3d]" style={{ left: x - SIZE / 2, top: y - SIZE / 2, width: SIZE, height: SIZE }}>
              <div className="absolute inset-0 rounded-[10px] bg-card p-[5px] shadow-[0_1px_2px_rgb(0_0_0/0.12),0_8px_14px_-8px_rgb(0_0_0/0.3)] [backface-visibility:hidden] dark:bg-[oklch(0.3_0.004_100)]">
                <svg viewBox="0 0 64 64" className={cn("size-full rounded-[6px]", bone)}><circle cx={i % 2 ? 46 : 18} cy="17" r="6" className="fill-card/80 dark:fill-foreground/30" /><path d={hills[(i * 5 + (i >> 2)) % 3]} className="fill-muted-foreground/35" /></svg>
              </div>
              {/* The back: a place in an album, with only the corners that held it. */}
              <div className={cn("absolute inset-0 rounded-[10px] [backface-visibility:hidden] [transform:rotateY(180deg)]", hollow)}>
                <svg viewBox="0 0 74 74" className="size-full fill-foreground/55"><path d="M10 10h15L10 25ZM64 10v15L49 10ZM64 64H49l15-15ZM10 64V49l15 15Z" /></svg>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** No photos: every picture turns over, and there are only the corners that held it. They lean towards a finger, and a press turns them back for a moment. */
export function PhotoCorners(props: EmptyStateProps) {
  return <EmptyState alt="An album page with photo corners and no photos" picture={<Picture />} {...props} />
}
