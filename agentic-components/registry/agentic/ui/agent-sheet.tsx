"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface AgentSheetProps extends Omit<React.ComponentProps<"dialog">, "title" | "open"> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  footer?: React.ReactNode
}

const EXIT_MS = 260

/** Built on the browser's own dialog, which handles focus, Escape and the page behind. */
export function AgentSheet({
  open,
  onOpenChange,
  title,
  description,
  footer,
  className,
  children,
  ...props
}: AgentSheetProps) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const drag = React.useRef<{ y: number; t: number } | null>(null)
  const [shown, setShown] = React.useState(false)
  const [offset, setOffset] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const id = React.useId()

  React.useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open) {
      setOffset(0)
      if (!dialog.open) dialog.showModal()
      // Paint the starting position first, so there is something to move from.
      dialog.getBoundingClientRect()
      setShown(true)
      const { overflow } = document.documentElement.style
      document.documentElement.style.overflow = "hidden"
      return () => {
        document.documentElement.style.overflow = overflow
      }
    }
    setShown(false)
    const t = setTimeout(() => dialog.close(), dialog.open ? EXIT_MS : 0)
    return () => clearTimeout(t)
  }, [open])

  function release(e: React.PointerEvent) {
    if (!drag.current) return
    const moved = Math.max(0, e.clientY - drag.current.y)
    const speed = moved / Math.max(1, e.timeStamp - drag.current.t)
    drag.current = null
    setDragging(false)
    if (moved > 120 || (moved > 24 && speed > 0.6)) onOpenChange(false)
    else setOffset(0)
  }

  return (
    <dialog
      ref={ref}
      data-slot="agent-sheet"
      data-shown={shown}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onOpenChange(false)
      }}
      // Browsers can force a close, for example on a second Escape.
      onClose={(e) => e.target === e.currentTarget && open && onOpenChange(false)}
      onPointerDown={(e) => e.target === e.currentTarget && onOpenChange(false)}
      style={{
        ...(shown && offset ? { transform: `translateY(${offset}px)` } : null),
        ...(dragging ? { transition: "none" } : null),
      }}
      className={cn(
        "fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[1.25rem] border border-border bg-popover text-popover-foreground outline-none open:flex",
        "translate-y-full transition-transform duration-[260ms] ease-agent data-[shown=true]:translate-y-0 data-[shown=true]:duration-[420ms] motion-reduce:transition-none",
        "backdrop:bg-black/40 backdrop:opacity-0 backdrop:transition-opacity backdrop:duration-[260ms] data-[shown=true]:backdrop:opacity-100",
        "sm:inset-y-3 sm:left-auto sm:right-3 sm:h-auto sm:max-h-none sm:w-[26rem] sm:max-w-[calc(100vw-1.5rem)] sm:rounded-2xl",
        "sm:translate-x-[calc(100%+0.75rem)] sm:translate-y-0 sm:data-[shown=true]:translate-x-0",
        className,
      )}
      {...props}
    >
      <div
        className="relative shrink-0 touch-none px-5 pb-3 pt-6 sm:touch-auto sm:pt-4"
        onPointerDown={(e) => {
          if (window.matchMedia("(min-width: 40rem)").matches || (e.target as Element).closest("button")) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { y: e.clientY, t: e.timeStamp }
          setDragging(true)
        }}
        onPointerMove={(e) => drag.current && setOffset(Math.max(0, e.clientY - drag.current.y))}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-1 w-9 -translate-x-1/2 rounded-full bg-input sm:hidden" />
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 pt-1.5">
            <h2 id={`${id}-title`} className="text-base font-semibold">{title}</h2>
            {description ? <p id={`${id}-description`} className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onOpenChange(false)}
            className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
          >
            <X aria-hidden="true" className="size-[18px]" />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 text-sm">{children}</div>
      {footer ? (
        <div className="flex shrink-0 gap-2 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">{footer}</div>
      ) : null}
    </dialog>
  )
}
