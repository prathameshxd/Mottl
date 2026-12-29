"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface AgentUpdate {
  id: string
  title: string
  text: string
  time?: string
  icon?: React.ReactNode
}

export interface UpdateStackProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Newest first. */
  updates: AgentUpdate[]
  onDismiss: (id: string) => void
}

const HEIGHT = 76
const GAP = 8
const PEEK = 11

/** Tap the pile to fan it out. Swipe a card sideways, or press its cross, to clear it. */
export function UpdateStack({ updates, onDismiss, className, ...props }: UpdateStackProps) {
  const [wants, setOpen] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const open = wants && updates.length > 1
  const height = open ? updates.length * (HEIGHT + GAP) - GAP : updates.length ? HEIGHT + Math.min(2, updates.length - 1) * PEEK : 0

  function dismiss(id: string) {
    const i = updates.findIndex((u) => u.id === id)
    const next = updates[i + 1] ?? updates[i - 1]
    onDismiss(id)
    // Keep keyboard users in the list once their card has gone.
    if (next && root.current?.contains(document.activeElement)) {
      root.current.querySelector<HTMLElement>(`[data-dismiss="${CSS.escape(next.id)}"]`)?.focus({ preventScroll: true })
    }
  }

  return (
    <div ref={root} data-slot="update-stack" data-open={open} className={cn("w-full text-sm", className)} {...props}>
      <div className="flex h-11 items-center justify-between px-1">
        <p role="status" className="text-muted-foreground">
          {updates.length ? `${updates.length} ${updates.length === 1 ? "update" : "updates"}` : "All caught up"}
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn(
            "min-h-9 rounded-full bg-foreground/7 px-3.5 font-medium outline-none transition-[scale,opacity] duration-500 ease-bounce active:scale-90 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none pointer-coarse:min-h-11",
            updates.length < 2 && "invisible scale-75 opacity-0",
          )}
        >
          {open ? "Stack" : "Show all"}
        </button>
      </div>
      <ul style={{ height }} className="relative mt-1 transition-[height] duration-[650ms] ease-spring motion-reduce:transition-none">
        {updates.map((u, i) => (
          <Card
            key={u.id}
            update={u}
            index={i}
            total={updates.length}
            open={open}
            onOpen={() => setOpen(true)}
            onDismiss={() => dismiss(u.id)}
          />
        ))}
      </ul>
    </div>
  )
}

function Card({ update, index, total, open, onOpen, onDismiss }: {
  update: AgentUpdate
  index: number
  total: number
  open: boolean
  onOpen: () => void
  onDismiss: () => void
}) {
  const start = React.useRef<{ x: number; t: number } | null>(null)
  const swiped = React.useRef(false)
  const [x, setX] = React.useState(0)
  const [held, setHeld] = React.useState(false)
  const [leaving, setLeaving] = React.useState(false)
  const reachable = open || index === 0
  const depth = Math.min(index, 3)
  const y = open ? index * (HEIGHT + GAP) : depth * PEEK

  function leave(direction: number) {
    if (leaving) return
    setLeaving(true)
    setX(direction * 480)
    setTimeout(onDismiss, 220)
  }
  function release(e: React.PointerEvent) {
    if (!start.current) return
    const speed = Math.abs(x) / Math.max(1, e.timeStamp - start.current.t)
    start.current = null
    setHeld(false)
    if (Math.abs(x) > 110 || (Math.abs(x) > 30 && speed > 0.5)) leave(Math.sign(x))
    else setX(0)
  }

  return (
    <li
      inert={!reachable || leaving}
      style={{
        height: HEIGHT,
        zIndex: total - index,
        transform: `translate(${x}px, ${y}px) scale(${open ? 1 : 1 - depth * 0.055}) rotate(${x * 0.02}deg)`,
        opacity: leaving ? 0 : open || index < 3 ? 1 : 0,
        transitionDelay: held || leaving ? "0ms" : `${index * 25}ms`,
        transitionDuration: held ? "0ms" : leaving ? "220ms" : undefined,
      }}
      onPointerDown={(e) => {
        swiped.current = false
        if (e.button === 0) start.current = { x: e.clientX, t: e.timeStamp }
      }}
      onPointerMove={(e) => {
        if (!start.current) return
        const distance = e.clientX - start.current.x
        if (!swiped.current && Math.abs(distance) < 6) return
        if (!swiped.current) {
          swiped.current = true
          setHeld(true)
          e.currentTarget.setPointerCapture(e.pointerId)
        }
        setX(distance)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onClickCapture={(e) => {
        // A swipe that ends on a button isn't a press.
        if (swiped.current) e.stopPropagation()
      }}
      onClick={() => !open && total > 1 && onOpen()}
      className={cn(
        "absolute inset-x-0 top-0 flex origin-bottom touch-pan-y select-none items-center gap-3 rounded-[1.375rem] border border-border bg-card pl-3.5 pr-2 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05),0_16px_32px_-20px_rgb(0_0_0/0.25)] transition-[transform,opacity] duration-[650ms] ease-spring motion-reduce:transition-none dark:bg-muted",
        !open && total > 1 && "cursor-pointer",
      )}
    >
      {update.icon ? (
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary [&_svg]:size-5 dark:bg-accent">{update.icon}</span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{update.title}</span>
          {update.time ? <span className="shrink-0 text-[13px] text-muted-foreground">{update.time}</span> : null}
        </span>
        <span className="block truncate text-muted-foreground">{update.text}</span>
      </span>
      <button
        type="button"
        data-dismiss={update.id}
        aria-label={`Clear ${update.title}`}
        onClick={(e) => {
          e.stopPropagation()
          leave(1)
        }}
        className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-[background-color,color,scale] duration-300 ease-bounce hover:bg-accent hover:text-foreground active:scale-85 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none pointer-coarse:size-11"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </li>
  )
}
