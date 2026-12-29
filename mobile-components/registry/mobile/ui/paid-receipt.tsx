"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface PaidReceiptProps {
  /** Already written out, such as "₹840". */
  amount: string
  /** The shop or person. */
  to: string
  /** What was bought, and any extra rows. */
  lines: { label: string; value: string }[]
  /** Date, time or order number, under the shop's name. */
  detail?: string
  title?: string
  /** What the stamp says. */
  stamp?: string
  /** They pulled the receipt off. */
  onTear?: () => void
  children?: React.ReactNode
  /** Its colours, as classes. */
  className?: string
}

const TEETH = "[mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/14px_100%]"

/** The receipt prints line by line and gets a stamp. Pull it down and it tears off in your hand. */
export function PaidReceipt({ amount, to, lines, detail, title = "Payment done", stamp = "Paid", onTear, children, className }: PaidReceiptProps) {
  const root = React.useRef<HTMLElement>(null)
  const paper = React.useRef<HTMLDivElement>(null)
  const feed = React.useRef<HTMLDivElement>(null)
  const mark = React.useRef<HTMLSpanElement>(null)
  const [torn, setTorn] = React.useState(false)

  React.useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const tall = feed.current!.offsetHeight + 24
    const count = 9
    // A printer moves in short runs with a breath between them.
    const frames = Array.from({ length: count * 2 + 1 }, (_, i) => ({ transform: `translateY(${-tall * (1 - Math.ceil(i / 2) / count)}px)`, offset: Math.min(1, (Math.floor(i / 2) + (i % 2 ? 0.62 : 0)) / count) }))
    const run = feed.current!.animate(frames, { duration: 1500, fill: "backwards", delay: 250 })
    const hit = mark.current!.animate(
      [{ opacity: 0, transform: "scale(2.6) rotate(8deg)" }, { opacity: 1, transform: "scale(0.92) rotate(-12deg)", offset: 0.55 }, { opacity: 1, transform: "none" }],
      { duration: 340, delay: 1850, easing: "cubic-bezier(0.5, 0, 0.8, 0.5)", fill: "backwards" },
    )
    const thud = paper.current!.animate([{ translate: "0 0" }, { translate: "0 5px", rotate: "-0.8deg" }, { translate: "0 0", rotate: "0deg" }], { duration: 260, delay: 2030, easing: "ease-out" })
    const buzz = setTimeout(() => tick(26), 2030)
    return () => {
      clearTimeout(buzz)
      run.cancel()
      hit.cancel()
      thud.cancel()
    }
  }, [])

  const pull = useSpring((y) => {
    if (paper.current) paper.current.style.transform = y ? `translateY(${y}px) rotate(${y * 0.02}deg)` : ""
  }, { stiffness: 380, damping: 18 })

  useDrag(paper, {
    axis: "y",
    claim: ({ dy }) => !torn && !!onTear && dy > 0,
    move: ({ dy }) => pull.set(46 * (1 - Math.exp(-Math.max(0, dy) / 90))),
    end: ({ dy, vy }) => {
      if (dy + vy * 0.1 < 110) return pull.to(0)
      tick(18)
      setTorn(true)
      const done = () => onTear?.()
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done()
      const from = paper.current!.style.transform
      paper.current!.animate([{ transform: from }, { transform: `translateY(${root.current!.offsetHeight}px) rotate(11deg)` }], { duration: 620, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }).finished.then(done, () => {})
    },
  })

  return (
    <section ref={root} data-slot="paid-receipt" data-torn={torn} className={cn("relative flex h-full flex-col overflow-hidden bg-primary px-5 pb-[max(2.25rem,env(safe-area-inset-bottom))] pt-[max(4rem,env(safe-area-inset-top))] text-primary-foreground", className)}>
      <div role="status">
        <p className="text-lg font-medium">{title}</p>
        <p className="text-[3.6rem] font-semibold tabular-nums leading-none tracking-[-0.055em]">{amount}</p>
      </div>
      <div className="relative mt-6 min-h-0 flex-1">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-3.5 rounded-full bg-neutral-950 shadow-[inset_0_2px_3px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.35)]" />
        <div className="absolute -inset-x-5 -bottom-28 top-[7px] overflow-hidden px-8">
          <div ref={paper} className={cn("select-none", onTear && "cursor-grab active:cursor-grabbing")}>
            <div ref={feed} className="drop-shadow-[0_16px_14px_rgb(0_0_0/0.2)]">
              <div className={cn("relative bg-white bg-linear-to-b from-neutral-300 to-white to-[1.6rem] px-5 pb-9 pt-7 text-neutral-950", TEETH)}>
                <p className="text-2xl font-semibold tracking-[-0.03em]">{to}</p>
                {detail ? <p className="text-[15px] text-neutral-600">{detail}</p> : null}
                <dl className="mt-4 border-t-2 border-dotted border-neutral-300 pt-3 text-[15px]">
                  {lines.map((l) => <div key={l.label} className="flex justify-between gap-4 py-1"><dt>{l.label}</dt><dd className="tabular-nums">{l.value}</dd></div>)}
                  <div className="mt-2 flex items-baseline justify-between border-t-2 border-dotted border-neutral-300 pt-3 text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{amount}</dd></div>
                </dl>
                <span aria-hidden="true" className="mt-4 block h-10 w-full opacity-90 [background:repeating-linear-gradient(90deg,currentColor_0_2px,transparent_2px_5px,currentColor_5px_9px,transparent_9px_11px,currentColor_11px_12px,transparent_12px_17px)]" />
                <span aria-hidden="true" className="absolute right-5 top-5 rotate-[-13deg]"><span ref={mark} className="block rounded-xl border-[3.5px] border-[#d3261b] px-3 py-1 text-2xl font-bold leading-none tracking-[-0.02em] text-[#d3261b] mix-blend-multiply [mask:radial-gradient(circle_at_22%_30%,#0006_0_3px,#000_7px),radial-gradient(circle_at_80%_75%,#0005_0_4px,#000_9px)] [mask-composite:intersect]">{stamp}</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {children ? <div className="relative z-10 mt-4">{children}</div> : null}
    </section>
  )
}
