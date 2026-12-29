"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ReceiptButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  /** Shown once it has printed. Pressing it tears the receipt off. */
  paidLabel?: string
  title: string
  lines: { name: string; price: string }[]
  total: string
  onPay?: () => void
  /** Runs when the receipt is torn off. */
  onTear?: () => void
}

const PRINT = 1900
// The paper moves a line, waits, and moves again.
const FEED = "linear(0, 0.13 7%, 0.13 13%, 0.3 22%, 0.3 28%, 0.44 36%, 0.44 43%, 0.62 54%, 0.62 60%, 0.8 72%, 0.8 80%, 1.03 95%, 1)"

/** Pays, then prints the receipt out of its own bottom edge. Press again to tear it off. */
export function ReceiptButton({ label, paidLabel = "Tear off", title, lines, total, onPay, onTear, className, ...props }: ReceiptButtonProps) {
  const [stage, setStage] = React.useState<"ready" | "printing" | "printed" | "torn">("ready")
  React.useEffect(() => {
    if (stage !== "printing" && stage !== "torn") return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const t = setTimeout(() => setStage(stage === "printing" ? "printed" : "ready"), calm ? 0 : stage === "printing" ? PRINT : 620)
    return () => clearTimeout(t)
  }, [stage])

  const out = stage !== "ready"
  const text = stage === "printing" ? "Printing" : stage === "printed" ? paidLabel : label
  return (
    <span className={cn("relative inline-flex w-72 flex-col", className)}>
      <button
        type="button"
        data-slot="receipt-button"
        data-stage={stage}
        aria-disabled={stage === "printing" || stage === "torn" || undefined}
        onClick={() => {
          if (stage === "ready") {
            setStage("printing")
            onPay?.()
          } else if (stage === "printed") {
            setStage("torn")
            onTear?.()
          }
        }}
        className={cn(
          "relative z-10 h-[4.5rem] select-none rounded-[1.4rem] bg-neutral-900 pb-2 text-lg font-medium text-white outline-none dark:bg-neutral-800",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_16px_28px_-18px_rgb(0_0_0/0.8)] transition-[scale] duration-500 ease-bounce active:scale-[0.97] active:duration-100 motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
        {...props}
      >
        <span key={text} className={cn("flex items-center justify-center gap-2.5", out && "ui-rise")}>
          <span aria-hidden="true" className={cn("size-2 rounded-full transition-colors duration-300", stage === "ready" ? "bg-white/30" : stage === "printing" ? "animate-pulse bg-amber-400 motion-reduce:animate-none" : "bg-emerald-400")} />
          {text}
        </span>
        {/* The slot. */}
        <span aria-hidden="true" className="absolute inset-x-3 bottom-1.5 h-[7px] rounded-full bg-black shadow-[inset_0_2px_2px_#000,0_1px_0_rgb(255_255_255/0.16)]" />
      </button>
      <span className="pointer-events-none absolute inset-x-0 top-[calc(4.5rem-10px)] z-20 overflow-hidden px-5 pb-14 [clip-path:inset(0_-40px_-200px_-40px)]">
        <span
          aria-hidden={!out}
          style={{ transition: stage === "printing" ? `translate ${PRINT}ms ${FEED}` : stage === "torn" ? "translate 600ms cubic-bezier(0.5,0,0.8,0.4), rotate 600ms ease-in, opacity 600ms ease-in" : "none" }}
          className={cn(
            "block origin-top-left bg-[linear-gradient(#cfcbc0,#fffdf6_14px)] px-4 pb-6 pt-5 font-mono text-[13px] leading-6 text-neutral-900 drop-shadow-[0_12px_14px_rgb(0_0_0/0.16)]",
            // A torn, toothed edge.
            "[mask:linear-gradient(#000_0_0)_top/100%_calc(100%-6px)_no-repeat,conic-gradient(from_-45deg_at_50%_100%,#000_90deg,#0000_0)_bottom/12px_6.5px_repeat-x]",
            stage === "ready" && "invisible -translate-y-full",
            stage === "torn" && "translate-x-5 translate-y-36 rotate-[9deg] opacity-0",
            "motion-reduce:!transition-none",
          )}
        >
          <span className="block text-center font-semibold">{title}</span>
          <span className="my-2 block border-t border-dashed border-neutral-400" />
          {lines.map((l) => (
            <span key={l.name} className="flex justify-between gap-4"><span className="truncate">{l.name}</span><span className="tabular-nums">{l.price}</span></span>
          ))}
          <span className="my-2 block border-t border-dashed border-neutral-400" />
          <span className="flex justify-between font-semibold"><span>Total</span><span className="tabular-nums">{total}</span></span>
          <span aria-hidden="true" className="mt-3 block h-9 bg-[repeating-linear-gradient(90deg,#171717_0_2px,#0000_2px_3px,#171717_3px_4px,#0000_4px_7px,#171717_7px_10px,#0000_10px_12px,#171717_12px_13px,#0000_13px_17px)]" />
        </span>
      </span>
      <span role="status" className="sr-only">{stage === "printed" ? `Paid ${total}` : ""}</span>
    </span>
  )
}
