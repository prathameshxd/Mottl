"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"
import { useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface PaidCoinProps {
  /** Already written out, such as "₹5,000". */
  amount: string
  to: string
  detail?: string
  title?: string
  /** Struck on the back of the coin. */
  sign?: string
  children?: React.ReactNode
  /** Its colours, as classes. */
  className?: string
}

const EDGE = 14
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** A gold coin is tossed up, spins, and lands on its tick. Flick it and it spins again. */
export function PaidCoin({ amount, to, detail, title = "Sent", sign = "₹", children, className }: PaidCoinProps) {
  const coin = React.useRef<HTMLDivElement>(null)
  const toss = React.useRef<HTMLDivElement>(null)
  const shade = React.useRef<HTMLSpanElement>(null)
  const start = React.useRef(0)

  const turn = useSpring((deg) => {
    if (!coin.current) return
    coin.current.style.transform = `rotateX(-14deg) rotateY(${deg}deg)`
    // The light stays where it is while the coin turns under it.
    coin.current.style.setProperty("--shine", `${deg * 1.6 + 30}deg`)
    const flat = Math.abs(Math.cos((deg * Math.PI) / 180))
    if (shade.current) shade.current.style.transform = `scaleX(${0.3 + flat * 0.7})`
  }, { stiffness: 42, damping: 8.5 })

  React.useEffect(() => {
    if (calm()) return
    turn.set(-1260)
    turn.to(0, 900)
    const up = toss.current!.animate(
      [
        { transform: "translateY(150%) scale(0.5)", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: "translateY(-16%) scale(1.06)", offset: 0.5, easing: "cubic-bezier(0.6, 0, 0.8, 0.5)" },
        { transform: "translateY(0) scale(1)", offset: 0.76, easing: "ease-out" },
        { transform: "translateY(-5%)", offset: 0.87, easing: "ease-in" },
        { transform: "none" },
      ],
      { duration: 1250 },
    )
    const dark = shade.current!.animate([{ opacity: 0 }, { opacity: 0.2, offset: 0.5 }, { opacity: 1, offset: 0.76 }, { opacity: 0.8, offset: 0.87 }, { opacity: 1 }], { duration: 1250 })
    const buzz = setTimeout(() => tick(22), 950)
    return () => {
      clearTimeout(buzz)
      up.cancel()
      dark.cancel()
    }
  }, [turn])

  const spin = (push: number) => {
    // It comes to rest with a flat side to the front.
    const goal = Math.round((turn.value + push * 0.55) / 180) * 180
    turn.to(goal, push)
  }
  useDrag(toss, {
    axis: "x",
    claim: () => void (start.current = turn.value),
    move: ({ dx }) => turn.set(start.current + dx * 0.9),
    end: ({ vx }) => spin(Math.max(-1600, Math.min(1600, vx * 0.9))),
  })

  const metal = "bg-[conic-gradient(from_var(--shine,30deg),#b8791a,#ffe9a6_9%,#e0a42e_18%,#fff6cf_26%,#c98a1f_38%,#ffdf8a_52%,#b97a18_63%,#fff0bd_74%,#dd9f2b_86%,#b8791a)]"
  const side = cn("absolute inset-0 grid place-items-center rounded-full [backface-visibility:hidden]", metal)
  const well = "relative grid size-[80%] place-items-center rounded-full bg-[#e5ac3a] shadow-[inset_0_5px_9px_rgb(110_62_0/0.55),inset_0_-3px_5px_rgb(255_246_205/0.85),0_1px_0_rgb(255_250_225/0.9)]"
  const struck = "[filter:drop-shadow(0_2px_0_rgb(255_244_196/0.9))_drop-shadow(0_-1.5px_0_rgb(112_64_0/0.55))]"
  return (
    <section data-slot="paid-coin" className={cn("flex h-full flex-col overflow-hidden bg-primary px-6 pb-[max(2.25rem,env(safe-area-inset-bottom))] pt-[max(4rem,env(safe-area-inset-top))] text-center text-primary-foreground", className)}>
      <div className="relative grid min-h-0 flex-1 place-items-center">
        <div ref={toss} onClick={() => spin(900)} className="relative size-44 cursor-grab touch-pan-y select-none active:cursor-grabbing [perspective:900px]">
          <div ref={coin} aria-hidden="true" className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: "rotateX(-14deg)" }}>
            {Array.from({ length: EDGE }, (_, i) => <span key={i} style={{ transform: `translateZ(${i - EDGE / 2}px)` }} className={cn("absolute inset-0 rounded-full", i % 2 ? "bg-[#a86a12]" : "bg-[#d79a2c]")} />)}
            <span style={{ transform: `translateZ(${EDGE / 2}px)` }} className={side}>
              <span className={well}><svg viewBox="0 0 24 24" fill="none" stroke="#b97c1b" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className={cn("w-[58%]", struck)}><path d="M5 12.8 10 17.6 19.2 7" /></svg></span>
            </span>
            <span style={{ transform: `rotateY(180deg) translateZ(${EDGE / 2}px)` }} className={side}>
              <span className={well}><span className={cn("text-[5.4rem] font-bold leading-none text-[#b97c1b]", struck)}>{sign}</span></span>
            </span>
          </div>
          <span ref={shade} aria-hidden="true" className="absolute -bottom-12 left-[12%] h-5 w-[76%] rounded-[50%] bg-black/35 blur-md" />
        </div>
      </div>
      <div role="status" className="ui-rise [animation-delay:850ms]">
        <p className="text-xl font-medium">{title}</p>
        <p className="text-[4.2rem] font-semibold tabular-nums leading-none tracking-[-0.06em]">{amount}</p>
        <p className="mt-3 text-lg leading-snug">To {to}{detail ? <span className="block opacity-80">{detail}</span> : null}</p>
      </div>
      {children ? <div className="mt-7 ui-rise [animation-delay:1000ms]">{children}</div> : null}
    </section>
  )
}
