"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface CoinButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  label: React.ReactNode
  /** Struck into the coin. One or two letters or a currency sign. */
  mark?: string
  /** Runs when the coin lands, once for each press. */
  onLand?: () => void
}

const TIME = 980

/** Each press flips a coin into the air. It turns over and drops into the slot. */
export function CoinButton({ label, mark = "₹", onLand, onClick, className, ...props }: CoinButtonProps) {
  const [coins, setCoins] = React.useState<number[]>([])
  const next = React.useRef(0)
  const button = React.useRef<HTMLButtonElement>(null)
  const land = React.useRef(onLand)
  land.current = onLand

  const landed = React.useCallback((id: number) => {
    setCoins((c) => c.filter((x) => x !== id))
    land.current?.()
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      button.current?.animate({ transform: ["none", "translateY(5px) scale(1.03, 0.92)", "translateY(-2px) scale(0.99, 1.03)", "none"] }, { duration: 380, easing: "ease-out" })
  }, [])

  return (
    <span className="relative inline-block isolate">
            <button
        ref={button}
        type="button"
        data-slot="coin-button"
        onClick={(e) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) land.current?.()
          else {
            const id = next.current++
            setCoins((c) => [...c, id])
          }
          onClick?.(e)
        }}
        className={cn(
          "relative inline-flex h-[4.5rem] select-none items-center justify-center gap-3 whitespace-nowrap rounded-[1.5rem] bg-[#5b2be0] px-10 pt-1.5 text-lg font-semibold text-white outline-none",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-10px_18px_-10px_rgb(20_0_80/0.7),0_20px_32px_-20px_rgb(60_20_180/0.9)] transition-[scale] duration-500 ease-bounce active:scale-[0.96] active:duration-100 motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" className="absolute left-1/2 top-[7px] h-[7px] w-20 -translate-x-1/2 rounded-full bg-[#1d0a57] shadow-[inset_0_2px_2px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.3)]" />
        {label}
      </button>
      {/* Nothing shows below the slot, so the coins seem to come out of it and fall back in. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[11px] [clip-path:inset(-260px_-60px_0_-60px)] [perspective:600px]">
        {coins.map((id) => <Coin key={id} id={id} mark={mark} onLand={landed} />)}
      </span>
    </span>
  )
}

const Coin = React.memo(function Coin({ id, mark, onLand }: { id: number; mark: string; onLand: (id: number) => void }) {
  const path = React.useRef<HTMLSpanElement>(null)
  const coin = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const side = ((id * 37) % 40) - 20
    // Up fast, slow at the top, then down: the same curve gravity makes.
    const steps = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24
      return `translate(${side * Math.sin(Math.PI * t)}px, ${-128 * 4 * t * (1 - t)}px)`
    })
    const flight = path.current?.animate({ transform: steps }, { duration: TIME, fill: "both" })
    coin.current?.animate({ transform: ["rotateZ(-8deg) rotateX(0deg)", `rotateZ(${side / 3}deg) rotateX(1260deg)`] }, { duration: TIME, fill: "both" })
    if (flight) flight.onfinish = () => onLand(id)
    return () => {
      if (flight) flight.onfinish = null
    }
  }, [id, onLand])
  const face = "absolute inset-0 grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_28%,#fff3b8,#ffc933_42%,#d98a06)] shadow-[inset_0_0_0_3px_#ffdf7a,inset_0_0_0_4.5px_#b87304] [backface-visibility:hidden]"
  return (
    <span ref={path} className="absolute left-[calc(50%-2rem)] top-[13px] block size-16 [transform-style:preserve-3d]">
      <span ref={coin} className="absolute inset-0 block [transform-style:preserve-3d]">
        {/* Thin slices give the coin its edge. */}
        {[-2, -1, 0, 1, 2].map((z) => <span key={z} style={{ transform: `translateZ(${z}px)` }} className="absolute inset-0 rounded-full bg-[#a86400]" />)}
        <span className={cn(face, "[transform:translateZ(3px)]")}><span className="text-3xl font-bold text-[#8a5200] [text-shadow:0_1px_0_#ffe9a0]">{mark}</span></span>
        <span className={cn(face, "[transform:rotateX(180deg)_translateZ(3px)]")}><span className="text-3xl font-bold text-[#8a5200] [text-shadow:0_1px_0_#ffe9a0]">{mark}</span></span>
      </span>
    </span>
  )
})
