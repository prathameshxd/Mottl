"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface DaylightProps {
  label: string
  /** Minutes since midnight, from 0 to 1439. */
  value: number
  onValueChange: (minutes: number) => void
  /** Minutes since midnight. */
  sunrise?: number
  sunset?: number
  /** Shown under the time. */
  children?: React.ReactNode
  /** For writing the time, such as "en-IN". */
  locale?: string
  className?: string
}

type Colour = [number, number, number]
const hex = (all: string) => all.split(" ").map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Colour)

/** Sky from top to bottom, then hills from far to near, then the grass. */
const LOOKS = {
  night: hex("070b1f 0f1a3a 1d2b52 16213f 101a32 0b1326"),
  dawn: hex("3d4a86 c97a8c ffc08a 7a6a93 4d4a72 33375a"),
  morning: hex("2f74c4 7db4e6 dbeefa 8fb0c4 5c8f7e 3f7a55"),
  noon: hex("1f69c9 4f9be4 b9defa 86b0c9 4f9371 3a8a4c"),
  gold: hex("3f6fae e0a873 ffd68c b08d8a 7d7a4f 6b7a35"),
  dusk: hex("34265f b04a6b ff8a4f 6b4570 40315c 281f45"),
}
const mix = (a: Colour, b: Colour, t: number) => `rgb(${a.map((n, i) => Math.round(n + (b[i] - n) * t)).join(" ")})`
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const DAY = 1440
const wrap = (n: number) => ((n % DAY) + DAY) % DAY
const HOUSE = 262

/** A whole day in one card. Drag the sun across and the sky, the hills and the shadows follow. */
export function Daylight({ label, value, onValueChange, sunrise = 372, sunset = 1106, children, locale, className }: DaylightProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const sun = React.useRef<HTMLDivElement>(null)
  const moon = React.useRef<HTMLDivElement>(null)
  const shadow = React.useRef<SVGPathElement>(null)
  const clock = React.useRef<HTMLParagraphElement>(null)
  const from = React.useRef(0)
  const holding = React.useRef(false)
  const say = React.useMemo(() => {
    const write = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
    return (minutes: number) => write.format(new Date(Math.round(wrap(minutes)) * 60_000))
  }, [locale])

  const spring = useSpring(
    (raw) => {
      const el = root.current
      if (!el) return
      const now = wrap(raw)
      const noon = (sunrise + sunset) / 2
      const steps: [number, Colour[]][] = [
        [0, LOOKS.night], [sunrise - 75, LOOKS.night], [sunrise + 5, LOOKS.dawn], [sunrise + 110, LOOKS.morning], [noon, LOOKS.noon],
        [sunset - 130, LOOKS.morning], [sunset - 45, LOOKS.gold], [sunset + 15, LOOKS.dusk], [sunset + 85, LOOKS.night], [DAY, LOOKS.night],
      ]
      const i = Math.max(1, steps.findIndex(([at]) => at >= now))
      const [a, b] = [steps[i - 1], steps[i]]
      const t = clamp((now - a[0]) / Math.max(1, b[0] - a[0]))
      a[1].forEach((c, k) => el.style.setProperty(`--c${k}`, mix(c, b[1][k], t)))

      const day = (now - sunrise) / (sunset - sunrise)
      const night = wrap(now - sunset) / (DAY - sunset + sunrise)
      const arc = (p: number) => ({ x: 9 + p * 82, y: 63 - Math.sin(p * Math.PI) * 27 })
      const high = Math.sin(day * Math.PI)
      const s = arc(day)
      const m = arc(night)
      if (sun.current) {
        sun.current.style.left = `${s.x}%`
        sun.current.style.top = `${s.y}%`
        sun.current.style.setProperty("--warm", String(clamp(1 - high * 1.7)))
        sun.current.style.visibility = day > -0.12 && day < 1.12 ? "visible" : "hidden"
      }
      if (moon.current) {
        moon.current.style.left = `${m.x}%`
        moon.current.style.top = `${m.y}%`
        moon.current.style.opacity = String(clamp(Math.sin(clamp(night) * Math.PI) * 4) * (day > 0 && day < 1 ? 0 : 1))
      }
      const dark = clamp(-high * 5 + 0.25) * (day < 0 || day > 1 ? 1 : clamp(0.25 - high) * 2)
      el.style.setProperty("--dark", String(dark))
      // The shadow falls away from the sun, and grows as the sun gets low.
      const lit = day > 0 && day < 1 ? clamp(high * 5) : 0
      const lean = (HOUSE - s.x * 4) * (0.32 + 0.9 / (high * 6 + 0.35))
      const long = 16 + 24 / (high * 2 + 0.5)
      shadow.current?.setAttribute("d", `M${HOUSE - 26} 424L${HOUSE + 26} 424L${HOUSE + 26 + lean * 0.8} ${424 + long * 0.7}L${HOUSE + lean} ${424 + long}L${HOUSE - 26 + lean * 0.8} ${424 + long * 0.7}Z`)
      shadow.current?.setAttribute("opacity", String(lit * 0.3))
      if (clock.current) clock.current.textContent = say(now)
    },
    { start: value, stiffness: 60, damping: 15 },
  )

  React.useEffect(() => {
    if (holding.current) return
    // The short way round midnight.
    const by = wrap(value - spring.value + DAY / 2) - DAY / 2
    if (Math.abs(by) > 0.5) spring.to(spring.value + by)
  }, [value, spring])

  const tell = (minutes: number) => onValueChange(Math.round(wrap(minutes) / 5) * 5 % DAY)
  useDrag(root, {
    axis: "x",
    claim: () => {
      holding.current = true
      from.current = spring.value
    },
    move: (d) => {
      const el = root.current!
      spring.set(from.current + (d.dx / (el.clientWidth * 0.82)) * (sunset - sunrise))
      tell(spring.value)
    },
    end: () => void (holding.current = false),
  })

  return (
    <div
      ref={root}
      data-slot="daylight"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={DAY - 1}
      aria-valuenow={value}
      aria-valuetext={say(value)}
      onKeyDown={(e) => {
        const by = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30, PageUp: 180, PageDown: -180 }[e.key]
        if (!by) return
        e.preventDefault()
        tell(value + by)
      }}
      className={cn(
        "relative isolate aspect-[4/5] w-full cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[1.75rem] text-white outline-none shadow-[0_30px_50px_-28px_rgb(0_0_0/0.55)] [container-type:inline-size]",
        "bg-[linear-gradient(var(--c0),var(--c1)_42%,var(--c2)_66%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 400 500" className="absolute inset-0 size-full" style={{ opacity: "var(--dark)" }}>
        {Array.from({ length: 64 }, (_, i) => <circle key={i} cx={(i * 137.5) % 400} cy={(i * i * 7.3 + i * 31) % 300} r={0.6 + ((i * 7) % 5) * 0.24} fill="#fff" opacity={0.4 + ((i * 3) % 6) / 10} />)}
      </svg>
      <div ref={moon} aria-hidden="true" className="absolute -ml-[6cqw] -mt-[6cqw] size-[12cqw] rounded-full bg-[radial-gradient(circle_at_34%_36%,#d8dbe2_0_9%,transparent_10%),radial-gradient(circle_at_62%_58%,#d3d6de_0_13%,transparent_14%),radial-gradient(circle_at_64%_26%,#dcdfe6_0_6%,transparent_7%)] bg-[#f1f1ee] shadow-[0_0_9cqw_1cqw_rgb(214_226_255/0.35)]" />
      <div ref={sun} aria-hidden="true" className="absolute">
        <span className="absolute -left-[46cqw] -top-[46cqw] size-[92cqw] rounded-full bg-[radial-gradient(closest-side,rgb(255_233_180/0.75),rgb(255_205_130/0.22)_38%,transparent)]" />
        <span className="absolute -left-[8.5cqw] -top-[8.5cqw] size-[17cqw] rounded-full bg-[#fff6d8] shadow-[0_0_6cqw_1.5cqw_rgb(255_240_190/0.8)]" />
        <span className="absolute -left-[8.5cqw] -top-[8.5cqw] size-[17cqw] rounded-full bg-[#ff7a3c]" style={{ opacity: "var(--warm)" }} />
      </div>
      <svg aria-hidden="true" viewBox="0 0 400 500" className="absolute inset-0 size-full">
        <path fill="var(--c3)" d="M0 338C40 318 66 298 104 304C140 310 158 332 196 322C236 310 262 276 306 284C346 291 370 312 400 306V500H0Z" />
        <path fill="var(--c4)" d="M0 372C48 346 96 350 146 366C200 384 236 358 288 350C334 343 372 352 400 364V500H0Z" />
        <path fill="var(--c5)" d="M0 432C64 404 150 402 214 412C284 422 344 418 400 400V500H0Z" />
        <path ref={shadow} fill="#06101c" />
        {/* A small house, lit from inside when it gets dark. */}
        <g>
          <path fill="#f3ece0" d="M236 388H288V425H236Z" />
          <path fill="#c8452c" d="M229 390L262 364L295 390Z" />
          <path fill="#c8452c" d="M277 366H285V384L277 378Z" />
          <path fill="#3b4a5c" d="M243 397H255V409H243ZM269 397H281V409H269ZM257 405H267V425H257Z" />
          <path fill="#081024" d="M229 390L262 364L277 376V366H285V382L295 390H288V425H236V390Z" style={{ opacity: "calc(var(--dark) * 0.72)" }} />
          <g style={{ opacity: "var(--dark)" }}>
            <ellipse cx="262" cy="428" rx="58" ry="10" fill="#ffc766" opacity="0.2" />
            <path fill="#ffd27a" d="M243 397H255V409H243ZM269 397H281V409H269Z" />
          </g>
        </g>
        {[[318, 418, 1], [340, 414, 1.35], [92, 414, 1.5], [66, 420, 1.05]].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path fill="var(--c4)" d="M0 -44C9 -30 12 -18 11 -8C10 -1 5 1 0 1C-5 1 -10 -1 -11 -8C-12 -18 -9 -30 0 -44Z" />
            <path fill="#04101a" opacity="0.28" d="M0 -44C9 -30 12 -18 11 -8C10 -1 5 1 0 1C-5 1 -10 -1 -11 -8C-12 -18 -9 -30 0 -44Z" />
            <path stroke="#1d1712" strokeWidth="2" d="M0 -14V6" />
          </g>
        ))}
      </svg>
      <div className="pointer-events-none absolute left-6 top-6 [text-shadow:0_1px_12px_rgb(0_10_40/0.35)]">
        <p ref={clock} className="text-[13cqw] font-semibold leading-none tracking-[-0.045em] tabular-nums" />
        <div className="mt-2 text-lg font-medium">{children}</div>
      </div>
    </div>
  )
}
