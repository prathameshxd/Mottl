"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ShredButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  label: string
  icon?: React.ReactNode
  doneLabel?: string
  /** Runs when the last of it has gone through. */
  onShred?: () => void
  /** Brings the button back after this many milliseconds. Leave out to keep it gone. */
  resetAfter?: number
}

const STRIPS = 16
const FEED = 950

/** Feeds itself through a slot and comes out in strips. */
export function ShredButton({ label, icon, doneLabel = "Deleted", onShred, resetAfter, className, ...props }: ShredButtonProps) {
  const [stage, setStage] = React.useState<"whole" | "shredding" | "gone">("whole")
  const done = React.useRef(onShred)
  done.current = onShred

  React.useEffect(() => {
    if (stage === "whole") return
    if (stage === "gone") {
      if (!resetAfter) return
      const t = setTimeout(() => setStage("whole"), resetAfter)
      return () => clearTimeout(t)
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const t = setTimeout(() => {
      done.current?.()
      setStage("gone")
    }, calm ? 0 : FEED + 550)
    return () => clearTimeout(t)
  }, [stage, resetAfter])

  const face = (
    <span className="flex h-16 w-full items-center justify-center gap-2.5 whitespace-nowrap bg-destructive-solid px-9 text-lg font-medium text-destructive-foreground [&_svg]:size-5">
      {icon}
      {label}
    </span>
  )
  const busy = stage === "shredding"
  return (
    <span className="relative inline-block pb-20">
      <button
        type="button"
        data-slot="shred-button"
        data-stage={stage}
        aria-disabled={stage !== "whole"}
        onClick={() => stage === "whole" && setStage("shredding")}
        className={cn(
          "relative block overflow-hidden outline-none transition-[scale,border-radius] duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
          stage === "whole" ? "ui-pop rounded-2xl active:scale-95" : "cursor-default rounded-none",
          className,
        )}
        {...props}
      >
        <span className={cn("block", busy && "animate-[ui-feed_950ms_linear_both]", stage === "gone" && "invisible")}>{face}</span>
      </button>
      {stage === "gone" ? <span className="ui-rise absolute inset-x-0 top-0 grid h-16 place-items-center text-lg font-medium text-muted-foreground">{doneLabel}</span> : null}
      {busy ? (
        <span aria-hidden="true" className="pointer-events-none motion-reduce:hidden">
          <span className="ui-pop absolute -inset-x-4 top-[3.8rem] z-10 h-3 rounded-full bg-neutral-950 shadow-[inset_0_-3px_3px_rgb(255_255_255/0.18),0_8px_14px_-6px_rgb(0_0_0/0.6)]" />
          <span className="absolute inset-x-0 top-16 h-40 overflow-hidden">
            <span className="flex">
              {Array.from({ length: STRIPS }, (_, i) => (
                <span
                  key={i}
                  style={{ "--drop": `${70 + ((i * 37) % 40)}px`, "--turn": `${((i * 53) % 44) - 22}deg`, "--late": `${FEED + ((i * 29) % 120)}ms` } as React.CSSProperties}
                  className="block min-w-0 flex-1 animate-[ui-strip-out_950ms_linear_both]"
                >
                  <span className="block animate-[ui-strip-drop_480ms_var(--late)_ease-in_both] overflow-hidden pr-[2px]">
                    {/* Every strip holds the whole face, moved along to its own slice. */}
                    <span style={{ width: `${STRIPS * 100}%`, transform: `translateX(${(-100 / STRIPS) * i}%)` }} className="block">{face}</span>
                  </span>
                </span>
              ))}
            </span>
          </span>
        </span>
      ) : null}
      <span role="status" className="sr-only">{stage === "gone" ? doneLabel : ""}</span>
    </span>
  )
}
