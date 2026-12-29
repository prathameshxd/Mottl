"use client"

import * as React from "react"

import { useOnScroll } from "@/registry/sections/hooks/use-on-scroll"
import { cn } from "@/lib/utils"

export interface CrossedOutItem {
  /** How it is without you. */
  before: string
  /** How it is with you. */
  after: string
}

export interface CrossedOutProps {
  title: React.ReactNode
  /** Three to five lines, each a few words long. */
  items: CrossedOutItem[]
  as?: "h2" | "h3"
  className?: string
}

/**
 * Before and after, in words. A thick pen crosses out each old line as you
 * scroll, and the new one is written beside it. Tap a line to put it back.
 */
export function CrossedOut({ title, items, as: Title = "h2", className }: CrossedOutProps) {
  const root = React.useRef<HTMLElement>(null)
  const list = React.useRef<HTMLUListElement>(null)
  const [gone, setGone] = React.useState<boolean[]>(() => items.map(() => false))
  // Lines someone has tapped no longer follow the scroll.
  const mine = React.useRef(new Set<number>())

  useOnScroll(root, (_, height) => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const next = Array.from(list.current!.children, (row, i) => {
      if (mine.current.has(i)) return gone[i]
      const p = calm ? 1 : Math.min(1, Math.max(0, (height * 0.84 - row.getBoundingClientRect().top) / (height * 0.26)))
      ;(row as HTMLElement).style.setProperty("--pen", `${p * 100}%`)
      // A little slack, so a line on the edge doesn't flicker.
      return p > 0.96 || (gone[i] && p > 0.7)
    })
    if (next.some((g, i) => g !== gone[i])) setGone(next)
  })

  const tap = (i: number) => {
    mine.current.add(i)
    ;(list.current!.children[i] as HTMLElement).style.setProperty("--pen", gone[i] ? "0%" : "100%")
    setGone(gone.map((g, j) => (j === i ? !g : g)))
  }

  return (
    <section ref={root} className={cn("@container bg-background text-foreground", className)}>
      <div className="mx-auto max-w-[84rem] px-5 py-16 @3xl:px-12 @3xl:py-24">
        <Title className="max-w-[24ch] text-pretty text-xl font-medium leading-snug @3xl:text-2xl">{title}</Title>
        <ul ref={list} className="mt-10 @3xl:mt-16">
          {items.map((item, i) => (
            <li key={item.before} className="border-t-2 border-foreground/20 last:border-b-2">
              <button
                type="button"
                aria-pressed={gone[i]}
                aria-label={`${item.before} ${item.after}`}
                onClick={() => tap(i)}
                className="grid w-full gap-x-10 gap-y-3 rounded-lg py-7 text-left text-[clamp(1.9rem,4.7cqw,3.9rem)] font-semibold leading-[1.06] tracking-[-0.04em] outline-none focus-visible:ring-2 focus-visible:ring-ring font-(family-name:--font-heading) @3xl:grid-cols-2 @3xl:py-9"
              >
                {/* On a line that wraps, the pen carries on where the last row ended. */}
                <span className={cn("text-balance transition-opacity duration-500 motion-reduce:transition-none", gone[i] && "opacity-60")}>
                  <span style={{ backgroundSize: "var(--pen, 0%) 0.17em" }} className="bg-[linear-gradient(var(--primary),var(--primary))] bg-[position:0_58%] bg-no-repeat transition-[background-size] duration-300 ease-out motion-reduce:transition-none">{item.before}</span>
                </span>
                <span className="text-balance text-primary">
                  {item.after.split(" ").map((w, j) => (
                    <React.Fragment key={j}>
                      <span style={{ transitionDelay: gone[i] ? `${j * 45}ms` : "0ms" }} className={cn("inline-block transition-[opacity,translate] duration-500 ease-spring motion-reduce:transition-none", !gone[i] && "translate-y-[0.4em] opacity-0")}>{w}</span>{" "}
                    </React.Fragment>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
