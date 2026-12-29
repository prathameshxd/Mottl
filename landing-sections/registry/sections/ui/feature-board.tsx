"use client"

import * as React from "react"
import { Maximize2 } from "lucide-react"

import { cn } from "@/lib/utils"

export interface FeatureBoardItem {
  id: string
  title: string
  text: string
  /** Fills the tile. It is told when it has the big place, so it can show its controls. */
  media: (big: boolean) => React.ReactNode
  /** Set to "dark" when the tile is light, so its words can be read. White by default. */
  ink?: "light" | "dark"
}

export interface FeatureBoardProps {
  title: React.ReactNode
  text?: React.ReactNode
  /** Five fill the board. */
  items: FeatureBoardItem[]
  value?: string
  onValueChange?: (id: string) => void
  as?: "h2" | "h3"
  className?: string
}

const g = "0.75rem"
const half = `calc(50% - ${g} / 2)`
const back = `calc(50% + ${g} / 2)`
const quarter = `calc(25% - ${g} * 0.75)`
const last = `calc(75% + ${g} / 4)`
/** x, y, width and height of each place: the big one, then the four beside it, or below it when there is less room. */
const wide = [["0%", "0%", half, "100%"], [back, "0%", quarter, half], [last, "0%", quarter, half], [back, back, quarter, half], [last, back, quarter, half]]
const third = `calc((100% - ${g} * 2) / 4)`
const low = `calc((100% - ${g} * 2) / 2 + ${g})`
const lower = `calc((100% - ${g} * 2) * 0.75 + ${g} * 2)`
const tall = [["0%", "0%", "100%", `calc((100% - ${g} * 2) / 2)`], ["0%", low, half, third], [back, low, half, third], ["0%", lower, half, third], [back, lower, half, third]]

/**
 * Tiles that do something. The big one works. Tap any other and it swaps places
 * with it, so every feature gets the same room to be tried.
 */
export function FeatureBoard({ title, text, items, value, onValueChange, as: Title = "h2", className }: FeatureBoardProps) {
  const [own, setOwn] = React.useState(items[0].id)
  const big = value ?? own
  // Which tile is in which place. The first place is the big one.
  const [places, setPlaces] = React.useState(() => items.map((i) => i.id))
  const [moving, setMoving] = React.useState<string[]>([])
  if (places[0] !== big && places.includes(big)) {
    const next = [...places]
    next[next.indexOf(big)] = places[0]
    next[0] = big
    setMoving([places[0], big])
    setPlaces(next)
  }
  const choose = (id: string) => {
    setOwn(id)
    onValueChange?.(id)
  }

  return (
    <section className={cn("@container bg-background text-foreground", className)}>
      <div className="mx-auto max-w-[84rem] px-4 py-14 @3xl:px-10 @3xl:py-20">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4 px-2">
          <Title className="max-w-[16ch] text-[clamp(2.5rem,6.4cqw,5rem)] font-semibold leading-[0.98] tracking-[-0.045em] font-(family-name:--font-heading)">{title}</Title>
          {text ? <p className="max-w-[34ch] text-pretty text-lg leading-snug text-muted-foreground">{text}</p> : null}
        </div>
        <ul className="relative mt-10 h-[46rem] @3xl:h-[36rem]">
          {items.map((item) => {
            const place = places.indexOf(item.id)
            const on = place === 0
            const w = wide[place] ?? wide[4]
            const t = tall[place] ?? tall[4]
            return (
              <li
                key={item.id}
                style={{ "--x": t[0], "--y": t[1], "--w": t[2], "--h": t[3], "--wx": w[0], "--wy": w[1], "--ww": w[2], "--wh": w[3], zIndex: on ? 2 : moving.includes(item.id) ? 1 : 0 } as React.CSSProperties}
                className={cn(
                  "absolute left-(--x) top-(--y) h-(--h) w-(--w) overflow-clip rounded-[1.75rem] bg-card contain-strict transition-[left,top,width,height] duration-[700ms] ease-agent motion-reduce:transition-none @3xl:left-(--wx) @3xl:top-(--wy) @3xl:h-(--wh) @3xl:w-(--ww)",
                  item.ink === "dark" ? "text-black" : "text-white",
                )}
              >
                <div inert={!on} className="absolute inset-0">{item.media(on)}</div>
                <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 transition-[padding] duration-500 ease-agent motion-reduce:transition-none", on ? "p-6 @3xl:p-8" : "p-4 @3xl:p-5")}>
                  <h4 className={cn("origin-bottom-left text-balance text-[2.1rem] font-semibold leading-[1.02] tracking-[-0.035em] transition-[scale] duration-[700ms] ease-agent motion-reduce:transition-none", on ? "scale-100" : "w-[190%] scale-[0.56]")}>{item.title}</h4>
                  {on ? <p className="ui-rise mt-2 max-w-[36ch] text-pretty text-[17px] leading-snug [animation-delay:180ms]">{item.text}</p> : null}
                </div>
                {on ? null : (
                  <button type="button" aria-label={`Try: ${item.title}`} onClick={() => choose(item.id)} className="group absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring">
                    <span aria-hidden="true" className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-black/25 text-white transition-[scale] duration-500 ease-bounce group-hover:scale-110 group-active:scale-90 motion-reduce:transition-none"><Maximize2 className="size-4" /></span>
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
