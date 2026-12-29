"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ShutterButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  on: boolean
  onChange: (on: boolean) => void
  offLabel: React.ReactNode
  onLabel: React.ReactNode
  /** Added to the face while it is on. */
  onClassName?: string
}

const BLADES = 9
const TIME = 820

/** Steel blades close over the button like a camera shutter, and open on its other state. */
export function ShutterButton({ on, onChange, offLabel, onLabel, onClassName, className, ...props }: ShutterButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null)
  const blades = React.useRef<(SVGPathElement | null)[]>([])
  const [shown, setShown] = React.useState(on)
  const [busy, setBusy] = React.useState(false)
  const first = React.useRef(on)

  React.useLayoutEffect(() => {
    const el = button.current
    if (!el || first.current === on) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      first.current = on
      setShown(on)
      return
    }
    const w = el.offsetWidth
    const h = el.offsetHeight
    // A little past the corners, so nothing shows when it is open.
    const wide = Math.hypot(w, h) / 2 / Math.cos(Math.PI / BLADES) + 4
    const start = performance.now()
    let frame = 0
    let swapped = false
    setBusy(true)
    const paint = (now: number) => {
      const t = Math.min(1, (now - start) / TIME)
      const half = Math.min(1, Math.abs(t - 0.5) * 2.5 - 0.12)
      const open = half <= 0 ? 0 : half ** 2.2
      if (t >= 0.5 && !swapped) {
        swapped = true
        first.current = on
        setShown(on)
      }
      const turn = t * 1.7
      const spot = (i: number) => {
        const a = (i / BLADES) * Math.PI * 2 + turn
        return [Math.cos(a) * wide * open, Math.sin(a) * wide * open, a + Math.PI / 2 + Math.PI / BLADES]
      }
      // Each blade fills the space between one edge of the hole and the next.
      blades.current.forEach((path, i) => {
        const [x, y, next] = spot(i + 1)
        const last = spot(i)[2]
        const far = wide * 3
        path?.setAttribute("d", `M${x} ${y}L${x + Math.cos(last) * far} ${y + Math.sin(last) * far}L${x + Math.cos(next) * far} ${y + Math.sin(next) * far}Z`)
        path?.setAttribute("fill", `hsl(220 6% ${17 + 13 * (0.5 + 0.5 * Math.cos(last + 0.9))}%)`)
      })
      if (t < 1) frame = requestAnimationFrame(paint)
      else setBusy(false)
    }
    paint(start)
    return () => {
      cancelAnimationFrame(frame)
      setBusy(false)
    }
  }, [on])

  return (
    <button
      ref={button}
      type="button"
      data-slot="shutter-button"
      data-busy={busy || undefined}
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        "relative inline-grid h-24 select-none place-items-center overflow-hidden rounded-full border-[5px] border-neutral-900 px-14 text-xl font-semibold tracking-[-0.01em] outline-none dark:border-neutral-600",
        "transition-[scale] duration-500 ease-bounce active:scale-[0.95] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        shown ? cn("bg-[#d7ff3e] text-[#141a00]", onClassName) : "bg-card text-card-foreground dark:bg-secondary",
        className,
      )}
      {...props}
    >
      {/* Both answers hold the width open, so it never jumps. */}
      {[offLabel, onLabel].map((l, i) => (
        <span key={i} aria-hidden={shown !== (i === 1)} className={cn("flex items-center gap-3 [grid-area:1/1] [&_svg]:size-6", shown !== (i === 1) && "invisible")}>{l}</span>
      ))}
      <svg aria-hidden="true" className={cn("pointer-events-none absolute left-1/2 top-1/2 overflow-visible", !busy && "hidden")} width="1" height="1">
        {Array.from({ length: BLADES }, (_, i) => <path key={i} ref={(e) => void (blades.current[i] = e)} stroke="#0a0a0b" strokeWidth="1.4" strokeLinejoin="round" />)}
      </svg>
    </button>
  )
}
