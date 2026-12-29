"use client"

import * as React from "react"

import { useOnScroll } from "@/registry/sections/hooks/use-on-scroll"
import { cn } from "@/lib/utils"

export interface StepsPathItem {
  title: string
  text: React.ReactNode
  /** Fills a frame, 5 wide by 4 tall. */
  media: React.ReactNode
}

export interface StepsPathProps {
  title: React.ReactNode
  text?: React.ReactNode
  items: StepsPathItem[]
  as?: "h2" | "h3"
  className?: string
}

/**
 * One thick line, drawn by your scrolling. It runs behind each picture and out
 * the other side, and a step wakes up as the line reaches it.
 */
export function StepsPath({ title, text, items, as: Title = "h2", className }: StepsPathProps) {
  const root = React.useRef<HTMLElement>(null)
  const list = React.useRef<HTMLOListElement>(null)
  const line = React.useRef<SVGPathElement>(null)
  const start = React.useRef<HTMLSpanElement>(null)
  const path = React.useRef<{ d: string; heights: number[]; all: number }>({ d: "", heights: [], all: 0 })
  const at = React.useRef(-1)
  const frame = React.useRef(0)
  const [awake, setAwake] = React.useState(0)

  const measure = () => {
    const box = list.current!.getBoundingClientRect()
    const s = start.current!.getBoundingClientRect()
    let x = s.left + s.width / 2 - box.left
    let y = s.top + s.height / 2 - box.top
    let d = `M${x} ${y}`
    list.current!.querySelectorAll("[data-stop]").forEach((el, i) => {
      const b = el.getBoundingClientRect()
      // With the words below the picture, the line keeps to the outer edge and runs past them.
      const share = b.width < box.width * 0.6 ? 0.5 : i % 2 ? 0.08 : 0.92
      const [nx, top, bottom] = [b.left + b.width * share - box.left, b.top - box.top, Math.max(b.bottom, el.parentElement!.getBoundingClientRect().bottom) - box.top]
      const bend = (top - y) * 0.62
      d += `C${x} ${y + bend} ${nx} ${top - bend} ${nx} ${top}L${nx} ${bottom}`
      x = nx
      y = bottom
    })
    if (d === path.current.d) return
    const p = line.current!
    p.setAttribute("d", d)
    const all = p.getTotalLength()
    // How far down the page the line is, at 240 places along it.
    path.current = { d, all, heights: Array.from({ length: 241 }, (_, i) => p.getPointAtLength((all * i) / 240).y) }
    p.style.strokeDasharray = `${all} ${all}`
  }

  useOnScroll(root, (_, height) => {
    if (!list.current || !line.current) return
    measure()
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const { heights, all } = path.current
    const reach = height * 0.66 - list.current.getBoundingClientRect().top
    let i = 0
    while (i < 240 && heights[i + 1] <= reach) i++
    const between = i < 240 ? Math.max(0, Math.min(1, (reach - heights[i]) / Math.max(0.001, heights[i + 1] - heights[i]))) : 0
    const goal = calm ? all : (all * (i + between)) / 240
    if (at.current < 0 || calm) at.current = goal
    cancelAnimationFrame(frame.current)
    // Eases after your finger, so a mouse wheel doesn't make it jump.
    const draw = () => {
      at.current += (goal - at.current) * 0.16
      if (Math.abs(goal - at.current) < 0.5) at.current = goal
      if (line.current) line.current.style.strokeDashoffset = String(all - at.current)
      if (at.current !== goal) frame.current = requestAnimationFrame(draw)
    }
    draw()
    const stops = [...list.current.querySelectorAll<HTMLElement>("[data-stop]")]
    setAwake(calm ? stops.length : stops.filter((s) => s.getBoundingClientRect().top < height * 0.66).length)
  })
  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return (
    <section ref={root} className={cn("@container overflow-clip bg-background text-foreground", className)}>
      <div className="mx-auto max-w-[76rem] px-5 pb-20 pt-16 @3xl:px-14 @3xl:pb-28 @3xl:pt-24">
        <Title className="max-w-[13ch] text-[clamp(2.75rem,8cqw,6rem)] leading-[0.98] tracking-[-0.03em] font-(family-name:--font-heading)">{title}</Title>
        {text ? <p className="mt-5 max-w-[38ch] text-pretty text-lg leading-snug @3xl:text-xl">{text}</p> : null}
        <ol ref={list} className="relative grid gap-32 pt-36 @3xl:gap-44 @3xl:pt-48">
          <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-full overflow-visible">
            <path ref={line} fill="none" stroke="var(--primary)" strokeLinecap="round" className="[stroke-width:16] @3xl:[stroke-width:26]" />
          </svg>
          <li aria-hidden="true" className="contents"><span ref={start} className="absolute left-[14%] top-12 size-px @3xl:left-[7%] @3xl:top-14" /></li>
          {items.map((s, i) => {
            const on = i < awake
            const flip = i % 2 === 0
            return (
              <li key={i} className={cn("relative grid items-center gap-6 @3xl:grid-cols-2 @3xl:gap-16", flip && "@3xl:[&>*:first-child]:order-2")}>
                <div data-stop className={cn("w-[82%] @3xl:w-full", flip ? "justify-self-end" : "justify-self-start")}>
                  <div className={cn("relative aspect-[5/4] overflow-clip rounded-[1.75rem] bg-muted transition-[scale,rotate] duration-[900ms] ease-spring motion-reduce:transition-none [&>img]:size-full [&>img]:object-cover", on ? "scale-100 rotate-0" : cn("scale-[0.86]", flip ? "rotate-3" : "-rotate-3"))}>
                    {s.media}
                    <span aria-hidden="true" className={cn("absolute inset-0 bg-muted transition-opacity duration-700 motion-reduce:transition-none", on ? "opacity-0" : "opacity-70")} />
                  </div>
                </div>
                <div className={cn("relative w-fit py-2 transition-opacity duration-700 motion-reduce:transition-none", flip ? "@max-3xl:pr-[22%]" : "@max-3xl:pl-[22%]", on ? "opacity-100" : "opacity-55")}>
                  <h4 className="max-w-[14ch] text-balance text-[clamp(2rem,4.4cqw,3.25rem)] leading-[1.02] tracking-[-0.025em] font-(family-name:--font-heading)">{s.title}</h4>
                  <p className="mt-3 max-w-[36ch] text-pretty text-lg leading-snug">{s.text}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
