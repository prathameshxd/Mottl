"use client"

import * as React from "react"
import { Plus, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface AskListItem {
  id: string
  question: string
  answer: React.ReactNode
  /** Other words people might type, such as "refund money back". */
  words?: string
}

export interface AskListProps {
  title: React.ReactNode
  items: AskListItem[]
  placeholder?: string
  /** Shown when nothing matches, such as an address to write to. */
  empty?: React.ReactNode
  defaultOpen?: string
  as?: "h2" | "h3"
  className?: string
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
/** Words too common to help. */
const skip = new Set("a an and are can do does for how i in is it my of on or the to what when will with you your".split(" "))

/**
 * Start typing your question. The ones that fit rise to the top with your words
 * marked, and the rest step back. Enter opens the best one.
 */
export function AskList({ title, items, placeholder = "Type your question", empty, defaultOpen = "", as: Title = "h2", className }: AskListProps) {
  const [find, setFind] = React.useState("")
  const [open, setOpen] = React.useState(defaultOpen)
  const list = React.useRef<HTMLUListElement>(null)
  const before = React.useRef<Map<string, number> | null>(null)
  const id = React.useId()

  const words = plain(find).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !skip.has(w))
  const ranked = items
    .map((item, i) => {
      const q = plain(item.question).split(/[^\p{L}\p{N}]+/u)
      const also = plain(item.words ?? "").split(" ")
      const score = words.reduce((n, w) => n + (q.some((x) => x.startsWith(w)) ? 2 : also.some((x) => x.startsWith(w)) ? 1 : 0), 0)
      return { item, i, score }
    })
    .sort((a, b) => b.score - a.score || a.i - b.i)
  const order = ranked.map((r) => r.item.id).join()
  const hits = ranked.filter((r) => r.score).length

  const type = (text: string) => {
    before.current = new Map(Array.from(list.current!.children, (li) => [(li as HTMLElement).dataset.id!, li.getBoundingClientRect().top]))
    setFind(text)
  }
  React.useLayoutEffect(() => {
    const was = before.current
    before.current = null
    if (!was || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    for (const li of list.current!.children) {
      const by = (was.get((li as HTMLElement).dataset.id!) ?? 0) - li.getBoundingClientRect().top
      if (by) li.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: 620, easing: getComputedStyle(li).getPropertyValue("--ease-spring") || "ease-out" })
    }
  }, [order])

  return (
    <section className={cn("@container bg-background text-foreground", className)}>
      <div className="mx-auto grid max-w-[84rem] gap-x-14 gap-y-8 px-5 py-14 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] @4xl:px-12 @4xl:py-20">
        <div>
          <div className="@4xl:sticky @4xl:top-24">
            <Title className="max-w-[9ch] text-[clamp(2.75rem,7cqw,5.25rem)] font-semibold leading-[0.96] tracking-[-0.045em] font-(family-name:--font-heading)">{title}</Title>
            <div className="relative mt-7 max-w-[26rem]">
              <Search aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2" />
              <input
                type="text"
                value={find}
                aria-label={placeholder}
                aria-controls={`${id}-list`}
                placeholder={placeholder}
                autoComplete="off"
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return
                  if (e.key === "Enter" && hits) setOpen(ranked[0].item.id)
                  if (e.key === "Escape") type("")
                }}
                className="h-15 w-full rounded-full bg-card pl-13 pr-14 text-lg text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
              {find ? <button type="button" aria-label="Clear" onClick={() => type("")} className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"><X aria-hidden="true" className="size-5" /></button> : null}
            </div>
            <div role="status" className="mt-4 min-h-6 @4xl:min-h-14 max-w-[26rem] text-pretty">{words.length && !hits ? empty ?? "Nothing here fits. Try another word." : <span className="sr-only">{words.length ? `${hits} questions fit` : ""}</span>}</div>
          </div>
        </div>
        <ul ref={list} id={`${id}-list`}>
          {ranked.map(({ item, score }) => {
            const on = open === item.id
            const away = words.length > 0 && !score
            return (
              <li key={item.id} data-id={item.id} className="border-t-2 border-foreground/15 first:border-transparent">
                <h4>
                  <button type="button" aria-expanded={on} aria-controls={`${id}-${item.id}`} onClick={() => setOpen(on ? "" : item.id)} className={cn("group flex min-h-20 w-full items-center justify-between gap-6 rounded-xl py-4 text-left text-[1.4rem] font-semibold leading-[1.15] tracking-[-0.025em] outline-none transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-ring @3xl:text-[1.75rem]", away && "opacity-45")}>
                    <span className="text-balance"><Marked text={item.question} words={words} /></span>
                    <span aria-hidden="true" className={cn("grid size-11 shrink-0 place-items-center rounded-full transition-[background-color,color,rotate] duration-500 ease-spring motion-reduce:transition-none", on ? "rotate-[135deg] bg-primary text-primary-foreground" : "bg-foreground/8 group-hover:rotate-90")}><Plus className="size-5" /></span>
                  </button>
                </h4>
                <div id={`${id}-${item.id}`} inert={!on} className={cn("grid transition-[grid-template-rows] duration-500 ease-agent motion-reduce:transition-none", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className="min-h-0 overflow-hidden"><div className={cn("max-w-[58ch] text-pretty pb-7 pr-16 text-lg leading-relaxed transition-[opacity,translate] duration-500 ease-agent motion-reduce:transition-none", on ? "delay-75" : "translate-y-3 opacity-0")}>{item.answer}</div></div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function Marked({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return text
  return text.split(/([^\p{L}\p{N}]+)/u).map((part, i) => {
    const hit = words.filter((w) => plain(part).startsWith(w)).sort((a, b) => b.length - a.length)[0]
    return hit ? <React.Fragment key={i}><mark className="rounded-[0.2em] bg-primary px-[0.08em] text-primary-foreground">{part.slice(0, hit.length)}</mark>{part.slice(hit.length)}</React.Fragment> : part
  })
}
