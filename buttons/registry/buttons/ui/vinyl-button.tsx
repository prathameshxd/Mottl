"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface VinylButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick" | "title"> {
  playing: boolean
  onPlayingChange: (playing: boolean) => void
  title: string
  artist?: string
  /** The sleeve. An image or anything that fills a square. */
  cover: React.ReactNode
}

/** Play and pause with a real record. It slides out of its sleeve and gets up to speed. */
export function VinylButton({ playing, onPlayingChange, title, artist, cover, className, ...props }: VinylButtonProps) {
  const disc = React.useRef<HTMLSpanElement>(null)
  React.useEffect(() => {
    const el = disc.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const spin = el.getAnimations()[0] ?? el.animate({ transform: ["rotate(0deg)", "rotate(360deg)"] }, { duration: 1800, iterations: Infinity })
    if (!playing && spin.playState === "paused") return
    // Up to speed and down again, as a turntable does.
    const from = playing ? (spin.playState === "paused" ? 0 : spin.playbackRate) : spin.playbackRate
    const start = performance.now()
    let frame = 0
    spin.play()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / (playing ? 900 : 1100))
      spin.playbackRate = from + ((playing ? 1 : 0) - from) * (1 - (1 - t) ** 2)
      if (t < 1) frame = requestAnimationFrame(step)
      else if (!playing) spin.pause()
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const slide = "transition-[translate] duration-[800ms] ease-spring motion-reduce:transition-none"
  return (
    <button
      type="button"
      data-slot="vinyl-button"
      aria-pressed={playing}
      aria-label={`Play ${title}${artist ? ` by ${artist}` : ""}`}
      onClick={() => onPlayingChange(!playing)}
      className={cn(
        "group relative inline-flex h-28 w-[22rem] max-w-full select-none items-center overflow-hidden rounded-[1.75rem] bg-card p-3 dark:bg-secondary text-left text-card-foreground outline-none",
        "shadow-[inset_0_0_0_1px_var(--border),0_22px_36px_-26px_rgb(0_0_0/0.6)] transition-[scale] duration-500 ease-bounce active:scale-[0.97] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className={cn("absolute left-3.5 top-3.5 size-[5.25rem]", slide, playing ? "translate-x-[4.1rem]" : "translate-x-1 group-hover:translate-x-4")}>
        <span className="absolute inset-0 rounded-full shadow-[0_4px_10px_rgb(0_0_0/0.45)]" />
        <span ref={disc} className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,#101010_0_1px,#292929_1px_2.5px)]">
          <span className="absolute inset-[31%] overflow-hidden rounded-full [&>*]:size-full [&>*]:object-cover">{cover}</span>
          <span className="absolute inset-[47%] rounded-full bg-card dark:bg-secondary" />
        </span>
        {/* The light stays put while the record turns. */}
        <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_25deg,transparent_0_8%,rgb(255_255_255/0.34)_13%,transparent_19%_56%,rgb(255_255_255/0.28)_62%,transparent_68%)] [mask:radial-gradient(circle,transparent_31%,#000_32%)]" />
      </span>
      <span aria-hidden="true" className="relative size-[5.5rem] shrink-0 overflow-hidden rounded-xl shadow-[3px_0_10px_-2px_rgb(0_0_0/0.4)] [&>*]:size-full [&>*]:object-cover">
        {cover}
        <span className="absolute inset-0 !w-full rounded-xl shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18),inset_-5px_0_6px_-4px_rgb(0_0_0/0.35)]" />
      </span>
      <span className={cn("relative ml-6 min-w-0 max-w-[10.5rem] flex-1", slide, playing && "translate-x-[3.1rem]")}>
        <span className="block truncate text-lg font-semibold leading-tight tracking-[-0.015em]">{title}</span>
        {artist ? <span className="block truncate text-[15px] text-muted-foreground">{artist}</span> : null}
        <span aria-hidden="true" className="mt-1.5 grid text-[15px] font-medium">
          {["Play", "Pause"].map((t, i) => (
            <span key={t} className={cn("transition-[opacity,translate] duration-300 ease-agent [grid-area:1/1] motion-reduce:transition-none", playing !== (i === 1) && (i ? "translate-y-2 opacity-0" : "-translate-y-2 opacity-0"))}>{t}</span>
          ))}
        </span>
      </span>
    </button>
  )
}
