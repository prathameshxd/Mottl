"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface PressMenuItem {
  label: string
  icon?: React.ReactNode
  onSelect: () => void
  danger?: boolean
}

export interface PressMenuProps {
  /** What people press. It is lifted above the page while the menu is open. */
  children: React.ReactNode
  items: PressMenuItem[]
  /** Quick answers in a row above it, usually emoji. */
  reactions?: string[]
  /** The one already chosen. */
  reaction?: string
  onReact?: (reaction: string) => void
  /** Names the menu, for example "Message from Mira". */
  label: string
  /** The side it lines up with. */
  align?: "start" | "end"
  /** Where to open. The whole page if you leave it out. */
  container?: React.RefObject<HTMLElement | null>
  className?: string
}

const HOLD = 360

/** Hold something and it lifts off the page with its actions. Keep holding, slide to one and let go. */
export function PressMenu({ children, items, reactions = [], reaction, onReact, label, align = "start", container, className }: PressMenuProps) {
  const anchor = React.useRef<HTMLDivElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)
  const lifted = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const [place, setPlace] = React.useState<{ left: number; top: number; width: number; height: number; shift: number; fixed: boolean } | null>(null)
  const [pressed, setPressed] = React.useState(false)
  const [leaving, setLeaving] = React.useState(false)
  const open = place !== null
  const live = React.useRef(open)
  live.current = open

  function show() {
    clearTimeout(timer.current)
    if (live.current) return
    const el = anchor.current!
    const host = container?.current
    const a = el.getBoundingClientRect()
    const b = host?.getBoundingClientRect() ?? { left: 0, top: 0, height: innerHeight }
    const top = a.top - b.top
    const above = reactions.length ? 68 : 12
    const below = items.length * 48 + 28
    const lowest = b.height - 28 - below - a.height
    tick(14)
    setPressed(false)
    setLeaving(false)
    setPlace({ left: a.left - b.left, top, width: a.width, height: a.height, shift: Math.max(56 + above, Math.min(top, lowest)) - top, fixed: !host })
  }
  function hide(then?: () => void) {
    if (!live.current) return
    setLeaving(true)
    setTimeout(() => {
      setPlace(null)
      anchor.current?.focus({ preventScroll: true })
      then?.()
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 190)
  }

  // While the finger is still down, it can slide on to a choice.
  function follow(down: React.PointerEvent) {
    if (down.button !== 0) return
    let hot: HTMLElement | null = null
    setPressed(true)
    timer.current = setTimeout(show, HOLD)
    const move = (e: PointerEvent) => {
      if (!live.current) {
        if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 8) stop()
        return
      }
      const next = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-choice]") ?? null
      if (next === hot) return
      hot?.removeAttribute("data-hot")
      next?.setAttribute("data-hot", "")
      hot = next
      if (hot) tick(5)
    }
    const stop = () => {
      clearTimeout(timer.current)
      setPressed(false)
      removeEventListener("pointermove", move)
      removeEventListener("pointerup", up)
      removeEventListener("pointercancel", stop)
    }
    const up = () => {
      stop()
      hot?.click()
    }
    addEventListener("pointermove", move)
    addEventListener("pointerup", up)
    addEventListener("pointercancel", stop)
  }

  React.useEffect(() => {
    const el = anchor.current!
    const hold = (e: TouchEvent) => live.current && e.cancelable && e.preventDefault()
    el.addEventListener("touchmove", hold, { passive: false })
    return () => {
      clearTimeout(timer.current)
      el.removeEventListener("touchmove", hold)
    }
  }, [])

  React.useLayoutEffect(() => {
    if (!place) return
    layer.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true })
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const spring = getComputedStyle(layer.current!).getPropertyValue("--ease-bounce") || "ease-out"
    lifted.current?.animate([{ transform: `translateY(${-place.shift}px) scale(0.96)` }, { transform: "none" }], { duration: 520, easing: spring })
  }, [place])

  const fromSide = align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left"
  return (
    <>
      <div
        ref={anchor}
        data-slot="press-menu"
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onPointerDown={follow}
        onContextMenu={(e) => { e.preventDefault(); show() }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          show()
        }}
        className={cn(
          "w-fit cursor-pointer select-none rounded-[1.4rem] outline-none transition-[scale] duration-[360ms] ease-out [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
          pressed && "scale-[0.94]",
          open && "invisible",
          className,
        )}
      >
        {children}
      </div>
      {place
        ? createPortal(
            <div
              ref={layer}
              onKeyDown={(e) => {
                const all = [...layer.current!.querySelectorAll<HTMLElement>("[data-choice]")]
                const at = all.indexOf(document.activeElement as HTMLElement)
                const by = ["ArrowDown", "ArrowRight"].includes(e.key) || (e.key === "Tab" && !e.shiftKey) ? 1 : ["ArrowUp", "ArrowLeft"].includes(e.key) || e.key === "Tab" ? -1 : 0
                if (e.key === "Escape") hide()
                else if (by) all[(at + by + all.length) % all.length].focus()
                else return
                e.preventDefault()
                e.stopPropagation()
              }}
              className={cn("inset-0 z-50 select-none transition-opacity duration-200", place.fixed ? "fixed" : "absolute", leaving && "opacity-0")}
            >
              <div aria-hidden="true" onClick={() => hide()} onContextMenu={(e) => e.preventDefault()} className="absolute inset-0 animate-[ui-fade_240ms_ease-out] bg-black/25 backdrop-blur-md motion-reduce:animate-none dark:bg-black/50" />
              <div ref={lifted} className="absolute" style={{ left: place.left, top: place.top + place.shift, width: place.width }}>
                {reactions.length ? (
                  <div role="group" aria-label="React" className={cn("absolute bottom-full mb-2 flex rounded-full bg-popover p-1 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.4)] ui-pop", align === "end" ? "right-0 origin-bottom-right" : "left-0 origin-bottom-left")}>
                    {reactions.map((r, i) => (
                      <button
                        key={r}
                        type="button"
                        data-choice
                        aria-pressed={r === reaction}
                        aria-label={`React with ${r}`}
                        onClick={() => { tick(); hide(() => onReact?.(r)) }}
                        style={{ animationDelay: `${60 + i * 35}ms` }}
                        className="group/r grid size-11 place-items-center rounded-full text-2xl outline-none ui-pop aria-pressed:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="transition-transform duration-300 ease-bounce group-hover/r:-translate-y-1 group-hover/r:scale-130 group-data-hot/r:-translate-y-3 group-data-hot/r:scale-150 motion-reduce:transition-none">{r}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="drop-shadow-[0_14px_24px_rgb(0_0_0/0.25)]">{children}</div>
                <div role="menu" aria-label={label} className={cn("absolute top-full mt-2 w-56 rounded-[1.4rem] bg-popover p-1.5 text-popover-foreground shadow-[0_24px_60px_-18px_rgb(0_0_0/0.5)] ui-pop", fromSide)}>
                  {items.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      data-choice
                      onClick={() => hide(item.onSelect)}
                      className={cn("flex h-12 w-full items-center justify-between rounded-2xl px-4 text-left text-[17px] font-medium outline-none transition-colors hover:bg-accent focus-visible:bg-accent data-hot:bg-accent [&_svg]:size-5", item.danger && "text-destructive")}
                    >
                      {item.label}
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>,
            container?.current ?? document.body,
          )
        : null}
    </>
  )
}
