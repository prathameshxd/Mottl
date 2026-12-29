"use client"

import * as React from "react"

import { useOnScroll } from "@/registry/sections/hooks/use-on-scroll"
import { cn } from "@/lib/utils"

export interface OpeningHeroProps {
  /** The words on either side of the window. Keep both short. */
  before: string
  after: string
  /** A picture or video that fills its box. */
  media: React.ReactNode
  text?: React.ReactNode
  /** One or two buttons or links. */
  actions?: React.ReactNode
  as?: "h1" | "h2" | "h3"
  /** For a fixed header, set --header to its height. */
  className?: string
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => n * n * (3 - 2 * n)

/**
 * A small window sits in the headline. Scrolling opens it until the picture
 * fills the screen, and the words slide out of its way.
 */
export function OpeningHero({ before, after, media, text, actions, as: Title = "h1", className }: OpeningHeroProps) {
  const root = React.useRef<HTMLElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const gap = React.useRef<HTMLSpanElement>(null)
  const left = React.useRef<HTMLSpanElement>(null)
  const right = React.useRef<HTMLSpanElement>(null)
  const pane = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const caption = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)

  useOnScroll(root, (box) => {
    const s = stage.current
    if (!s || !gap.current || !pane.current) return
    const room = box.height - s.offsetHeight
    const pinned = parseFloat(getComputedStyle(s).top) || 0
    const p = room > 0 ? clamp((pinned - box.top) / (room * 0.86)) : 0
    const o = smooth(p)
    const at = s.getBoundingClientRect()
    const g = gap.current.getBoundingClientRect()
    const shut = 1 - o
    pane.current.style.clipPath = `inset(${(g.top - at.top) * shut}px ${(at.right - g.right) * shut}px ${(at.bottom - g.bottom) * shut}px ${(g.left - at.left) * shut}px round ${28 * shut}px)`
    // The view starts centred behind the window, and settles as it opens.
    const x = (g.left + g.right) / 2 - (at.left + at.right) / 2
    const y = (g.top + g.bottom) / 2 - (at.top + at.bottom) / 2
    inner.current!.style.transform = `translate(${x * shut * 0.7}px, ${y * shut * 0.7}px) scale(${1.14 - 0.14 * o})`
    const beside = left.current!.offsetTop === right.current!.offsetTop
    const far = o * (beside ? at.width : at.height) * 0.62
    left.current!.style.transform = beside ? `translateX(${-far}px)` : `translateY(${-far}px)`
    right.current!.style.transform = beside ? `translateX(${far}px)` : `translateY(${far}px)`
    left.current!.style.opacity = right.current!.style.opacity = String(1 - clamp(beside ? (p - 0.45) / 0.35 : (p - 0.18) / 0.26))
    // The words below turn white once the picture is behind them.
    setOpen((at.bottom - g.bottom) * shut < caption.current!.offsetHeight * 0.75)
  })

  return (
    <section ref={root} data-open={open || undefined} className={cn("group/hero relative h-[230svh] bg-background text-foreground motion-reduce:h-auto", className)}>
      <div ref={stage} className="@container sticky top-(--header,0px) h-[calc(100svh-var(--header,0px))] min-h-[34rem] overflow-clip motion-reduce:static">
        <Title className="absolute inset-0 flex flex-col items-center justify-center gap-[2.5cqw] pb-32 text-center text-[21cqw] leading-[0.9] tracking-[-0.045em] font-(family-name:--font-heading) @3xl:flex-row @3xl:gap-[2.2cqw] @3xl:pb-24 @3xl:text-[10.6cqw]">
          <span ref={left} className="block whitespace-nowrap will-change-transform">{before} </span>
          <span ref={gap} aria-hidden="true" className="block h-[30cqw] w-[80cqw] shrink-0 @3xl:h-[15cqw] @3xl:w-[24cqw]" />
          <span ref={right} className="block whitespace-nowrap will-change-transform">{after}</span>
        </Title>
        <div ref={pane} className="absolute inset-0 [clip-path:inset(40%_30%_round_28px)]">
          <div ref={inner} className="size-full will-change-transform">{media}</div>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/70 to-transparent opacity-0 transition-opacity duration-500 group-data-open/hero:opacity-100" />
        </div>
        <div ref={caption} className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 p-6 transition-colors duration-500 group-data-open/hero:text-white @3xl:p-10">
          {text ? <p className="max-w-[32ch] text-pretty text-lg leading-snug @3xl:text-2xl">{text}</p> : null}
          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </div>
      </div>
    </section>
  )
}
