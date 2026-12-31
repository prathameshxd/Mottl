"use client"

import * as React from "react"
import { ArrowUp, ChevronLeft } from "lucide-react"

import { cn } from "@/lib/utils"
import { clamp, Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { ring } from "@/registry/chat/ui/chat-bubble"

export interface LaterTime {
  label: string
  at: Date
}

/** In an hour, tonight, tomorrow morning and Monday morning, without the ones that make no sense right now. */
export function laterTimes(now = new Date()): LaterTime[] {
  const on = (days: number, hour: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour)
  const hour = (d: Date) => d.toLocaleTimeString([], { hour: "numeric" })
  const soon = new Date(now.getTime() + 3600_000)
  const [night, morning, monday] = [on(0, 20), on(1, 9), on(((8 - now.getDay()) % 7) || 7, 9)]
  return [
    { label: "In an hour", at: soon },
    ...(now.getHours() < 18 ? [{ label: `Tonight, ${hour(night)}`, at: night }] : []),
    { label: `Tomorrow, ${hour(morning)}`, at: morning },
    ...(monday.getTime() - morning.getTime() > 3600_000 ? [{ label: `Monday, ${hour(monday)}`, at: monday }] : []),
  ]
}

const [BUTTON, FIRST] = [44, 176]

export interface SendLaterProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  onSend: (text: string) => void
  onSchedule: (text: string, time: LaterTime) => void
  /** The stops along the way, the soonest first. They are asked for when somebody starts to pull. */
  times?: () => LaterTime[]
  placeholder?: string
  defaultValue?: string
}

/** A message field whose send button is also the clock. Tap it to send now. Pull it out to the left to send later: the further, the later. */
export function SendLater({ onSend, onSchedule, times = laterTimes, placeholder = "Message", defaultValue = "", className, ...props }: SendLaterProps) {
  const [text, setText] = React.useState(defaultValue)
  const [stops, setStops] = React.useState<LaterTime[]>([])
  const [at, setAt] = React.useState(-1)
  const [open, setOpen] = React.useState(false)
  const bar = React.useRef<HTMLDivElement>(null)
  const pill = React.useRef<HTMLButtonElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const hands = React.useRef<SVGGElement>(null)
  const dots = React.useRef<HTMLSpanElement>(null)
  const label = React.useRef<HTMLSpanElement>(null)
  const s = React.useRef({ w: new Spring(BUTTON, 380, 27), turn: new Spring(0, 90, 13), grab: null as { x: number; w: number; moved: boolean } | null, skip: false }).current
  const id = React.useId()
  const ready = !!text.trim()

  const full = () => (bar.current?.offsetWidth ?? 320) - 12
  const width = (i: number, count = stops.length) => (i < 0 ? BUTTON : count < 2 ? full() : FIRST + ((full() - FIRST) * i) / (count - 1))
  const wake = useClock((dt) => {
    const [w, turn] = [Math.max(BUTTON, s.w.step(dt)), s.turn.step(dt)]
    const out = clamp((w - BUTTON) / (FIRST - BUTTON))
    if (pill.current) pill.current.style.width = `${w}px`
    if (field.current) field.current.style.opacity = String(1 - out)
    if (dots.current) dots.current.style.opacity = String(s.grab || at >= 0 ? 1 : out ** 3)
    if (label.current) label.current.style.opacity = String(clamp(out * 2 - 0.9))
    if (hands.current) {
      const [hour, minute] = hands.current.children as unknown as SVGElement[]
      hour.style.transform = `rotate(${turn}deg)`
      minute.style.transform = `rotate(${turn * 12}deg)`
    }
    if (open && !s.grab && s.w.resting && s.w.goal === BUTTON) setOpen(false)
    return s.w.resting && s.turn.resting && !s.grab
  })

  const begin = () => {
    const list = open ? stops : times()
    if (!open) setStops(list)
    setOpen(true)
    return list
  }
  const choose = (i: number, list: LaterTime[]) => {
    setAt(i)
    // Twelve hours are one turn of the small hand.
    const date = list[i]?.at
    s.turn.goal = date ? ((date.getHours() % 12) + date.getMinutes() / 60) * 30 : 0
  }
  const close = () => {
    setAt(-1)
    s.w.goal = BUTTON
    s.turn.goal = 0
    wake()
  }
  const go = (i: number, list = stops) => {
    const message = text.trim()
    if (!message) return
    if (i < 0) onSend(message)
    else onSchedule(message, list[i])
    setText("")
    close()
    if (field.current) field.current.style.opacity = "0"
  }
  const release = (e: React.PointerEvent) => {
    const g = s.grab
    if (!g) return
    s.grab = null
    s.skip = g.moved
    if (!g.moved) return
    if (e.type === "pointerup" && at >= 0) go(at)
    else close()
  }

  const time = at < 0 ? undefined : stops[at]
  return (
    <form
      data-slot="send-later"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault()
        go(at)
      }}
      {...props}
    >
      <div ref={bar} className="relative flex h-14 items-center rounded-full bg-(--field,var(--muted)) focus-within:ring-2 focus-within:ring-ring">
        <input ref={field} value={text} onChange={(e) => setText(e.target.value)} aria-label={placeholder} placeholder={placeholder} autoComplete="off" enterKeyHint="send" className="h-full min-w-0 flex-1 rounded-full bg-transparent pl-5 pr-[4.5rem] text-[17px] outline-none placeholder:text-muted-foreground" />
        {ready && !open && <ChevronLeft aria-hidden="true" className="ui-rise pointer-events-none absolute right-[52px] top-1/2 -mt-2 size-4 text-muted-foreground" />}
        {/* The stops. The button covers them one by one. */}
        <span ref={dots} aria-hidden="true">{open && stops.map((stop, i) => <i key={stop.label} className="ui-pop absolute top-1/2 -mt-[3px] size-1.5 rounded-full bg-foreground/30" style={{ right: 6 + width(i) - (i === stops.length - 1 ? 25 : 3), animationDelay: `${i * 30}ms` }} />)}</span>
        <button
          ref={pill}
          type="submit"
          disabled={!ready}
          aria-label={time ? `Send: ${time.label}` : "Send"}
          aria-describedby={id}
          onPointerDown={(e) => {
            if (e.button || !ready) return
            e.currentTarget.setPointerCapture(e.pointerId)
            s.skip = false
            s.grab = { x: e.clientX, w: s.w.now, moved: false }
          }}
          onPointerMove={(e) => {
            const g = s.grab
            if (!g) return
            const by = g.x - e.clientX
            if (!g.moved && Math.abs(by) < 6) return
            const list = begin()
            g.moved = true
            const w = clamp(g.w + by, BUTTON, full())
            s.w.set(w)
            let best = -1
            for (let i = 0; i < list.length; i++) if (Math.abs(width(i, list.length) - w) < Math.abs(width(best, list.length) - w)) best = i
            if (best !== at) choose(best, list)
            wake()
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onClick={(e) => {
            // Letting go after a pull is a click too, and that one has been dealt with.
            if (s.skip) e.preventDefault()
            s.skip = false
          }}
          onKeyDown={(e) => {
            const by = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key]
            if (e.key === "Escape") close()
            if (!by) return
            e.preventDefault()
            const list = begin()
            const next = clamp(at + by, -1, list.length - 1)
            choose(next, list)
            s.w.goal = width(next, list.length)
            wake()
          }}
          onBlur={() => !s.grab && at >= 0 && close()}
          className={cn("absolute right-1.5 top-1.5 h-11 cursor-ew-resize touch-none select-none overflow-hidden rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-35", ring)}
          style={{ width: BUTTON }}
        >
          <span className="absolute left-0 top-0 grid size-11 place-items-center">
            {time ? (
              <svg key="clock" viewBox="0 0 24 24" aria-hidden="true" className="ui-pop size-6" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <g ref={hands} className="[&>*]:origin-[12px_12px]"><path d="M12 12V8.4" /><path d="M12 12V6.2" strokeWidth={1.5} /></g>
              </svg>
            ) : (
              <ArrowUp key="now" aria-hidden="true" className="ui-pop size-5" strokeWidth={2.5} />
            )}
          </span>
          <span ref={label} className="absolute inset-y-0 left-11 flex items-center whitespace-nowrap text-[17px] font-semibold tabular-nums" style={{ opacity: 0 }}>{time && <span key={time.label} className="ui-rise">{time.label}</span>}</span>
        </button>
      </div>
      <span id={id} className="sr-only">Press the left arrow to send it later.</span>
      <span role="status" className="sr-only">{time?.label ?? ""}</span>
    </form>
  )
}
