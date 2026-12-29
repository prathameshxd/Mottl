"use client"

import * as React from "react"
import { Minus, Plus } from "lucide-react"

import { cn } from "@/lib/utils"

export interface RecipeCardProps {
  title: string
  /** Such as "25 minutes". */
  time: string
  media: React.ReactNode
  /** Amounts are for this many people. */
  serves: number
  ingredients: { id: string; name: string; amount?: number; unit?: string }[]
  className?: string
}

const PARTS: [number, string][] = [[0, ""], [0.25, "¼"], [0.33, "⅓"], [0.5, "½"], [0.67, "⅔"], [0.75, "¾"], [1, ""]]
/** Cooks read ½, not 0.5. */
function kitchen(n: number) {
  if (n >= 20) return String(Math.round(n / 5) * 5)
  const whole = Math.floor(n)
  const [near, sign] = PARTS.reduce((a, b) => (Math.abs(b[0] - (n - whole)) < Math.abs(a[0] - (n - whole)) ? b : a))
  return near === 1 ? String(whole + 1) : `${whole || (sign ? "" : "¼")}${sign}`
}

/** A recipe to cook from. Change how many are eating and every amount follows. Cross things off by hand. */
export function RecipeCard({ title, time, media, serves, ingredients, className }: RecipeCardProps) {
  const [people, setPeople] = React.useState(serves)
  const [have, setHave] = React.useState<string[]>([])
  const plate = React.useRef<HTMLDivElement>(null)
  const change = (by: number) => {
    setPeople(people + by)
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) plate.current?.animate([{ rotate: "0deg", scale: 1 }, { rotate: `${by * 26}deg`, scale: 1 + by * 0.05, offset: 0.3 }, { rotate: "0deg", scale: 1 }], { duration: 900, easing: "cubic-bezier(0.3, 1.3, 0.5, 1)" })
  }
  const round = "grid size-11 place-items-center rounded-full bg-[#c62d14] text-[#fff4e3] outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.8] active:duration-100 disabled:opacity-35 focus-visible:ring-2 focus-visible:ring-[#c62d14] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fff4e3] motion-reduce:transition-none [&_svg]:size-5"

  return (
    <article data-slot="recipe-card" className={cn("relative w-full overflow-hidden rounded-[1.75rem] bg-[#fff4e3] text-[#3a1208]", className)}>
      <div className="relative h-52 [container-type:inline-size] bg-[#c62d14]">
        <h3 className="max-w-[56%] p-6 text-[min(2rem,10.5cqw)] font-semibold leading-[0.95] tracking-[-0.05em] text-[#fff4e3]">{title}</h3>
        <p className="absolute bottom-5 left-6 text-[#fff4e3]">{time}</p>
        <div ref={plate} className="absolute -right-10 top-4 size-[min(13rem,64cqw)] overflow-hidden rounded-full shadow-[0_16px_26px_-10px_rgb(40_5_0/0.7),0_0_0_7px_#fffaf0] [&>img]:size-full [&>img]:object-cover">{media}</div>
      </div>
      <div className="p-6">
        <div className="flex items-center gap-2" role="group" aria-label="How many people">
          <button type="button" aria-label="One less" disabled={people <= 1} onClick={() => change(-1)} className={round}><Minus aria-hidden="true" /></button>
          <p role="status" className="min-w-[4.6rem] text-center text-lg font-semibold tabular-nums">For {people}</p>
          <button type="button" aria-label="One more" disabled={people >= 12} onClick={() => change(1)} className={round}><Plus aria-hidden="true" /></button>
        </div>
        <ul className="mt-5 divide-y divide-[#3a1208]/12">
          {ingredients.map((item, i) => {
            const got = have.includes(item.id)
            const amount = item.amount ? `${kitchen((item.amount * people) / serves)}${item.unit ? ` ${item.unit}` : ""}` : ""
            return (
              <li key={item.id}>
                <label className="relative flex min-h-12 cursor-pointer items-center gap-4 text-[17px] has-focus-visible:outline-2 has-focus-visible:outline-[#c62d14]">
                  <input type="checkbox" className="sr-only" checked={got} onChange={() => setHave(got ? have.filter((h) => h !== item.id) : [...have, item.id])} />
                  <span className={cn("relative transition-opacity duration-300", got && "opacity-55")}>
                    {item.name}
                    {/* A line drawn by hand, a little different each time. */}
                    <svg aria-hidden="true" viewBox="0 0 100 20" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-1.5 inset-y-0 h-full w-[calc(100%+0.75rem)] overflow-visible">
                      <path pathLength={1} d={["M0 12C22 7 48 14 70 9S94 8 100 11", "M0 9C30 13 40 6 66 11S90 13 100 8", "M0 11C18 13 52 7 74 10S92 12 100 9"][i % 3]} fill="none" stroke="#c62d14" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" strokeDasharray="1.05" className="transition-[stroke-dashoffset] duration-500 ease-agent motion-reduce:transition-none" style={{ strokeDashoffset: got ? 0 : 1.05, opacity: got ? 1 : 0 }} />
                    </svg>
                  </span>
                  <span key={amount} className="ui-rise ml-auto shrink-0 font-semibold tabular-nums">{amount}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </div>
    </article>
  )
}
