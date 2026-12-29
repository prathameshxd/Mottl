"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { useWidth } from "@/registry/buttons/hooks/use-width"

export interface SplitAction {
  id: string
  label: string
  icon: React.ReactNode
  onSelect: () => void
}

export interface SplitButtonProps {
  label: string
  icon?: React.ReactNode
  /** Three or four work best. Each becomes a round button. */
  actions: SplitAction[]
  className?: string
}

/** One pill that breaks into several round buttons, then joins up again. */
export function SplitButton({ label, icon, actions, className }: SplitButtonProps) {
  const [open, setOpen] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const [face, width] = useWidth<HTMLSpanElement>()

  React.useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", away)
    return () => document.removeEventListener("pointerdown", away)
  }, [open])

  const shape = "relative h-14 rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"

  return (
    <div
      ref={root}
      data-slot="split-button"
      data-open={open}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return
        e.stopPropagation()
        setOpen(false)
        trigger.current?.focus()
      }}
      className={cn("flex w-max text-[17px] font-medium", className)}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-label={open ? `Close ${label.toLowerCase()}` : label}
        onClick={() => setOpen(!open)}
        style={{ width: open ? 56 : width }}
        className={cn(shape, "z-10 shrink-0 overflow-hidden transition-[width,scale] duration-[600ms] ease-spring active:scale-[0.94]")}
      >
        <span ref={face} className={cn("absolute left-1/2 top-0 flex h-14 w-max -translate-x-1/2 items-center gap-2.5 px-7 transition-[opacity,filter] duration-200 [&_svg]:size-5", open && "opacity-0 blur-[4px]")}>
          {icon}
          {label}
        </span>
        <X aria-hidden="true" className={cn("absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 transition-[opacity,rotate,scale] duration-500 ease-bounce motion-reduce:transition-none", !open && "-rotate-90 scale-50 opacity-0")} />
      </button>
      {actions.map((a, i) => (
        <div
          key={a.id}
          inert={!open}
          style={{ transitionDelay: `${(open ? i : actions.length - 1 - i) * 35}ms` }}
          // Closed, each one hides behind the pill.
          className={cn("transition-[margin,scale,opacity] duration-[600ms] ease-spring motion-reduce:transition-none", open ? "ml-2" : "-ml-14 scale-50 opacity-0")}
        >
          <button
            type="button"
            aria-label={a.label}
            onClick={() => {
              a.onSelect()
              setOpen(false)
              trigger.current?.focus({ preventScroll: true })
            }}
            className={cn(shape, "group grid w-14 place-items-center transition-[scale] duration-500 ease-bounce hover:scale-110 active:scale-90 active:duration-100 [&_svg]:size-5")}
          >
            {a.icon}
            <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-full bg-popover px-3 py-1 text-[13px] text-popover-foreground opacity-0 shadow-[0_4px_16px_rgb(0_0_0/0.16)] transition-[opacity,translate] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 pointer-coarse:hidden">
              {a.label}
            </span>
          </button>
        </div>
      ))}
    </div>
  )
}
