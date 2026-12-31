"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, isCalm, Spring, stretch, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape, words } from "@/registry/chat/ui/chat-bubble"

export interface TiedMessage {
  id: string
  text: string
  mine?: boolean
  /** The id of the message that this one answers. */
  to?: string
}

interface Point { x: number; y: number; ox: number; oy: number }
interface Rope { points: Point[]; hand: { x: number; y: number } | null; back: [Spring, Spring]; pulled: number }

const COUNT = 14
/** How far in from the side of a bubble its string is tied. */
const IN = 28

export interface TiedReplyProps extends Omit<React.ComponentProps<"div">, "children"> {
  messages: TiedMessage[]
}

/** A chat where a reply is tied to its message with a string. Tug at a knot, and you are at the other end. */
export function TiedReply({ messages, className, ...props }: TiedReplyProps) {
  const view = React.useRef<HTMLDivElement>(null)
  const bubbles = React.useRef(new Map<string, HTMLDivElement>())
  const paths = React.useRef(new Map<string, SVGPathElement>())
  const knots = React.useRef(new Map<string, HTMLElement>())
  const s = React.useRef({ strings: new Map<string, Rope>(), nudge: new Map<string, { x: Spring; y: Spring; size: Spring }>(), top: 0, spare: 0 }).current
  const grab = React.useRef({ from: null as { x: number; y: number; dx: number; dy: number } | null, moved: false }).current
  const replies = messages.filter((m) => m.to && messages.some((o) => o.id === m.to))
  const byId = new Map(messages.map((m) => [m.id, m]))

  const nudge = (id: string) => {
    let n = s.nudge.get(id)
    if (!n) s.nudge.set(id, (n = { x: new Spring(0, 420, 15), y: new Spring(0, 420, 15), size: new Spring(0, 420, 14) }))
    return n
  }
  /** Where the string is tied: under the message, or on top of the reply. */
  const place = (id: string, under: boolean) => {
    const el = bubbles.current.get(id)
    if (!el) return null
    const n = s.nudge.get(id)
    return { x: el.offsetLeft + (byId.get(id)?.mine ? el.offsetWidth - IN : IN) + (n?.x.now ?? 0), y: el.offsetTop + (under ? el.offsetHeight - 1 : 1) + (n?.y.now ?? 0) }
  }

  const wake = useClock((dt) => {
    let still = true
    for (const [id, n] of s.nudge) {
      const [x, y, size] = [n.x.step(dt), n.y.step(dt), n.size.step(dt)]
      still &&= n.x.resting && n.y.resting && n.size.resting
      const el = bubbles.current.get(id)
      if (el) el.style.transform = `translate(${x}px, ${y}px) scale(${1 + size * 0.05})`
    }
    s.spare = Math.min(s.spare + dt, dt > 1 ? 2 : 0.05)
    const steps = Math.floor(s.spare * 120)
    s.spare -= steps / 120
    for (const reply of replies) {
      const [from, end] = [place(reply.to!, true), place(reply.id, false)]
      if (!from || !end) continue
      let string = s.strings.get(reply.id)
      if (!string) {
        const points = Array.from({ length: COUNT }, (_, i) => {
          const n = i / (COUNT - 1)
          const [x, y] = [from.x + (end.x - from.x) * n, from.y + (end.y - from.y) * n]
          return { x, y, ox: x, oy: y }
        })
        s.strings.set(reply.id, (string = { points, hand: null, back: [new Spring(0, 380, 18), new Spring(0, 380, 18)], pulled: 0 }))
      }
      const [bx, by] = string.back
      const to = string.hand ?? { x: end.x + bx.step(dt), y: end.y + by.step(dt) }
      const straight = Math.hypot(end.x - from.x, end.y - from.y)
      const length = straight + Math.min(34, 8 + straight * 0.1)
      // Pulled tight, it moves the message at the other end.
      const reach = Math.hypot(to.x - from.x, to.y - from.y)
      const tight = Math.max(0, reach - length)
      if (string.hand || string.pulled) {
        const pull = nudge(reply.to!)
        const by = string.hand ? stretch(tight, 26) / (reach || 1) : 0
        pull.x.goal = (to.x - from.x) * by
        pull.y.goal = (to.y - from.y) * by
        string.pulled = string.hand ? 1 : 0
        still = false
      }
      const { points } = string
      const [first, last] = [points[0], points[COUNT - 1]]
      let most = 0
      for (let n = 0; n < steps; n++) {
        for (const p of points) {
          const [vx, vy] = [(p.x - p.ox) * 0.965, (p.y - p.oy) * 0.965]
          p.ox = p.x
          p.oy = p.y
          p.x += vx
          p.y += vy + 0.11
        }
        const part = Math.max(length, reach) / (COUNT - 1)
        for (let k = 0; k < 14; k++) {
          Object.assign(first, from)
          Object.assign(last, to)
          for (let i = 1; i < COUNT; i++) {
            const [a, b] = [points[i - 1], points[i]]
            const far = Math.hypot(b.x - a.x, b.y - a.y) || 0.001
            const give = ((far - part) / far) * (i === 1 || i === COUNT - 1 ? 1 : 0.5)
            const [dx, dy] = [(b.x - a.x) * give, (b.y - a.y) * give]
            if (i > 1) (a.x += dx), (a.y += dy)
            if (i < COUNT - 1) (b.x -= dx), (b.y -= dy)
          }
        }
      }
      for (const p of points) most = Math.max(most, Math.abs(p.x - p.ox), Math.abs(p.y - p.oy))
      Object.assign(first, from)
      Object.assign(last, to)
      if (most > 0.03 || !bx.resting || !by.resting) still = false
      let d = `M${first.x.toFixed(1)} ${first.y.toFixed(1)}`
      for (let i = 1; i < COUNT - 1; i++) {
        const [p, q] = [points[i], points[i + 1]]
        d += `Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + q.x) / 2).toFixed(1)} ${((p.y + q.y) / 2).toFixed(1)}`
      }
      paths.current.get(reply.id)?.setAttribute("d", `${d}L${last.x.toFixed(1)} ${last.y.toFixed(1)}`)
      for (const [key, at] of [[`${reply.id}>`, to], [`${reply.id}<`, from]] as const) {
        const knot = knots.current.get(key)
        if (knot) knot.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`
      }
    }
    return still
  })
  React.useLayoutEffect(() => {
    wake()
    const sizes = new ResizeObserver(() => {
      s.strings.clear()
      wake()
    })
    if (view.current) sizes.observe(view.current)
    return () => sizes.disconnect()
  }, [messages, wake, s])

  const goTo = (id: string) => {
    const [el, box] = [bubbles.current.get(id), view.current]
    if (!el || !box) return
    const top = clamp(el.offsetTop - (box.clientHeight - el.offsetHeight) / 2, 0, box.scrollHeight - box.clientHeight)
    const far = Math.abs(top - box.scrollTop)
    box.scrollTo({ top, behavior: isCalm() ? "auto" : "smooth" })
    if (isCalm()) return
    setTimeout(() => {
      nudge(id).size.speed = 22
      wake()
    }, Math.min(520, far * 0.9))
  }

  const knot = (reply: TiedMessage, end: "<" | ">") => {
    const other = byId.get(end === ">" ? reply.to! : reply.id)!
    const letGo = () => {
      const string = s.strings.get(reply.id)
      if (!grab.from || !string) return
      grab.from = null
      if (string.hand) {
        const home = place(reply.id, false)!
        string.back[0].now = string.hand.x - home.x
        string.back[1].now = string.hand.y - home.y
        string.hand = null
        goTo(other.id)
      }
      wake()
    }
    return (
      <button
        key={end}
        ref={(n) => void (n ? knots.current.set(reply.id + end, n) : knots.current.delete(reply.id + end))}
        type="button"
        aria-label={end === ">" ? `Go to the message this answers: ${other.text}` : `Go to the reply: ${other.text}`}
        onPointerDown={(e) => {
          grab.moved = false
          if (end === "<" || e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const home = place(reply.id, false)!
          grab.from = { x: e.clientX, y: e.clientY, dx: home.x, dy: home.y }
        }}
        onPointerMove={(e) => {
          const string = s.strings.get(reply.id)
          if (!grab.from || !string) return
          const [x, y] = [e.clientX - grab.from.x, e.clientY - grab.from.y]
          if (!string.hand && Math.hypot(x, y) < 5) return
          grab.moved = true
          string.hand = { x: grab.from.dx + x, y: grab.from.dy + y }
          wake()
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onClick={() => {
          if (grab.moved) return
          const string = s.strings.get(reply.id)
          // Plucked in the middle, so it swings as you go.
          if (string && !isCalm()) for (const [i, p] of string.points.entries()) p.x += Math.sin((i / (COUNT - 1)) * Math.PI) * 7
          wake()
          goTo(other.id)
        }}
        className={cn("absolute left-0 top-0 z-20 grid size-11 touch-none place-items-center rounded-full outline-none", end === ">" && "cursor-grab active:cursor-grabbing", ring, "focus-visible:ring-offset-0")}
      >
        <span className={cn("rounded-full bg-love", end === ">" ? "size-3" : "size-2")} />
      </button>
    )
  }

  return (
    <div
      ref={view}
      data-slot="tied-reply"
      role="log"
      tabIndex={0}
      onScroll={(e) => {
        const top = e.currentTarget.scrollTop
        const by = clamp(top - s.top, -30, 30) * 0.22
        s.top = top
        if (isCalm()) return
        // The strings hang back a little when the chat moves.
        for (const { points } of s.strings.values()) for (const [i, p] of points.entries()) p.y += by * Math.sin((i / (COUNT - 1)) * Math.PI)
        wake()
      }}
      className={cn("relative overflow-y-auto overscroll-contain rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", className)}
      {...props}
    >
      <div className="relative flex flex-col gap-4 p-4">
        <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-px overflow-visible">
          {replies.map((m) => <path key={m.id} ref={(n) => void (n ? paths.current.set(m.id, n) : paths.current.delete(m.id))} fill="none" strokeWidth={2.25} strokeLinecap="round" className="stroke-love" />)}
        </svg>
        {messages.map((m) => (
          <div key={m.id} ref={(n) => void (n ? bubbles.current.set(m.id, n) : bubbles.current.delete(m.id))} className={cn("relative z-10 w-fit max-w-[82%]", m.mine && "ml-auto", fill(m.mine), shape(m.mine), words)}>
            {m.text}
          </div>
        ))}
        {replies.map((m) => <React.Fragment key={m.id}>{knot(m, "<")}{knot(m, ">")}</React.Fragment>)}
      </div>
    </div>
  )
}
