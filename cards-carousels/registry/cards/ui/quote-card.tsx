"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface QuoteCardItem {
  id: string
  quote: string
  name: string
  role: string
  /** A picture of the person. */
  media: React.ReactNode
}

export interface QuoteCardProps {
  label: string
  items: QuoteCardItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

/** What people say. Tap a face and the words are set again, one by one. */
export function QuoteCard({ label, items, value, onValueChange, className }: QuoteCardProps) {
  const group = React.useId()
  const [moved, setMoved] = React.useState(false)
  const words = "text-pretty text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.035em] @md:text-[2.5rem] @md:leading-[1.06] @lg:text-[3.5rem] @lg:leading-none @lg:tracking-[-0.045em]"

  return (
    <figure data-slot="quote-card" className={cn("@container flex w-full flex-col justify-between gap-10 rounded-[2rem] bg-[#0f3d2e] p-6 text-[#f4efdc] sm:p-9", className)}>
      {/* Every quote takes up its room, so the card never changes height. */}
      <div className="grid *:[grid-area:1/1]">
        {items.map((item) =>
          item.id === value ? (
            <blockquote key={item.id} aria-live="polite" className={words}>
              {item.quote.split(" ").map((w, i) => (
                <React.Fragment key={i}>
                  <span className={cn("inline-block", moved && "animate-[ui-word_620ms_var(--ease-spring)_both] motion-reduce:animate-none")} style={{ animationDelay: `${i * 26}ms`, "--tilt": `${((i * 53) % 24) - 12}deg` } as React.CSSProperties}>{w}</span>{" "}
                </React.Fragment>
              ))}
            </blockquote>
          ) : (
            <span key={item.id} aria-hidden="true" className={cn(words, "invisible")}>{item.quote}</span>
          ),
        )}
      </div>
      <figcaption>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{label}</legend>
          {items.map((item) => {
            const on = item.id === value
            return (
              <label key={item.id} className={cn("flex h-14 cursor-pointer items-center overflow-hidden rounded-full p-1 transition-[background-color] duration-300 has-focus-visible:ring-2 has-focus-visible:ring-[#f4efdc]", on ? "bg-[#f4efdc] text-[#0f3d2e]" : "hover:bg-white/10")}>
                <input type="radio" name={group} className="sr-only" checked={on} onChange={() => { setMoved(true); onValueChange(item.id) }} aria-label={`${item.name}, ${item.role}`} />
                <span aria-hidden="true" className="size-12 shrink-0 overflow-hidden rounded-full [&>img]:size-full [&>img]:object-cover">{item.media}</span>
                <span aria-hidden="true" className={cn("grid transition-[grid-template-columns] duration-700 ease-spring motion-reduce:transition-none", on ? "grid-cols-[1fr]" : "grid-cols-[0fr]")}>
                  <span className="overflow-hidden whitespace-nowrap"><span className="block pl-3 pr-5 font-semibold leading-tight">{item.name}<span className="block text-sm font-normal">{item.role}</span></span></span>
                </span>
              </label>
            )
          })}
        </fieldset>
      </figcaption>
    </figure>
  )
}
