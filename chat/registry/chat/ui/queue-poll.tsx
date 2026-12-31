"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape } from "@/registry/chat/ui/chat-bubble"

export interface PollOption {
  id: string
  label: string
  /** The names of the people who picked it, in the order they came. */
  voters: string[]
}

export interface QueuePollProps extends Omit<React.ComponentProps<"div">, "children"> {
  question: string
  options: PollOption[]
  /** Your own name, as it is among the voters. */
  you: string
  /** You picked one, or stepped out of the queue. */
  onVote: (id: string | null) => void
  mine?: boolean
}

const paints = [["#ffc22e", "#1d1503"], ["#ff5a26", "#1d0a00"], ["#8cc8f2", "#0b2540"], ["#f7a1c4", "#47091f"], ["#2f9c78", "#ffffff"], ["#c8f03c", "#10150a"], ["#b9a4ff", "#21124f"]]
const paint = (name: string) => paints[[...name].reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, 5) % paints.length]
const [SIZE, STEP] = [32, 27]

interface Body { x: Spring; y: Spring; hop: Spring; lane: string }

/** A poll where people queue behind what they want. You see who wants what, and you hop over when you change your mind. */
export function QueuePoll({ question, options, you, onVote, mine, className, ...props }: QueuePollProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const seat = React.useRef<HTMLSpanElement>(null)
  const lanes = React.useRef(new Map<string, HTMLSpanElement>())
  const people = React.useRef(new Map<string, HTMLSpanElement>())
  const s = React.useRef(new Map<string, Body>()).current
  const id = React.useId()
  const chosen = options.find((o) => o.voters.includes(you))?.id ?? null
  const most = Math.max(...options.map((o) => o.voters.length))
  const all = [...new Set([...options.flatMap((o) => o.voters), you])].sort()

  const wake = useClock((dt) => {
    const base = box.current?.getBoundingClientRect()
    if (!base) return true
    let still = true
    for (const name of all) {
      const el = people.current.get(name)
      const option = options.find((o) => o.voters.includes(name))
      const lane = option ? lanes.current.get(option.id) : seat.current
      if (!el || !lane) continue
      const r = lane.getBoundingClientRect()
      const at = option ? option.voters.indexOf(name) : 0
      // A long queue stands closer together.
      const step = option ? Math.min(STEP, (r.width - SIZE) / Math.max(1, option.voters.length - 1)) : 0
      const [x, y] = [r.left - base.left + at * step, r.top - base.top]
      const key = option?.id ?? ""
      let body = s.get(name)
      if (!body) s.set(name, (body = { x: new Spring(x, 170, 20), y: new Spring(y, 210, 21), hop: new Spring(0, 260, 13), lane: key }))
      if (body.lane !== key) {
        body.lane = key
        body.hop.speed = 15
      } else if (Math.abs(body.x.goal - x) > 4) body.hop.speed += 3.5
      body.x.goal = x
      body.y.goal = y
      const [nx, ny, hop] = [body.x.step(dt), body.y.step(dt), body.hop.step(dt)]
      still &&= body.x.resting && body.y.resting && body.hop.resting
      el.style.transform = `translate(${nx}px, ${ny - Math.max(0, hop) * 26}px) scale(${1 + Math.max(0, hop) * 0.22}) rotate(${Math.max(-24, Math.min(24, body.x.speed / 16))}deg)`
      el.style.zIndex = String(name === you ? 60 : 50 - at)
      el.style.visibility = "visible"
    }
    return still
  })
  React.useLayoutEffect(() => {
    wake()
    const sizes = new ResizeObserver(() => wake())
    if (box.current) sizes.observe(box.current)
    return () => sizes.disconnect()
  }, [options, wake])

  return (
    <div ref={box} data-slot="queue-poll" role="radiogroup" aria-labelledby={id} className={cn("relative w-full max-w-sm p-2", mine && "ml-auto", fill(), shape(mine), className)} {...props}>
      <div className="flex min-h-11 items-center justify-between gap-3 pl-2.5 pr-2.5">
        <p id={id} className="text-[17px] font-semibold leading-snug">{question}</p>
        {/* Until you vote, you stand here. */}
        <span ref={seat} aria-hidden="true" className="size-8 shrink-0" />
      </div>
      {options.map((option, i) => {
        const on = option.id === chosen
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${option.label}. ${option.voters.length ? option.voters.map((v) => (v === you ? "You" : v)).join(", ") : "Nobody yet"}`}
            tabIndex={on || (!chosen && i === 0) ? 0 : -1}
            onClick={() => onVote(on ? null : option.id)}
            onKeyDown={(e) => {
              const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
              if (!by) return
              e.preventDefault()
              const next = (i + by + options.length) % options.length
              const list = box.current!.querySelectorAll<HTMLElement>("[role=radio]")
              list[next].focus()
              onVote(options[next].id)
            }}
            className={cn("group relative block w-full rounded-2xl px-2.5 pb-3 pt-2 text-left transition-colors duration-200", on ? "bg-foreground/7" : "hover:bg-foreground/4", ring, "focus-visible:ring-inset focus-visible:ring-offset-0")}
          >
            <span className="flex items-baseline justify-between gap-4 text-[17px]">
              <span className={cn(option.voters.length === most && most > 0 && "font-semibold")}>{option.label}</span>
              <span key={option.voters.length} className="ui-pop tabular-nums text-muted-foreground">{option.voters.length || ""}</span>
            </span>
            {/* An empty lane is a line on the floor. */}
            <span ref={(n) => void (n ? lanes.current.set(option.id, n) : lanes.current.delete(option.id))} className="relative mt-1.5 block h-8 before:absolute before:inset-x-0 before:bottom-0 before:h-0.5 before:rounded-full before:bg-foreground/12" />
          </button>
        )
      })}
      <div aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
        {all.map((name) => (
          <span
            key={name}
            ref={(n) => void (n ? people.current.set(name, n) : people.current.delete(name))}
            className={cn("absolute left-0 top-0 grid size-8 place-items-center rounded-full text-[13px] font-bold", name === you && "bg-primary text-primary-foreground")}
            style={{ visibility: "hidden", ...(name === you ? {} : { background: paint(name)[0], color: paint(name)[1] }), boxShadow: "0 0 0 2px var(--bubble, var(--muted))" }}
          >
            {name === you ? "You" : [...name][0]}
          </span>
        ))}
      </div>
    </div>
  )
}
