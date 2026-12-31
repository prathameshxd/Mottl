"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, Spring, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const widths = [[46, 72], [58, 40], [38, 64], [52, 48], [44, 60]]
function Picture({ query, label, compact }: { query: string; label: string; compact: boolean }) {
  const count = compact ? 3 : 4
  const [tall, gap] = compact ? [27, 5] : [56, 8]
  const word = query.length > 20 ? query.slice(0, 19).trimEnd() + "…" : query
  const letters = React.useMemo(() => [...word], [word])
  const box = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef<(HTMLDivElement | null)[]>([])
  const glyphs = React.useRef<(HTMLSpanElement | null)[]>([])
  const seats = React.useRef<(HTMLSpanElement | null)[]>([])
  const nest = React.useRef<HTMLSpanElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const pill = React.useRef<HTMLDivElement>(null)
  const s = React.useRef({ t: 0, word: "", taps: 0, doors: [] as Spring[], y: [] as Spring[], x: [] as Spring[], width: new Spring(0, 150, 17) }).current

  // When each row has the word, and when it is out.
  const enter = 0.42
  const each = (k: number) => enter + k * 0.4 - k * k * 0.012
  const out = each(count)

  usePicture(box, (dt, finger, calm) => {
    const [el, li] = [box.current, list.current]
    if (!el || !li) return
    if (s.word !== word || s.taps !== finger.tapped) {
      Object.assign(s, { word, taps: finger.tapped, t: 0, y: [], x: [] })
    }
    s.t = calm ? 99 : s.t + dt
    const home = el.getBoundingClientRect()
    const base = li.getBoundingClientRect()
    const top = base.top - home.top
    const left = base.left - home.left + (compact ? 34 : 72)
    const slot = (k: number) => top + k * (tall + gap) + tall / 2
    // Which row has it. -1 is above the list, `count` is the sentence.
    let at = -1
    while (at < count && s.t >= each(at + 1)) at++

    for (let k = 0; k < count; k++) {
      const door = (s.doors[k] ??= new Spring(0, 210, 15))
      const has = s.t > each(k) - 0.13 && s.t < each(k + 1) - 0.02
      // A finger over a row lifts it a little. Still nothing in there.
      const over = finger.over && s.t > out + 0.5 && Math.abs(finger.y * home.height - slot(k)) < tall / 2
      const goal = has ? 1 : over ? 0.42 : 0
      if (calm) door.now = 0
      else door.to(goal, dt)
      const n = door.now
      const row = rows.current[k]
      if (row) {
        row.style.transform = `rotateX(${-n * 88}deg)`
        row.style.setProperty("--shade", String(clamp(Math.abs(n) * 0.5)))
      }
    }

    if (compact) {
      const p = pill.current
      if (!p) return
      const y = (s.y[0] ??= new Spring(-20, 240, 21))
      const goal = at < 0 ? -20 : at < count ? slot(at) : el.clientHeight + 24
      if (calm) y.now = -40
      else y.to(goal, dt)
      p.style.transform = `translate(${left}px, ${y.now - 3}px)`
      // Again after a while, since there is no sentence to rest in.
      if (s.t > out + 3.2) s.t = 0
      return
    }

    const seatBox = seats.current.map((q) => q?.getBoundingClientRect())
    const landed = s.t > out
    if (nest.current) {
      const need = seats.current.length && seatBox[0] ? seatBox[letters.length - 1]!.right - seatBox[0]!.left : 0
      if (calm) s.width.now = need
      else s.width.to(landed ? need : 0, dt)
      nest.current.style.width = `${Math.max(0, s.width.now)}px`
    }
    letters.forEach((_, i) => {
      const g = glyphs.current[i]
      const r = seatBox[i]
      if (!g || !r) return
      const offset = r.left - seatBox[0]!.left
      const y = (s.y[i] ??= new Spring(slot(-1), 250, 19))
      const x = (s.x[i] ??= new Spring(left + offset, 300, 28))
      // The last letters hear of it a little later.
      const mine = s.t - Math.min(0.2, i * 0.02)
      let where = -1
      while (where < count && mine >= each(where + 1)) where++
      const goalY = where < count ? slot(where) : r.top - home.top + r.height / 2
      const goalX = where < count ? left + offset : r.left - home.left
      if (calm) [y.now, x.now] = [goalY, goalX]
      else {
        y.to(goalY, dt)
        if (where < count) x.now = goalX
        else x.to(goalX, dt)
      }
      const lean = calm ? 0 : clamp(y.speed / 90, -14, 14) * (i % 2 ? 1 : -1) * 0.5
      const start = clamp((s.t - 0.02 - i * 0.012) * 7)
      g.style.opacity = String(calm ? 1 : start)
      g.style.transform = `translate(${x.now}px, ${y.now}px) translateY(-50%) rotate(${lean}deg)`
    })
    // Down, and nobody touches it: nothing left to do.
    return s.t > out + 3 && !finger.over && s.doors.every((d) => Math.abs(d.speed) < 0.002)
  }, word)

  const row = (k: number) => (
    <div key={k} ref={(n) => { rows.current[k] = n }} className={cn("absolute inset-x-0 flex origin-top items-center overflow-hidden bg-card [backface-visibility:visible] dark:bg-[oklch(0.27_0.004_100)]", compact ? "gap-2 rounded-[7px] px-1.5" : "gap-4 rounded-2xl px-3")} style={{ top: k * (tall + gap), height: tall, boxShadow: "0 1px 0 rgb(255 255 255 / 0.06) inset, 0 1px 2px rgb(0 0 0 / 0.08), 0 6px 14px -8px rgb(0 0 0 / 0.18)" }}>
      <span className={cn("shrink-0 bg-muted-foreground/20", compact ? "size-[17px] rounded-[4px]" : "size-9 rounded-[10px]")} />
      <span className={cn("flex min-w-0 flex-1 flex-col", compact ? "gap-1" : "gap-2")}>
        <span className={cn("rounded-full bg-muted-foreground/25", compact ? "h-1" : "h-2.5")} style={{ width: `${widths[k][0]}%` }} />
        <span className={cn("rounded-full bg-muted-foreground/12", compact ? "h-[3px]" : "h-2")} style={{ width: `${widths[k][1]}%` }} />
      </span>
      <span className="pointer-events-none absolute inset-0 bg-black opacity-(--shade)" />
    </div>
  )
  return (
    <div ref={box} className={cn("relative size-full overflow-hidden", compact ? "p-2.5" : "flex flex-col items-center justify-center gap-9 px-5 pt-14 pb-6 sm:px-10")}>
      <div className={cn("relative w-full", !compact && "max-w-md")} style={{ height: count * (tall + gap) - gap }}>
        <div ref={list} className="absolute inset-0">
          {Array.from({ length: count }, (_, k) => <div key={k} className={cn("absolute inset-x-0 bg-[oklch(0.9_0.001_100)] dark:bg-[oklch(0.13_0.003_100)]", compact ? "rounded-[7px]" : "rounded-2xl")} style={{ top: k * (tall + gap), height: tall, boxShadow: "inset 0 3px 8px rgb(0 0 0 / 0.16), inset 0 0 0 1px rgb(0 0 0 / 0.04)" }} />)}
        </div>
        <div className="pointer-events-none absolute inset-0 z-20 [transform-style:preserve-3d]" style={{ perspective: compact ? 260 : 620 }}>{Array.from({ length: count }, (_, k) => row(k))}</div>
      </div>
      {!compact && (
        <p className="relative whitespace-nowrap text-center text-2xl font-semibold tracking-[-0.02em]">
          <span className="sr-only">{label} “{query}”</span>
          <span aria-hidden="true" className="inline-flex">{label}&nbsp;“<span ref={nest} className="inline-block overflow-hidden" style={{ width: 0 }}><span className="invisible inline-flex whitespace-pre">{letters.map((l, i) => <span key={i} ref={(n) => { seats.current[i] = n }}>{l}</span>)}</span></span>”</span>
        </p>
      )}
      {/* The word is behind the rows, so it shows only where one is open. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 text-2xl font-semibold tracking-[-0.02em]">
        {compact ? <div ref={pill} className="absolute left-0 top-0 h-1.5 w-9 rounded-full bg-foreground" /> : letters.map((l, i) => <span key={`${word}${i}`} ref={(n) => { glyphs.current[i] = n }} className="absolute left-0 top-0 whitespace-pre will-change-transform" style={{ opacity: 0 }}>{l}</span>)}
      </div>
    </div>
  )
}

export interface FallingWordProps extends EmptyStateProps {
  /** What was searched for. It falls again with every new search. */
  query: string
  /** The words before it, in the sentence that it lands in. */
  label?: string
}

/** No results: the word falls through the list. Every row opens, holds it where a result would be, and lets it go. */
export function FallingWord({ query, label = "Nothing for", ...props }: FallingWordProps) {
  const compact = props.layout === "row"
  return <EmptyState alt={`${label} “${query}”`} spoken={!compact} picture={<Picture query={query} label={label} compact={compact} />} {...props} />
}
