"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { useGlide } from "@/registry/menus/hooks/use-glide"

export interface TourStep {
  /** A selector for the thing to show, for example "#export". */
  target: string
  title: string
  text: string
  /** Space around it, in pixels. */
  pad?: number
}

export interface TourProps {
  steps: TourStep[]
  /** The step people are on, or null when it's closed. */
  step: number | null
  onStepChange: (step: number | null) => void
  /** What the last button says. */
  doneLabel?: string
  /** It covers the nearest positioned parent. Pass "fixed" to cover the page. */
  className?: string
}

/** Shows people around. A spotlight stretches from one thing to the next, and the note follows it. */
export function Tour({ steps, step, onStepChange, doneLabel = "Got it", className }: TourProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const spot = React.useRef<HTMLSpanElement>(null)
  const note = React.useRef<HTMLDivElement>(null)
  const [mark, glide] = useGlide()
  const moved = React.useRef(false)
  const open = step !== null
  const now = step === null ? undefined : steps[step]

  const place = React.useCallback((jump: boolean) => {
    const el = now && document.querySelector<HTMLElement>(now.target)
    const box = root.current
    if (!el || !box || !spot.current || !note.current) return
    if (!jump && moved.current) el.scrollIntoView({ block: "nearest", behavior: "instant" })
    const a = el.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    const pad = now.pad ?? 8
    const x = a.left - b.left - pad
    const y = a.top - b.top - pad
    const w = a.width + pad * 2
    const h = a.height + pad * 2
    Object.assign(spot.current.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
    if (mark.current) mark.current.style.borderRadius = `${Math.min(28, (parseFloat(getComputedStyle(el).borderRadius) || 10) + pad)}px`
    glide(spot.current, jump)
    // The note goes where there is room: under it, over it, or beside it.
    const nw = note.current.offsetWidth
    const nh = note.current.offsetHeight
    const fit = (v: number, most: number) => Math.max(12, Math.min(v, most - 12))
    let left = fit(x + w / 2 - nw / 2, b.width - nw)
    let top = y + h + 14
    if (top + nh > b.height - 12) top = y - nh - 14
    if (top < 12) {
      top = fit(y + h / 2 - nh / 2, b.height - nh)
      left = x + w + 14 + nw < b.width - 12 ? x + w + 14 : fit(x - nw - 14, b.width - nw)
    }
    note.current.style.transition = jump ? "opacity 200ms" : ""
    note.current.style.transform = `translate(${left}px, ${top}px)`
  }, [now, glide, mark])

  React.useLayoutEffect(() => place(!moved.current), [place])
  React.useEffect(() => {
    if (!open) { moved.current = false; return }
    const fix = () => place(true)
    const watch = new ResizeObserver(fix)
    watch.observe(root.current!)
    addEventListener("resize", fix)
    document.fonts?.ready.then(fix)
    return () => { watch.disconnect(); removeEventListener("resize", fix) }
  }, [open, place])

  function go(to: number) {
    moved.current = true
    onStepChange(to < 0 || to >= steps.length ? null : to)
    note.current?.focus({ preventScroll: true })
  }
  const last = step === steps.length - 1

  return (
    <div ref={root} data-slot="tour" inert={!open} className={cn("absolute inset-0 z-50 overflow-hidden transition-opacity duration-300", !open && "pointer-events-none opacity-0", className)}>
      <span ref={spot} aria-hidden="true" className="absolute" />
      {/* One huge shadow makes everything else dark. */}
      <span ref={mark} aria-hidden="true" className="absolute shadow-[0_0_0_200vmax_rgb(8_10_30/0.62)] ring-2 ring-white/85 opacity-0" />
      <div
        ref={note}
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(step! + 1)
          else if (e.key === "ArrowLeft") step! > 0 && go(step! - 1)
          else if (e.key === "Escape") onStepChange(null)
          else return
          e.preventDefault()
          e.stopPropagation()
        }}
        className="absolute left-0 top-0 w-[min(19rem,calc(100%-1.5rem))] rounded-[1.5rem] bg-popover p-5 text-popover-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)] outline-none transition-transform duration-[620ms] ease-spring motion-reduce:transition-none"
      >
        <button type="button" aria-label="Close the tour" onClick={() => onStepChange(null)} className="absolute right-2.5 top-2.5 grid size-10 place-items-center rounded-full text-muted-foreground outline-none hover:text-popover-foreground focus-visible:ring-2 focus-visible:ring-ring"><X aria-hidden="true" className="size-[18px]" /></button>
        <div key={step} className="ui-rise">
          <h2 id={`${id}-title`} className="pr-8 text-xl font-semibold leading-tight tracking-[-0.03em]">{now?.title}</h2>
          <p id={`${id}-text`} className="mt-1.5 text-pretty text-[16px] leading-snug text-muted-foreground">{now?.text}</p>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <span aria-hidden="true" className="flex flex-1 gap-1.5">{steps.map((s, i) => <span key={s.target} className={cn("h-2 rounded-full transition-[width,background-color] duration-500 ease-spring motion-reduce:transition-none", i === step ? "w-6 bg-primary" : "w-2 bg-input")} />)}</span>
          <span className="sr-only">Step {(step ?? 0) + 1} of {steps.length}</span>
          {step ? <button type="button" aria-label="Back" onClick={() => go(step - 1)} className="grid size-11 place-items-center rounded-full text-muted-foreground outline-none hover:text-popover-foreground focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft aria-hidden="true" className="size-[18px]" /></button> : null}
          <button type="button" onClick={() => go(step! + 1)} className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-92 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none">
            {last ? doneLabel : "Next"}
            {last ? null : <ArrowRight aria-hidden="true" className="size-[18px]" />}
          </button>
        </div>
      </div>
    </div>
  )
}
