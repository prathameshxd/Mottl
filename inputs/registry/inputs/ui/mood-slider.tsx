"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { slideKey, useSlide } from "@/registry/inputs/hooks/use-slide"
import { useSpring } from "@/registry/inputs/hooks/use-spring"

export interface MoodSliderProps {
  label: string
  /** From 0 to 100. */
  value: number
  onValueChange: (value: number) => void
  /** From worst to best. */
  words?: string[]
  className?: string
}

// Red, amber, yellow, lime, green: lightness, strength and hue.
const MOODS = [[0.68, 0.19, 28], [0.75, 0.17, 52], [0.85, 0.17, 90], [0.86, 0.19, 122], [0.82, 0.19, 150]]
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function tint(at: number, darker = 0) {
  const x = Math.max(0, Math.min(3.999, (at / 100) * 4))
  const [a, b] = [MOODS[Math.floor(x)], MOODS[Math.floor(x) + 1]]
  return `oklch(${mix(a[0], b[0], x % 1) - darker} ${mix(a[1], b[1], x % 1)} ${mix(a[2], b[2], x % 1)})`
}

/** One face, from awful to brilliant. It is on a spring, so a quick flick makes it look surprised before it settles. */
export function MoodSlider({ label, value, onValueChange, words = ["Awful", "Not great", "Fine", "Good", "Brilliant"], className }: MoodSliderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const head = React.useRef<SVGGElement>(null)
  const skin = React.useRef<SVGCircleElement>(null)
  const mouth = React.useRef<SVGPathElement>(null)
  const eyes = React.useRef<SVGGElement>(null)
  const brows = React.useRef<SVGGElement>(null)
  const [held, setHeld] = React.useState(false)
  const word = words[Math.min(words.length - 1, Math.floor((value / 100) * words.length))]

  const face = useSpring((at, speed) => {
    if (!mouth.current || !head.current) return
    const t = at / 100
    const wow = Math.min(1, Math.abs(speed) / 520)
    const bend = mix(-26, 34, t)
    // The lips part when it's happy, and when it's surprised.
    const gap = Math.max(0, (t - 0.55) * 46) + wow * 30
    const wide = 36 - wow * 14
    const y = 130 - bend * 0.35
    mouth.current.setAttribute("d", `M${100 - wide} ${y}Q100 ${y + bend - gap * 0.35} ${100 + wide} ${y}Q100 ${y + bend + gap} ${100 - wide} ${y}Z`)
    const lid = 1 - Math.max(0, 0.32 - t) * 1.3 + wow * 0.35
    eyes.current!.style.transform = `scaleY(${lid})`
    brows.current!.style.transform = `translateY(${-wow * 12 - Math.max(0, t - 0.6) * 14}px)`
    brows.current!.style.setProperty("--tilt", `${mix(22, 5, Math.min(1, t * 1.8))}deg`)
    head.current.style.transform = `translateX(${(t - 0.5) * 18}px) rotate(${mix(-9, 9, t) + speed / 60}deg)`
    skin.current!.style.fill = tint(at)
    root.current!.style.setProperty("--mood", tint(at))
  }, { start: value, stiffness: 190, damping: 13 })
  React.useLayoutEffect(() => face.to(value), [value, face])

  const slide = useSlide(({ x }) => {
    setHeld(true)
    onValueChange(Math.round(x * 100))
  }, () => setHeld(false))
  return (
    <div ref={root} data-slot="mood-slider" className={cn("flex w-full flex-col items-center", className)}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="w-3/5 max-w-60 overflow-visible">
        <g ref={head} className="origin-[100px_170px]">
          <circle ref={skin} cx="100" cy="100" r="88" />
          <g fill="#1d1a12">
            <g ref={eyes} className="origin-[100px_84px]"><ellipse cx="70" cy="84" rx="9" ry="13" /><ellipse cx="130" cy="84" rx="9" ry="13" /></g>
            <g ref={brows} fill="none" stroke="#1d1a12" strokeWidth="6" strokeLinecap="round">
              <path d="M56 61q12-6 24 0" className="origin-[68px_58px] [rotate:calc(var(--tilt)*-1)]" /><path d="M120 61q12-6 24 0" className="origin-[132px_58px] [rotate:var(--tilt)]" />
            </g>
            <path ref={mouth} stroke="#1d1a12" strokeWidth="6" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
      <p aria-hidden="true" key={word} className="mt-4 text-3xl font-semibold tracking-[-0.04em] ui-rise">{word}</p>
      <div
        {...slide}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={word}
        onKeyDown={(e) => {
          const next = slideKey(e, value, { min: 0, max: 100, step: 5, big: 20 })
          if (next !== null) onValueChange(next)
        }}
        className="group relative mt-4 h-14 w-full max-w-sm cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing"
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-current/15" />
        <span aria-hidden="true" style={{ left: "calc(1.5rem + (100% - 3rem) / 100 * var(--n))", "--n": value } as React.CSSProperties} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200 ease-agent motion-reduce:transition-none">
          <span className={cn("block size-12 rounded-full border-[5px] border-white bg-(--mood) shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_8px_16px_-6px_rgb(0_0_0/0.5)] transition-[scale] duration-500 ease-bounce group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 motion-reduce:transition-none", held && "scale-120 group-hover:scale-120")} />
        </span>
      </div>
    </div>
  )
}
