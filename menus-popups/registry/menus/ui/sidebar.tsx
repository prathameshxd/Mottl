"use client"

import * as React from "react"
import { ChevronDown, PanelLeft } from "lucide-react"

import { cn } from "@/lib/utils"
import { useGlide } from "@/registry/menus/hooks/use-glide"

export interface SidebarItem {
  id: string
  label: string
  icon?: React.ReactNode
  /** A count or a word at the end. */
  hint?: React.ReactNode
  href?: string
  /** Opens these under it. */
  items?: { id: string; label: string; href?: string }[]
}

export interface SidebarProps {
  items: SidebarItem[]
  value: string
  onValueChange: (id: string) => void
  /** Only the icons. */
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
  /** Your logo. It stays visible when only the icons do. */
  logo: React.ReactNode
  name: string
  /** Gets to know if only the icons show. */
  footer?: (collapsed: boolean) => React.ReactNode
  label?: string
  className?: string
}

/** The current page is cut out of the side, so it runs straight into the content. The cut slides when you move. */
export function Sidebar({ items, value, onValueChange, collapsed, onCollapsedChange, logo, name, footer, label = "Main", className }: SidebarProps) {
  const id = React.useId()
  const list = React.useRef<HTMLUListElement>(null)
  const [mark, glide] = useGlide()
  const [opened, setOpened] = React.useState(() => items.find((i) => i.items?.some((c) => c.id === value))?.id ?? "")

  const follow = React.useCallback((jump: boolean) => {
    const box = list.current
    // A page inside a closed group is shown by the group.
    const own = box?.querySelector<HTMLElement>(`[data-id="${CSS.escape(value)}"]`)
    glide(own?.closest("[inert]") ? own.closest("[data-group]")?.querySelector<HTMLElement>("[data-id]") : own, jump)
  }, [value, glide])
  React.useLayoutEffect(() => follow(false), [follow, opened, collapsed])
  // Rows move while a group opens. The cut stays on its row.
  React.useEffect(() => {
    const watch = new ResizeObserver(() => follow(true))
    list.current?.querySelectorAll("[data-kids]").forEach((el) => watch.observe(el))
    return () => watch.disconnect()
  }, [follow])

  const row = "relative flex h-11 w-full items-center gap-3 rounded-l-[1.35rem] pl-[13px] pr-3 text-left text-[16px] font-medium tracking-[-0.01em] outline-none transition-[color,opacity] duration-300 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-[19px] [&_svg]:shrink-0"
  const words = cn("min-w-0 flex-1 truncate transition-[opacity,translate] duration-300 motion-reduce:transition-none", collapsed && "-translate-x-2 opacity-0")
  const link = (item: { id: string; label: string; href?: string }, on: () => void) => ({
    "data-id": item.id,
    "aria-current": value === item.id ? ("page" as const) : undefined,
    onClick: on,
    ...(item.href ? { href: item.href } : { type: "button" as const }),
  })

  return (
    <nav
      data-slot="sidebar"
      aria-label={label}
      className={cn("relative z-10 flex h-full shrink-0 flex-col bg-primary py-3.5 pl-3.5 text-primary-foreground transition-[width] duration-[620ms] ease-spring motion-reduce:transition-none", collapsed ? "w-[4.6rem]" : "w-[15.5rem]", className)}
    >
      <div className="mb-4 flex h-11 items-center gap-3 overflow-hidden pr-3.5">
        <span className="ml-0.5 grid size-10 shrink-0 place-items-center">{logo}</span>
        <span className={cn(words, "text-lg font-semibold tracking-[-0.03em]")}>{name}</span>
      </div>
      <ul ref={list} className="relative min-h-0 flex-1">
        <span ref={mark} aria-hidden="true" className="absolute rounded-l-[1.35rem] bg-background opacity-0">
          {[0, 1].map((low) => (
            <svg key={low} viewBox="0 0 18 18" className={cn("absolute right-0 size-[18px] fill-background", low ? "-bottom-[17.5px] -scale-y-100" : "-top-[17.5px]")}><path d="M18 0V18H0C10 18 18 10 18 0Z" /></svg>
          ))}
        </span>
        {items.map((item) => {
          const Tag = item.href ? "a" : "button"
          const inside = item.items?.some((c) => c.id === value)
          const wide = opened === item.id && !collapsed
          const on = value === item.id || (inside && !wide)
          return (
            <li key={item.id} data-group="" className="group/item">
              <Tag
                {...(link(item, () => {
                  if (!item.items) return onValueChange(item.id)
                  if (collapsed) onCollapsedChange(false)
                  setOpened(wide ? "" : item.id)
                }) as object)}
                aria-label={collapsed ? item.label : undefined}
                aria-expanded={item.items ? wide : undefined}
                aria-controls={item.items ? `${id}-${item.id}` : undefined}
                className={cn(row, on ? "text-foreground" : "opacity-75 hover:opacity-100")}
              >
                <span aria-hidden="true" className="transition-transform duration-500 ease-bounce group-hover/item:scale-115 motion-reduce:transition-none">{item.icon}</span>
                <span className={words}>{item.label}</span>
                {item.hint ? <span className={cn("text-[15px] opacity-70 transition-opacity duration-300", collapsed && "opacity-0")}>{item.hint}</span> : null}
                {item.items ? <ChevronDown aria-hidden="true" className={cn("size-4! transition-[rotate,opacity] duration-500 ease-bounce", wide && "-rotate-180", collapsed && "opacity-0")} /> : null}
                {collapsed ? <span aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 z-20 ml-2.5 origin-left -translate-x-2 -translate-y-1/2 scale-75 whitespace-nowrap rounded-full bg-primary px-3.5 py-1.5 text-[15px] text-primary-foreground opacity-0 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)] transition-[translate,scale,opacity] duration-300 ease-bounce group-hover/item:translate-x-0 group-hover/item:scale-100 group-hover/item:opacity-100 group-focus-within/item:translate-x-0 group-focus-within/item:scale-100 group-focus-within/item:opacity-100 motion-reduce:transition-none">{item.label}</span> : null}
              </Tag>
              {item.items ? (
                <div id={`${id}-${item.id}`} data-kids="" inert={!wide} className={cn("grid transition-[grid-template-rows,opacity] duration-[420ms] ease-agent motion-reduce:transition-none", wide ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                  <ul className="min-h-0 overflow-hidden">
                    {item.items.map((kid) => {
                      const Kid = kid.href ? "a" : "button"
                      return <li key={kid.id}><Kid {...(link(kid, () => onValueChange(kid.id)) as object)} className={cn(row, "h-10 pl-11", value === kid.id ? "text-foreground" : "opacity-75 hover:opacity-100")}><span className={words}>{kid.label}</span></Kid></li>
                    })}
                  </ul>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div className="overflow-hidden pr-3.5">{footer?.(collapsed)}</div>
      <button type="button" aria-label={collapsed ? "Show the names" : "Only show icons"} aria-expanded={!collapsed} onClick={() => onCollapsedChange(!collapsed)} className="mt-2 grid size-11 place-items-center rounded-2xl opacity-75 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        <PanelLeft aria-hidden="true" className={cn("size-[19px] transition-transform duration-500 ease-bounce motion-reduce:transition-none", collapsed && "-scale-x-100")} />
      </button>
    </nav>
  )
}
