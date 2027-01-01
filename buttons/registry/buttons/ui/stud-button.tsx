"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface StudButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  /** Clicked shut. */
  on: boolean
  onChange: (on: boolean) => void
  offLabel: string
  onLabel: string
  /** On the small strap. */
  icon?: React.ReactNode
}

/** How far apart the two straps lie when it is open. */
const APART = 56
/** Pull further than this and it gives. */
const GIVES = 54
/** Pores and creases, lit from above. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.38' numOctaves='3' stitchTiles='stitch'/><feDiffuseLighting lighting-color='#fff' surfaceScale='1.5'><feDistantLight azimuth='250' elevation='52'/></feDiffuseLighting></filter><rect width='180' height='180' filter='url(#g)'/></svg>")}")`
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Two straps and a press stud. Press to click them shut, pull them apart to undo it. */
export function StudButton({ on, onChange, offLabel, onLabel, icon, className, ...props }: StudButtonProps) {
  const root = React.useRef<HTMLButtonElement>(null)
  const act = React.useRef({ go: (_: boolean) => {}, pull: (_: number) => {}, settle: () => {} })
  const hand = React.useRef<{ x: number; moved: boolean; gave: boolean } | null>(null)
  const shown = React.useRef(on)

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    // One number says it all: how far the straps are apart. The rest is how they take it.
    const s = { apart: shown.current ? 0 : APART, lift: shown.current ? 0 : 1, stretch: 0, flood: shown.current ? 1 : 0 }
    const [left, right, cap] = ["left", "right", "cap"].map((k) => el.querySelector<HTMLElement>(`[data-${k}]`)!)
    const floods = el.querySelectorAll<HTMLElement>("[data-flood]")
    const draw = () => {
      const half = (APART - s.apart) / 2
      left.style.transform = `translateX(${half}px) rotate(${-2.5 * s.lift}deg) scaleX(${1 + s.stretch})`
      right.style.transform = `translateX(${-half}px) rotate(${5 * s.lift}deg) rotateY(${-34 * s.lift}deg) scaleX(${1 + s.stretch * 1.4})`
      // The colour spreads out from under the stud.
      for (const f of floods) f.style.clipPath = `circle(${(s.flood * 125).toFixed(1)}% at ${f.dataset.flood})`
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
      go: (next) =>
        run((tl) => {
          if (next) {
            tl.to(s, { apart: APART + 12, lift: 1.35, duration: 0.16, ease: "power2.out" }, 0)
              .to(s, { apart: 0, duration: 0.2, ease: "power3.in" }, 0.16)
              .to(s, { lift: 0, stretch: 0, duration: 0.24, ease: "power4.in" }, 0.16)
              // Click.
              .fromTo(cap, { scale: 1.25 }, { scale: 0.8, duration: 0.06, ease: "power2.out" }, 0.38)
              .to(cap, { scale: 1, duration: 0.7, ease: "elastic.out(1.2, 0.35)" }, 0.44)
              .to(el, { y: 4, scaleY: 0.93, scaleX: 1.03, duration: 0.07, ease: "power2.out" }, 0.38)
              .to(el, { y: 0, scaleY: 1, scaleX: 1, duration: 0.8, ease: "elastic.out(1.1, 0.35)" }, 0.45)
              .to(s, { flood: 1, duration: 0.6, ease: "power2.out" }, 0.4)
              .fromTo("[data-ring]", { scale: 0.5, opacity: 0.9 }, { scale: 3.1, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.09 }, 0.4)
          } else {
            // It holds on for as long as it can, then lets go all at once.
            tl.to(s, { stretch: 0.085, apart: Math.max(s.apart, 9), duration: 0.17, ease: "power2.in" }, 0)
              .to(cap, { scale: 0.9, duration: 0.17 }, 0)
              .to(s, { stretch: 0, duration: 0.7, ease: "elastic.out(1.2, 0.28)" }, 0.17)
              .to(s, { apart: APART + 16, lift: 2.1, duration: 0.14, ease: "power4.out" }, 0.17)
              .to(s, { apart: APART, duration: 0.9, ease: "elastic.out(1, 0.42)" }, 0.31)
              .to(s, { lift: 1, duration: 1.1, ease: "elastic.out(1, 0.34)" }, 0.31)
              .to(s, { flood: 0, duration: 0.36, ease: "power2.in" }, 0.05)
              .fromTo(cap, { scale: 1.35 }, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.35)" }, 0.17)
          }
        }),
      pull: (by) => {
        story?.kill()
        gsap.set(el, { y: 0, scale: 1 })
        if (shown.current) {
          // Cloth gives a little, and less the harder you pull.
          const k = 1 - Math.exp(-Math.max(0, by) / 60)
          Object.assign(s, { apart: k * 11, stretch: k * 0.12, lift: k * 0.25 })
        } else {
          const near = gsap.utils.clamp(0, 1, -by / APART)
          Object.assign(s, { apart: APART * (1 - near) + Math.max(0, by) * 0.2, lift: 1 - near * 0.5, stretch: 0 })
        }
        draw()
      },
      settle: () => run((tl) => tl.to(s, { apart: shown.current ? 0 : APART, lift: shown.current ? 0 : 1, stretch: 0, duration: 0.8, ease: "elastic.out(1, 0.35)" }, 0)),
    }
    draw()
    return () => {
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (shown.current === on) return
    shown.current = on
    act.current.go(on)
  }, [on])

  const strap = "absolute inset-y-0 overflow-hidden bg-[#343231] text-[#f6f1ea] [backface-visibility:hidden] dark:bg-[#4b4846]"
  const flood = "absolute inset-0 bg-[#2a49c6] text-white"
  const words = "absolute inset-y-0 left-0 right-12 grid place-items-center [text-shadow:0_-1px_1px_rgb(0_0_0/0.35)]"
  return (
    <button
      ref={root}
      type="button"
      data-slot="stud-button"
      aria-pressed={on}
      aria-label={on ? onLabel : offLabel}
      onPointerDown={(e) => {
        if (e.button) return
        hand.current = { x: e.clientX, moved: false, gave: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h || h.gave) return
        // Pull either strap: away from the stud is always "apart".
        const box = e.currentTarget.getBoundingClientRect()
        const side = h.x < box.left + box.width * 0.55 ? -1 : 1
        const by = (e.clientX - h.x) * side
        if (!h.moved && Math.abs(by) < 6) return
        h.moved = true
        if (on ? by > GIVES : by < -APART * 0.6) {
          h.gave = true
          onChange(!on)
        } else act.current.pull(by)
      }}
      onPointerUp={() => hand.current?.moved && !hand.current.gave && act.current.settle()}
      onPointerCancel={() => {
        if (hand.current?.moved && !hand.current.gave) act.current.settle()
        hand.current = null
      }}
      onClick={() => {
        // The end of a pull is a click too.
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) onChange(!on)
      }}
      className={cn("relative isolate inline-block h-16 w-[290px] touch-pan-y select-none rounded-full text-[17px] font-medium outline-none [perspective:700px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <span data-left="" className={cn(strap, "left-0 w-[11rem] origin-left rounded-l-[2rem] rounded-r-[1.4rem] shadow-[0_2px_3px_rgb(0_0_0/0.25),0_14px_22px_-10px_rgb(0_0_0/0.45)]")}>
        <Hide wide={176} left={27} right={17} />
        <span className={words}>{offLabel}</span>
        <Socket />
        <span data-flood="calc(100% - 23px) 50%" className={flood}>
          <Hide wide={176} left={27} right={17} />
          <span className={words}>{onLabel}</span>
        </span>
      </span>
      <span data-right="" className={cn(strap, "right-0 w-[6.5rem] origin-right rounded-l-[1.4rem] rounded-r-[2rem] shadow-[-7px_2px_12px_-3px_rgb(0_0_0/0.5),0_14px_22px_-10px_rgb(0_0_0/0.45)]")}>
        <Hide wide={104} left={17} right={27} />
        <span className="absolute inset-y-0 left-12 right-3 grid place-items-center [&_svg]:size-5">{icon}</span>
        <span data-flood="23px 50%" className={flood}>
          <Hide wide={104} left={17} right={27} />
          <span className="absolute inset-y-0 left-12 right-3 grid place-items-center [&_svg]:size-5">{icon}</span>
        </span>
        <span data-cap="" className="absolute left-[9px] top-1/2 -mt-3.5 size-7 rounded-full bg-[radial-gradient(circle_at_36%_26%,#ffffff,#e4e3e0_26%,#a9a8a5_62%,#6d6c6a_96%)] shadow-[0_1px_1px_rgb(0_0_0/0.5),0_5px_7px_rgb(0_0_0/0.45),0_0_0_2.5px_rgb(0_0_0/0.14),inset_0_-1px_1px_rgb(255_255_255/0.4)]">
          <span className="absolute inset-[6px] rounded-full bg-[radial-gradient(circle_at_60%_78%,#fbfbfa,#c9c8c5_45%,#9b9a97)] shadow-[inset_0_1.5px_2px_rgb(0_0_0/0.35),0_1px_0.5px_rgb(255_255_255/0.75)]" />
        </span>
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute right-[109px] top-1/2 size-0">
        {[0, 1].map((i) => <span key={i} data-ring="" className="absolute -left-4 -top-4 size-8 rounded-full border-2 border-[#2a49c6] opacity-0 blur-[1px]" />)}
      </span>
    </button>
  )
}

/** One strap: soft, filled leather with a real seam round it. Its corners have the radii given here. */
function Hide({ wide, left, right }: { wide: number; left: number; right: number }) {
  const [x, y, r, b] = [6, 6, wide - 6, 58]
  const seam = `M${x + left} ${y}H${r - right}A${right} ${right} 0 0 1 ${r} ${y + right}V${b - right}A${right} ${right} 0 0 1 ${r - right} ${b}H${x + left}A${left} ${left} 0 0 1 ${x} ${b - left}V${y + left}A${left} ${left} 0 0 1 ${x + left} ${y}Z`
  return (
    <>
      <span style={{ backgroundImage: GRAIN }} className="absolute inset-0 opacity-45 mix-blend-soft-light" />
      <span className="absolute inset-0 rounded-[inherit] bg-[radial-gradient(90%_70%_at_50%_18%,rgb(255_255_255/0.2),transparent)] shadow-[inset_0_1.5px_2px_rgb(255_255_255/0.3),inset_0_-9px_14px_-2px_rgb(0_0_0/0.42),inset_0_0_9px_rgb(0_0_0/0.25)]" />
      <svg width={wide} height="64" className="absolute inset-0" fill="none" strokeLinecap="round">
        {/* The thread pulls the leather down, so it lies in a groove. */}
        <path d={seam} stroke="#000" strokeWidth="4.5" opacity="0.16" />
        <path d={seam} stroke="#000" strokeWidth="2.2" strokeDasharray="5 4.4" opacity="0.5" transform="translate(0 1)" />
        <path d={seam} stroke="#e9dfd0" strokeWidth="1.7" strokeDasharray="5 4.4" opacity="0.9" />
        <path d={seam} stroke="#fff" strokeWidth="0.6" strokeDasharray="3.4 6" opacity="0.8" transform="translate(0 -0.4)" />
      </svg>
    </>
  )
}

function Socket() {
  return (
    <span className="absolute right-[10px] top-1/2 -mt-[13px] size-[26px] rounded-full bg-[radial-gradient(circle_at_38%_28%,#f7f7f5,#bdbcb9_45%,#7b7a77)] shadow-[0_1px_2px_rgb(0_0_0/0.5),0_0_0_2px_rgb(0_0_0/0.14)]">
      <span className="absolute inset-[6px] rounded-full bg-[radial-gradient(circle_at_50%_85%,#5c5b58,#1d1c1b_70%)] shadow-[inset_0_2px_3px_rgb(0_0_0/0.85),0_1px_0.5px_rgb(255_255_255/0.65)]" />
    </span>
  )
}
