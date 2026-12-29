"use client"

import * as React from "react"
import { Heart } from "lucide-react"

import { cn } from "@/lib/utils"

export interface PlaceCardProps {
  name: string
  text: string
  /** Such as "₹8,400 a night". */
  price: string
  href: string
  photos: { id: string; alt: string; media: React.ReactNode }[]
  saved: boolean
  onSavedChange: (saved: boolean) => void
  className?: string
}

/** Somewhere to stay. Swipe through its windows, and the view moves behind the frame. */
export function PlaceCard({ name, text, price, href, photos, saved, onSavedChange, className }: PlaceCardProps) {
  const strip = React.useRef<HTMLDivElement>(null)
  const views = React.useRef<(HTMLDivElement | null)[]>([])
  const dots = React.useRef<(HTMLSpanElement | null)[]>([])

  const draw = React.useCallback(() => {
    const el = strip.current
    if (!el || !el.clientWidth) return
    const at = el.scrollLeft / el.clientWidth
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    views.current.forEach((v, i) => v && (v.style.transform = calm ? "" : `translateX(${(at - i) * 38}%) scale(${1 + Math.abs(at - i) * 0.12})`))
    dots.current.forEach((d, i) => {
      const near = Math.max(0, 1 - Math.abs(at - i))
      if (!d) return
      d.style.width = `${8 + near * 20}px`
      d.style.opacity = String(0.55 + near * 0.45)
    })
  }, [])
  React.useLayoutEffect(draw, [draw])

  return (
    <article data-slot="place-card" className={cn("w-full", className)}>
      <div className="relative">
        <div
          ref={strip}
          role="group"
          tabIndex={0}
          aria-label={`Photos of ${name}`}
          onScroll={draw}
          onKeyDown={(e) => {
            const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
            if (!by) return
            e.preventDefault()
            e.currentTarget.scrollBy({ left: by * e.currentTarget.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
          }}
          className="flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto overscroll-x-contain [border-radius:50%_50%_1.75rem_1.75rem/40%_40%_1.75rem_1.75rem] bg-muted outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((p, i) => (
            <div key={p.id} role="img" aria-label={p.alt} className="relative size-full shrink-0 snap-center snap-always overflow-hidden">
              <div ref={(el) => void (views.current[i] = el)} className="absolute inset-0 [&>img]:size-full [&>img]:object-cover">{p.media}</div>
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 [border-radius:50%_50%_1.75rem_1.75rem/40%_40%_1.75rem_1.75rem] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),inset_0_10px_26px_rgb(0_0_0/0.28)]" />
        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          {photos.map((p, i) => (
            <button key={p.id} type="button" tabIndex={-1} aria-label={`Photo ${i + 1}`} onClick={() => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" })} className="grid h-11 place-items-center px-1">
              <span ref={(el) => void (dots.current[i] = el)} className="block h-2 w-2 rounded-full bg-white shadow-[0_1px_4px_rgb(0_0_0/0.4)]" />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={`Save ${name}`}
          onClick={() => onSavedChange(!saved)}
          className="absolute right-0 top-0 grid size-14 place-items-center rounded-full bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)] outline-none transition-[scale] duration-500 ease-bounce active:scale-75 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          <Heart key={String(saved)} aria-hidden="true" className={cn("ui-pop size-6", saved && "fill-love text-love")} />
        </button>
      </div>
      <div className="flex items-start justify-between gap-4 px-2 pt-4">
        <div>
          <h3 className="text-2xl font-semibold leading-tight tracking-[-0.03em]"><a href={href} className="rounded-md underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{name}</a></h3>
          <p className="mt-0.5 text-muted-foreground">{text}</p>
        </div>
        <p className="shrink-0 pt-1 font-semibold">{price}</p>
      </div>
    </article>
  )
}
