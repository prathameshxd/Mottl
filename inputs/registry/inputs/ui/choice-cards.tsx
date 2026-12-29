"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface Choice {
  value: string
  title: React.ReactNode
  /** Under the title. */
  text?: React.ReactNode
  /** On the right, such as a price. */
  aside?: React.ReactNode
  icon?: React.ReactNode
}

export interface ChoiceCardsProps {
  label: string
  choices: Choice[]
  value: string
  onValueChange: (value: string) => void
  className?: string
}

/** One solid block slides from choice to choice. Words change colour exactly where it covers them. */
export function ChoiceCards({ label, choices, value, onValueChange, className }: ChoiceCardsProps) {
  const name = React.useId()
  const list = React.useRef<HTMLDivElement>(null)
  const [cut, setCut] = React.useState<{ top: number; bottom: number }>()
  const before = React.useRef(0)
  const at = Math.max(0, choices.findIndex((c) => c.value === value))
  const down = at >= before.current
  React.useEffect(() => void (before.current = at), [at])

  React.useLayoutEffect(() => {
    const box = list.current!
    const measure = () => {
      const el = box.children[at] as HTMLElement | undefined
      if (el) setCut({ top: el.offsetTop, bottom: box.offsetHeight - el.offsetTop - el.offsetHeight })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    return () => watch.disconnect()
  }, [at])

  const inside = (c: Choice, on: boolean) => (
    <>
      {c.icon ? <span aria-hidden="true" className={cn("grid size-11 shrink-0 place-items-center transition-[scale,rotate] duration-700 ease-bounce motion-reduce:transition-none [&_svg]:size-6", on ? "-rotate-6 scale-125" : "")}>{c.icon}</span> : null}
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold leading-snug tracking-[-0.02em]">{c.title}</span>
        {c.text ? <span className="block text-pretty text-[15px] leading-snug opacity-75">{c.text}</span> : null}
      </span>
      {c.aside ? <span className="shrink-0 text-right text-lg font-semibold tabular-nums tracking-[-0.02em]">{c.aside}</span> : null}
    </>
  )
  const row = "flex min-h-20 items-center gap-3.5 px-5 py-4"
  return (
    <div data-slot="choice-cards" role="radiogroup" aria-label={label} className={cn("relative w-full text-left", className)}>
      <div ref={list} className="relative grid gap-2">
        {choices.map((c) => (
          <label key={c.value} className={cn(row, "group relative cursor-pointer rounded-[1.5rem] border border-input bg-card transition-[background-color] hover:bg-accent dark:bg-background dark:hover:bg-accent")}>
            <input type="radio" name={name} value={c.value} checked={c.value === value} onChange={() => onValueChange(c.value)} className="peer absolute inset-0 size-full cursor-pointer opacity-0" />
            {inside(c, c.value === value)}
            <span aria-hidden="true" className="pointer-events-none absolute -inset-1 z-[2] rounded-[1.75rem] peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
          </label>
        ))}
      </div>
      {/* The same cards in the other colours, seen only through a window that moves. Its front edge runs ahead of its back edge. */}
      {cut ? (
        <div
          aria-hidden="true"
          inert
          style={{ "--top": `${cut.top}px`, "--bottom": `${cut.bottom}px`, transitionTimingFunction: "var(--ease-spring)", transitionDuration: down ? "620ms, 380ms" : "380ms, 620ms" } as React.CSSProperties}
          className="pointer-events-none absolute inset-0 grid gap-2 transition-[--top,--bottom] [clip-path:inset(var(--top)_0_var(--bottom)_0_round_1.5rem)] motion-reduce:transition-none"
        >
          {choices.map((c) => <div key={c.value} className={cn(row, "bg-primary text-primary-foreground shadow-[0_0_0_14px_var(--primary)] border border-primary")}>{inside(c, c.value === value)}</div>)}
        </div>
      ) : null}
      <style href="mottl-choice-cards" precedence="default">{`@property --top{syntax:"<length>";inherits:false;initial-value:0px}@property --bottom{syntax:"<length>";inherits:false;initial-value:0px}`}</style>
    </div>
  )
}
