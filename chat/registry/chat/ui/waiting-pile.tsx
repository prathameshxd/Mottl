"use client"

import * as React from "react"
import { ArrowDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { isCalm, Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, shape, words } from "@/registry/chat/ui/chat-bubble"

export interface WaitingMessage {
  id: string
  text: string
  mine?: boolean
  /** It names you, so its slip in the pile is in colour. */
  forYou?: boolean
}

export interface WaitingPileProps extends Omit<React.ComponentProps<"div">, "children"> {
  messages: WaitingMessage[]
  /** How many of the first ones have been read already. All of them, if you leave it out. */
  read?: number
}

/** The pile never gets higher than this. The more there are, the flatter they lie. */
const HIGH = 64
const odd = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)

interface Slip { y: Spring; x: number; turn: number; in: Spring; leaving: boolean }

/** A chat that keeps your place. What comes in while you read further up lands on a pile, one slip for each message, as long as the message is. */
export function WaitingPile({ messages, read, className, ...props }: WaitingPileProps) {
  const view = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef(new Map<string, HTMLDivElement>())
  const slips = React.useRef(new Map<string, HTMLSpanElement>())
  const button = React.useRef<HTMLSpanElement>(null)
  const s = React.useRef({ slips: new Map<string, Slip>(), press: new Spring(0, 520, 14), known: messages.length, low: true, ended: false }).current
  const [seen, setSeen] = React.useState(read ?? messages.length)
  const [away, setAway] = React.useState(false)
  /** Where the new ones begin, until you have been to the end. */
  const [mark, setMark] = React.useState<string | null>(messages[read ?? messages.length]?.id ?? null)
  const [leaving, setLeaving] = React.useState<string[]>([])
  const waiting = messages.slice(seen).filter((m) => !m.mine)
  const piled = messages.filter((m) => leaving.includes(m.id) || waiting.includes(m))

  const wake = useClock((dt) => {
    const lying = waiting.map((m) => m.id)
    const each = Math.min(11, HIGH / Math.max(1, lying.length))
    let still = true
    for (const { id } of piled) {
      const el = slips.current.get(id)
      if (!el) continue
      let slip = s.slips.get(id)
      const at = lying.indexOf(id)
      if (!slip) {
        const n = odd(id)
        s.slips.set(id, (slip = { y: new Spring(-at * each - 74, 420, 23), x: (n % 9) - 4, turn: ((n >> 4) % 7) - 3, in: new Spring(0, 300, 26), leaving: false }))
      }
      slip.leaving = at < 0
      slip.y.goal = at < 0 ? 26 : -at * each
      slip.in.goal = at < 0 ? 0 : 1
      const before = slip.y.speed
      const [y, shown] = [slip.y.step(dt), slip.in.step(dt)]
      // It hits the pile, and the button feels it.
      if (before > 200 && slip.y.speed < 200 && at >= 0) s.press.speed += 9
      still &&= slip.y.resting && slip.in.resting
      el.style.transform = `translate(${slip.x}px, ${y}px) rotate(${slip.turn}deg) scale(${0.5 + shown * 0.5}, ${(Math.max(3, each - 3) / 8) * (0.4 + shown * 0.6)})`
      el.style.opacity = String(Math.min(1, shown * 2.5))
    }
    const press = s.press.step(dt)
    if (button.current) button.current.style.transform = `translateY(${press * 6}px) scale(${1 + press * 0.05}, ${1 - press * 0.1})`
    return still && s.press.resting
  })

  const look = React.useCallback(() => {
    const el = view.current
    if (!el) return
    const end = el.scrollTop + el.clientHeight
    s.low = el.scrollHeight - end < 28
    s.ended ||= s.low
    setAway(!s.low)
    setSeen((n) => {
      let k = n
      while (k < messages.length && (rows.current.get(messages[k].id)?.offsetTop ?? Infinity) + 24 < end) k++
      if (k > n) {
        const gone = messages.slice(n, k).map((m) => m.id)
        setTimeout(() => setLeaving((l) => [...l, ...gone.filter((id) => s.slips.has(id))]))
        setTimeout(() => {
          setLeaving((l) => l.filter((id) => !gone.includes(id)))
          gone.forEach((id) => s.slips.delete(id))
        }, 320)
      }
      return k
    })
  }, [messages, s])

  React.useLayoutEffect(() => {
    const el = view.current
    if (!el) return
    const fresh = messages.slice(s.known)
    s.known = messages.length
    if (fresh.length) {
      // Down at the end, or after a message of your own, the chat simply moves along.
      if (s.low || fresh.some((m) => m.mine)) {
        setMark(null)
        el.scrollTo({ top: el.scrollHeight, behavior: isCalm() ? "auto" : "smooth" })
        setSeen(messages.length)
        s.low = true
      } else {
        const again = s.ended
        s.ended = false
        setMark((m) => (m && !again ? m : fresh[0].id))
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages])
  React.useLayoutEffect(() => {
    const el = view.current
    if (!el) return
    const first = rows.current.get(messages[(read ?? messages.length) - 1]?.id ?? "")
    el.scrollTop = first ? first.offsetTop + first.offsetHeight + 16 - el.clientHeight : 0
    look()
    // Only where it starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  React.useLayoutEffect(wake, [waiting.length, piled.length, wake])

  const jump = () => {
    const el = view.current
    const first = waiting[0] && rows.current.get(waiting[0].id)
    if (!el) return
    el.scrollTo({ top: first ? first.offsetTop - 64 : el.scrollHeight, behavior: isCalm() ? "auto" : "smooth" })
    el.focus({ preventScroll: true })
  }
  const you = waiting.filter((m) => m.forYou).length
  const show = away || waiting.length > 0
  return (
    <div data-slot="waiting-pile" className={cn("relative flex min-h-0 flex-col", className)} {...props}>
      <div ref={view} role="log" tabIndex={0} onScroll={look} className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain rounded-[inherit] p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        {messages.map((m) => (
          <div key={m.id} ref={(n) => void (n ? rows.current.set(m.id, n) : rows.current.delete(m.id))} className="flex shrink-0 flex-col">
            {m.id === mark && <p className="pb-3 pt-4 text-center text-[15px] font-semibold">New</p>}
            <div className={cn("w-fit max-w-[82%]", m.mine && "ml-auto", fill(m.mine), shape(m.mine), words)}>{m.text}</div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={jump}
        aria-hidden={!show}
        tabIndex={show ? undefined : -1}
        aria-label={waiting.length ? `${waiting.length} new${you ? `, ${you} for you` : ""}. Go to the first one` : "Go to the end"}
        className={cn("group absolute bottom-4 right-4 z-10 h-32 w-20 rounded-3xl transition-[opacity,translate] duration-300 ease-agent motion-reduce:transition-none", !show && "pointer-events-none translate-y-4 opacity-0", "outline-none")}
      >
        <span aria-hidden="true" className="absolute inset-x-0 bottom-[54px] flex justify-center">
          {piled.map((m) => (
            <span
              key={m.id}
              ref={(n) => void (n ? slips.current.set(m.id, n) : slips.current.delete(m.id))}
              className={cn("absolute bottom-0 h-2 rounded-full opacity-0 shadow-[0_0_0_2.5px_var(--behind,var(--background))]", m.forYou ? "bg-ring" : "bg-primary")}
              style={{ width: 18 + Math.min(46, m.text.length * 1.05) }}
            />
          ))}
        </span>
        <span ref={button} className="absolute bottom-0 left-1/2 -ml-6 grid size-12 place-items-center rounded-full bg-primary text-[19px] font-semibold tabular-nums text-primary-foreground shadow-[0_0_0_4px_var(--behind,var(--background))] group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2">
          {waiting.length ? <span key={waiting.length} className="ui-pop">{waiting.length}</span> : <ArrowDown aria-hidden="true" className="size-5" strokeWidth={2.5} />}
        </span>
      </button>
      <span role="status" className="sr-only">{waiting.length ? `${waiting.length} new` : ""}</span>
    </div>
  )
}
