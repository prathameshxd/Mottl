"use client"

import * as React from "react"
import { Check, TriangleAlert, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ToastOptions {
  title: string
  text?: string
  icon?: React.ReactNode
  tone?: "neutral" | "good" | "bad"
  /** One thing people can do about it, usually Undo. */
  action?: { label: string; onClick: () => void }
  /** How long it stays, in milliseconds. */
  life?: number
}
interface Entry extends ToastOptions { id: number; gone?: boolean }

let list: Entry[] = []
let next = 1
const listeners = new Set<() => void>()
const change = (to: Entry[]) => { list = to; listeners.forEach((l) => l()) }

/** Call it from anywhere. Needs one <Toasts /> on the page. */
export function toast(options: ToastOptions) {
  const id = next++
  change([{ ...options, id }, ...list])
  return id
}
export function dismiss(id: number) {
  if (!list.some((t) => t.id === id && !t.gone)) return
  change(list.map((t) => (t.id === id ? { ...t, gone: true } : t)))
  setTimeout(() => change(list.filter((t) => t.id !== id)), 420)
}

const TALL = 68
const none: Entry[] = []
const tones = { neutral: "bg-background/16 text-background", good: "bg-[#5fe38f] text-[#04310f]", bad: "bg-[#ff6b57] text-[#3b0500]" }

/** Messages that drip from the top edge, stick together, and pull apart when you reach for them. */
export function Toasts({ className, most = 3 }: { className?: string; most?: number }) {
  const goo = React.useId().replace(/\W/g, "")
  const all = React.useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => list, () => none)
  const blobs = React.useRef(new Map<number, HTMLDivElement>())
  const [spread, setSpread] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  React.useEffect(() => { if (!all.length) setSpread(false) }, [all.length])

  let place = 0
  const spots = all.map((t) => {
    if (t.gone) return { y: -TALL - 40, s: 0.7, deep: 0 }
    const deep = place++
    if (deep >= most) return { y: 16 + most * 9, s: 0.7, deep }
    return spread ? { y: 16 + deep * (TALL + 18), s: 1, deep } : { y: 16 + deep * 12, s: 1 - deep * 0.075, deep }
  })
  const where = (i: number) => ({ "--y": `${spots[i].y}px`, "--s": spots[i].s, zIndex: 100 - i }) as React.CSSProperties
  const shape = "absolute inset-x-0 top-0 mx-auto h-[68px] w-[min(22.5rem,100%)] [transform:translateY(var(--y))_scale(var(--s))] transition-[transform,opacity] duration-[640ms] ease-spring starting:[transform:translateY(-96px)_scale(0.6)] motion-reduce:transition-none"

  return (
    <section data-slot="toasts" aria-label="Messages" className={cn("pointer-events-none absolute inset-0 z-50 overflow-hidden", className)}>
      <svg aria-hidden="true" className="absolute size-0"><filter id={goo} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" /></filter></svg>
      {/* The shapes, behind a filter that lets them melt into each other. */}
      <div aria-hidden="true" style={{ filter: `url(#${goo})` }} className="absolute inset-x-4 inset-y-0 [&>*]:bg-foreground">
        <div className="absolute inset-x-0 -top-12 mx-auto h-11 w-72 rounded-[50%]" />
        {all.map((t, i) => <div key={t.id} ref={(el) => void (el ? blobs.current.set(t.id, el) : blobs.current.delete(t.id))} style={where(i)} className={cn(shape, "rounded-[1.6rem]")} />)}
      </div>
      <ol
        className="absolute inset-x-4 inset-y-0"
        onPointerOver={() => { clearTimeout(timer.current); setSpread(true) }}
        onPointerLeave={() => { timer.current = setTimeout(() => setSpread(false), 180) }}
        onFocus={() => setSpread(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSpread(false)}
      >
        {all.map((t, i) => {
          const seen = !t.gone && spots[i].deep < most
          return <Row key={t.id} entry={t} style={where(i)} paused={spread || spots[i].deep > 0} blob={() => blobs.current.get(t.id)} shown={seen && (spread || spots[i].deep === 0)} className={cn(shape, seen && "pointer-events-auto", "after:absolute after:inset-x-0 after:-bottom-[18px] after:h-[18px]")} />
        })}
      </ol>
      <div role="status" className="sr-only">{all[0] && !all[0].gone ? `${all[0].title}. ${all[0].text ?? ""}` : ""}</div>
    </section>
  )
}

function Row({ entry, style, className, paused, shown, blob }: { entry: Entry; style: React.CSSProperties; className: string; paused: boolean; shown: boolean; blob: () => HTMLElement | undefined }) {
  const row = React.useRef<HTMLLIElement>(null)
  const from = React.useRef<{ x: number; time: number } | null>(null)
  const { tone = "neutral", life = 5000 } = entry

  const slide = (x: number, ease = "") => {
    for (const el of [row.current, blob()]) {
      if (!el) continue
      el.style.transition = ease
      el.style.translate = x ? `${x}px` : ""
    }
  }
  function end(e: React.PointerEvent) {
    const start = from.current
    from.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const fast = Math.abs(dx) / Math.max(1, e.timeStamp - start.time)
    if (Math.abs(dx) < 90 && fast < 0.5) return slide(0, "translate 500ms var(--ease-bounce)")
    if (Math.abs(dx) < 12) return slide(0)
    slide(Math.sign(dx) * 620, "translate 300ms ease-out")
    setTimeout(() => dismiss(entry.id), 180)
  }

  return (
    <li
      ref={row}
      inert={!shown}
      style={style}
      onPointerDown={(e) => {
        if (e.button || (e.target as Element).closest("button")) return
        from.current = { x: e.clientX, time: e.timeStamp }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => from.current && slide(e.clientX - from.current.x, "none")}
      onPointerUp={end}
      onPointerCancel={end}
      className={cn(className, "touch-pan-y select-none text-background")}
    >
      <div className={cn("flex h-full items-center gap-3 pl-3.5 pr-3 transition-opacity duration-300", !shown && "opacity-0")}>
        <span aria-hidden="true" className={cn("relative grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-[18px]", tones[tone])}>
          {entry.icon ?? (tone === "bad" ? <TriangleAlert /> : <Check strokeWidth={2.8} />)}
          {/* The time left. When it runs out, the message goes. */}
          <svg viewBox="0 0 44 44" className="absolute -inset-1 size-12! -rotate-90" fill="none">
            <circle cx="22" cy="22" r="20.5" pathLength="1" stroke="var(--background)" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="1" style={{ animation: `ui-toast-life ${life}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }} onAnimationEnd={() => dismiss(entry.id)} />
          </svg>
        </span>
        <span className="min-w-0 flex-1 leading-tight tracking-[-0.01em]">
          <span className="block truncate font-semibold">{entry.title}</span>
          {entry.text ? <span className="block truncate text-[15px] opacity-70">{entry.text}</span> : null}
        </span>
        {entry.action ? <button type="button" onClick={() => { entry.action!.onClick(); dismiss(entry.id) }} className="h-10 shrink-0 rounded-full bg-background px-4 text-[15px] font-semibold text-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-90 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">{entry.action.label}</button> : null}
        <button type="button" aria-label="Dismiss" onClick={() => dismiss(entry.id)} className="grid size-9 shrink-0 place-items-center rounded-full opacity-60 outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-background"><X aria-hidden="true" className="size-4" /></button>
      </div>
    </li>
  )
}
