"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface RecordCardProps {
  title: string
  artist: string
  /** The sleeve. An image or anything else that fills a square. The label uses it too. */
  art: React.ReactNode
  playing: boolean
  onPlayingChange: (playing: boolean) => void
  className?: string
}

/** Thirty three and a third turns a minute, in degrees per second. */
const PACE = 200

/** A record in its sleeve. Tap and it slides out and spins up. Put a finger on it and you can scratch. */
export function RecordCard({ title, artist, art, playing, onPlayingChange, className }: RecordCardProps) {
  const disc = React.useRef<HTMLSpanElement>(null)
  const groove = React.useRef<HTMLSpanElement>(null)
  const on = React.useRef(playing)
  const grip = React.useRef<number | null>(null)
  const engine = React.useRef({ wake: () => {}, turn: (_by: number) => {} })

  React.useLayoutEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let angle = -20
    let speed = 0
    let frame = 0
    let last = 0
    const draw = () => {
      if (groove.current) groove.current.style.transform = `rotate(${angle}deg)`
    }
    const loop = (now: number) => {
      const time = Math.min(0.05, (now - last) / 1000)
      last = now
      const want = on.current ? PACE : 0
      if (grip.current === null) {
        // A heavy platter: quick to start, slow to stop.
        speed += (want - speed) * Math.min(1, time * (Math.abs(speed) > want + 40 ? 5 : on.current ? 2.6 : 1.9))
        angle += speed * time
      } else speed *= 0.86
      draw()
      frame = on.current || grip.current !== null || Math.abs(speed) > 1 ? requestAnimationFrame(loop) : 0
    }
    engine.current = {
      wake() {
        if (frame || calm.matches) return
        last = performance.now()
        frame = requestAnimationFrame(loop)
      },
      turn(by) {
        angle += by
        speed = speed * 0.6 + by * 60 * 0.4
        draw()
      },
    }
    draw()
    if (on.current) engine.current.wake()
    return () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }, [])
  React.useEffect(() => {
    on.current = playing
    engine.current.wake()
  }, [playing])

  const angleAt = (x: number, y: number) => {
    const box = disc.current!.getBoundingClientRect()
    return (Math.atan2(y - box.top - box.height / 2, x - box.left - box.width / 2) * 180) / Math.PI
  }
  useDrag(disc, {
    axis: "both",
    claim: (d) => {
      grip.current = angleAt(d.x, d.y)
      engine.current.wake()
    },
    move: (d) => {
      const next = angleAt(d.x, d.y)
      engine.current.turn(((next - (grip.current ?? next) + 540) % 360) - 180)
      grip.current = next
    },
    end: () => void (grip.current = null),
  })

  return (
    <div data-slot="record" data-playing={playing || undefined} className={cn("group/record w-full [container-type:inline-size]", className)}>
      <div className="relative h-[56cqw]">
        <button
          type="button"
          aria-pressed={playing}
          aria-label={`Play ${title} by ${artist}`}
          onClick={() => onPlayingChange(!playing)}
          className={cn(
            "peer absolute left-[22cqw] top-0 z-20 block size-[56cqw] overflow-hidden rounded-[1.4cqw] bg-neutral-900 text-left outline-none",
            "shadow-[0_5cqw_8cqw_-4cqw_rgb(0_0_0/0.6),0.6cqw_0_1cqw_rgb(0_0_0/0.35)] transition-[translate,rotate,scale] duration-[1100ms] ease-spring active:scale-[0.98] active:duration-150 group-data-playing/record:-translate-x-[22cqw] group-data-playing/record:-rotate-1",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none [&>img]:size-full [&>img]:object-cover",
          )}
        >
          {art}
          {/* Card, worn into a faint ring by the record inside. */}
          <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(closest-side,transparent_88%,rgb(255_255_255/0.13)_91%,transparent_95%),linear-gradient(90deg,rgb(255_255_255/0.2),transparent_2%,transparent_96%,rgb(0_0_0/0.35))]" />
          <span aria-hidden="true" className="ui-grain absolute inset-0 opacity-20 mix-blend-overlay" />
        </button>
        <span
          ref={disc}
          aria-hidden="true"
          className={cn(
            "absolute left-[24cqw] top-[2cqw] z-10 block size-[52cqw] touch-none rounded-full bg-[#0c0c0d] shadow-[0_4cqw_7cqw_-3cqw_rgb(0_0_0/0.65)]",
            "transition-[translate] duration-[1100ms] ease-spring group-data-playing/record:translate-x-[24cqw] group-data-playing/record:cursor-grab group-data-playing/record:active:cursor-grabbing motion-reduce:transition-none",
          )}
        >
          <span ref={groove} className="absolute inset-0 block rounded-full">
            <span className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,rgb(255_255_255/0.075)_0_0.5px,transparent_0.5px_0.62cqw)]" />
            {/* The gaps between songs. */}
            <span className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,transparent_51%,#1d1d1f_51.5%_52.4%,transparent_53%,transparent_68%,#1d1d1f_68.5%_69.3%,transparent_70%,transparent_84%,#1d1d1f_84.5%_85.2%,transparent_86%)]" />
            <span className="absolute inset-[31%] block overflow-hidden rounded-full bg-neutral-700 [&>img]:size-full [&>img]:scale-150 [&>img]:object-cover">
              {art}
              <span className="absolute inset-x-0 bottom-[13%] text-center text-[2cqw] font-semibold leading-tight text-white [text-shadow:0_0_3px_#000]">{title}</span>
            </span>
          </span>
          {/* The light stays where it is while the grooves turn under it. */}
          <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_20deg,transparent_0_6%,rgb(255_255_255/0.26)_12%,transparent_19%,transparent_48%,rgb(255_255_255/0.05)_52%,rgb(255_255_255/0.2)_61%,transparent_69%)] [mask-image:radial-gradient(closest-side,transparent_38.5%,#000_39%,#000_98%,transparent)]" />
          <span className="absolute inset-[48.4%] rounded-full bg-background shadow-[inset_0_1px_2px_rgb(0_0_0/0.5)]" />
        </span>
      </div>
      <div className="mt-6 text-center">
        <p className="text-xl font-semibold tracking-[-0.02em]">{title}</p>
        <p className="text-muted-foreground">{artist}</p>
      </div>
    </div>
  )
}
