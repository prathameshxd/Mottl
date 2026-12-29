"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export interface PricingCardProps {
  name: string
  text?: string
  /** The price of one seat for one month. */
  price: number
  /** What a year costs, in months. 10 means two months free. */
  yearlyMonths?: number
  currency?: string
  locale?: string
  /** The most seats on the slider. */
  most?: number
  features: string[]
  action: string
  onChoose: (choice: { seats: number; yearly: boolean }) => void
  className?: string
}

/** A price tag on a string. Slide the seats and the digits roll. */
export function PricingCard({ name, text, price, yearlyMonths = 10, currency = "USD", locale = "en-US", most = 20, features, action, onChoose, className }: PricingCardProps) {
  const [seats, setSeats] = React.useState(3)
  const [yearly, setYearly] = React.useState(false)
  const tag = React.useRef<HTMLElement>(null)
  const id = React.useId()
  const each = yearly ? (price * yearlyMonths) / 12 : price
  const total = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(Math.round(each * seats))

  function swing(by: number) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    tag.current?.animate([0, by, -by * 0.62, by * 0.36, -by * 0.18, 0].map((r) => ({ transform: `rotate(${r}deg)`, easing: "ease-in-out" })), { duration: 1500 })
  }

  return (
    <article ref={tag} data-slot="pricing-card" className={cn("relative w-full origin-[50%_-3.5rem] pt-10", className)}>
      {/* The string, through the eyelet. */}
      <svg aria-hidden="true" viewBox="0 0 60 90" className="absolute left-1/2 top-[-2.4rem] z-10 h-[6.6rem] w-[4.4rem] -translate-x-1/2 overflow-visible"><path d="M30 78C18 54 24 20 29 -30M30 78C44 52 35 22 31 -30" fill="none" stroke="#8b7a5e" strokeWidth="2" /></svg>
      <div className="bg-[#f6df3f] p-6 pt-16 text-[#1b1a0e] [clip-path:polygon(18%_0,82%_0,100%_4.2rem,100%_calc(100%-1.4rem),calc(100%-0.41rem)_calc(100%-0.41rem),calc(100%-1.4rem)_100%,1.4rem_100%,0.41rem_calc(100%-0.41rem),0_calc(100%-1.4rem),0_4.2rem)]">
        <span aria-hidden="true" className="absolute left-1/2 top-[3.4rem] size-7 -translate-x-1/2 rounded-full bg-background shadow-[0_0_0_5px_#b98a3c,inset_0_2px_3px_rgb(0_0_0/0.35)]" />
        <div className="flex items-baseline justify-between gap-4 pt-3">
          <h3 className="text-2xl font-semibold tracking-[-0.03em]">{name}</h3>
          <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 font-medium">
            <input type="checkbox" role="switch" checked={yearly} onChange={(e) => { setYearly(e.target.checked); swing(e.target.checked ? 5 : -5) }} className="peer sr-only" />
            Yearly
            <span aria-hidden="true" className="relative h-7 w-12 rounded-full bg-[#1b1a0e]/20 transition-colors duration-300 after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-[#1b1a0e] after:transition-[translate,background-color] after:duration-500 after:ease-bounce peer-checked:bg-[#1b1a0e] peer-checked:after:translate-x-5 peer-checked:after:bg-[#f6df3f] peer-focus-visible:ring-2 peer-focus-visible:ring-[#1b1a0e] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#f6df3f] motion-reduce:after:transition-none" />
          </label>
        </div>
        {text ? <p className="text-[15px]">{text}</p> : null}
        <p className="mt-5 text-[4.6rem] font-semibold leading-none tracking-[-0.06em]"><Digits text={total} /></p>
        <p className="mt-1">a month{yearly ? ", paid once a year" : ""}</p>

        <div className="mt-6">
          <label htmlFor={id} className="flex justify-between font-medium"><span>Seats</span><output htmlFor={id} className="tabular-nums">{seats}</output></label>
          <div className="relative mt-1 h-11">
            <div aria-hidden="true" className="absolute inset-x-[13px] top-1/2 flex h-4 -translate-y-1/2 items-end justify-between">
              {Array.from({ length: most }, (_, i) => <span key={i} className={cn("w-[2px] origin-bottom rounded-full bg-[#1b1a0e] transition-[scale,opacity] duration-300", i % 5 === 4 || i === 0 ? "h-4" : "h-2.5", i < seats ? "opacity-100" : "opacity-30", i === seats - 1 && "scale-y-0")} />)}
            </div>
            <input
              id={id}
              type="range"
              min={1}
              max={most}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="absolute inset-0 w-full cursor-grab touch-pan-y appearance-none bg-transparent outline-none active:cursor-grabbing [&::-moz-range-thumb]:h-8 [&::-moz-range-thumb]:w-[26px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#1b1a0e] [&::-webkit-slider-thumb]:h-8 [&::-webkit-slider-thumb]:w-[26px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#1b1a0e] focus-visible:[&::-webkit-slider-thumb]:shadow-[0_0_0_2px_#f6df3f,0_0_0_4px_#1b1a0e]"
            />
          </div>
        </div>
        <ul className="mt-4 grid gap-2">
          {features.map((f) => <li key={f} className="flex gap-2.5"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{f}</li>)}
        </ul>
        <button type="button" onClick={() => onChoose({ seats, yearly })} className="mt-6 h-[3.25rem] w-full rounded-full bg-[#1b1a0e] font-semibold text-[#f6df3f] outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.96] active:duration-100 focus-visible:ring-2 focus-visible:ring-[#1b1a0e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6df3f] motion-reduce:transition-none">{action}</button>
      </div>
    </article>
  )
}

/** Each digit is a strip of ten that rolls to its place. */
function Digits({ text }: { text: string }) {
  const all = [...text]
  return (
    <span className="inline-flex">
      <span className="sr-only">{text}</span>
      {all.map((c, i) => (
        // Counted from the right, so the last digit stays the last digit.
        <span key={all.length - i} aria-hidden="true" className="relative inline-block overflow-hidden py-[0.06em] tabular-nums">
          {/\d/.test(c) ? (
            <>
              <span className="invisible">0</span>
              <span className="absolute inset-x-0 top-[0.06em] flex flex-col text-center transition-transform duration-700 ease-spring motion-reduce:transition-none" style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${(all.length - i) * 22}ms` }}>
                {Array.from({ length: 10 }, (_, n) => <span key={n}>{n}</span>)}
              </span>
            </>
          ) : c}
        </span>
      ))}
    </span>
  )
}
