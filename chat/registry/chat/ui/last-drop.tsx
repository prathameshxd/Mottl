"use client"

import * as React from "react"
import { ArrowUp, Undo2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { clamp, isCalm, mix, Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape, words } from "@/registry/chat/ui/chat-bubble"

/** From the middle of the button to the top and the right of the field. */
const EDGE = 28
const SNAP = 240
/** The room between two messages, and between the last one and the field. */
const BETWEEN = 8

/** The liquid between the message and the button. `thin` is half its width in the middle; `nub` is what is left once it has torn. */
function neck(top: number, thin: number, nub: number) {
  const [a, b, low] = [16, 13, -15]
  const h = low - top
  if (h < 4) return ""
  if (nub) {
    const k = (h / 2) * nub
    return `M${-a} ${top}C-3 ${top + 2} 0 ${top + k * 0.5} 0 ${top + k}C0 ${top + k * 0.5} 3 ${top + 2} ${a} ${top}ZM${-b} ${low}C-3 ${low - 2} 0 ${low - k * 0.5} 0 ${low - k}C0 ${low - k * 0.5} 3 ${low - 2} ${b} ${low}Z`
  }
  const side = (x: number, from: number, to: number, end: number) => `C${x} ${mix(from, to, 0.24)} ${x} ${mix(from, to, 0.34)} ${x} ${mix(from, to, 0.5)}S${x} ${mix(from, to, 0.78)} ${end} ${to}`
  return `M${-a} ${top}${side(-thin, top, low, -b)}L${b} ${low}${side(thin, low, top, a)}Z`
}

export interface LastDropProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /** The message has let go. Now it is really sent. */
  onSend: (text: string) => void
  /** How long it can be taken back, in milliseconds. */
  hold?: number
  placeholder?: string
  defaultValue?: string
}

/**
 * A message field where nothing is sent straight away. The message hangs on to the button by a thread, and until that
 * tears you can pull it back in. Put it right under the list, 8px away, with 8px between the messages.
 */
export function LastDrop({ onSend, hold = 5000, placeholder = "Message", defaultValue = "", className, ...props }: LastDropProps) {
  const [text, setText] = React.useState(defaultValue)
  const [held, setHeld] = React.useState<{ text: string; stage: "held" | "snap" | "back" } | null>(null)
  const space = React.useRef<HTMLDivElement>(null)
  const drop = React.useRef<HTMLButtonElement>(null)
  const liquid = React.useRef<SVGPathElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const s = React.useRef({ out: new Spring(0, 230, 19), gap: new Spring(0, 200, 20), room: new Spring(BETWEEN, 640, 48), nub: new Spring(1, 500, 30), wobble: new Spring(0, 520, 13), start: 0 }).current
  const send = React.useRef(onSend)
  const waiting = React.useRef("")
  React.useLayoutEffect(() => {
    send.current = onSend
  })
  // Leaving the page is no reason to lose a message.
  React.useEffect(() => () => {
    clearTimeout(timer.current)
    if (waiting.current) send.current(waiting.current)
    waiting.current = ""
  }, [])

  const stage = held?.stage
  const wake = useClock((dt) => {
    const gone = clamp((performance.now() - s.start) / hold)
    if (stage === "held") s.gap.goal = mix(9, 24, gone)
    const tall = drop.current?.offsetHeight ?? 0
    s.room.goal = stage === "held" || stage === "snap" ? tall + s.gap.goal : BETWEEN
    const [out, gap, room, nub, wobble] = [s.out.step(dt), s.gap.step(dt), s.room.step(dt), s.nub.step(dt), s.wobble.step(dt)]
    if (space.current) space.current.style.height = `${Math.max(0, room)}px`
    const size = Math.max(0, out)
    if (drop.current) {
      drop.current.style.transformOrigin = `calc(100% - ${EDGE}px) calc(100% + ${gap + EDGE}px)`
      drop.current.style.transform = `translateY(${-gap}px) scale(${size * (1 - wobble * 0.05)}, ${size * (1 + wobble * 0.09)})`
      drop.current.style.opacity = String(clamp(size * 3))
    }
    // Everything in the drawing is measured from the middle of the button.
    liquid.current?.setAttribute("d", held && size > 0.05 ? neck(-(gap + EDGE) * size - 4, mix(8.5, 0.9, gone ** 0.8) * clamp(size), stage === "snap" ? Math.max(0.001, nub) : 0) : "")
    return stage !== "held" && [s.out, s.gap, s.room, s.nub, s.wobble].every((x) => x.resting)
  })
  React.useLayoutEffect(wake)

  const release = () => {
    const message = waiting.current
    clearTimeout(timer.current)
    if (!message) return
    waiting.current = ""
    // The list gets the message at the very place where it hangs, so only the gap has to close.
    s.room.set(s.gap.now - BETWEEN)
    s.room.goal = BETWEEN
    setHeld(null)
    send.current(message)
  }
  const tear = () => {
    s.nub.set(1)
    s.nub.goal = 0
    if (!isCalm()) s.wobble.speed = -16
    setHeld((h) => h && { ...h, stage: "snap" })
    timer.current = setTimeout(release, isCalm() ? 0 : SNAP)
  }
  const hang = () => {
    const message = text.trim()
    if (!message) return
    release()
    waiting.current = message
    s.out.set(0.08)
    s.out.goal = 1
    s.gap.set(0)
    s.start = performance.now()
    setHeld({ text: message, stage: "held" })
    setText("")
    timer.current = setTimeout(tear, hold)
  }
  const pullBack = () => {
    if (stage !== "held") return
    clearTimeout(timer.current)
    waiting.current = ""
    s.out.goal = 0
    setHeld((h) => h && { ...h, stage: "back" })
    setText((t) => (t.trim() ? `${held!.text} ${t}` : held!.text))
    timer.current = setTimeout(() => setHeld((h) => (h?.stage === "back" ? null : h)), 320)
    field.current?.focus()
  }

  const undo = stage === "held" && !text.trim()
  return (
    <form
      data-slot="last-drop"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault()
        if (undo) pullBack()
        else hang()
      }}
      onKeyDown={(e) => e.key === "Escape" && pullBack()}
      {...props}
    >
      <div ref={space} className="relative h-2">
        {held && (
          <button ref={drop} type="button" onClick={pullBack} disabled={stage !== "held"} className={cn("absolute bottom-0 right-0 w-fit max-w-[82%] text-left", fill(true), shape(true), words, ring)}>
            {held.text}
            <span className="sr-only">. Take it back</span>
          </button>
        )}
      </div>
      <div className="relative flex h-14 items-center rounded-full bg-(--field,var(--muted)) pl-5 pr-1.5 focus-within:ring-2 focus-within:ring-ring">
        <input ref={field} value={text} onChange={(e) => setText(e.target.value)} aria-label={placeholder} placeholder={placeholder} autoComplete="off" enterKeyHint="send" className="mr-2 h-full min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted-foreground" />
        <svg aria-hidden="true" className="pointer-events-none absolute right-7 top-7 size-px overflow-visible"><path ref={liquid} className="fill-primary" /></svg>
        <button type="submit" aria-label={undo ? "Take it back" : "Send"} className={cn("relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[opacity,scale] duration-300 ease-spring active:scale-90 motion-reduce:transition-none", !text.trim() && !held && "opacity-35", ring)}>
          {undo ? <Undo2 key="undo" aria-hidden="true" className="ui-pop size-5" /> : <ArrowUp key="send" aria-hidden="true" className="ui-pop size-5" strokeWidth={2.5} />}
        </button>
      </div>
      <span role="status" className="sr-only">{stage === "held" ? `Sending in ${Math.round(hold / 1000)} seconds. Press Escape to take it back.` : ""}</span>
    </form>
  )
}
