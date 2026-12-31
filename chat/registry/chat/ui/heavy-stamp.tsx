"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, isCalm, Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape, words } from "@/registry/chat/ui/chat-bubble"

export interface Stamp {
  word: string
  /** How hard it was pressed, from 0 to 1. */
  force: number
  by?: string
}

export interface HeavyStampProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The message. */
  children: React.ReactNode
  mine?: boolean
  /** What people can stamp. Short words look best. */
  marks?: string[]
  /** The stamps that are on it already. */
  stamps: Stamp[]
  onStamp: (stamp: Stamp) => void
}

/** Holding for this long is as hard as it gets. */
const FULL = 900

/** Too little ink: the paper shows through. `n` from 0, patchy, to 1, solid. */
const worn = (n: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.32' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 0 0 0 ${(-3.1 + n * 1.5).toFixed(2)}'/></filter><rect width='100%' height='100%' filter='url(#f)'/></svg>`)}")`

/** Stamps are never straight, but each stays as it is. */
const lean = (i: number, word: string) => [-9, 6, -4, 10, -13][(i + word.length) % 5]

/** A message you can stamp. A tap leaves a faint mark. Hold, and it comes down so hard that the messages around it jump. */
export function HeavyStamp({ children, mine, marks = ["Yes", "Ha", "No"], stamps, onStamp, className, ...props }: HeavyStampProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const bubble = React.useRef<HTMLDivElement>(null)
  const pad = React.useRef<HTMLDivElement>(null)
  const last = React.useRef<HTMLSpanElement>(null)
  const from = React.useRef<{ x: number; y: number; size: number } | null>(null)
  const s = React.useRef({ down: new Spring(0, 520, 15), turn: new Spring(0, 520, 13), lift: marks.map(() => new Spring(0, 300, 20)), held: -1, since: 0 }).current
  const [holding, setHolding] = React.useState(-1)

  const wake = useClock((dt) => {
    const hard = s.held < 0 ? 0 : clamp((performance.now() - s.since) / FULL)
    let still = s.held < 0
    s.lift.forEach((lift, i) => {
      lift.goal = i === s.held ? 0.18 + hard * 0.82 : 0
      const n = lift.step(dt)
      still &&= lift.resting
      const el = pad.current?.children[i]?.firstElementChild as HTMLElement | undefined
      if (!el) return
      // As far up as it goes, it can hardly wait.
      const shake = i === s.held && hard === 1 ? Math.sin(performance.now() / 16) * 1.6 : 0
      el.style.transform = `translateY(${-n * 26}px) scale(${1 + n * 0.75}) rotate(${shake - n * 7}deg)`
      el.style.setProperty("--under", String(n))
    })
    // The message holds its breath.
    s.down.goal = hard * 0.25
    const [down, turn] = [s.down.step(dt), s.turn.step(dt)]
    if (bubble.current) bubble.current.style.transform = `translateY(${down * 7}px) rotate(${turn}deg) scale(${1 + down * 0.02}, ${1 - down * 0.07})`
    return still && s.down.resting && s.turn.resting
  })

  const land = (force: number) => {
    s.down.speed = 10 + force * 34
    s.turn.speed = (mine ? 1 : -1) * force * 46
    wake()
    const list = [...(root.current?.parentElement?.children ?? [])]
    const here = list.indexOf(root.current!)
    if (force < 0.35 || isCalm()) return
    list.forEach((el, i) => {
      const far = Math.abs(i - here)
      if (!far || far > 5) return
      const up = (-15 * force) / far
      el.animate([{ translate: "0 0" }, { translate: `0 ${up}px`, easing: "ease-in" }, { translate: "0 0" }, { translate: `0 ${up * 0.22}px` }, { translate: "0 0" }], { duration: 430, delay: far * 34, easing: "ease-out" })
    })
  }

  // The new stamp starts where the word was let go, goes up a little more, and comes down.
  const count = React.useRef(stamps.length)
  React.useLayoutEffect(() => {
    const more = !!from.current || stamps.length > count.current
    count.current = stamps.length
    const [el, start] = [last.current, from.current]
    from.current = null
    if (!more || !el) return
    const { force } = stamps[stamps.length - 1]
    if (isCalm()) return
    const r = el.getBoundingClientRect()
    const [x, y] = start ? [start.x - r.left - r.width / 2, start.y - r.top - r.height / 2] : [0, -60]
    const size = start ? start.size / r.height : 1.4
    const flight = el.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${size})`, opacity: 1, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: `translate(${x * 0.35}px, ${y * 0.35 - 26 - force * 34}px) scale(${1.25 + force * 0.75})`, offset: 0.62, easing: "cubic-bezier(0.7, 0, 1, 0.6)" },
        { transform: "none" },
      ],
      { duration: 330 + force * 110 },
    )
    flight.onfinish = () => land(force)
  })

  const lift = (i: number) => {
    if (s.held >= 0) return
    s.held = i
    s.since = performance.now()
    setHolding(i)
    wake()
  }
  const drop = (i: number, cancel = false) => {
    if (s.held !== i) return
    const force = clamp((performance.now() - s.since) / FULL)
    s.held = -1
    setHolding(-1)
    wake()
    if (cancel) return
    const r = pad.current!.children[i].firstElementChild!.getBoundingClientRect()
    from.current = { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.height }
    onStamp({ word: marks[i], force })
  }

  const shown = stamps.slice(-4)
  return (
    <div ref={root} data-slot="heavy-stamp" className={cn("flex w-full flex-col", mine ? "items-end" : "items-start", className)} {...props}>
      <div ref={bubble} className={cn("relative w-fit max-w-[82%]", mine ? "origin-bottom-right" : "origin-bottom-left", fill(mine), shape(mine), words)}>
        {children}
        <span className={cn("absolute top-full z-10 -mt-3 flex w-max items-start", mine ? "-left-3.5 flex-row-reverse" : "-right-3.5")}>
          {shown.map((stamp, k) => {
            const i = stamps.length - shown.length + k
            const size = 14 + stamp.force * 17
            return (
              <span key={i} ref={i === stamps.length - 1 ? last : undefined} title={stamp.by} className={cn("leading-none", k > 0 && (mine ? "-mr-1.5" : "-ml-1.5"))}>
                <span
                  className="block whitespace-nowrap border-love font-extrabold uppercase text-love"
                  style={{
                    fontSize: size,
                    padding: `${size * 0.26}px ${size * 0.38}px`,
                    borderWidth: 1.5 + stamp.force * 2.5,
                    borderRadius: size * 0.32,
                    rotate: `${lean(i, stamp.word)}deg`,
                    maskImage: stamp.force < 0.9 ? worn(stamp.force) : undefined,
                  }}
                >
                  {stamp.word}
                </span>
                {stamp.by && <span className="sr-only"> from {stamp.by}</span>}
              </span>
            )
          })}
        </span>
      </div>
      <div ref={pad} role="group" aria-label="Stamp it" className={cn("relative z-20 flex", stamps.length ? "mt-12" : "mt-1", mine ? "-mr-2" : "-ml-2")}>
        {marks.map((word, i) => (
          <button
            key={word}
            type="button"
            aria-label={`${word}. Hold to stamp harder`}
            onPointerDown={(e) => {
              if (e.button) return
              e.currentTarget.setPointerCapture(e.pointerId)
              lift(i)
            }}
            onPointerUp={() => drop(i)}
            onPointerCancel={() => drop(i, true)}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === "Escape") return drop(i, true)
              if (e.key !== " " && e.key !== "Enter") return
              e.preventDefault()
              if (!e.repeat) lift(i)
            }}
            onKeyUp={(e) => (e.key === " " || e.key === "Enter") && drop(i)}
            onBlur={() => drop(i, true)}
            onClick={(e) => {
              // A click with no press before it comes from assistive technology, which can't hold.
              if (e.detail === 0 && s.held < 0) onStamp({ word, force: 0.5 })
            }}
            className={cn("h-11 min-w-11 touch-none select-none rounded-xl px-2.5 [-webkit-touch-callout:none]", ring)}
          >
            <span className={cn("block text-[15px] font-extrabold uppercase leading-none transition-colors duration-200", holding === i ? "text-love [filter:drop-shadow(0_calc(var(--under)*16px)_calc(var(--under)*5px)_rgb(0_0_0/0.22))]" : "text-muted-foreground")}>{word}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
