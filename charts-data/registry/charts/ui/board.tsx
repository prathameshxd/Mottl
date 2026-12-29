"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface BoardCard {
  id: string
  label: string
}
export interface BoardColumn<Card extends BoardCard> {
  id: string
  label: string
  color?: string
  cards: Card[]
}
export interface BoardProps<Card extends BoardCard> extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  label: string
  columns: BoardColumn<Card>[]
  onColumnsChange: (columns: BoardColumn<Card>[]) => void
  children: (card: Card) => React.ReactNode
}

interface Lift {
  id: string
  width: number
  height: number
  /** Where inside the card it was grabbed. */
  gx: number
  gy: number
}

/** Cards with weight. They swing as you carry them, and the others step aside. */
export function Board<Card extends BoardCard>({ label, columns, onColumnsChange, children, className, ...props }: BoardProps<Card>) {
  const root = React.useRef<HTMLDivElement>(null)
  const ghost = React.useRef<HTMLDivElement>(null)
  const [lift, setLift] = React.useState<Lift | null>(null)
  const [held, setHeld] = React.useState<string | null>(null)
  const [said, setSaid] = React.useState("")
  const latest = React.useRef({ columns, onColumnsChange })
  latest.current = { columns, onColumnsChange }
  const places = React.useRef(new Map<string, { x: number; y: number }>())
  const pointer = React.useRef({ x: 0, y: 0 })
  const landing = React.useRef<string | null>(null)
  const helpId = React.useId()

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const cardOf = (id: string) => columns.flatMap((c) => c.cards).find((c) => c.id === id)
  const nodes = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])]
  /** Where each card sits inside the board, whatever has been scrolled. */
  const measure = () => {
    const box = root.current!.getBoundingClientRect()
    const side = root.current!.scrollLeft
    return new Map(nodes().map((el) => {
      const running = el.getAnimations()
      running.forEach((a) => a.pause())
      const b = el.getBoundingClientRect()
      running.forEach((a) => a.play())
      return [el.dataset.card!, { x: b.left - box.left + side, y: b.top - box.top }]
    }))
  }
  const key = columns.map((c) => `${c.id}:${c.cards.map((d) => d.id)}`).join("|")

  // The neighbours slide to their new places.
  React.useLayoutEffect(() => {
    const was = places.current
    nodes().forEach((el) => el.getAnimations().forEach((a) => a instanceof CSSTransition || a.cancel()))
    places.current = measure()
    if (calm()) return
    for (const el of nodes()) {
      const id = el.dataset.card!
      if (id === lift?.id || id === landing.current) continue
      const [from, to] = [was.get(id), places.current.get(id)!]
      if (!from || (from.x === to.x && from.y === to.y)) continue
      el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const put = (id: string, to: string, index: number) => {
    const { columns, onColumnsChange } = latest.current
    const card = columns.flatMap((c) => c.cards).find((c) => c.id === id)
    if (!card) return
    const next = columns.map((c) => ({ ...c, cards: c.cards.filter((d) => d.id !== id) }))
    next.find((c) => c.id === to)!.cards.splice(index, 0, card)
    if (next.every((c, i) => c.cards.length === columns[i].cards.length && c.cards.every((d, j) => d.id === columns[i].cards[j].id))) return
    places.current = measure()
    onColumnsChange(next)
  }

  const start = (el: HTMLElement, x: number, y: number) => {
    const b = el.getBoundingClientRect()
    pointer.current = { x, y }
    landing.current = null
    setLift({ id: el.dataset.card!, width: b.width, height: b.height, gx: x - b.left, gy: y - b.top })
  }

  // While a card is in the air.
  React.useEffect(() => {
    if (!lift) return
    const still = calm()
    let frame = 0
    let tilt = 0
    let spin = 0
    let lastX = pointer.current.x
    const float = () => {
      const { x, y } = pointer.current
      // Speed sideways swings the card, like something held by one corner.
      const aim = still ? 0 : Math.max(-16, Math.min(16, (x - lastX) * 1.5))
      lastX = x
      spin = (spin + (aim - tilt) * 0.16) * 0.78
      tilt += spin
      if (ghost.current) {
        ghost.current.style.transform = `translate(${x - lift.gx}px, ${y - lift.gy}px) rotate(${tilt.toFixed(2)}deg)`
        ghost.current.style.transformOrigin = `${lift.gx}px ${lift.gy}px`
      }
      // Near an edge, the board and the page move along.
      const board = root.current!
      const box = board.getBoundingClientRect()
      if (x < box.left + 40) board.scrollLeft -= 9
      else if (x > box.right - 40) board.scrollLeft += 9
      if (y < 70) window.scrollBy(0, -8)
      else if (y > window.innerHeight - 50) window.scrollBy(0, 8)
      frame = requestAnimationFrame(float)
    }
    frame = requestAnimationFrame(float)

    const over = () => {
      const { columns } = latest.current
      const x = pointer.current.x - lift.gx + lift.width / 2
      const middle = pointer.current.y - lift.gy + lift.height / 2
      const lists = [...root.current!.querySelectorAll<HTMLElement>("[data-column]")]
      const list = lists.reduce((best, el) => {
        const gap = (e: HTMLElement) => Math.abs(e.getBoundingClientRect().left + e.offsetWidth / 2 - x)
        return gap(el) < gap(best) ? el : best
      })
      const others = columns.find((c) => c.id === list.dataset.column)!.cards.filter((c) => c.id !== lift.id)
      const top = list.getBoundingClientRect().top
      let at = 0
      let line = 0
      for (const c of others) {
        const h = list.querySelector<HTMLElement>(`[data-card="${CSS.escape(c.id)}"]`)?.offsetHeight ?? 0
        if (middle > top + line + h / 2) at++
        line += h + 8
      }
      put(lift.id, list.dataset.column!, at)
    }
    const move = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY }
      over()
    }
    const hold = (e: TouchEvent) => e.preventDefault()
    const end = () => {
      cancelAnimationFrame(frame)
      const el = root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(lift.id)}"]`)
      const carried = ghost.current?.getBoundingClientRect()
      landing.current = lift.id
      setLift(null)
      if (el && carried && !still) {
        const b = el.getBoundingClientRect()
        const dx = carried.left + carried.width / 2 - b.left - b.width / 2
        const dy = carried.top + carried.height / 2 - b.top - b.height / 2
        el.style.zIndex = "5"
        el.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(1.04)` }, { transform: "none" }], { duration: 520, easing: getComputedStyle(el).getPropertyValue("--ease-spring") || "ease-out" }).onfinish = () => (el.style.zIndex = "")
      }
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", end)
    window.addEventListener("pointercancel", end)
    window.addEventListener("touchmove", hold, { passive: false })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", end)
      window.removeEventListener("pointercancel", end)
      window.removeEventListener("touchmove", hold)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lift])

  const down = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("a, button, input, textarea, select")) return
    const el = e.currentTarget
    const from = { x: e.clientX, y: e.clientY }
    const touch = e.pointerType !== "mouse"
    // A finger has to rest for a moment, so swiping still scrolls.
    const wait = touch ? setTimeout(() => { stop(); start(el, from.x, from.y); navigator.vibrate?.(10) }, 220) : undefined
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 5) return
      stop()
      if (!touch) start(el, from.x, from.y)
    }
    const stop = () => {
      clearTimeout(wait)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", stop)
      window.removeEventListener("pointercancel", stop)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", stop)
    window.addEventListener("pointercancel", stop)
  }

  const press = (e: React.KeyboardEvent<HTMLElement>, id: string) => {
    if (e.target !== e.currentTarget) return
    const col = columns.findIndex((c) => c.cards.some((d) => d.id === id))
    const at = columns[col].cards.findIndex((d) => d.id === id)
    const name = cardOf(id)!.label
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault()
      setHeld(held === id ? null : id)
      return setSaid(held === id ? `${name} dropped in ${columns[col].label}` : `${name} picked up. Use the arrow keys to move it`)
    }
    if (e.key === "Escape") return setHeld(null)
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0]
    if (held !== id || (!dx && !dy)) return
    e.preventDefault()
    const to = columns[col + dx]
    if (!to) return
    const index = dx ? Math.min(at, to.cards.length) : Math.max(0, Math.min(to.cards.length - 1, at + dy))
    put(id, to.id, index)
    setSaid(`${name}, ${to.label}, place ${index + 1}`)
    requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)
      el?.focus()
      setHeld(id)
    })
  }
  const flying = lift ? cardOf(lift.id) : null

  return (
    <>
      <div ref={root} role="group" aria-label={label} data-slot="board" className={cn("relative grid min-w-0 auto-cols-[minmax(14.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto [scrollbar-width:none]", lift ? "cursor-grabbing select-none" : "snap-x snap-mandatory sm:snap-none", className)} {...props}>
        {columns.map((c) => (
          <section key={c.id} aria-label={c.label} className="flex min-w-0 snap-center flex-col rounded-[1.5rem] bg-current/5 p-2">
            <h3 className="flex h-10 items-center gap-2.5 px-3 font-medium">
              <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: c.color ?? "currentColor" }} />
              {c.label}
              <span key={c.cards.length} className="ui-pop ml-auto tabular-nums opacity-65">{c.cards.length}</span>
            </h3>
            <ul data-column={c.id} className="flex min-h-24 flex-1 flex-col gap-2">
              {c.cards.map((card) => (
                <li
                  key={card.id}
                  data-card={card.id}
                  tabIndex={0}
                  aria-label={card.label}
                  aria-describedby={helpId}
                  onPointerDown={down}
                  onContextMenu={(e) => lift && e.preventDefault()}
                  onKeyDown={(e) => press(e, card.id)}
                  onBlur={() => held === card.id && setHeld(null)}
                  className={cn("relative cursor-grab select-none rounded-[1.1rem] outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-ring", held === card.id && "z-10 scale-[1.03] shadow-[0_18px_34px_-16px_rgb(0_0_0/0.5)] ring-2 ring-ring")}
                >
                  {lift?.id === card.id ? <span aria-hidden="true" className="absolute inset-0 rounded-[1.1rem] bg-current/7" /> : null}
                  <div className={cn("rounded-[1.1rem] bg-card p-4 text-card-foreground", lift?.id === card.id && "invisible")}>{children(card)}</div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p id={helpId} className="sr-only">Press space to pick up, arrow keys to move, space to drop.</p>
      <span role="status" className="sr-only">{said}</span>
      {lift && flying ? (
        <div ref={ghost} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[80]" style={{ width: lift.width, transform: `translate(${pointer.current.x - lift.gx}px, ${pointer.current.y - lift.gy}px)` }}>
          <div className="rounded-[1.1rem] bg-card p-4 text-card-foreground shadow-[0_30px_50px_-18px_rgb(0_0_0/0.5)] ring-1 ring-black/5 transition-[scale] duration-300 ease-spring [scale:1.04] starting:[scale:1] motion-reduce:transition-none">{children(flying)}</div>
        </div>
      ) : null}
    </>
  )
}
