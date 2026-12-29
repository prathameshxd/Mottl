"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"

export interface VoicesItem {
  id: string
  /** One or two sentences read best. */
  quote: string
  name: string
  role: string
  /** Their work, their place or their portrait. Fills a tall frame. */
  media: React.ReactNode
}

export interface VoicesProps {
  /** Names the section for screen readers. */
  label: string
  items: VoicesItem[]
  className?: string
}

/**
 * One voice at a time, set large. The words ink themselves in at the speed you
 * would read them. Flick, tap a name or use the arrow keys for the next one.
 */
export function Voices({ label, items, className }: VoicesProps) {
  const root = React.useRef<HTMLElement>(null)
  const [at, setAt] = React.useState(0)
  const [way, setWay] = React.useState(1)
  const [old, setOld] = React.useState(-1)
  const [seen, setSeen] = React.useState(false)
  const from = React.useRef<number | null>(null)
  const item = items[at]
  const words = item.quote.split(" ")

  React.useEffect(() => {
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setSeen(true)
      watch.disconnect()
    }, { threshold: 0.45 })
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])

  const go = (to: number, dir: number) => {
    const next = (to + items.length) % items.length
    if (next === at) return
    setOld(at)
    setWay(dir)
    setAt(next)
  }
  const round = "grid size-14 place-items-center rounded-full border-2 border-current outline-none transition-[scale] duration-300 ease-spring active:scale-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"

  return (
    <section ref={root} aria-label={label} className={cn("@container bg-background text-foreground", className)}>
      <div className="mx-auto grid max-w-[84rem] gap-8 px-5 py-10 @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] @3xl:gap-14 @3xl:px-12 @3xl:py-14">
        <div className="flex min-w-0 flex-col @max-3xl:order-2">
          <div
            onPointerDown={(e) => (from.current = e.clientX)}
            onPointerUp={(e) => {
              const by = from.current === null ? 0 : e.clientX - from.current
              from.current = null
              if (Math.abs(by) > 44 && !getSelection()?.toString()) go(at - Math.sign(by), -Math.sign(by))
            }}
            onPointerCancel={() => (from.current = null)}
            className="flex-1 touch-pan-y select-none"
          >
            {/* Every quote keeps its room, so nothing below jumps. */}
            <div className="grid">
              {items.map((v) => <p key={v.id} aria-hidden="true" className="invisible text-[clamp(1.9rem,4.9cqw,3.9rem)] leading-[1.1] tracking-[-0.025em] [grid-area:1/1] font-(family-name:--font-heading)">{v.quote}</p>)}
              <figure key={item.id} aria-live="polite" className="[grid-area:1/1]">
                <blockquote aria-label={item.quote} className="text-[clamp(1.9rem,4.9cqw,3.9rem)] leading-[1.1] tracking-[-0.025em] font-(family-name:--font-heading)">
                  <span aria-hidden="true">
                    {words.map((w, i) => (
                      <React.Fragment key={i}>
                        <span style={{ "--from": `${way * 28}px`, animationDelay: `${i * 14}ms` } as React.CSSProperties} className={cn("inline-block motion-reduce:[animation:none]", old >= 0 && "[animation:ui-word-slide_520ms_var(--ease-agent)_both]")}>
                          <span style={{ animationDelay: `${260 + i * 125}ms` }} className={cn("motion-reduce:opacity-100 motion-reduce:[animation:none]", seen ? "[animation:ui-word-ink_420ms_ease-out_both]" : "opacity-25")}>{w}</span>
                        </span>{" "}
                      </React.Fragment>
                    ))}
                  </span>
                </blockquote>
              </figure>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
            <ul className="grid gap-1">
              {items.map((v, i) => (
                <li key={v.id}>
                  <button type="button" aria-pressed={i === at} onClick={() => go(i, i > at ? 1 : -1)} className={cn("flex min-h-11 items-center gap-0 rounded-lg text-left text-lg outline-none transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-ring", i !== at && "opacity-60 hover:opacity-100")}>
                    <span aria-hidden="true" className={cn("mr-3 h-0.5 w-8 origin-left rounded-full bg-current transition-[scale,margin] duration-500 ease-spring motion-reduce:transition-none", i === at ? "scale-x-100" : "-mr-8 scale-x-0")} />
                    <span><span className="font-semibold">{v.name}</span>, {v.role}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <button type="button" aria-label="Previous" onClick={() => go(at - 1, -1)} className={round}><ArrowLeft aria-hidden="true" className="size-6" /></button>
              <button type="button" aria-label="Next" onClick={() => go(at + 1, 1)} className={round}><ArrowRight aria-hidden="true" className="size-6" /></button>
            </div>
          </div>
        </div>
        <div className="relative aspect-[4/3] min-w-0 overflow-clip rounded-[1.75rem] bg-muted @3xl:aspect-auto @3xl:min-h-[34rem] [&_img]:size-full [&_img]:object-cover">
          {items.map((v, i) => (
            <div key={`${v.id}-${i === at}`} aria-hidden={i !== at} style={{ "--in": way > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", zIndex: i === at ? 2 : i === old ? 1 : 0 } as React.CSSProperties} className={cn("absolute inset-0", i === at && old >= 0 && "[animation:ui-picture-wipe_800ms_var(--ease-agent)_both] motion-reduce:[animation:none]")}>{v.media}</div>
          ))}
        </div>
      </div>
    </section>
  )
}
