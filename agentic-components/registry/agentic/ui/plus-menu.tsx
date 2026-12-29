"use client"

import * as React from "react"
import { Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Morph } from "@/registry/agentic/ui/morph"

export interface PlusMenuItem {
  id: string
  label: string
  icon: React.ReactNode
}

export interface PlusMenuProps {
  /** Three or six fill the rows best. */
  items: PlusMenuItem[]
  onPick: (id: string) => void
  label?: string
  direction?: "up" | "down"
  align?: "start" | "center" | "end"
}

export function PlusMenu({ items, onPick, label = "Add something", direction = "up", align = "start" }: PlusMenuProps) {
  const [open, setOpen] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const id = React.useId()

  function close() {
    setOpen(false)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  React.useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  return (
    <div ref={root} data-slot="plus-menu" className="shrink-0">
      <Morph
        open={open}
        openWidth={288}
        float={direction}
        align={align}
        className="rounded-[1.5rem]"
        onKeyDown={(e) => {
          if (!open) return
          const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-item]")]
          const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
          const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key]
          if (e.key === "Escape") {
            e.stopPropagation()
            close()
          } else if (step && at >= 0) {
            e.preventDefault()
            buttons[at + step]?.focus()
          }
        }}
        closed={
          <button
            ref={trigger}
            type="button"
            aria-label={label}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => {
              setOpen(true)
              requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>("[data-item]")?.focus({ preventScroll: true }))
            }}
            className="group grid size-12 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <Plus aria-hidden="true" className="size-5 transition-transform duration-500 ease-bounce group-hover:rotate-90 motion-reduce:transition-none" />
          </button>
        }
      >
        <ul id={id} aria-label={label} className="grid grid-cols-3 gap-1.5 p-2.5">
          {items.map((item, i) => (
            <li
              key={item.id}
              style={{ transitionDelay: open ? `${60 + i * 35}ms` : "0ms" }}
              className={cn(
                "transition-[scale,translate,opacity] duration-500 ease-bounce motion-reduce:transition-none",
                open ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-75 opacity-0",
              )}
            >
              <button
                type="button"
                data-item=""
                onClick={() => {
                  onPick(item.id)
                  close()
                }}
                className="group flex h-[5.25rem] w-full flex-col items-center justify-center gap-2 rounded-2xl text-[13px] font-medium outline-none transition-[background-color,scale] duration-300 ease-bounce hover:bg-current/12 active:scale-90 active:duration-100 focus-visible:bg-current/12 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current motion-reduce:transition-none [&_svg]:size-5"
              >
                <span aria-hidden="true" className="transition-transform duration-500 ease-bounce group-hover:-translate-y-0.5 group-hover:scale-110 motion-reduce:transition-none">{item.icon}</span>
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </Morph>
    </div>
  )
}
