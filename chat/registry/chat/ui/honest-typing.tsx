"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { isCalm, Spring, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, shape as corners, words as type } from "@/registry/chat/ui/chat-bubble"

/** How long each word is, and nothing else. Send this while somebody types, so their words stay with them. */
export const shapeOf = (text: string) => text.split(/\s+/).map((word) => [...word].length)

export interface HonestTypingProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What is in their field right now, as the length of each word. `shapeOf` makes it. */
  shape: number[]
  /** The message, once it is sent. The dots turn into it. */
  text?: string
  /** Who is typing, for screen readers. */
  name?: string
}

/** A typing bubble with one dot for every letter. It grows as they write, and shrinks when they think better of it. */
export function HonestTyping({ shape, text, name = "Someone", className, ...props }: HonestTypingProps) {
  const outer = React.useRef<HTMLDivElement>(null)
  const skin = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const debris = React.useRef<HTMLDivElement>(null)
  const seats = React.useRef(new Map<string, { x: number; y: number }>())
  const s = React.useRef({ w: new Spring(0, 520, 34), h: new Spring(0, 520, 38), size: new Spring(0, 420, 26), begun: false }).current
  const [thinking, setThinking] = React.useState(false)
  // Dots turn into words only when the message comes while we watch.
  const [fresh, setFresh] = React.useState(false)
  const [had, setHad] = React.useState(text)
  if (had !== text) {
    setHad(text)
    setFresh(!!text && !had && shape.length > 0)
  }
  const total = shape.reduce((n, k) => n + k, 0)
  const there = !!text || total > 0
  const key = shape.join(" ")

  const wake = useClock((dt) => {
    const [w, h, size] = [s.w.step(dt), s.h.step(dt), Math.max(0, s.size.step(dt))]
    if (!outer.current || !skin.current || !inner.current) return true
    skin.current.style.cssText = `width:${w}px;height:${h}px;transform:scale(${size})`
    inner.current.style.opacity = String(Math.min(1, size * 1.4 - 0.4))
    outer.current.style.height = `${h * Math.min(1, size)}px`
    return s.w.resting && s.h.resting && s.size.resting
  })

  React.useLayoutEffect(() => {
    const [box, base] = [inner.current, outer.current?.getBoundingClientRect()]
    if (!box || !base) return
    const measure = () => {
      if (box.dataset.there === "true") [s.w.goal, s.h.goal] = [box.offsetWidth, box.offsetHeight]
      s.size.goal = box.dataset.there === "true" ? 1 : 0
      if (!s.begun || !s.size.now) {
        s.w.set(s.w.goal)
        s.h.set(s.h.goal)
      }
      if (!s.begun) s.size.set(s.size.goal)
      s.begun = true
      wake()
    }
    measure()
    // A deleted letter lets go of its dot.
    const now = new Map<string, { x: number; y: number }>()
    box.querySelectorAll<HTMLElement>("[data-dot]").forEach((dot) => {
      const r = dot.getBoundingClientRect()
      now.set(dot.dataset.dot!, { x: r.left - base.left, y: r.top - base.top })
    })
    if (!text && !isCalm())
      [...seats.current].filter(([id]) => !now.has(id)).slice(-24).forEach(([, { x, y }], i) => {
        const dot = document.createElement("i")
        dot.className = "absolute size-[7px] rounded-full bg-current"
        debris.current?.append(dot)
        const side = (((x * 7 + i * 5) % 11) - 5) * 2
        dot.animate(
          [{ transform: `translate(${x}px, ${y}px)`, opacity: 0.7 }, { transform: `translate(${x + side}px, ${y + 44}px) scale(0.5)`, opacity: 0 }],
          { duration: 420, delay: i * 8, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "both" },
        ).onfinish = () => dot.remove()
      })
    seats.current = now
    const sizes = new ResizeObserver(measure)
    sizes.observe(box)
    return () => sizes.disconnect()
  }, [key, text, there, s, wake])

  // Nothing new for a moment: the last dots move, so you know somebody is still there. Later they rest.
  React.useEffect(() => {
    setThinking(false)
    if (!total || text) return
    const on = setTimeout(() => setThinking(true), 900)
    const off = setTimeout(() => setThinking(false), 12000)
    return () => {
      clearTimeout(on)
      clearTimeout(off)
    }
  }, [key, text, total])

  React.useEffect(() => {
    if (!fresh) return
    const parts = [...(inner.current?.querySelectorAll<HTMLElement>("[data-word]") ?? [])]
    let at = 0
    for (const part of isCalm() ? [] : parts) {
      const count = Number(part.dataset.word)
      const [word, dots] = part.children as unknown as HTMLElement[]
      const timing = { duration: 90 + count * 16, delay: at, fill: "backwards" as const, easing: "linear" }
      word.animate([{ clipPath: "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% -5% -10% 0)" }], timing)
      dots.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 100%)" }], { ...timing, fill: "both" })
      at += count * 13 + 14
    }
    const done = setTimeout(() => setFresh(false), at + 500)
    return () => clearTimeout(done)
  }, [fresh])

  const dot = "size-[7px] shrink-0 rounded-full bg-current"
  const written = shape.map((count, i) => ({ count, before: shape.slice(0, i).reduce((n, k) => n + k, 0), i })).filter((w) => w.count > 0)
  return (
    <div ref={outer} data-slot="honest-typing" className={cn("relative w-full", className)} {...props}>
      <div ref={skin} aria-hidden="true" className={cn("absolute left-0 top-0 origin-bottom-left", fill(), corners())} />
      <div ref={inner} data-there={there} className={cn("relative w-fit max-w-[82%] text-foreground", type)}>
        {text ? (
          fresh ? (
            <>
              <span className="sr-only">{text}</span>
              <span aria-hidden="true">
                {text.split(/\s+/).map((word, i) => (
                  <React.Fragment key={i}>
                    <span data-word={[...word].length} className="relative inline-block">
                      <span className="inline-block">{word}</span>
                      <span className="absolute inset-0 flex items-center justify-around overflow-hidden opacity-55">{[...word].map((_, k) => <i key={k} className={cn(dot, "shrink")} />)}</span>
                    </span>{" "}
                  </React.Fragment>
                ))}
              </span>
            </>
          ) : (
            text
          )
        ) : (
          <span aria-hidden="true" className="flex flex-wrap gap-x-[9px] opacity-55">
            {written.map(({ count, before, i }) => (
              <span key={i} className="flex min-h-[1.35em] flex-wrap items-center gap-x-[3px]">
                {Array.from({ length: count }, (_, k) => {
                  const left = total - 1 - before - k
                  return (
                    <span key={k} data-dot={`${i}-${k}`} className="ui-pop flex">
                      <i className={cn(dot, thinking && left < 3 && "animate-[ui-hop_1.3s_ease-in-out_infinite] motion-reduce:animate-none")} style={{ animationDelay: `${(2 - left) * 130}ms` }} />
                    </span>
                  )
                })}
              </span>
            ))}
          </span>
        )}
      </div>
      <div ref={debris} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 text-foreground" />
      <span role="status" className="sr-only">{total && !text ? `${name} is typing` : ""}</span>
    </div>
  )
}
