"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, smooth, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

// The window is drawn at one size and scaled to its box.
const [WIDE, HIGH] = [360, 308]
const [SHEET, TALL] = [284, 166]
/** When the first pin gives, and the second one. */
const [FIRST, SECOND] = [1.1, 3.1]
const shade = "bg-muted-foreground/20"

function Picture({ code, path }: { code: React.ReactNode; path: string }) {
  const box = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const sheet = React.useRef<HTMLDivElement>(null)
  const pins = React.useRef<(HTMLSpanElement | null)[]>([])
  const well = React.useRef<HTMLDivElement>(null)
  const reload = React.useRef<SVGSVGElement>(null)
  const s = React.useRef({ t: 0, taps: 0, a: 0, spin: 0, x: 0, y: 0, vx: 0, vy: 0, turn: new Spring(0, 90, 15), lookX: new Spring(0, 90, 14), lookY: new Spring(0, 90, 14), was: 0.5, code }).current

  usePicture(box, (dt, finger, calm) => {
    const [el, st, sh] = [box.current, stage.current, sheet.current]
    if (!el || !st || !sh) return
    st.style.transform = `translate(-50%, -50%) scale(${Math.min(el.clientWidth / WIDE, el.clientHeight / HIGH)})`
    if (s.taps !== finger.tapped || s.code !== code) Object.assign(s, { taps: finger.tapped, code, t: -0.55, a: 0, spin: 0, x: 0, y: 0, vx: 0, vy: 0 })
    s.t = calm ? 99 : s.t + dt

    // A new page is pinned up, one pin gives, it swings on the other one, and then it is gone.
    const came = smooth(-0.55, -0.1, s.t)
    const push = finger.over ? clamp((finger.x - s.was) / dt / 5, -1.5, 1.5) : 0
    s.was = finger.x
    if (s.t < FIRST) s.a = calm ? 0 : Math.sin(clamp((s.t - 0.6) / 0.5) * Math.PI * 3) * 0.006
    else if (s.t < SECOND) {
      // The middle of the page wants to be under the pin.
      const rest = Math.PI / 2 - Math.atan2(TALL / 2, SHEET / 2)
      s.spin += (-26 * Math.sin(s.a - rest) - s.spin * 1.15 - push * 9) * dt
      s.a += s.spin * dt
    } else if (s.y < 900) {
      if (!s.vy) Object.assign(s, { vy: 20, vx: -s.spin * 40 })
      s.vy += 1500 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.a += s.spin * 0.6 * dt
    }
    const gone = calm || s.y >= 900
    sh.style.visibility = gone ? "hidden" : "visible"
    sh.style.opacity = String(came)
    sh.style.transform = `translate(${s.x}px, ${s.y - (1 - came) * 26}px) rotate(${s.a}rad) scale(${1 + (1 - came) * 0.05})`
    pins.current.forEach((pin, i) => {
      if (!pin) return
      // A pin jumps out and falls.
      const t = Math.max(0, s.t - (i ? FIRST : SECOND))
      pin.style.opacity = String(calm || t > 0.9 ? 0 : came)
      pin.style.transform = `translate(${(i ? 60 : -46) * t}px, ${-190 * t + 900 * t * t}px) scale(${1 + (1 - came) * 0.8})`
    })
    if (reload.current) reload.current.style.transform = `rotate(${calm ? 0 : s.turn.to(s.taps * 360, dt)}deg)`
    const [lx, ly] = [s.lookX.to(finger.over && !calm ? finger.x * 2 - 1 : 0, dt), s.lookY.to(finger.over && !calm ? finger.y * 2 - 1 : 0, dt)]
    well.current?.style.setProperty("--x", `${-lx * 3}px`)
    well.current?.style.setProperty("--y", `${3 - ly * 2}px`)
  }, code)

  return (
    <div ref={box} className="relative size-full touch-pan-y overflow-hidden bg-[linear-gradient(oklch(0.965_0.002_100),oklch(0.91_0.003_100))] dark:bg-[linear-gradient(oklch(0.2_0.004_260),oklch(0.14_0.004_260))]">
      <div ref={stage} aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ width: WIDE, height: HIGH, transform: "translate(-50%, -50%)" }}>
        <div className="absolute inset-x-6 bottom-9 top-8 flex flex-col rounded-[18px] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.1),0_24px_40px_-20px_rgb(0_0_0/0.35)] ring-1 ring-black/5 dark:bg-[oklch(0.27_0.004_100)] dark:ring-white/8">
          <div className="flex h-11 shrink-0 items-center gap-3 px-4">
            <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className={cn("size-2.5 rounded-full", shade)} />)}</span>
            <span className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3 dark:bg-black/25">
              <span className="min-w-0 flex-1 truncate text-left font-mono text-[11px] text-muted-foreground">{path}</span>
              <svg ref={reload} viewBox="0 0 16 16" className="size-3 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2v3h-3" /></svg>
            </span>
          </div>
          {/* Where the page was. */}
          <div ref={well} className="mx-3 mb-3 grid flex-1 place-items-center overflow-hidden rounded-[10px] bg-[oklch(0.885_0.001_100)] shadow-[inset_0_4px_12px_rgb(0_0_0/0.2),inset_0_0_0_1px_rgb(0_0_0/0.05)] dark:bg-[oklch(0.145_0.003_100)] dark:shadow-[inset_0_4px_14px_rgb(0_0_0/0.7)]">
            <span className="text-[104px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[oklch(0.8_0.001_100)] [text-shadow:var(--x)_var(--y)_3px_rgb(255_255_255/0.75),calc(var(--x)*-0.7)_calc(var(--y)*-0.7)_3px_rgb(0_0_0/0.28)] dark:text-[oklch(0.225_0.004_100)] dark:[text-shadow:var(--x)_var(--y)_2px_rgb(255_255_255/0.13),calc(var(--x)*-0.7)_calc(var(--y)*-0.7)_3px_rgb(0_0_0/0.8)]">{code}</span>
          </div>
        </div>
        <div ref={sheet} className="invisible absolute left-[38px] top-[84px] flex origin-[10px_10px] flex-col gap-3 rounded-[4px] bg-[oklch(0.995_0.001_100)] p-5 pt-6 shadow-[0_1px_1px_rgb(0_0_0/0.12),0_10px_22px_-8px_rgb(0_0_0/0.35)] will-change-transform dark:bg-[oklch(0.33_0.004_100)]" style={{ width: SHEET, height: TALL }}>
          <span className={"h-4 w-2/5 rounded-full bg-muted-foreground/35"} />
          <span className="flex min-h-0 flex-1 gap-4">
            <span className={cn("w-[46%] rounded-lg", shade)} />
            <span className="flex flex-1 flex-col gap-2 pt-1">{[100, 92, 97, 60].map((n) => <span key={n} className={cn("h-2 rounded-full", shade)} style={{ width: `${n}%` }} />)}<span className="mt-auto h-6 w-16 rounded-full bg-muted-foreground/35" /></span>
          </span>
        </div>
        {[0, 1].map((i) => (
          <span key={i} ref={(n) => { pins.current[i] = n }} className="absolute top-[90px] size-2.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff9a7a,#d6401f_60%,#a52c10)] opacity-0 shadow-[1px_3px_3px_rgb(0_0_0/0.35)]" style={{ left: i ? 38 + SHEET - 16 : 44 }} />
        ))}
      </div>
    </div>
  )
}

export interface LoosePageProps extends EmptyStateProps {
  /** Pressed into the place where the page was. */
  code?: React.ReactNode
  /** In the address bar. */
  path?: string
}

/** Page not found: one pin gives, the page swings on the other one, and then it falls out of its window. A press pins up another, which goes the same way. */
export function LoosePage({ code = 404, path = "/this-page", ...props }: LoosePageProps) {
  return <EmptyState alt="A browser window that its page has fallen out of" picture={<Picture code={code} path={path} />} {...props} />
}
