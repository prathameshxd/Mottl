"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Spring, useFrames } from "@/registry/loaders/hooks/use-frames"

type Stage = "idle" | "working" | "done" | "failed"

export interface FlatButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  /** The word on the button. */
  children: string
  doneLabel?: string
  failedLabel?: string
  /** Do the work here. Call `report` with 0 to 1 when you know how far it is. A rejected promise shows the failed label. */
  onAction: (report: (progress: number) => void) => Promise<unknown>
}

/** Press it and the word is squashed flat. As the work goes on, the letters of the next word get up one by one. */
export function FlatButton({ children, doneLabel = "Done", failedLabel = "Try again", onAction, className, disabled, ...props }: FlatButtonProps) {
  const [stage, setStage] = React.useState<Stage>("idle")
  const known = React.useRef<number>(undefined)
  const root = React.useRef<HTMLButtonElement>(null)
  const letters = React.useRef<(HTMLSpanElement | null)[]>([])
  const springs = React.useRef<Spring[]>([])
  const since = React.useRef(0)
  const alive = React.useRef(true)
  React.useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])

  const change = (next: Stage) => {
    if (!alive.current) return
    since.current = -1
    setStage(next)
  }
  async function run() {
    if (stage === "working" || stage === "done") return
    known.current = undefined
    change("working")
    try {
      await onAction((progress) => (known.current = progress))
      change("done")
    } catch {
      change("failed")
    }
  }
  React.useEffect(() => {
    if (stage !== "done") return
    const wait = setTimeout(() => change("idle"), 2400)
    return () => clearTimeout(wait)
  }, [stage])

  // While it works the letters lying down are those of the word that comes next.
  const word = stage === "idle" ? children : stage === "failed" ? failedLabel : doneLabel
  const [shown, setShown] = React.useState(word)
  /** The old word has to be flat before the new one can take its place. */
  const falling = shown !== word
  const chars = Array.from(shown)
  useFrames(root, (t, dt, calm) => {
    if (since.current < 0) since.current = t
    const time = t - since.current
    let flat = true
    chars.forEach((_, i) => {
      const spring = (springs.current[i] ??= new Spring(1, 420, 19))
      let goal = 1
      if (falling) goal = time > i * 0.018 ? 0 : 1
      else if (stage === "working") {
        const p = known.current
        // Without a number the letters stir in their sleep, one after the other.
        goal = p === undefined ? 0.5 * Math.max(0, Math.sin(t * 4.2 - i * 0.62)) ** 6 : Math.min(1, Math.max(0, p * chars.length * 1.02 - i))
        if (p !== undefined && goal > 0 && goal < 1) goal *= 0.8 + 0.12 * Math.sin(t * 11)
      } else goal = time > i * 0.03 ? 1 : 0
      const up = calm ? (falling ? 0 : stage === "working" ? (known.current ?? 0) * chars.length > i + 0.5 ? 1 : 0.3 : 1) : Math.max(0, spring.to(goal, dt))
      if (up > 0.06) flat = false
      const el = letters.current[i]
      if (!el) return
      el.style.transform = `scale(${1 + (1 - Math.min(1, up)) * 0.1}, ${0.13 + up * 0.87})`
      el.style.opacity = String(0.72 + 0.28 * Math.min(1, up * 1.6))
    })
    if (falling && (flat || calm)) {
      springs.current = Array.from(word, () => new Spring(0, 420, 19))
      since.current = -1
      setShown(word)
      return
    }
    return !falling && stage !== "working" && time > 0.5 && springs.current.every((spring) => spring.at(1))
  })

  return (
    <button
      ref={root}
      type="button"
      data-slot="flat-button"
      data-stage={stage}
      aria-busy={stage === "working"}
      aria-label={stage === "idle" ? children : undefined}
      disabled={disabled}
      onClick={run}
      className={cn(
        "relative inline-flex h-14 shrink-0 select-none items-center justify-center rounded-2xl px-7 text-lg font-semibold outline-none",
        "transition-[scale,background-color,box-shadow,translate] duration-300 ease-bounce active:translate-y-1 active:shadow-none motion-reduce:transition-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40",
        stage === "failed" ? "bg-destructive-solid text-destructive-foreground shadow-[0_4px_0_color-mix(in_oklch,var(--destructive-solid)_70%,#000)]" : "bg-primary text-primary-foreground shadow-[0_4px_0_color-mix(in_oklch,var(--primary)_62%,#888)]",
        stage === "working" && "translate-y-1 shadow-none",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="relative inline-grid">
        {/* All words lie on top of each other, so the button keeps the width of the longest. */}
        {[children, doneLabel, failedLabel].map((text, i) => <span key={i} className="invisible col-start-1 row-start-1 whitespace-pre">{text}</span>)}
        <span key={shown} className="absolute inset-0 whitespace-pre text-center">
          {chars.map((char, i) => <span key={i} ref={(el) => void (letters.current[i] = el)} className="inline-block origin-[50%_79%]">{char}</span>)}
        </span>
      </span>
      <span role="status" className="sr-only">{stage === "working" ? "Working" : stage === "idle" ? "" : word}</span>
    </button>
  )
}
