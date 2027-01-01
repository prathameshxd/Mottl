"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface RingPullButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  /** Pressed into the lid. */
  label: string
  /** What is in the tin. Once it is open, a press copies it. */
  code: string
  copiedLabel?: string
  onOpen?: () => void
  onCopied?: () => void
}

const W = 280
const H = 72
/** The rim that stays behind. */
const RIM = 6
const INNER = H - RIM * 2
const START = 40
const END = W - RIM - 10
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Claim a reward. Pull the ring and the lid rolls back like a tin, with your code inside. */
export function RingPullButton({ label, code, copiedLabel = "Copied", onOpen, onCopied, className, ...props }: RingPullButtonProps) {
  const [open, setOpen] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const root = React.useRef<HTMLButtonElement>(null)
  const act = React.useRef({ open: () => {}, pull: (_: number) => {}, settle: () => {}, near: (_: boolean) => {} })
  const hand = React.useRef<{ x: number; moved: boolean; done: boolean } | null>(null)

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const one = <T extends HTMLElement>(name: string) => el.querySelector<T>(`[data-${name}]`)!
    const [lid, roll, ring, shade] = [one("lid"), one("roll"), one("ring"), one("shade")]
    const s = { at: 0, lift: 0, fall: 0, side: 0, spin: 0 }

    const draw = () => {
      const x = START + (END - START) * s.at
      const rolled = (END - START) * s.at
      const r = s.at ? 5 + 10 * Math.sqrt(s.at) : 0
      // The lid is gone up to here. What was there is on the roll now.
      lid.style.clipPath = s.fall ? "inset(0 0 0 100%)" : s.at ? `inset(0 0 0 ${(x - RIM).toFixed(1)}px)` : "none"
      // The tin has round ends, so the roll is shorter there.
      const R = INNER / 2
      const inset = Math.max(0, R - Math.min(x - RIM, W - RIM - x))
      const tall = Math.max(16, 2 * Math.sqrt(Math.max(0, R * R - inset * inset)) + 5)
      Object.assign(roll.style, { width: `${(r * 2).toFixed(1)}px`, height: `${tall.toFixed(1)}px`, opacity: s.at ? String(1 - Math.max(0, s.fall - 0.55) / 0.45) : "0", backgroundPositionY: "0", backgroundPositionX: `${(rolled * 0.9).toFixed(1)}px` })
      const y = -150 * s.fall + 250 * s.fall * s.fall
      roll.style.transform = `translate(${(x - r + s.side).toFixed(1)}px, ${(H / 2 - tall / 2 + y).toFixed(1)}px) rotate(${s.spin.toFixed(1)}deg)`
      shade.style.transform = `translateX(${x.toFixed(1)}px)`
      shade.style.opacity = s.at && !s.fall ? "1" : "0"
      // The ring is riveted to the end of the lid, so it goes round and round with it.
      const turn = Math.PI * 0.34 * (s.at ? 1 : s.lift) + (s.at ? rolled / Math.max(7, r) : 0)
      const front = Math.cos(turn)
      ring.style.transform = s.at
        ? `translate(${(x + Math.sin(turn) * r * 0.8 + s.side).toFixed(1)}px, ${(H / 2 + y).toFixed(1)}px) rotate(${s.spin.toFixed(1)}deg) scaleX(${front.toFixed(3)})`
        : `translate(${START}px, ${H / 2}px) scale(${(front * (1 + s.lift * 0.1)).toFixed(3)}, ${(1 + s.lift * 0.14).toFixed(3)})`
      ring.style.opacity = s.at && front < -0.1 ? "0.0" : roll.style.opacity === "0" ? "1" : roll.style.opacity
      if (s.fall >= 1) ring.style.opacity = "0"
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => {
        const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
        build(tl)
        if (calm()) tl.progress(1)
      })
    }
    act.current = {
      open: () =>
        run((tl) => {
          const begin = s.at ? 0 : 0.34
          if (!s.at)
            tl.to(s, { lift: 1, duration: 0.26, ease: "back.out(1.6)" }, 0)
              // The first bit is always the hardest.
              .to(el, { rotate: -1.6, duration: 0.2, ease: "power2.in" }, 0.12)
              .set(s, { at: 0.004 }, begin - 0.01)
          tl.to(s, { at: 1, duration: 0.3 + 0.5 * (1 - s.at), ease: "power1.in" }, begin)
          const off = begin + 0.3 + 0.5 * (1 - s.at)
          tl.to(el, { rotate: 1.2, duration: 0.3, ease: "sine.inOut" }, begin + 0.1)
            .to(el, { rotate: 0, duration: 1, ease: "elastic.out(1.2, 0.3)" }, off)
            .to(s, { fall: 1, duration: 0.8, ease: "none" }, off)
            .to(s, { side: 58, spin: 260, duration: 0.8, ease: "power1.out" }, off)
            .fromTo("[data-letter]", { yPercent: 70, scale: 0.5, opacity: 0 }, { yPercent: 0, scale: 1, opacity: 1, duration: 0.9, ease: "elastic.out(1.1, 0.42)", stagger: 0.055 }, begin + 0.3)
            .fromTo("[data-gleam]", { xPercent: -140, opacity: 1 }, { xPercent: 460, duration: 0.9, ease: "power2.inOut" }, off - 0.05)
        }),
      pull: (by) => {
        story?.kill()
        gsap.killTweensOf(s)
        const at = gsap.utils.clamp(0, 0.97, (by - 14) / (END - START))
        Object.assign(s, { lift: gsap.utils.clamp(0, 1, by / 14), at })
        gsap.set(el.querySelectorAll("[data-letter]"), { opacity: 1, scale: 1, yPercent: 0 })
        draw()
      },
      settle: () => run((tl) => tl.to(s, { at: 0, duration: 0.45, ease: "power3.out" }, 0).to(s, { lift: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 0.3)),
      near: (here) => {
        if (s.at || story?.isActive() || calm()) return
        gsap.to(s, { lift: here ? 0.3 : 0, duration: 0.5, ease: "back.out(2)", onUpdate: draw, overwrite: true })
      },
    }
    draw()
    return () => {
      gsap.killTweensOf(s)
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (!copied) return
    gsap.fromTo(root.current!.querySelector("[data-code]"), { y: calm() ? 0 : 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power3.out" })
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const reveal = () => {
    setOpen(true)
    act.current.open()
    onOpen?.()
  }
  const drop = () => {
    const h = hand.current
    if (!h?.moved || h.done) return
    act.current.settle()
  }
  const metal = "bg-[linear-gradient(180deg,#f3f3f1,#c9c9c6_48%,#b3b3b0_52%,#dededc)]"
  return (
    <button
      ref={root}
      type="button"
      data-slot="ring-pull-button"
      data-open={open || undefined}
      aria-label={open ? `Copy the code ${code}` : label}
      onPointerEnter={() => !open && act.current.near(true)}
      onPointerLeave={() => !open && !hand.current?.moved && act.current.near(false)}
      onPointerDown={(e) => {
        hand.current = null
        const from = e.clientX - e.currentTarget.getBoundingClientRect().left
        if (e.button || open || from > START + 36) return
        hand.current = { x: e.clientX, moved: false, done: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h || h.done) return
        const by = e.clientX - h.x
        if (!h.moved && by < 5) return
        h.moved = true
        if (by < (END - START) * 0.62) return act.current.pull(by)
        h.done = true
        reveal()
      }}
      onPointerUp={drop}
      onPointerCancel={() => {
        drop()
        hand.current = null
      }}
      onClick={async () => {
        const dragged = hand.current?.moved
        hand.current = null
        if (dragged) return
        if (!open) return reveal()
        try {
          await navigator.clipboard.writeText(code)
          setCopied(true)
          onCopied?.()
        } catch {
          // No permission to copy. The code is there to read.
        }
      }}
      style={{ width: W, height: H }}
      className={cn("relative isolate inline-block touch-pan-y select-none rounded-full text-lg font-semibold outline-none shadow-[0_16px_26px_-18px_rgb(0_0_0/0.7)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", metal, className)}
      {...props}
    >
      {/* Inside: gold lacquer, like a real tin. */}
      <span style={{ inset: RIM }} className="absolute grid place-items-center overflow-hidden rounded-full bg-[#f2b92d] text-[#2b1c00] shadow-[inset_0_5px_10px_rgb(90_50_0/0.55),inset_0_-1px_0_rgb(255_255_255/0.5)]">
        <span data-code="" aria-hidden={!open} className="flex items-baseline text-[26px] font-bold tracking-[0.04em]">
          {copied ? copiedLabel : [...code].map((letter, i) => <span key={i} data-letter="" className="inline-block whitespace-pre opacity-0">{letter}</span>)}
        </span>
        <span data-gleam="" className="absolute inset-y-0 left-0 w-16 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.75),transparent)] opacity-0" />
      </span>
      <span data-shade="" aria-hidden="true" style={{ top: RIM, bottom: RIM }} className="absolute left-0 w-6 bg-[linear-gradient(90deg,transparent,rgb(70_35_0/0.5))] opacity-0 [margin-left:-24px]" />
      <span data-lid="" aria-hidden={open} style={{ inset: RIM - 0.75 }} className={cn("absolute overflow-hidden rounded-full text-[#3d3d3a] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.16)]", metal)}>
        <span className="absolute inset-0 mix-blend-multiply opacity-25 before:ui-brushed before:absolute before:inset-0" />
        {/* The line it tears along. */}
        <span className="absolute inset-[4px] rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.2),0_1px_0_rgb(255_255_255/0.8),inset_0_2px_0_rgb(255_255_255/0.55)]" />
        <span className="absolute inset-y-0 left-16 right-5 grid place-items-center [text-shadow:0_1px_0_rgb(255_255_255/0.85)]">{label}</span>
      </span>
      <span data-roll="" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 overflow-hidden rounded-[5px] bg-[repeating-linear-gradient(90deg,rgb(0_0_0/0.2)_0_1px,transparent_1px_13px)] opacity-0 shadow-[0_8px_12px_-3px_rgb(0_0_0/0.55)] [background-color:#cfcfcc]">
        <span className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.42),rgb(255_255_255/0.85)_34%,rgb(255_255_255/0.1)_58%,rgb(0_0_0/0.5))]" />
      </span>
      <span data-ring="" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-20 size-0">
        <svg width="52" height="34" viewBox="-26 -17 52 34" className="absolute -left-[26px] -top-[17px] overflow-visible [filter:drop-shadow(0_2px_2px_rgb(0_0_0/0.35))]">
          <path fillRule="evenodd" d="M-8 -14H10A14 14 0 0 1 10 14H-8A14 14 0 0 1 -8 -14ZM-9 -7.5A7.5 7.5 0 0 0 -9 7.5H-3.5Q-1.5 7.5 -1.5 5.5V-5.5Q-1.5 -7.5 -3.5 -7.5Z" fill="#dcdcd9" stroke="#8b8b87" strokeWidth="1" />
          <circle cx="10" r="5.5" fill="#c2c2bf" stroke="#8b8b87" strokeWidth="1" />
          <path d="M6.8 -2.6A4 4 0 0 1 12 -3.4" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
      <span role="status" className="sr-only">{copied ? copiedLabel : open ? code : ""}</span>
    </button>
  )
}
