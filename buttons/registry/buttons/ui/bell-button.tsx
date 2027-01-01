"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface BellButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  /** They want to hear about it. */
  on: boolean
  onChange: (on: boolean) => void
  offLabel: string
  onLabel: string
}

const W = 280
const H = 72
const R = H / 2
/** Where the bell stands. */
const BELL = 60
const FLOOR = 57
/** Long after a ring, when nothing moves any more. */
const QUIET = 9
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** A brass desk bell. Press it and the sound runs through the button. Press again and a hand mutes it. */
export function BellButton({ on, onChange, offLabel, onLabel, className, ...props }: BellButtonProps) {
  const id = React.useId()
  const root = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(on)
  const act = React.useRef({ go: (_: boolean) => {}, hold: (_: boolean) => {} })

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const one = <T extends Element>(name: string) => el.querySelector<T>(`[data-${name}]`)!
    const all = <T extends Element>(name: string) => [...el.querySelectorAll<T>(`[data-${name}]`)]
    const skins = all<SVGPathElement>("skin")
    const [bell, dome, knob, glint] = [one<SVGGElement>("bell"), one<SVGGElement>("dome"), one<SVGGElement>("knob"), one<SVGGElement>("glint")]
    const words = all<HTMLElement>("word").map((word) => [...word.querySelectorAll<HTMLElement>("[data-letter]")].map((letter) => ({ letter, x: 0 })))
    // since: seconds after the last ring. swap: how far the new words have come. mute: a hand on the dome.
    const s = { since: QUIET, push: 0, swap: shown.current ? 1 : 0, mute: 0 }

    /** How far the sound lifts the button here. It starts at the bell and dies away. */
    const wave = (x: number) => {
      const far = Math.abs(x - BELL)
      const here = gsap.utils.clamp(0, 1, (s.since * 560 - far) / 46)
      return here * 4.6 * Math.exp(-s.since * 2.7) * Math.sin(far * 0.1 - s.since * 52)
    }
    const measure = () => words.forEach((word) => word.forEach((l) => (l.x = l.letter.offsetLeft + (l.letter.offsetParent as HTMLElement).offsetLeft + l.letter.offsetWidth / 2)))

    const draw = () => {
      const edge = (from: number, to: number, y: number) => {
        let d = ""
        for (let i = 0; i <= 26; i++) {
          const x = from + ((to - from) * i) / 26
          d += `L${x.toFixed(1)} ${(y + wave(x)).toFixed(2)}`
        }
        return d
      }
      const [a, b] = [wave(R), wave(W - R)]
      const d = `M${R} ${a.toFixed(2)}${edge(R, W - R, 0)}A${R} ${R} 0 0 1 ${W - R} ${(H + b).toFixed(2)}${edge(W - R, R, H)}A${R} ${R} 0 0 1 ${R} ${a.toFixed(2)}Z`
      for (const skin of skins) skin.setAttribute("d", d)

      const ring = Math.exp(-s.since * 2.3)
      const swing = 6.5 * ring * Math.sin(s.since * 41)
      bell.setAttribute("transform", `translate(${BELL} ${(FLOOR + wave(BELL) * 0.5 - Math.abs(Math.sin(s.since * 20)) * 5 * ring * ring).toFixed(2)}) rotate(${(swing * 0.5).toFixed(2)})`)
      // The dome rings wider and narrower, faster than the eye can follow.
      const flex = 0.035 * ring * Math.sin(s.since * 96)
      dome.setAttribute("transform", `rotate(${(swing * 0.6).toFixed(2)}) scale(${(1 + flex + s.mute * 0.05).toFixed(4)} ${(1 - flex - s.mute * 0.1).toFixed(4)})`)
      knob.setAttribute("transform", `translate(0 ${(s.push * 5.5).toFixed(2)})`)
      glint.setAttribute("transform", `translate(${(-swing * 0.7).toFixed(2)} 0)`)

      const front = 84 + s.swap * (W - 60)
      words.forEach((word, i) =>
        word.forEach(({ letter, x }) => {
          const k = gsap.utils.clamp(0, 1, i ? (front - x - 8) / 26 : (x - front + 8) / 20)
          letter.style.opacity = k.toFixed(3)
          letter.style.transform = `translateY(${(wave(x) * 1.25 + (1 - k) * (i ? 9 : -9)).toFixed(2)}px) rotate(${((wave(x + 3) - wave(x - 3)) * 3.5).toFixed(2)}deg)`
          letter.style.filter = k > 0.98 || k < 0.02 ? "" : `blur(${((1 - k) * 3).toFixed(1)}px)`
        }),
      )
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    act.current = {
      hold: (down) => {
        if (calm()) return
        gsap.to(s, { push: down ? 0.55 : 0, duration: down ? 0.12 : 0.4, ease: down ? "power2.out" : "elastic.out(1, 0.4)", onUpdate: draw, overwrite: "auto" })
      },
      go: (next) => {
        story?.kill()
        gsap.killTweensOf(s)
        scope.add(() => {
          const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
          tl.to(s, { push: 1, duration: 0.07, ease: "power3.in" }, 0).to(s, { push: 0, duration: 0.6, ease: "elastic.out(1.1, 0.35)" }, 0.1)
          if (next) {
            tl.fromTo(s, { since: 0 }, { since: 2.6, duration: 2.6, ease: "none" }, 0.07)
              .to(s, { mute: 0, duration: 0.05 }, 0)
              .to(s, { swap: 1, duration: 0.5, ease: "power1.inOut" }, 0.12)
              .fromTo("[data-air]", { attr: { r: 30 }, opacity: 0.55 }, { attr: { r: 104 }, opacity: 0, duration: 1.15, ease: "power2.out", stagger: 0.13 }, 0.07)
          } else {
            // A palm on the brass: one dull knock, and no sound goes out.
            tl.set(s, { since: QUIET }, 0.02)
              .to(s, { mute: 1, duration: 0.09, ease: "power3.out" }, 0.05)
              .to(s, { mute: 0, duration: 0.7, ease: "elastic.out(1, 0.45)" }, 0.2)
              .to(s, { swap: 0, duration: 0.42, ease: "power2.inOut" }, 0.06)
          }
          if (calm()) {
            tl.progress(1)
            s.since = QUIET
            draw()
          }
        })
      },
    }
    measure()
    draw()
    // Fonts can arrive late, and then every letter stands somewhere else.
    void document.fonts?.ready.then(() => {
      measure()
      draw()
    })
    return () => {
      gsap.killTweensOf(s)
      story?.kill()
      scope.revert()
    }
  }, [offLabel, onLabel])

  React.useEffect(() => {
    if (shown.current === on) return
    shown.current = on
    act.current.go(on)
  }, [on])

  return (
    <button
      ref={root}
      type="button"
      data-slot="bell-button"
      aria-pressed={on}
      aria-label={on ? onLabel : offLabel}
      onPointerDown={(e) => e.button === 0 && act.current.hold(true)}
      onPointerLeave={() => act.current.hold(false)}
      onPointerCancel={() => act.current.hold(false)}
      onClick={() => onChange(!on)}
      style={{ width: W, height: H }}
      className={cn("relative isolate inline-block touch-manipulation select-none rounded-full text-[17px] font-medium text-[#f4efe2] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <span className="absolute inset-x-4 -bottom-3 top-6 rounded-full bg-[rgb(10_30_24/0.42)] blur-[11px]" />
      <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#3f6b5d" /><stop offset="0.4" stopColor="#2c5145" /><stop offset="1" stopColor="#1b382f" /></linearGradient>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0.42" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.05" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          {/* Polished brass shows the room: a bright window on the left, a dark wall on the right. */}
          <linearGradient id={`${id}-brass`}><stop stopColor="#6d4610" /><stop offset="0.1" stopColor="#b9822a" /><stop offset="0.27" stopColor="#ffedb4" /><stop offset="0.42" stopColor="#e5b650" /><stop offset="0.66" stopColor="#a8701f" /><stop offset="0.84" stopColor="#6a420f" /><stop offset="0.95" stopColor="#c48f38" /><stop offset="1" stopColor="#7d5315" /></linearGradient>
          <linearGradient id={`${id}-round`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff6d6" stopOpacity="0.55" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" /><stop offset="0.7" stopColor="#3b2205" stopOpacity="0.08" /><stop offset="1" stopColor="#3b2205" stopOpacity="0.5" /></linearGradient>
          <linearGradient id={`${id}-foot`}><stop stopColor="#0d0d0d" /><stop offset="0.3" stopColor="#55534f" /><stop offset="0.6" stopColor="#1c1b1a" /><stop offset="1" stopColor="#090909" /></linearGradient>
          <radialGradient id={`${id}-knob`} cx="0.36" cy="0.28" r="0.85"><stop stopColor="#fff4cd" /><stop offset="0.4" stopColor="#dcaa45" /><stop offset="1" stopColor="#6d4610" /></radialGradient>
          <filter id={`${id}-soft`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2" /></filter>
        </defs>
        <path data-skin="" d="M0 0" fill={`url(#${id}-skin)`} />
        <path data-skin="" d="M0 0" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.4" />
        {[0, 1, 2].map((i) => <circle key={i} data-air="" cx={BELL} cy={FLOOR - 20} r="30" fill="none" stroke="#f0cf85" strokeWidth="2.5" opacity="0" filter={`url(#${id}-soft)`} />)}
        <ellipse cx={BELL} cy={FLOOR + 6} rx="42" ry="6" fill="#06140f" opacity="0.55" filter={`url(#${id}-soft)`} />
        <g data-bell="" transform={`translate(${BELL} ${FLOOR})`}>
          <path d="M-37 1C-37 7 -20 10 0 10S37 7 37 1V-2H-37Z" fill={`url(#${id}-foot)`} />
          <ellipse cy="-2" rx="37" ry="7" fill="#2a2927" />
          <ellipse cy="-2" rx="37" ry="7" fill="none" stroke="#8d8a84" strokeWidth="0.6" opacity="0.6" />
          <g data-knob="">
            <rect x="-2.4" y="-51" width="4.8" height="15" rx="1.5" fill="#b98a35" />
            <rect x="-1.3" y="-51" width="1.3" height="15" fill="#fff1c0" opacity="0.7" />
            <path d="M-7.5 -50C-7.5 -56.5 -4 -58 0 -58S7.5 -56.5 7.5 -50C7.5 -48.6 -7.5 -48.6 -7.5 -50Z" fill={`url(#${id}-knob)`} />
          </g>
          <g data-dome="">
            {[`url(#${id}-brass)`, `url(#${id}-round)`].map((fill) => <path key={fill} d="M-33 -5C-33 -27 -19 -40 -5 -41.5H5C19 -40 33 -27 33 -5C33 1 -33 1 -33 -5Z" fill={fill} />)}
            <path d="M-33 -5C-33 1 33 1 33 -5" fill="none" stroke="#fff0bd" strokeWidth="1.1" opacity="0.75" />
            <path d="M-32.6 -8.6C-30 -3.4 30 -3.4 32.6 -8.6" fill="none" stroke="#4a2c07" strokeWidth="0.9" opacity="0.45" />
            <g data-glint="">
              <path d="M-23 -14C-22 -26 -14 -34 -7 -36.5C-12 -30 -16 -22 -16.5 -13.5Z" fill="#fffdf2" opacity="0.85" filter={`url(#${id}-soft)`} />
              <path d="M19 -11C19 -20 16 -27 12 -31" fill="none" stroke="#ffe7a6" strokeWidth="2.6" strokeLinecap="round" opacity="0.5" filter={`url(#${id}-soft)`} />
            </g>
            <ellipse cy="-41" rx="6.5" ry="2" fill="#7a5114" />
            <ellipse cy="-41.6" rx="5.6" ry="1.5" fill="#e0b04a" />
          </g>
        </g>
      </svg>
      {[offLabel, onLabel].map((text, i) => (
        <span key={i} data-word="" aria-hidden="true" className="absolute inset-y-0 left-[104px] right-5 flex items-center justify-center [text-shadow:0_1px_1px_rgb(8_28_21/0.55)]">
          {[...text].map((letter, k) => <span key={k} data-letter="" style={{ opacity: i ? 0 : 1 }} className="inline-block whitespace-pre">{letter}</span>)}
        </span>
      ))}
    </button>
  )
}
