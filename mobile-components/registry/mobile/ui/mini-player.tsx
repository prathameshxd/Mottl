"use client"

import * as React from "react"
import { ChevronDown, Pause, Play, SkipBack, SkipForward } from "lucide-react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { rubber, useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface PlayerTrack {
  title: string
  by: string
  art: string
  /** The player takes this colour. Text on it is white, so keep it deep. */
  colour: string
  /** Length in seconds. */
  length: number
}

export interface MiniPlayerProps {
  track: PlayerTrack
  playing: boolean
  onPlayingChange: (playing: boolean) => void
  /** Seconds played. */
  time: number
  onSeek: (time: number) => void
  onNext: () => void
  onBack: () => void
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Space under the small bar, for a tab bar. */
  lift?: number
  /** It fills the nearest positioned parent. Pass "fixed" to cover the whole screen. */
  className?: string
}

const BAR = 64
const SIDE = 10
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const part = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)))
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

/** What's playing, as a small bar you pull up into a full player. The cover travels between the two, under your thumb. */
export function MiniPlayer({ track, playing, onPlayingChange, time, onSeek, onNext, onBack, open, onOpenChange, lift = 12, className }: MiniPlayerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const small = React.useRef<HTMLDivElement>(null)
  const big = React.useRef<HTMLDivElement>(null)
  const cover = React.useRef<HTMLDivElement>(null)
  const box = React.useRef({ w: 0, h: 0, far: 1, art: 1, top: 0 })
  const start = React.useRef(0)
  const shown = React.useRef(open)
  shown.current = open

  const rise = useSpring((y) => {
    const { w, h, far, art, top } = box.current
    if (!panel.current || !h) return
    const raw = y / far
    const t = Math.max(0, Math.min(1, raw))
    const past = Math.max(0, y - far)
    const bar = h - lift - BAR
    const inset = [mix(bar, 0, t), mix(SIDE, 0, t), mix(lift, 0, t), mix(SIDE, 0, t)].map((n) => `${n}px`).join(" ")
    panel.current.style.clipPath = `inset(${inset} round ${mix(22, 0, part(t, 0.7, 1))}px)`
    const scale = mix(44 / art, 1, t)
    cover.current!.style.transform = `translate(${mix(SIDE + 10, (w - art) / 2, t)}px, ${mix(bar + 10, top, t) - past * 0.3}px) scale(${scale})`
    cover.current!.style.borderRadius = `${mix(12, 24, t) / scale}px`
    small.current!.style.transform = `translateY(${-(bar - 0) * t}px)`
    small.current!.style.opacity = String(1 - part(t, 0, 0.3))
    big.current!.style.transform = `translateY(${(1 - t) * 90 - past * 0.5}px)`
    big.current!.style.opacity = String(part(t, 0.45, 1))
  }, { stiffness: 230, damping: 25 })

  React.useLayoutEffect(() => {
    const measure = () => {
      const w = root.current!.offsetWidth
      const h = root.current!.offsetHeight
      box.current = { w, h, far: Math.max(1, h - BAR - lift), art: Math.min(w - 56, h * 0.42), top: h * 0.15 }
      cover.current!.style.width = cover.current!.style.height = `${box.current.art}px`
      big.current!.style.top = `${box.current.top + box.current.art + 26}px`
      rise.set(shown.current ? box.current.far : 0)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [rise, lift])

  const first = React.useRef(true)
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    rise.to(open ? box.current.far : 0)
    ;(open ? big : small).current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true })
  }, [open, rise])

  useDrag(panel, {
    axis: "y",
    claim: () => void (start.current = rise.value),
    move: ({ dy }) => {
      const y = start.current - dy
      const { far } = box.current
      rise.set(y < 0 ? 0 : y > far ? far + rubber(y - far, 60) : y)
    },
    end: ({ vy }) => {
      const { far } = box.current
      const next = rise.value - vy * 0.2 > far / 2
      if (next !== open) {
        tick()
        onOpenChange(next)
      }
      rise.to(next ? far : 0, -vy)
    },
  })

  const press = "grid shrink-0 place-items-center rounded-full outline-none transition-[scale,background-color] duration-500 ease-bounce active:scale-[0.82] active:duration-100 focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none [&_svg]:fill-current"
  const done = time / track.length
  return (
    <div ref={root} data-slot="mini-player" data-open={open} className={cn("pointer-events-none absolute inset-0 z-30 text-white", className)}>
      <div
        ref={panel}
        role="region"
        aria-label="Player"
        onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), onOpenChange(false))}
        style={{ backgroundColor: track.colour }}
        className="pointer-events-auto absolute inset-0 touch-none select-none overflow-hidden transition-[background-color] duration-700"
      >
        <div ref={cover} className="pointer-events-none absolute left-0 top-0 origin-top-left overflow-hidden shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
          <img key={track.art} src={track.art} alt="" draggable={false} className="size-full animate-[ui-fade_400ms_ease-out] object-cover" />
        </div>

        <div ref={small} inert={open} style={{ left: SIDE, right: SIDE, bottom: lift, height: BAR }} className="absolute flex items-center gap-1 pl-[4.1rem] pr-2">
          <button type="button" aria-label={`Open the player, ${track.title}`} onClick={() => onOpenChange(true)} className="absolute inset-0 rounded-[22px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white" />
          <span className="pointer-events-none min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[15px] font-semibold">{track.title}</span>
            <span className="block truncate text-[13px] opacity-80">{track.by}</span>
          </span>
          <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => { tick(); onPlayingChange(!playing) }} className={cn(press, "relative size-11")}>{playing ? <Pause className="size-5" strokeWidth={0} /> : <Play className="size-5" strokeWidth={0} />}</button>
          <button type="button" aria-label="Next" onClick={() => { tick(); onNext() }} className={cn(press, "relative size-11")}><SkipForward className="size-5" /></button>
          <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 overflow-hidden rounded-full bg-white/20"><span style={{ width: `${done * 100}%` }} className="block h-full bg-white" /></span>
        </div>

        <button type="button" aria-label="Close the player" inert={!open} onClick={() => onOpenChange(false)} className={cn("absolute left-1/2 top-[max(3rem,env(safe-area-inset-top))] grid h-11 w-16 -translate-x-1/2 place-items-center rounded-full outline-none transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-white", open ? "opacity-70 delay-200" : "opacity-0")}><ChevronDown aria-hidden="true" className="size-7" /></button>

        <div ref={big} inert={!open} className="absolute inset-x-7">
          <p className="truncate text-[1.7rem] font-semibold leading-tight tracking-[-0.03em]">{track.title}</p>
          <p className="truncate text-[17px] opacity-80">{track.by}</p>
          <Seek time={time} length={track.length} playing={playing} onSeek={onSeek} />
          <div className="mt-3 flex items-center justify-between px-2">
            <button type="button" aria-label="Back" onClick={() => { tick(); onBack() }} className={cn(press, "size-14")}><SkipBack className="size-8" /></button>
            <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => { tick(12); onPlayingChange(!playing) }} className={cn(press, "size-[4.75rem] bg-white focus-visible:ring-offset-2")} style={{ color: track.colour }}>
              {playing ? <Pause className="size-8" strokeWidth={0} /> : <Play className="size-8 translate-x-0.5" strokeWidth={0} />}
            </button>
            <button type="button" aria-label="Next" onClick={() => { tick(); onNext() }} className={cn(press, "size-14")}><SkipForward className="size-8" /></button>
          </div>
        </div>
      </div>
    </div>
  )
}

const WAVE = Array.from({ length: 60 }, (_, i) => `${i ? "" : "M0 8"}q5 ${i % 2 ? 9 : -9} 10 0`).join("")

/** The played part is a wave while the music runs, and lies flat when it stops. */
function Seek({ time, length, playing, onSeek }: { time: number; length: number; playing: boolean; onSeek: (time: number) => void }) {
  const done = (time / length) * 100
  return (
    <div className="group relative mt-4">
      <div className="relative h-11">
        <input
          type="range"
          aria-label="Position"
          aria-valuetext={`${clock(time)} of ${clock(length)}`}
          min={0}
          max={length}
          step={1}
          value={Math.floor(time)}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="peer absolute inset-0 z-10 size-full cursor-pointer touch-none opacity-0"
        />
        <span aria-hidden="true" style={{ left: `${done}%` }} className="absolute right-0 top-1/2 ml-3 h-1 -translate-y-1/2 rounded-full bg-white/25" />
        <span aria-hidden="true" style={{ width: `calc(${done}% - 3px)` }} className="absolute left-0 top-1/2 h-4 -translate-y-1/2 overflow-hidden">
          <svg width="600" height="16" className={cn("max-w-none overflow-visible motion-reduce:animate-none", "animate-[player-wave_900ms_linear_infinite]", !playing && "[animation-play-state:paused]")}>
            <path d={WAVE} fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="origin-[0_8px] transition-transform duration-500 ease-spring motion-reduce:transition-none" style={{ transform: playing ? "none" : "scaleY(0)" }} />
          </svg>
        </span>
        <span aria-hidden="true" style={{ left: `${done}%` }} className="absolute top-1/2 h-6 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white transition-[height] duration-300 ease-bounce peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-white peer-active:h-9 motion-reduce:transition-none" />
      </div>
      <div className="flex justify-between text-[13px] tabular-nums opacity-80"><span>{clock(time)}</span><span>{clock(length)}</span></div>
      <style href="mottl-player" precedence="default">{"@keyframes player-wave{to{transform:translateX(-20px)}}"}</style>
    </div>
  )
}
