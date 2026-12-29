"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FlapButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** What the board reads now. Change it and the letters flip over. */
  text: string
  /** Number of flaps. Keep it at the longest text you will show. */
  length?: number
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const TICK = 85

/** An old departure board you can press. */
export function FlapButton({ text, length = text.length, className, ...props }: FlapButtonProps) {
  const cells = [...text.toUpperCase().slice(0, length).padEnd(length)]
  return (
    <button
      type="button"
      data-slot="flap-button"
      aria-label={text}
      className={cn(
        "inline-flex select-none gap-[3px] rounded-2xl bg-neutral-950 p-2.5 outline-none shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_18px_32px_-18px_rgb(0_0_0/0.7)]",
        "transition-[scale] duration-500 ease-bounce active:scale-[0.95] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {cells.map((c, i) => <Flap key={i} letter={c} wait={i} />)}
    </button>
  )
}

function Flap({ letter, wait }: { letter: string; wait: number }) {
  const [now, setNow] = React.useState({ is: letter, was: letter, turn: 0 })
  const shown = React.useRef(letter)

  React.useEffect(() => {
    if (shown.current === letter) return
    const show = (next: string) => {
      const was = shown.current
      shown.current = next
      setNow((n) => ({ is: next, was, turn: n.turn + 1 }))
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return show(letter)
    // Runs past a few letters first, longer for each place to the right.
    let left = 3 + wait
    const t = setInterval(() => {
      left--
      show(left > 0 ? LETTERS[(letter.charCodeAt(0) + left * 7) % 26] : letter)
      if (left <= 0) clearInterval(t)
    }, TICK)
    return () => clearInterval(t)
  }, [letter, wait])

  const half = "absolute inset-x-0 h-1/2 overflow-hidden bg-neutral-800 [backface-visibility:hidden]"
  const top = cn(half, "top-0 origin-bottom rounded-t-md border-b border-black/70")
  const low = cn(half, "bottom-0 origin-top rounded-b-md")
  const face = "absolute inset-x-0 h-[200%] grid place-items-center"
  const turning = now.turn > 0 && now.is !== now.was
  return (
    <span aria-hidden="true" className="relative h-12 w-[1.6rem] font-mono text-2xl font-medium leading-none text-white [perspective:180px] sm:h-14 sm:w-8 sm:text-[1.75rem]">
      <span className={top}><span className={cn(face, "top-0")}>{now.is}</span></span>
      <span className={cn(low, "bg-neutral-900")}><span className={cn(face, "bottom-0")}>{turning ? now.was : now.is}</span></span>
      {turning ? (
        <React.Fragment key={now.turn}>
          <span className={cn(top, "animate-[ui-flap-down_70ms_ease-in_both]")}><span className={cn(face, "top-0")}>{now.was}</span></span>
          <span className={cn(low, "animate-[ui-flap-up_70ms_70ms_ease-out_both] bg-neutral-900")}><span className={cn(face, "bottom-0")}>{now.is}</span></span>
        </React.Fragment>
      ) : null}
    </span>
  )
}
