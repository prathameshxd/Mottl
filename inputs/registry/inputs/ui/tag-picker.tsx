"use client"

import * as React from "react"
import { Plus, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface TagOption {
  value: string
  label: string
  /** A small picture or icon in front. */
  media?: React.ReactNode
}

export interface TagPickerProps {
  label: string
  options: TagOption[]
  value: string[]
  onValueChange: (value: string[]) => void
  placeholder?: string
  max?: number
  className?: string
}

/** Tags lie loose under the field. Pick one and it flies up into the field, and the rest close the gap. */
export function TagPicker({ label, options, value, onValueChange, placeholder = "Type to find", max = Infinity, className }: TagPickerProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const places = React.useRef(new Map<string, { x: number; y: number }>())
  const [find, setFind] = React.useState("")
  const [said, setSaid] = React.useState("")
  const picked = value.flatMap((v) => options.find((o) => o.value === v) ?? [])
  const loose = options.filter((o) => !value.includes(o.value))
  const words = find.trim().toLowerCase()
  const fits = (o: TagOption) => o.label.toLowerCase().includes(words)
  const first = words ? loose.find(fits) : undefined
  const full = value.length >= max

  // Every tag knows where it was, and travels from there to where it is now.
  React.useLayoutEffect(() => {
    const el = root.current!
    const base = el.getBoundingClientRect()
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const ease = getComputedStyle(el).getPropertyValue("--ease-spring") || "ease-out"
    const next = new Map<string, { x: number; y: number }>()
    el.querySelectorAll<HTMLElement>("[data-tag]").forEach((tag) => {
      const key = tag.dataset.tag!
      const at = { x: tag.offsetLeft, y: tag.offsetTop }
      next.set(key, at)
      const old = places.current.get(key)
      const dx = old ? old.x - at.x : 0
      const dy = old ? old.y - at.y : 0
      if (still || !base.width || (!dx && !dy)) return
      const far = Math.min(1, Math.hypot(dx, dy) / 140)
      tag.animate(
        [{ transform: `translate(${dx}px, ${dy}px)`, zIndex: 2 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - far * 14}px) rotate(${far * (dx > 0 ? -7 : 7)}deg) scale(${1 + far * 0.12})`, offset: 0.3, zIndex: 2 }, { transform: "none", zIndex: 2 }],
        { duration: 420 + far * 180, easing: ease },
      )
    })
    places.current = next
  }, [value])

  // The window may have changed size since the last move.
  const note = () => root.current!.querySelectorAll<HTMLElement>("[data-tag]").forEach((tag) => places.current.set(tag.dataset.tag!, { x: tag.offsetLeft, y: tag.offsetTop }))
  const add = (o: TagOption) => {
    if (full) return
    note()
    onValueChange([...value, o.value])
    setFind("")
    setSaid(`${o.label} added`)
  }
  const drop = (o: TagOption) => {
    note()
    onValueChange(value.filter((v) => v !== o.value))
    setSaid(`${o.label} removed`)
    input.current?.focus({ preventScroll: true })
  }

  const chip = "flex h-10 items-center gap-1.5 rounded-full text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background pointer-coarse:h-11 [&_svg]:size-4"
  return (
    <div ref={root} data-slot="tag-picker" className={cn("relative w-full text-left", className)}>
      <label htmlFor={id} className="mb-2 block text-[15px] font-medium">{label}</label>
      <div
        onClick={(e) => e.target === e.currentTarget && input.current?.focus()}
        className="flex min-h-[3.75rem] cursor-text flex-wrap items-center gap-1.5 rounded-[1.6rem] border border-input bg-card p-2 transition-[border-color,box-shadow] duration-200 focus-within:border-ring focus-within:shadow-[0_0_0_1px_var(--ring)] dark:bg-background"
      >
        {picked.map((o) => (
          <button key={o.value} type="button" data-tag={o.value} aria-label={`Remove ${o.label}`} onClick={() => drop(o)} className={cn(chip, "group relative bg-primary pl-1.5 pr-3 text-primary-foreground", !o.media && "pl-3.5")}>
            {o.media ? <Media>{o.media}</Media> : null}
            {o.label}
            <X aria-hidden="true" className="opacity-70 transition-[rotate,opacity] duration-500 ease-spring group-hover:rotate-90 group-hover:opacity-100 motion-reduce:transition-none" />
          </button>
        ))}
        <input
          ref={input}
          id={id}
          value={find}
          autoComplete="off"
          placeholder={full ? "That’s all of them" : picked.length ? "" : placeholder}
          onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && first) add(first)
            else if (e.key === "Backspace" && !find && picked.length) drop(picked.at(-1)!)
            else if (e.key === "Escape" && find) setFind("")
            else return
            e.preventDefault()
          }}
          className="h-10 min-w-24 flex-1 bg-transparent px-2.5 text-[17px] outline-none placeholder:text-muted-foreground"
        />
      </div>
      <ul aria-label="More to choose from" className="mt-3 flex flex-wrap gap-1.5">
        {loose.map((o) => {
          const off = full || (words !== "" && !fits(o))
          return (
            <li key={o.value} data-tag={o.value} className="relative">
              <button
                type="button"
                disabled={off}
                aria-label={`Add ${o.label}`}
                onClick={() => add(o)}
                className={cn(chip, "group border border-input bg-card pl-1.5 pr-3 transition-[opacity,scale,background-color] duration-300 ease-spring hover:bg-accent active:scale-95 motion-reduce:transition-none dark:bg-background dark:hover:bg-accent", !o.media && "pl-3.5", off && "scale-90 opacity-35", o === first && "border-ring ring-1 ring-ring")}
              >
                {o.media ? <Media>{o.media}</Media> : null}
                {o.label}
                <Plus aria-hidden="true" className="text-muted-foreground transition-[rotate] duration-500 ease-spring group-hover:rotate-90 motion-reduce:transition-none" />
              </button>
            </li>
          )
        })}
      </ul>
      <span role="status" className="sr-only">{said}</span>
    </div>
  )
}

const Media = ({ children }: { children: React.ReactNode }) => <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full [&>img]:size-full [&>img]:object-cover">{children}</span>
