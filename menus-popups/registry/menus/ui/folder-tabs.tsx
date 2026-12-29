"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface Folder {
  id: string
  label: string
  /** The colour of the paper. */
  color: string
  /** The colour of the text on it. */
  ink?: string
  content: React.ReactNode
}

export interface FolderTabsProps {
  folders: Folder[]
  value: string
  onValueChange: (id: string) => void
  label: string
  className?: string
}

/** Tabs that are real folders. The one you pick is pulled out of the pile and dropped on top. */
export function FolderTabs({ folders, value, onValueChange, label, className }: FolderTabsProps) {
  const id = React.useId()
  const sheets = React.useRef(new Map<string, HTMLDivElement>())
  const tabs = React.useRef(new Map<string, HTMLButtonElement>())
  // The pile, top one first.
  const [pile, setPile] = React.useState(() => [value, ...folders.map((f) => f.id).filter((f) => f !== value)])
  const top = pile[0]

  React.useEffect(() => {
    if (top === value) return
    const el = sheets.current.get(value)
    const raise = () => setPile((p) => [value, ...p.filter((f) => f !== value)])
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return raise()
    // Out of the pile, over the edge, and down on top of it.
    const out = el.animate([{ translate: "0 0", rotate: "0deg" }, { translate: "0 -58px", rotate: "-1.4deg" }], { duration: 190, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)", fill: "forwards" })
    out.onfinish = () => {
      raise()
      out.cancel()
      const ease = getComputedStyle(el).getPropertyValue("--ease-bounce") || "ease-out"
      el.animate([{ translate: "0 -58px", rotate: "-1.4deg" }, { translate: "0 0", rotate: "0deg" }], { duration: 560, easing: ease })
    }
    return () => { out.onfinish = null; out.cancel() }
  }, [value, top])

  const step = 100 / folders.length
  return (
    <div data-slot="folder-tabs" className={cn("grid pt-14", className)}>
      <div role="tablist" aria-label={label} aria-owns={folders.map((f) => `${id}-${f.id}-tab`).join(" ")} className="sr-only" />
      {folders.map((f, i) => {
        const deep = pile.indexOf(f.id)
        return (
          <div
            key={f.id}
            ref={(el) => void (el ? sheets.current.set(f.id, el) : sheets.current.delete(f.id))}
            style={{ zIndex: folders.length - deep, color: f.ink ?? "#1d1a16", "--paper": f.color, transform: `translateY(${-deep * 7}px)` } as React.CSSProperties}
            className="pointer-events-none relative col-start-1 row-start-1 flex min-w-0 flex-col transition-transform duration-500 ease-spring [filter:drop-shadow(0_-1px_5px_rgb(40_20_0/0.16))] motion-reduce:transition-none"
          >
            <div className="px-5">
              <button
                ref={(el) => void (el ? tabs.current.set(f.id, el) : tabs.current.delete(f.id))}
                id={`${id}-${f.id}-tab`}
                type="button"
                role="tab"
                aria-selected={value === f.id}
                aria-controls={`${id}-${f.id}`}
                tabIndex={value === f.id ? 0 : -1}
                onClick={() => onValueChange(f.id)}
                onKeyDown={(e) => {
                  const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
                  if (!by) return
                  e.preventDefault()
                  const next = folders[(i + by + folders.length) % folders.length].id
                  onValueChange(next)
                  tabs.current.get(next)?.focus()
                }}
                style={{ width: `calc(${step}% - 12px)`, marginLeft: `calc(${i * step}% + 6px)` }}
                className="group pointer-events-auto relative -mb-px block h-11 bg-(--paper) text-[15px] font-semibold tracking-[-0.01em] outline-none [border-radius:14px_14px_0_0] sm:text-[17px]"
              >
                {/* The curves where the tab grows out of the sheet. */}
                {[-1, 1].map((side) => (
                  <svg key={side} aria-hidden="true" viewBox="0 0 14 14" className={cn("absolute bottom-0 size-3.5 fill-(--paper)", side < 0 ? "-left-[13.5px]" : "-right-[13.5px] -scale-x-100")}><path d="M14 0V14H0C8 14 14 8 14 0Z" /></svg>
                ))}
                <span className={cn("block truncate px-1 transition-[translate,opacity] duration-500 ease-bounce group-hover:-translate-y-0.5 group-focus-visible:underline group-focus-visible:decoration-2 group-focus-visible:underline-offset-4 motion-reduce:transition-none", value !== f.id && "opacity-75")}>{f.label}</span>
              </button>
            </div>
            <div
              id={`${id}-${f.id}`}
              role="tabpanel"
              aria-labelledby={`${id}-${f.id}-tab`}
              inert={value !== f.id}
              className="pointer-events-auto relative min-h-0 flex-1 overflow-hidden rounded-[1.4rem] bg-(--paper) p-6 shadow-[0_30px_50px_-36px_rgb(40_20_0/0.7)] sm:p-8"
            >
              <span aria-hidden="true" className="absolute inset-0 opacity-20 mix-blend-soft-light ui-grain" />
              <div className="relative h-full">{f.content}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
