"use client"

import * as React from "react"
import { Check, ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

export interface SelectOption {
  value: string
  label: string
  /** Shown on the right, such as a price. */
  detail?: string
  icon?: React.ReactNode
  disabled?: boolean
}

export interface SelectProps {
  label: string
  options: SelectOption[]
  value?: string
  onValueChange: (value: string) => void
  placeholder?: string
  /** Sends the value with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

const ROW = 48

/** The field itself opens into the list. The one you choose travels up into its place. */
export function Select({ label, options, value, onValueChange, placeholder = "Choose one", name, disabled, className }: SelectProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLUListElement>(null)
  const shown = React.useRef<HTMLSpanElement>(null)
  const typed = React.useRef({ text: "", at: 0 })
  const [open, setOpen] = React.useState(false)
  const [up, setUp] = React.useState(false)
  const chosen = options.findIndex((o) => o.value === value)
  const [at, setAt] = React.useState(Math.max(0, chosen))
  const now = options[chosen]

  React.useEffect(() => {
    if (!open) return
    const el = list.current!
    const y = at * ROW
    if (y < el.scrollTop) el.scrollTop = y
    else if (y + ROW > el.scrollTop + el.clientHeight) el.scrollTop = y + ROW - el.clientHeight
  }, [open, at])

  function show() {
    const b = root.current!.getBoundingClientRect()
    const need = Math.min(options.length, 6) * ROW + 24
    setUp(innerHeight - b.bottom < need && b.top > need)
    setAt(Math.max(0, chosen))
    setOpen(true)
  }
  function choose(i: number) {
    const option = options[i]
    if (!option || option.disabled) return
    const from = list.current?.children[i + 1]?.querySelector("[data-label]")?.getBoundingClientRect()
    const to = shown.current?.getBoundingClientRect()
    onValueChange(option.value)
    setOpen(false)
    if (from && to && open && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      shown.current!.animate([{ transform: `translateY(${from.top - to.top}px)` }, { transform: "none" }], { duration: 520, easing: getComputedStyle(root.current!).getPropertyValue("--ease-spring") || "ease-out" })
  }
  function step(way: number) {
    let next = at
    do next = (next + way + options.length) % options.length
    while (options[next].disabled && next !== at)
    setAt(next)
  }
  function find(key: string) {
    const time = Date.now()
    typed.current = { text: time - typed.current.at < 700 ? typed.current.text + key : key, at: time }
    const hit = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(typed.current.text.toLowerCase()))
    if (hit < 0) return
    if (open) setAt(hit)
    else onValueChange(options[hit].value)
  }

  return (
    <div ref={root} data-slot="select" data-open={open} className={cn("relative h-16 w-full text-left", open && "z-20", className)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
      <div className={cn("absolute inset-x-0 flex overflow-hidden rounded-[1.25rem] border bg-card transition-[box-shadow,border-color] duration-300 has-[[role=combobox]:focus-visible]:border-ring has-[[role=combobox]:focus-visible]:ring-1 has-[[role=combobox]:focus-visible]:ring-ring dark:bg-popover", up ? "bottom-0 flex-col-reverse" : "top-0 flex-col", open ? "border-border shadow-[0_2px_4px_rgb(0_0_0/0.06),0_30px_50px_-24px_rgb(0_0_0/0.5)]" : "border-input")}>
        <button
          type="button"
          role="combobox"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={`${id}-list`}
          aria-activedescendant={open ? `${id}-${at}` : undefined}
          aria-labelledby={`${id}-label ${id}-value`}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={(e) => {
            const way = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0
            if (way) open ? step(way) : show()
            else if (open && (e.key === "Enter" || e.key === " ")) choose(at)
            else if (open && e.key === "Escape") setOpen(false)
            else if (open && e.key === "Home") setAt(0)
            else if (open && e.key === "End") setAt(options.length - 1)
            else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey) find(e.key)
            else return
            e.preventDefault()
          }}
          className="relative z-[1] flex h-[3.875rem] w-full shrink-0 items-center gap-3 bg-inherit px-4 text-left outline-none disabled:opacity-50"
        >
          <span className="min-w-0 flex-1">
            <span id={`${id}-label`} className="block text-[13px] leading-tight text-muted-foreground">{label}</span>
            <span ref={shown} id={`${id}-value`} className={cn("mt-0.5 flex items-center gap-2.5 text-[17px] font-medium leading-tight [&_svg]:size-5", !now && "text-muted-foreground")}>
              {now?.icon ? <span aria-hidden="true" className="contents">{now.icon}</span> : null}
              <span className="truncate">{now?.label ?? placeholder}</span>
            </span>
          </span>
          <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-500 ease-spring motion-reduce:transition-none", open && "-rotate-180")} />
        </button>
        <div className={cn("grid transition-[grid-template-rows] duration-500 motion-reduce:transition-none", open ? "grid-rows-[1fr] ease-spring" : "grid-rows-[0fr] ease-agent")}>
          <div className="min-h-0 overflow-hidden">
            <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} inert={!open} className="relative mx-1.5 max-h-72 overflow-y-auto overscroll-contain [scrollbar-width:none]">
              <li role="presentation" aria-hidden="true" style={{ translate: `0 ${at * ROW}px`, height: ROW }} className="absolute inset-x-0 top-0 rounded-[0.9rem] bg-accent transition-[translate] duration-300 ease-spring motion-reduce:transition-none" />
              {options.map((o, i) => (
                <li
                  key={o.value}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === chosen}
                  aria-disabled={o.disabled}
                  onPointerMove={() => !o.disabled && at !== i && setAt(i)}
                  // Keeps focus on the field, so the list doesn't close before the click.
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(i)}
                  style={{ height: ROW, transitionDelay: open ? `${60 + i * 25}ms` : "0ms" }}
                  className={cn("relative flex cursor-pointer items-center gap-2.5 px-2.5 text-[17px] transition-[opacity,translate] duration-300 ease-agent motion-reduce:transition-none [&_svg]:size-5", !open && "-translate-y-2 opacity-0", o.disabled && "cursor-default text-muted-foreground line-through")}
                >
                  {o.icon ? <span aria-hidden="true" className="contents">{o.icon}</span> : null}
                  <span data-label="" className="min-w-0 flex-1 truncate">{o.label}</span>
                  {o.detail ? <span className="text-[15px] text-muted-foreground">{o.detail}</span> : null}
                  <Check aria-hidden="true" className={cn("shrink-0 transition-[scale] duration-500 ease-bounce motion-reduce:transition-none", i !== chosen && "scale-0")} />
                </li>
              ))}
            </ul>
            <span className="block h-1.5" />
          </div>
        </div>
      </div>
    </div>
  )
}
