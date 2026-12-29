"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { slideKey, useSlide } from "@/registry/inputs/hooks/use-slide"

export interface StarRatingProps {
  label: string
  value: number
  onValueChange: (value: number) => void
  count?: number
  /** Lets people give half a star. */
  half?: boolean
  /** A word for each whole star, from worst to best. */
  words?: string[]
  className?: string
}

const STAR = "M20 3.6c.9 0 1.6.5 2 1.3l3.9 8 8.8 1.3c1.9.3 2.6 2.5 1.3 3.8l-6.4 6.2 1.5 8.8c.3 1.8-1.6 3.2-3.2 2.3L20 31.2l-7.9 4.1c-1.6.9-3.5-.5-3.2-2.3l1.5-8.8L4 18c-1.3-1.3-.6-3.5 1.3-3.8l8.8-1.3 3.9-8c.4-.8 1.1-1.3 2-1.3Z"

/** Slide along and the stars rise under your finger in a wave. Let go and the last one takes a bow. */
export function StarRating({ label, value, onValueChange, count = 5, half, words, className }: StarRatingProps) {
  const row = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState<number | null>(null)
  const step = half ? 0.5 : 1
  const read = (x: number) => Math.max(step, Math.ceil((x * count) / step - 0.001) * step)
  const slide = useSlide(({ x }) => {
    setNear(x * count)
    const next = read(x)
    if (next !== value) onValueChange(next)
  }, () => {
    setNear(null)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const star = row.current?.children[Math.ceil(value) - 1]
    star?.animate([{ transform: "none" }, { transform: "translateY(-26px) rotate(150deg) scale(1.15)", offset: 0.4 }, { transform: "rotate(360deg)" }], { duration: 760, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" })
  })
  const word = words?.[Math.ceil(value) - 1] ?? ""
  return (
    <div data-slot="star-rating" className={cn("flex flex-col items-center", className)}>
      <div
        ref={row}
        {...slide}
        onPointerMove={(e) => {
          slide.onPointerMove(e)
          if (e.pointerType !== "mouse" || e.buttons) return
          const b = e.currentTarget.getBoundingClientRect()
          setNear(((e.clientX - b.left) / b.width) * count)
        }}
        onPointerLeave={(e) => !e.buttons && setNear(null)}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={value}
        aria-valuetext={value ? `${value} of ${count}${word ? `, ${word}` : ""}` : "Not rated yet"}
        onKeyDown={(e) => {
          const next = slideKey(e, value, { min: 0, max: count, step, big: 1 })
          if (next !== null) onValueChange(next)
        }}
        className="flex cursor-pointer touch-pan-y select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        {Array.from({ length: count }, (_, i) => {
          const lift = near === null ? 0 : Math.exp(-((near - i - 0.5) ** 2) / 0.9)
          const fill = Math.max(0, Math.min(1, value - i))
          return (
            <span key={i} aria-hidden="true" className="block px-[0.09em] text-[3.25rem]">
              <span style={{ transform: `translateY(${lift * -9}px) scale(${1 + lift * 0.24})` }} className="relative block size-[1em] transition-transform duration-300 ease-spring motion-reduce:transition-none">
                <svg viewBox="0 0 40 40" className="absolute inset-0 size-full opacity-20"><path d={STAR} fill="currentColor" /></svg>
                <svg viewBox="0 0 40 40" style={{ clipPath: `inset(-20% ${100 - fill * 100}% -20% 0)`, scale: fill ? 1 : 0.4, transitionDelay: `${i * 30}ms` }} className="absolute inset-0 size-full text-[oklch(0.8_0.17_80)] transition-[clip-path,scale] duration-[450ms] ease-spring motion-reduce:transition-none"><path d={STAR} fill="currentColor" stroke="oklch(0.62 0.15 65)" strokeWidth="1.2" /></svg>
              </span>
            </span>
          )
        })}
      </div>
      {words ? <p aria-hidden="true" key={word} className="mt-4 min-h-8 text-2xl font-semibold tracking-[-0.03em] ui-rise">{word}</p> : null}
    </div>
  )
}
