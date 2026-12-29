"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface LetterProps {
  /** Who it is from. The button is called "Open the letter from Asha". */
  from: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** What the letter says. Size text in cqw, a hundredth of the envelope's width. */
  children: React.ReactNode
  /** The paper inside the envelope, such as an image. */
  lining?: React.ReactNode
  /** One or two letters pressed into the wax. */
  seal?: string
  /** Any CSS colour for the envelope. */
  paper?: string
  wax?: string
  className?: string
}

const WAX = "polygon(50% 1%,63% 4%,74% 3%,83% 13%,94% 21%,95% 34%,99% 47%,96% 60%,97% 73%,87% 82%,79% 93%,66% 94%,54% 99%,42% 96%,29% 97%,20% 87%,8% 79%,6% 66%,1% 53%,5% 40%,4% 27%,15% 18%,23% 7%,37% 6%)"

/** An envelope with a wax seal. Break it, the flap folds back, and the letter comes up to be read. */
export function Letter({ from, open, onOpenChange, children, lining, seal = "", paper = "#2743c9", wax = "#a3170f", className }: LetterProps) {
  // Opening runs in one order and closing in the other, so each part has two delays.
  const when = (opening: number, closing: number, rest?: React.CSSProperties): React.CSSProperties => ({ transitionDelay: `${open ? opening : closing}ms`, ...rest })
  const moves = "motion-reduce:transition-none motion-reduce:delay-0!"
  const side = { backgroundColor: paper }

  return (
    <div data-slot="letter" data-open={open || undefined} className={cn("group/letter w-full select-none [container-type:inline-size]", className)}>
      <div className="relative h-[120cqw]">
        <div className={cn("absolute inset-x-0 bottom-0 h-[64cqw] transition-[translate] duration-700 ease-spring [perspective:1200px]", moves, open ? "translate-y-0" : "-translate-y-[28cqw]")} style={when(260, 420)}>
          {/* The back, with the lining that shows once it is open. */}
          <div className="absolute inset-0 rounded-[1.6cqw] shadow-[0_6cqw_9cqw_-5cqw_rgb(0_0_0/0.55)]" style={side}><div className="absolute inset-0 rounded-[inherit] bg-black/35" /></div>

          <div
            aria-hidden={!open}
            className={cn("absolute inset-x-[5cqw] top-[3cqw] h-[88cqw] overflow-hidden rounded-[0.6cqw] bg-[#fdfbf5] text-[#1d1b18] shadow-[0_1cqw_4cqw_-1cqw_rgb(0_0_0/0.4)] transition-[translate,clip-path] duration-[950ms] ease-agent", moves, open ? "-translate-y-[56cqw] [clip-path:inset(-10%)]" : "translate-y-0 [clip-path:inset(0_0_30cqw_0)]")}
            style={when(620, 0, { zIndex: 20 })}
          >
            <div className="absolute inset-0 bg-[linear-gradient(transparent_32.8%,rgb(0_0_0/0.05)_33.2%,transparent_35%,transparent_65.8%,rgb(0_0_0/0.05)_66.2%,transparent_68%)]" />
            <div className="ui-grain absolute inset-0 opacity-[0.06]" />
            <div className="relative h-[66cqw] p-[7cqw]">{children}</div>
          </div>

          {/* The pocket: two sides and a bottom, folded in. */}
          <div aria-hidden="true" className="absolute inset-0 z-30 drop-shadow-[0_-0.4cqw_0.8cqw_rgb(0_0_0/0.2)]">
            <div className="absolute inset-0 overflow-hidden rounded-[1.6cqw]">
              <div className="absolute inset-0 [clip-path:polygon(0_0,52%_52%,0_100%)]" style={side}><div className="absolute inset-0 bg-black/[0.07]" /></div>
              <div className="absolute inset-0 [clip-path:polygon(100%_0,48%_52%,100%_100%)]" style={side}><div className="absolute inset-0 bg-black/[0.1]" /></div>
              <div className="absolute inset-0 [filter:drop-shadow(0_-0.3cqw_0.6cqw_rgb(0_0_0/0.28))]"><div className="absolute inset-0 [clip-path:polygon(0_100%,46%_49%,50%_47%,54%_49%,100%_100%)]" style={side}><div className="absolute inset-0 bg-linear-to-b from-white/10 to-transparent" /></div></div>
              <div className="ui-grain absolute inset-0 opacity-[0.12] mix-blend-multiply" />
            </div>
          </div>

          {/* The flap goes behind the letter once it has folded back. */}
          <div aria-hidden="true" className={cn("absolute inset-x-0 top-0 h-[39cqw] origin-top transition-[transform,z-index] duration-[620ms] ease-agent [transform-style:preserve-3d]", moves)} style={when(240, 560, { transform: open ? "rotateX(180deg)" : "rotateX(0deg)", zIndex: open ? 10 : 40, transitionTimingFunction: "var(--ease-agent), steps(2, jump-none)" })}>
            <div className="absolute inset-0 [backface-visibility:hidden] [filter:drop-shadow(0_0.7cqw_0.9cqw_rgb(0_0_0/0.32))]">
              <div className="absolute inset-0 [clip-path:polygon(0_0,100%_0,54%_95%,50%_98%,46%_95%)]" style={side}><div className="absolute inset-0 bg-linear-to-b from-white/20 to-transparent" /><div className="ui-grain absolute inset-0 opacity-[0.12] mix-blend-multiply" /></div>
            </div>
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)]">
              <div className="absolute inset-0 [clip-path:polygon(0_100%,100%_100%,54%_5%,50%_2%,46%_5%)]" style={side}>
                <div className="absolute inset-0 bg-neutral-800 [clip-path:polygon(4%_100%,96%_100%,53%_9%,50%_7%,47%_9%)] [&>img]:size-full [&>img]:object-cover">{lining}</div>
              </div>
            </div>
          </div>

          {/* The seal breaks in two, and each half falls its own way. */}
          {[0, 1].map((half) => (
            <span
              key={half}
              aria-hidden="true"
              className={cn("absolute left-[calc(50%-7.5cqw)] top-[29cqw] z-50 size-[15cqw] transition-[translate,rotate,opacity] duration-500", open ? "ease-in" : "ease-out", moves)}
              style={when(0, 980, {
                clipPath: half ? "polygon(56% -10%,46% 22%,57% 44%,47% 63%,54% 110%,120% 120%,120% -10%)" : "polygon(56% -10%,46% 22%,57% 44%,47% 63%,54% 110%,-20% 120%,-20% -10%)",
                translate: open ? `${half ? 9 : -9}cqw 22cqw` : "0 0",
                rotate: open ? `${half ? 70 : -58}deg` : "0deg",
                opacity: open ? 0 : 1,
              })}
            >
              <span className="absolute inset-0 [filter:drop-shadow(0_0.6cqw_0.7cqw_rgb(0_0_0/0.45))]">
                <span className="absolute inset-0" style={{ clipPath: WAX, backgroundColor: wax }}>
                  <span className="absolute inset-0 bg-[radial-gradient(circle_at_32%_24%,rgb(255_255_255/0.5),transparent_34%),radial-gradient(circle_at_70%_84%,rgb(0_0_0/0.4),transparent_52%)]" />
                  <span className="absolute inset-[17%] grid place-items-center rounded-full bg-black/10 text-[5.6cqw] font-semibold leading-none text-black/60 shadow-[inset_0_0.5cqw_0.8cqw_rgb(0_0_0/0.42),0_0.2cqw_0.3cqw_rgb(255_255_255/0.4)] [text-shadow:0_0.2cqw_0_rgb(255_255_255/0.32)]">{seal}</span>
                </span>
              </span>
            </span>
          ))}
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? "Close" : "Open"} the letter from ${from}`}
            onClick={() => onOpenChange(!open)}
            className="absolute inset-0 z-[60] rounded-[1.6cqw] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        </div>
      </div>
    </div>
  )
}
