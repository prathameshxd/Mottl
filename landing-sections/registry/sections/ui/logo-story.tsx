"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface LogoStoryItem {
  id: string
  name: string
  /** The logo. It takes the text colour if it uses currentColor. */
  logo: React.ReactNode
  /** What they do with it. Reads on from the intro and the name. */
  story: string
}

export interface LogoStoryProps {
  /** The start of the sentence, such as "This is how". */
  intro: string
  items: LogoStoryItem[]
  /** Milliseconds for each one on its first and only round. 0 waits for people. */
  every?: number
  as?: "h2" | "h3"
  className?: string
}

/**
 * A row of logos with something to say. Point at one, tap it or move along with
 * the arrow keys, and the sentence above tells you what they do with it.
 */
export function LogoStory({ intro, items, every = 3600, as: Title = "h2", className }: LogoStoryProps) {
  const [at, setAt] = React.useState(0)
  const [mine, setMine] = React.useState(false)
  const [seen, setSeen] = React.useState(false)
  const root = React.useRef<HTMLElement>(null)
  const row = React.useRef<HTMLDivElement>(null)
  const [spot, setSpot] = React.useState<React.CSSProperties>({ opacity: 0 })
  const item = items[at]

  React.useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.5 })
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])
  // One round by itself, then it rests on the first one.
  const round = React.useRef(0)
  React.useEffect(() => {
    if (!every || mine || !seen || round.current >= items.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setTimeout(() => {
      round.current++
      setAt((at + 1) % items.length)
    }, every)
    return () => clearTimeout(t)
  }, [at, every, mine, seen, items.length])

  React.useLayoutEffect(() => {
    const place = () => {
      const el = row.current?.children[at + 1] as HTMLElement | undefined
      if (el) setSpot({ translate: `${el.offsetLeft}px ${el.offsetTop}px`, width: el.offsetWidth, height: el.offsetHeight })
    }
    place()
    const sized = new ResizeObserver(place)
    sized.observe(row.current!)
    return () => sized.disconnect()
  }, [at])

  const choose = (i: number) => {
    setMine(true)
    setAt(i)
  }
  const words = `${item.name} ${item.story}`.split(" ")
  const named = item.name.split(" ").length

  return (
    <section ref={root} className={cn("@container bg-background text-foreground", className)}>
      <div className="mx-auto max-w-[84rem] px-6 py-16 @4xl:px-14 @4xl:py-24">
        <Title aria-live={mine ? "polite" : "off"} className="min-h-[4.4em] @4xl:min-h-[3.3em] max-w-[21ch] text-[clamp(2rem,5.4cqw,4.25rem)] font-semibold leading-[1.08] tracking-[-0.04em] font-(family-name:--font-heading)">
          <span className="text-muted-foreground">{intro} </span>
          <span key={item.id}>
            {words.map((w, i) => (
              <React.Fragment key={i}>
                <span style={{ animationDelay: `${i * 34}ms` }} className={cn("inline-block [animation:ui-word-in_520ms_var(--ease-agent)_both] motion-reduce:[animation:none]", i < named && "underline decoration-[0.06em] underline-offset-[0.12em]")}>{w}</span>{" "}
              </React.Fragment>
            ))}
          </span>
        </Title>
        <div
          ref={row}
          role="radiogroup"
          aria-label="Customers"
          onKeyDown={(e) => {
            const by = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
            if (!by) return
            e.preventDefault()
            const next = (at + by + items.length) % items.length
            choose(next)
            ;(row.current!.children[next + 1] as HTMLElement).focus()
          }}
          className="relative -mx-2 mt-10 grid grid-cols-2 @2xl:grid-cols-3 @4xl:mt-14 @4xl:auto-cols-fr @4xl:grid-flow-col @4xl:grid-cols-none"
        >
          <span aria-hidden="true" style={spot} className="absolute left-0 top-0 rounded-[1.5rem] bg-primary transition-[translate] duration-[600ms] ease-spring motion-reduce:transition-none" />
          {items.map((l, i) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={i === at}
              aria-label={l.name}
              tabIndex={i === at ? 0 : -1}
              onPointerEnter={(e) => e.pointerType === "mouse" && choose(i)}
              onClick={() => choose(i)}
              className={cn("relative grid h-24 place-items-center rounded-[1.5rem] px-4 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", i === at ? "text-primary-foreground" : "text-muted-foreground")}
            >
              {l.logo}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
