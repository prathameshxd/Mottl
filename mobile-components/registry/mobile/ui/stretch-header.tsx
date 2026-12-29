"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface StretchHeaderProps {
  /** The picture, or anything else that fills its box. */
  media: React.ReactNode
  title: string
  subtitle?: React.ReactNode
  /** A round button on the left, usually back. */
  leading?: React.ReactNode
  /** A round button on the right. */
  trailing?: React.ReactNode
  children: React.ReactNode
  /** Height when open. */
  tall?: number
  /** Height of the status bar the picture runs under. */
  inset?: number
  className?: string
}

const BAR = 60
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** A page with a big picture on top. Pull and it stretches, scroll and it folds into a slim bar with the title still in it. */
export function StretchHeader({ media, title, subtitle, leading, trailing, children, tall = 360, inset = 0, className }: StretchHeaderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const header = React.useRef<HTMLElement>(null)
  const picture = React.useRef<HTMLDivElement>(null)
  const shade = React.useRef<HTMLDivElement>(null)
  const name = React.useRef<HTMLHeadingElement>(null)
  const line = React.useRef<HTMLDivElement>(null)
  const pulled = React.useRef(0)
  const low = BAR + inset

  const paint = React.useCallback(() => {
    if (!scroller.current || !header.current) return
    const pull = pulled.current
    const gone = Math.max(0, scroller.current.scrollTop)
    const t = Math.min(1, gone / (tall - low))
    const late = Math.max(0, (t - 0.55) / 0.45)
    header.current.style.height = `${Math.max(low, tall - gone) + pull}px`
    picture.current!.style.transform = `translateY(${-(tall - low) * t * 0.5}px) scale(${1 + pull / tall})`
    picture.current!.style.filter = late ? `blur(${late * 14}px)` : ""
    shade.current!.style.opacity = String(mix(0, 0.5, late))
    const scale = mix(1, 0.52, t)
    const high = name.current!.offsetHeight * scale
    name.current!.style.transform = `translate(${mix(20, leading ? 68 : 20, t)}px, ${-mix(subtitle ? 50 : 22, (BAR - high) / 2, t)}px) scale(${scale + pull / 900})`
    if (line.current) line.current.style.opacity = String(1 - Math.min(1, t * 2.4))
    scroller.current.style.transform = pull ? `translateY(${pull}px)` : ""
  }, [tall, low, leading, subtitle])
  React.useLayoutEffect(paint, [paint])

  const pull = useSpring((y) => {
    pulled.current = y
    paint()
  }, { stiffness: 260, damping: 20 })

  useDrag(root, {
    axis: "y",
    claim: ({ dy }) => dy > 0 && scroller.current!.scrollTop <= 0,
    move: ({ dy }) => pull.set(190 * (1 - Math.exp(-Math.max(0, dy) / 260))),
    end: () => pull.to(0),
  })

  return (
    <div ref={root} data-slot="stretch-header" className={cn("relative h-full overflow-hidden", className)}>
      <div ref={scroller} onScroll={paint} style={{ paddingTop: tall, scrollPaddingTop: low + 12 }} className="h-full overflow-y-auto [scrollbar-width:none]">{children}</div>
      <header ref={header} style={{ height: tall }} className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden text-white">
        <div ref={picture} style={{ height: tall }} className="absolute inset-x-0 top-0 origin-top [&>img]:size-full [&>img]:object-cover">{media}</div>
        <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/10 via-55% to-black/30" />
        <div ref={shade} className="absolute inset-0 bg-black opacity-0" />
        <h2 ref={name} style={{ width: "min(17rem, calc(100% - 2.5rem))" }} className="absolute bottom-0 left-0 origin-bottom-left text-balance text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.04em]">{title}</h2>
        {subtitle ? <div ref={line} className="absolute inset-x-5 bottom-5 text-[15px]">{subtitle}</div> : null}
        <div style={{ top: inset + (BAR - 44) / 2 }} className="absolute inset-x-3 flex justify-between [&>*]:pointer-events-auto">{leading ?? <span />}{trailing}</div>
      </header>
    </div>
  )
}
