"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface GuardButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  doneLabel?: string
  /** Runs on the second press, once the cover is up. */
  onFire?: () => void
  /** The cover drops again after this many milliseconds. */
  closeAfter?: number
}

/** A red button under a clear cover. The first press lifts the cover, the second one means it. */
export function GuardButton({ label, doneLabel = "Done", onFire, closeAfter = 4000, className, onKeyDown, ...props }: GuardButtonProps) {
  const [stage, setStage] = React.useState<"closed" | "open" | "fired">("closed")
  React.useEffect(() => {
    if (stage === "closed") return
    const t = setTimeout(() => setStage("closed"), stage === "open" ? closeAfter : 1800)
    return () => clearTimeout(t)
  }, [stage, closeAfter])

  return (
    <button
      type="button"
      data-slot="guard-button"
      data-stage={stage}
      onKeyDown={(e) => {
        if (e.key === "Escape" && stage === "open") setStage("closed")
        onKeyDown?.(e)
      }}
      onClick={() => {
        if (stage === "closed") return setStage("open")
        if (stage === "fired") return
        setStage("fired")
        onFire?.()
      }}
      className={cn(
        "group relative inline-block h-28 w-72 select-none rounded-[1.75rem] p-3 text-xl font-semibold text-white outline-none [perspective:700px]",
        "bg-[repeating-linear-gradient(-45deg,#ffc91f_0_14px,#17150f_14px_28px)] shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_22px_34px_-22px_rgb(0_0_0/0.8)] dark:shadow-[inset_0_0_0_1.5px_#55534b]",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    >
      <span className="block size-full rounded-[1.15rem] bg-neutral-950 p-2 shadow-[inset_0_3px_8px_#000]">
        <span
          className={cn(
            "grid size-full place-items-center rounded-[0.85rem] bg-[linear-gradient(#ff4b3e,#d3180f)] transition-[translate,box-shadow,filter] duration-300 ease-bounce motion-reduce:transition-none",
            stage === "fired"
              ? "translate-y-[3px] shadow-[inset_0_4px_10px_rgb(90_0_0/0.7)] duration-75"
              : "-translate-y-[3px] shadow-[inset_0_2px_0_rgb(255_255_255/0.4),0_6px_0_#7d0a05] group-active:group-data-[stage=open]:translate-y-[3px] group-active:group-data-[stage=open]:shadow-[inset_0_2px_0_rgb(255_255_255/0.2),0_0_0_#7d0a05]",
          )}
        >
          <span key={stage === "fired" ? "fired" : "label"} className={cn(stage === "fired" && "ui-pop")}>{stage === "fired" ? doneLabel : label}</span>
        </span>
      </span>
      {/* The cover hangs from its top edge. */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-1.5 inset-y-1.5 origin-top rounded-[1.4rem] border border-white/50 transition-transform motion-reduce:transition-none",
          "bg-[linear-gradient(115deg,rgb(255_255_255/0.5),rgb(255_255_255/0.08)_32%,rgb(255_255_255/0.05)_58%,rgb(255_255_255/0.3)_60%,rgb(255_255_255/0.06)_72%)] shadow-[inset_0_-10px_14px_-8px_rgb(255_255_255/0.55),inset_0_0_0_3px_rgb(255_255_255/0.12),0_8px_14px_-6px_rgb(0_0_0/0.5)]",
          stage === "closed" ? "duration-500 ease-bounce group-hover:[transform:rotateX(9deg)] group-active:[transform:rotateX(20deg)]" : "duration-700 ease-spring [transform:rotateX(112deg)]",
        )}
      >
        <span className="absolute bottom-0 left-1/2 h-3 w-16 -translate-x-1/2 rounded-t-lg border-x border-t border-white/60 bg-white/25" />
      </span>
      <span aria-hidden="true" className="absolute inset-x-12 top-0.5 flex justify-between">{[0, 1].map((i) => <span key={i} className="h-2.5 w-8 rounded-full bg-[linear-gradient(#f5f5f5,#8d8d8d)] shadow-[0_1px_2px_rgb(0_0_0/0.6)]" />)}</span>
      <span role="status" className="sr-only">{stage === "open" ? "Cover open. Press again to confirm." : stage === "fired" ? doneLabel : ""}</span>
    </button>
  )
}
