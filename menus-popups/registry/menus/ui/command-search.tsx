"use client"

import * as React from "react"
import { ChevronRight, CornerDownLeft, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { useGlide } from "@/registry/menus/hooks/use-glide"

export interface CommandItem {
  id: string
  label: string
  icon?: React.ReactNode
  /** Small text at the end of the row. */
  hint?: string
  /** The keys that do the same thing, one per cap. */
  keys?: string[]
  /** Other words people may type for it. */
  words?: string
  onSelect?: () => void
  /** Opens these in place instead of doing something. */
  items?: CommandItem[]
}
export interface CommandGroup {
  title?: string
  items: CommandItem[]
}

export interface CommandSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groups: CommandGroup[]
  placeholder?: string
  /** Opens it from anywhere with Command or Control and this key. */
  shortcut?: string
  /** It fills the nearest positioned parent. Pass "fixed" to cover the page. */
  className?: string
}

function rank(item: CommandItem, find: string) {
  const label = item.label.toLowerCase()
  if (label.startsWith(find)) return 4
  if (label.includes(` ${find}`)) return 3
  if (label.includes(find)) return 2
  return item.words?.toLowerCase().includes(find) ? 1 : 0
}

/** Search for everything an app can do. It finishes your word, and rows slide to their new places as you type. */
export function CommandSearch({ open, onOpenChange, groups, placeholder = "What do you need?", shortcut, className }: CommandSearchProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLElement | null>(null)
  const places = React.useRef(new Map<string, number>())
  const [mark, glide] = useGlide()
  const [find, setFind] = React.useState("")
  const [path, setPath] = React.useState<CommandItem[]>([])
  const [at, setAt] = React.useState(0)
  const [down, setDown] = React.useState("")

  const inside = path.at(-1)
  const typed = find.trim().toLowerCase()
  const shown = React.useMemo<CommandGroup[]>(() => {
    const here: CommandGroup[] = inside ? [{ items: inside.items ?? [] }] : groups
    if (!typed) return here
    // Searching looks inside the ones that open, too.
    const every = here.flatMap((g) => g.items.flatMap((i) => [i, ...(i.items ?? []).map((c) => ({ ...c, hint: c.hint ?? i.label }))]))
    const hits = every.map((item) => ({ item, score: rank(item, typed) })).filter((h) => h.score)
    return [{ items: hits.sort((a, b) => b.score - a.score).map((h) => h.item) }]
  }, [groups, inside, typed])
  const rows = shown.flatMap((g) => g.items)
  const hot = rows[Math.min(at, rows.length - 1)]
  const rest = find && hot?.label.toLowerCase().startsWith(find.toLowerCase()) ? hot.label.slice(find.length) : ""
  const order = rows.map((r) => r.id).join("|")

  const was = React.useRef(open)
  React.useEffect(() => {
    if (was.current === open) return
    was.current = open
    if (open) {
      back.current = document.activeElement as HTMLElement | null
      field.current?.focus({ preventScroll: true })
      return
    }
    back.current?.focus({ preventScroll: true })
    const t = setTimeout(() => { setFind(""); setPath([]); setAt(0) }, 200)
    return () => clearTimeout(t)
  }, [open])

  React.useEffect(() => {
    if (!shortcut) return
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== shortcut) return
      e.preventDefault()
      onOpenChange(!open)
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  }, [shortcut, open, onOpenChange])

  // Every row that stays travels from where it was. The box grows or shrinks to fit.
  React.useLayoutEffect(() => {
    if (!inner.current || !list.current || !root.current) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const next = new Map<string, number>()
    const ease = getComputedStyle(root.current).getPropertyValue("--ease-spring") || "ease-out"
    inner.current.querySelectorAll<HTMLElement>("[data-row]").forEach((el) => {
      const key = el.dataset.row!
      const from = places.current.get(key)
      next.set(key, el.offsetTop)
      if (still || !places.current.size) return
      if (from === undefined) el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" })
      else if (from !== el.offsetTop) el.animate([{ transform: `translateY(${from - el.offsetTop}px)` }, { transform: "none" }], { duration: 480, easing: ease })
    })
    places.current = next
    list.current.style.height = `${Math.min(inner.current.offsetHeight, 340, root.current.clientHeight * 0.88 - 118)}px`
  }, [order, inside, open])

  React.useLayoutEffect(() => {
    const row = inner.current?.querySelector<HTMLElement>("[aria-selected=true]")
    glide(row)
    const box = list.current
    if (!row || !box) return
    const height = parseFloat(box.style.height) || box.clientHeight
    if (row.offsetTop < box.scrollTop + 8) box.scrollTop = row.offsetTop - 36
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + height - 8) box.scrollTop = row.offsetTop + row.offsetHeight - height + 8
  }, [hot?.id, order, inside, glide])

  function pick(item?: CommandItem) {
    if (!item) return
    setFind("")
    setAt(0)
    if (item.items) {
      setPath([...path, item])
      field.current?.focus({ preventScroll: true })
      return
    }
    onOpenChange(false)
    item.onSelect?.()
  }

  function keys(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing) return
    setDown(e.key)
    const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0
    if (by && rows.length) setAt((Math.min(at, rows.length - 1) + by + rows.length) % rows.length)
    else if (e.key === "Enter") pick(hot)
    else if (e.key === "Tab") hot && find && setFind(hot.label)
    else if (e.key === "Escape") {
      if (find) setFind("")
      else if (path.length) setPath(path.slice(0, -1))
      else onOpenChange(false)
    } else if (e.key === "Backspace" && !find && path.length) setPath(path.slice(0, -1))
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div ref={root} data-slot="command-search" inert={!open} className={cn("absolute inset-0 z-50", !open && "pointer-events-none", className)}>
      <div aria-hidden="true" onClick={() => onOpenChange(false)} className={cn("absolute inset-0 bg-black/25 transition-opacity duration-300", !open && "opacity-0")} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onKeyDown={keys}
        onKeyUp={() => setDown("")}
        className={cn(
          "absolute inset-x-4 top-[7%] mx-auto flex max-w-[34rem] origin-top flex-col overflow-hidden rounded-[1.6rem] bg-popover text-popover-foreground shadow-[0_2px_6px_rgb(0_0_0/0.08),0_40px_80px_-24px_rgb(0_0_0/0.5)] motion-reduce:transition-none",
          open ? "transition-[translate,scale,opacity] duration-500 ease-spring" : "-translate-y-3 scale-[0.94] opacity-0 transition-[translate,scale,opacity] duration-200 ease-in",
        )}
      >
        <div className="flex h-[4.5rem] shrink-0 items-center gap-3.5 px-6 text-[1.4rem] font-medium tracking-[-0.025em]">
          <Search aria-hidden="true" className="size-[22px] shrink-0 text-muted-foreground" />
          {path.map((p) => <span key={p.id} className="shrink-0 rounded-xl bg-accent px-2.5 py-1 text-base tracking-[-0.01em] ui-pop">{p.label}</span>)}
          <div className="relative min-w-0 flex-1">
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre"><span className="invisible">{find}</span><span className="text-muted-foreground/70">{rest}</span></span>
            <input
              ref={field}
              role="combobox"
              aria-expanded={open}
              aria-controls={`${id}-list`}
              aria-activedescendant={hot ? `${id}-${hot.id}` : undefined}
              aria-label={inside?.label ?? placeholder}
              autoComplete="off"
              spellCheck={false}
              placeholder={inside ? "Pick one" : placeholder}
              value={find}
              onChange={(e) => { setFind(e.target.value); setAt(0) }}
              className="relative w-full bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
          {rest ? <kbd className="hidden shrink-0 rounded-lg border border-border px-2 py-1 font-sans text-xs tracking-normal text-muted-foreground sm:block">tab</kbd> : null}
        </div>
        <div ref={list} className="overflow-y-auto overscroll-contain border-t border-border transition-[height] duration-[420ms] ease-agent [scrollbar-width:none] motion-reduce:transition-none">
          <div ref={inner} id={`${id}-list`} role="listbox" aria-label="Results" className="relative p-2">
            <span ref={mark} aria-hidden="true" className="absolute rounded-2xl bg-accent opacity-0" />
            {shown.map((group, g) => (
              <div key={group.title ?? g} role="group" aria-label={group.title}>
                {group.title && !typed ? <div aria-hidden="true" className="px-4 pb-1.5 pt-3 text-[13px] font-medium text-muted-foreground">{group.title}</div> : null}
                {group.items.map((item) => {
                  const from = typed ? item.label.toLowerCase().indexOf(typed) : -1
                  return (
                    <div
                      key={item.id}
                      id={`${id}-${item.id}`}
                      data-row={item.id}
                      role="option"
                      aria-selected={item === hot}
                      onPointerMove={() => item !== hot && setAt(rows.indexOf(item))}
                      onClick={() => pick(item)}
                      className="relative flex h-[3.25rem] cursor-pointer items-center gap-3.5 rounded-2xl px-3 text-[17px] font-medium tracking-[-0.01em]"
                    >
                      {item.icon ? <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center [&_svg]:size-[19px]">{item.icon}</span> : null}
                      <span className="min-w-0 flex-1 truncate">
                        {from < 0 ? item.label : <span className="text-muted-foreground">{item.label.slice(0, from)}<span className="text-popover-foreground">{item.label.slice(from, from + typed.length)}</span>{item.label.slice(from + typed.length)}</span>}
                      </span>
                      {item.hint ? <span className="shrink-0 text-[15px] font-normal text-muted-foreground">{item.hint}</span> : null}
                      {item.keys?.map((k) => <Cap key={k}>{k}</Cap>)}
                      {item.items ? <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" /> : null}
                    </div>
                  )
                })}
              </div>
            ))}
            {rows.length ? null : <p className="px-4 py-9 text-center text-[17px] text-muted-foreground">Nothing called “{find.trim()}”. Try another word.</p>}
          </div>
        </div>
        <div aria-hidden="true" className="flex h-[2.9rem] shrink-0 items-center gap-1.5 border-t border-border px-5 text-[13px] text-muted-foreground">
          <Cap down={down === "ArrowUp"}>↑</Cap><Cap down={down === "ArrowDown"}>↓</Cap><span className="mr-3">Move</span>
          <Cap down={down === "Enter"}><CornerDownLeft className="size-3" /></Cap><span className="mr-3">{hot?.items ? "Open" : "Choose"}</span>
          <Cap down={down === "Escape"}>esc</Cap><span>{find ? "Clear" : path.length ? "Back" : "Close"}</span>
        </div>
        <span role="status" className="sr-only">{typed ? `${rows.length} results` : ""}</span>
      </div>
    </div>
  )
}

/** A key that goes down when you press the real one. */
function Cap({ children, down }: { children: React.ReactNode; down?: boolean }) {
  return <kbd className={cn("grid h-[22px] min-w-[22px] shrink-0 place-items-center rounded-[7px] bg-popover px-1.5 font-sans text-xs font-medium text-muted-foreground shadow-[0_0_0_1px_var(--border),0_2px_0_var(--border)] transition-[translate,box-shadow] duration-100", down && "translate-y-0.5 text-popover-foreground shadow-[0_0_0_1px_var(--input),0_0_0_var(--border)]")}>{children}</kbd>
}
