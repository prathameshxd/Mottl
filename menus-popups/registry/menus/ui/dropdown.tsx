"use client"

import * as React from "react"
import { Check, ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { useGlide } from "@/registry/menus/hooks/use-glide"

export interface DropdownItem {
  id: string
  label: string
  icon?: React.ReactNode
  /** Small text at the end of the row, for example the current choice or a shortcut. */
  hint?: string
  /** Shows a tick, for choices. */
  checked?: boolean
  danger?: boolean
  disabled?: boolean
  /** Draws a line above this one. */
  line?: boolean
  onSelect?: () => void
  /** Leaves the menu open after choosing, for switches. */
  stay?: boolean
  /** Opens these in the same menu. */
  items?: DropdownItem[]
}

export interface DropdownProps {
  /** What the button shows. */
  children: React.ReactNode
  items: DropdownItem[]
  /** Names the menu for screen readers. */
  label: string
  align?: "start" | "end"
  width?: number
  defaultOpen?: boolean
  /** Styles the button. */
  className?: string
}

/** A menu whose deeper levels open inside it. The one surface resizes, so nothing flies out to the side. */
export function Dropdown({ children, items, label, align = "start", width = 272, defaultOpen = false, className }: DropdownProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const page = React.useRef<HTMLDivElement>(null)
  const [mark, glide] = useGlide()
  const [open, setOpen] = React.useState(defaultOpen)
  const [up, setUp] = React.useState(false)
  const [path, setPath] = React.useState<string[]>([])
  const [old, setOld] = React.useState<{ path: string[]; way: number } | null>(null)
  const typed = React.useRef({ text: "", time: 0 })

  // Followed by id, so a tick that changes while the menu is open shows straight away.
  const level = (ids: string[]) => {
    let parent: DropdownItem | undefined
    let list = items
    for (const one of ids) {
      parent = list.find((i) => i.id === one)
      list = parent?.items ?? []
    }
    return { parent, list }
  }
  const rows = () => [...(page.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])]

  function show(end?: boolean) {
    const box = trigger.current!.getBoundingClientRect()
    const tall = items.length * 44 + 24
    setUp(innerHeight - box.bottom < tall && box.top > innerHeight - box.bottom)
    setPath([])
    setOld(null)
    setOpen(true)
    requestAnimationFrame(() => (end ? rows().at(-1) : rows()[0])?.focus({ preventScroll: true }))
  }
  const hide = (focus = true) => {
    setOpen(false)
    if (focus) trigger.current?.focus({ preventScroll: true })
  }
  function go(next: string[]) {
    const way = next.length > path.length ? 1 : -1
    const from = path.at(-1)
    setOld({ path, way })
    setPath(next)
    requestAnimationFrame(() => {
      const to = way < 0 ? page.current?.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(from ?? "")}"]`) : (page.current?.querySelector<HTMLButtonElement>("[aria-checked=true]") ?? rows()[1])
      to?.focus({ preventScroll: true })
    })
  }

  React.useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])
  React.useLayoutEffect(() => {
    if (panel.current && page.current) panel.current.style.height = `${page.current.offsetHeight}px`
    glide(null)
  }, [path, items, open, glide])
  React.useEffect(() => {
    if (!old) return
    const t = setTimeout(() => setOld(null), 300)
    return () => clearTimeout(t)
  }, [old])

  function keys(e: React.KeyboardEvent) {
    const all = rows()
    const now = all.indexOf(document.activeElement as HTMLButtonElement)
    const item = level(path).list.find((i) => i.id === all[now]?.dataset.id)
    if (e.key === "ArrowDown") all[(now + 1) % all.length]?.focus()
    else if (e.key === "ArrowUp") all[(now - 1 + all.length) % all.length]?.focus()
    else if (e.key === "Home") all[0]?.focus()
    else if (e.key === "End") all.at(-1)?.focus()
    else if (e.key === "ArrowRight" && item?.items) go([...path, item.id])
    else if (e.key === "ArrowLeft" && path.length) go(path.slice(0, -1))
    else if (e.key === "Escape") path.length ? go(path.slice(0, -1)) : hide()
    else if (e.key === "Tab") return hide(false)
    else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey) {
      const t = typed.current
      t.text = (e.timeStamp - t.time < 600 ? t.text : "") + e.key.toLowerCase()
      t.time = e.timeStamp
      all.find((b) => b.textContent?.trim().toLowerCase().startsWith(t.text))?.focus()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  const draw = (ids: string[], live: boolean) => {
    const { parent, list } = level(ids)
    return (
      <>
        {parent ? (
          <button type="button" role="menuitem" tabIndex={-1} onClick={() => go(ids.slice(0, -1))} className="relative mb-1.5 flex h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-left font-semibold outline-none">
            <ChevronLeft aria-hidden="true" className="size-[18px] text-muted-foreground" />
            {parent.label}
          </button>
        ) : null}
        {list.map((item) => (
          <React.Fragment key={item.id}>
            {item.line ? <div role="separator" className="mx-2.5 my-1.5 h-px bg-border" /> : null}
            <button
              type="button"
              data-id={item.id}
              role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
              aria-checked={item.checked}
              aria-haspopup={item.items ? "menu" : undefined}
              tabIndex={-1}
              disabled={item.disabled || !live}
              onClick={() => {
                if (item.items) return go([...ids, item.id])
                item.onSelect?.()
                if (!item.stay) hide()
              }}
              className={cn("group/row relative flex h-11 w-full items-center gap-3 rounded-xl px-2.5 text-left font-medium outline-none disabled:opacity-40 [&_svg]:size-[18px]", item.danger && "text-destructive")}
            >
              {item.icon ? <span aria-hidden="true" className={cn("transition-transform duration-500 ease-bounce group-focus/row:scale-115 motion-reduce:transition-none", !item.danger && "text-muted-foreground group-focus/row:text-popover-foreground")}>{item.icon}</span> : null}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.hint ? <span className="text-[15px] font-normal text-muted-foreground">{item.hint}</span> : null}
              {item.items ? <ChevronRight aria-hidden="true" className="text-muted-foreground transition-transform duration-500 ease-bounce group-focus/row:translate-x-1 motion-reduce:transition-none" /> : null}
              {item.checked === undefined ? null : <Check aria-hidden="true" strokeWidth={2.6} className={cn("transition-[scale,opacity] duration-400 ease-bounce motion-reduce:transition-none", !item.checked && "scale-0 opacity-0")} />}
            </button>
          </React.Fragment>
        ))}
      </>
    )
  }
  const slide = (way: number, out: boolean) => ({ "--from": `${way * (out ? 0 : 60)}px`, "--to": `${way * (out ? -60 : 0)}px` }) as React.CSSProperties

  return (
    <div ref={root} data-slot="dropdown" className="relative inline-block">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? hide() : show())}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
          e.preventDefault()
          show(e.key === "ArrowUp")
        }}
        className={cn("inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none", className)}
      >
        {children}
      </button>
      <div
        id={id}
        ref={panel}
        role="menu"
        aria-label={label}
        inert={!open}
        onKeyDown={keys}
        style={{ width }}
        className={cn(
          "absolute z-50 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.35rem] bg-popover text-[16px] tracking-[-0.01em] text-popover-foreground shadow-[0_0_0_1px_var(--border),0_30px_60px_-22px_rgb(0_0_0/0.45)] motion-reduce:transition-none",
          align === "end" ? "right-0" : "left-0",
          up ? "bottom-full mb-2.5" : "top-full mt-2.5",
          up ? (align === "end" ? "origin-bottom-right" : "origin-bottom-left") : align === "end" ? "origin-top-right" : "origin-top-left",
          open ? "transition-[height,transform,opacity] duration-500 ease-spring" : "scale-[0.82] opacity-0 transition-[transform,opacity] duration-150 ease-in",
        )}
      >
        <div
          ref={page}
          key={path.join("/")}
          onFocus={(e) => glide(e.target.closest("button"))}
          onPointerMove={(e) => {
            const row = (e.target as Element).closest("button")
            if (row && !row.disabled && row !== document.activeElement) row.focus({ preventScroll: true })
          }}
          style={slide(old?.way ?? 0, false)}
          className="relative p-1.5 motion-reduce:animate-none animate-[ui-menu-in_420ms_var(--ease-agent)]"
        >
          <span ref={mark} aria-hidden="true" className="absolute rounded-xl bg-accent opacity-0" />
          {draw(path, true)}
        </div>
        {old ? <div aria-hidden="true" inert style={slide(old.way, true)} className="absolute inset-x-0 top-0 p-1.5 motion-reduce:hidden animate-[ui-menu-out_260ms_var(--ease-agent)_both]">{draw(old.path, false)}</div> : null}
      </div>
    </div>
  )
}
