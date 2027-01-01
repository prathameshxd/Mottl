"use client"

import * as React from "react"
import { Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"
import { clamp, Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape } from "@/registry/chat/ui/chat-bubble"

const SPEEDS = [0.75, 1, 1.25, 1.5, 2]
const [SLOW, FAST] = [SPEEDS[0], SPEEDS[SPEEDS.length - 1]]
const nearest = (n: number) => SPEEDS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a))
const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`

export interface SqueezeNoteProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The sound. Without it the note runs silently, which is enough for a picture of one. */
  src?: string
  /** How long it is at normal speed, in seconds. */
  duration: number
  /** How loud it is along the way, from 0 to 1. About 30 of them look best. */
  peaks: number[]
  mine?: boolean
  onSpeedChange?: (speed: number) => void
}

/** A voice note that is as long as it takes to hear it. Squeeze it and it plays faster, pull it out and it takes its time. */
export function SqueezeNote({ src, duration, peaks, mine, onSpeedChange, className, ...props }: SqueezeNoteProps) {
  const [playing, setPlaying] = React.useState(false)
  const [speed, setSpeed] = React.useState(1)
  const [held, setHeld] = React.useState(false)
  const [time, setTime] = React.useState(0)
  const room = React.useRef<HTMLDivElement>(null)
  const wave = React.useRef<HTMLDivElement>(null)
  const heard = React.useRef<HTMLDivElement>(null)
  const sound = React.useRef<HTMLAudioElement>(null)
  const s = React.useRef({ w: new Spring(0, 340, 17), time: 0, playing: false, normal: 130, grab: null as { x: number; w: number } | null, fingers: new Map<number, number>(), pinch: null as { far: number; w: number } | null, seek: false }).current

  /** How wide it is at normal speed. At the slowest it just fills the row. */
  const measure = () => {
    const free = (room.current?.offsetWidth ?? 320) - 156
    s.normal = clamp(free, 96, 280) * SLOW
  }
  const goal = () => s.normal / speed
  const wake = useClock((dt) => {
    const el = wave.current
    if (!el) return true
    const w = Math.max(20, s.w.step(dt))
    const pace = s.normal / w
    el.style.width = `${w}px`
    // As with an accordion, what it loses in length it gains in height.
    el.style.setProperty("--bar", `${clamp((w / peaks.length) * 0.56, 1.2, 5)}px`)
    el.style.setProperty("--tall", String(clamp(pace ** 0.45, 0.6, 1.25)))
    if (s.playing) {
      s.time = sound.current ? sound.current.currentTime : s.time + (dt > 1 ? 0 : dt * speed)
      if (s.time >= duration) {
        s.time = 0
        s.playing = false
        setPlaying(false)
      }
    }
    if (heard.current) heard.current.style.clipPath = `inset(-20% ${(1 - s.time / duration) * 100}% -20% 0)`
    if (Math.floor(s.time) !== time) setTime(Math.floor(s.time))
    return !s.playing && s.w.resting && !s.grab && !s.pinch
  })

  React.useLayoutEffect(() => {
    const fit = () => {
      measure()
      s.w.set(goal())
      wake()
    }
    fit()
    const sizes = new ResizeObserver(() => !s.grab && fit())
    if (room.current) sizes.observe(room.current)
    return () => sizes.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peaks.length])

  const choose = (n: number) => {
    setSpeed(n)
    if (sound.current) sound.current.playbackRate = n
    if (n !== speed) onSpeedChange?.(n)
    return n
  }
  const drag = (w: number) => {
    const [least, most] = [s.normal / FAST, s.normal / SLOW]
    const soft = w < least ? least - (least - w) * 0.25 : w > most ? most + (w - most) * 0.2 : w
    s.w.set(clamp(soft, 24, most + 26))
    choose(nearest(s.normal / clamp(w, least, most)))
    wake()
  }
  const settle = (n = nearest(s.normal / s.w.now)) => {
    s.grab = null
    s.pinch = null
    setHeld(false)
    s.w.goal = s.normal / choose(n)
    wake()
  }
  const toggle = () => {
    s.playing = !playing
    setPlaying(!playing)
    if (sound.current) {
      if (playing) sound.current.pause()
      else sound.current.play().catch(() => {
        s.playing = false
        setPlaying(false)
      })
    }
    wake()
  }
  const seek = (n: number) => {
    s.time = clamp(n, 0, duration - 0.05)
    if (sound.current) sound.current.currentTime = s.time
    wake()
  }
  const seekTo = (x: number) => {
    const r = wave.current!.getBoundingClientRect()
    seek(((x - r.left) / r.width) * duration)
  }
  const spread = () => {
    const [a, b] = [...s.fingers.values()]
    return Math.abs(a - b)
  }
  const lift = (e: React.PointerEvent) => {
    s.fingers.delete(e.pointerId)
    s.seek = false
    if (s.pinch) settle()
  }

  const bars = peaks.map((n, i) => <i key={i} className="h-full w-(--bar) shrink-0 rounded-full bg-current" style={{ scale: `1 calc(${clamp(n, 0.08)} * var(--tall, 1))` }} />)
  const row = "flex h-full items-center justify-between"
  return (
    <div ref={room} data-slot="squeeze-note" className={cn("flex w-full items-center gap-3", mine && "flex-row-reverse", className)} {...props}>
      <div className={cn("flex h-15 items-center py-2", mine ? "flex-row-reverse pr-4" : "pl-2", fill(mine), shape(mine))}>
        <div className="flex items-center gap-3">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className={cn("grid size-11 shrink-0 place-items-center rounded-full transition-[scale] duration-300 ease-spring active:scale-90 motion-reduce:transition-none", mine ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground", ring, "focus-visible:ring-offset-0")}>
            {playing ? <Pause aria-hidden="true" className="size-5 fill-current" strokeWidth={0} /> : <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" strokeWidth={0} />}
          </button>
          <div
            ref={wave}
            role="slider"
            tabIndex={0}
            aria-label="Voice note"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={time}
            aria-valuetext={`${clock(time)} of ${clock(duration)}`}
            onKeyDown={(e) => {
              const by = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2 }[e.key]
              if (!by) return
              e.preventDefault()
              seek(s.time + by)
            }}
            onPointerDown={(e) => {
              if (e.button) return
              e.currentTarget.setPointerCapture(e.pointerId)
              s.fingers.set(e.pointerId, e.clientX)
              if (s.fingers.size === 2) {
                s.pinch = { far: spread(), w: s.w.now }
                s.seek = false
                setHeld(true)
              } else {
                s.seek = true
                seekTo(e.clientX)
              }
            }}
            onPointerMove={(e) => {
              if (!s.fingers.has(e.pointerId)) return
              s.fingers.set(e.pointerId, e.clientX)
              if (s.pinch) drag(s.pinch.w + (spread() - s.pinch.far))
              else if (s.seek) seekTo(e.clientX)
            }}
            onPointerUp={lift}
            onPointerCancel={lift}
            className={cn("relative h-11 w-32 touch-pan-y cursor-pointer rounded-lg", ring, "focus-visible:ring-offset-0")}
          >
            <div aria-hidden="true" className={cn(row, "opacity-30")}>{bars}</div>
            <div ref={heard} aria-hidden="true" className={cn(row, "absolute inset-0")} style={{ clipPath: "inset(-20% 100% -20% 0)" }}>{bars}</div>
          </div>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Speed"
          aria-valuemin={SLOW}
          aria-valuemax={FAST}
          aria-valuenow={speed}
          aria-valuetext={`${speed} times`}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
            if (!by) return
            e.preventDefault()
            settle(SPEEDS[clamp(SPEEDS.indexOf(speed) + by, 0, SPEEDS.length - 1)])
          }}
          onPointerDown={(e) => {
            if (e.button) return
            e.currentTarget.setPointerCapture(e.pointerId)
            s.grab = { x: e.clientX, w: s.w.now }
            setHeld(true)
          }}
          onPointerMove={(e) => s.grab && drag(s.grab.w + (e.clientX - s.grab.x) * (mine ? -1 : 1))}
          onPointerUp={() => s.grab && settle()}
          onPointerCancel={() => s.grab && settle()}
          className={cn("group flex h-15 w-10 shrink-0 cursor-ew-resize touch-none items-center justify-center gap-[3px] rounded-2xl", ring, "focus-visible:ring-inset focus-visible:ring-offset-0")}
        >
          {[0, 1].map((i) => <i key={i} className={cn("h-4 w-[3px] rounded-full bg-current opacity-35 transition-[scale,opacity] duration-300 ease-spring group-hover:opacity-70 motion-reduce:transition-none", held && "scale-y-160 opacity-100")} />)}
        </div>
      </div>
      <div aria-hidden="true" className="w-12 shrink-0 text-[15px] leading-tight tabular-nums text-muted-foreground">
        <div>{clock((duration - time) / speed)}</div>
        {speed !== 1 && <div key={speed} className="ui-pop origin-left font-semibold text-foreground">{speed}×</div>}
      </div>
      {src && <audio ref={sound} src={src} preload="metadata" />}
    </div>
  )
}
