"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface FlameButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  label: string
  /** What each side gets, once there are two flames. */
  mine: React.ReactNode
  theirs: React.ReactNode
  /** Joins up again after this many milliseconds. Leave out to stay as two. */
  resetAfter?: number
}

interface Match { x: number; y: number; turn: number; fire: number; lean: number; speed: number; was: number }

const H = 64
const STICK = 21
/** Space around the button for flames that stand taller than it does. */
const ROOM = 64
/** The flame from outside in. Each is see-through at the wick and at the tip, as fire is. */
const FIRE: [number, string, number][][] = [
  [[0, "#3f7bff", 0.5], [0.16, "#6a6cf0", 0.22], [0.34, "#ff8426", 0.8], [0.68, "#ff7416", 0.85], [1, "#ff4f08", 0.25]],
  [[0, "#ffb45a", 0], [0.2, "#ffa631", 0.75], [0.55, "#ffc14a", 1], [1, "#ff9a2a", 0.5]],
  [[0, "#fff3d0", 0], [0.28, "#fff1c4", 0.9], [0.6, "#fffbe9", 1], [1, "#ffe08a", 0.55]],
]
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** A flame with its root at 0, 0. It bends like a real one: the tip moves most, and a flame that leans over is a lower one. */
function flame(height: number, width: number, lean: number, time: number) {
  const reach = gsap.utils.clamp(-0.86, 0.86, lean / height)
  const spine = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12
    const sway = Math.sin(time * 11 - t * 5) * width * 0.13 * t + Math.sin(time * 17.3 - t * 8) * width * 0.07 * t
    return [reach * height * t * t + sway, -height * t * (1 - reach * reach * 0.55 * t)]
  })
  const left: string[] = []
  const right: string[] = []
  spine.forEach(([x, y], i) => {
    const t = i / 12
    const half = width * Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - t * 0.35) * 0.62 + (i === 0 ? width * 0.16 : 0)
    // Its thickness goes across the way it bends, so it stays whole in the wind.
    const [ax, ay] = spine[Math.max(0, i - 1)]
    const [bx, by] = spine[Math.min(12, i + 1)]
    const far = Math.hypot(bx - ax, by - ay) || 1
    const [nx, ny] = [-(by - ay) / far, (bx - ax) / far]
    left.push(`${(x - nx * half).toFixed(2)} ${(y - ny * half).toFixed(2)}`)
    right.unshift(`${(x + nx * half).toFixed(2)} ${(y + ny * half).toFixed(2)}`)
  })
  return `M${left.join("L")}L${right.join("L")}Z`
}

/** Refer a friend. Your match lights theirs, yours keeps burning, and one button becomes two. */
export function FlameButton({ label, mine, theirs, resetAfter, onClick, className, ...props }: FlameButtonProps) {
  const [shared, setShared] = React.useState(false)
  const root = React.useRef<HTMLButtonElement>(null)
  const svg = React.useRef<SVGSVGElement>(null)
  const play = React.useRef<(shared: boolean) => void>(() => {})
  const goo = React.useId()

  React.useLayoutEffect(() => {
    const el = root.current
    const art = svg.current
    if (!el || !art) return
    const pick = gsap.utils.selector(el)
    const halves = pick<HTMLElement>("[data-half]")
    const sticks = pick<SVGGElement>("[data-match]")
    const layers = [0, 1].map((i) => pick<SVGPathElement>(`[data-flame="${i}"]`))
    const halos = pick<SVGCircleElement>("circle[data-halo]")
    const embers = pick<SVGCircleElement>("circle[data-ember]")
    const still = calm()
    const w = () => el.offsetWidth
    const home = (): Match[] => [
      { x: 33, y: 47, turn: 0, fire: 1, lean: 0, speed: 0, was: 33 },
      { x: w() / 2 + 20, y: H + 40, turn: 0, fire: 0, lean: 0, speed: 0, was: w() / 2 + 20 },
    ]
    const match = home()

    const draw = (time: number) => {
      match.forEach((m, i) => {
        const angle = (m.turn * Math.PI) / 180
        const x = m.x + Math.sin(angle) * STICK
        const y = m.y - Math.cos(angle) * STICK
        // Heat rises and the air drags on it, so the flame trails behind and swings past when the match stops.
        const pull = gsap.utils.clamp(-26, 26, (m.was - x) * 3.4)
        m.was = x
        m.speed = (m.speed + (pull - m.lean) * 0.16) * 0.8
        m.lean += m.speed
        sticks[i].setAttribute("transform", `translate(${m.x} ${m.y}) rotate(${m.turn})`)
        const size = m.fire * (still ? 1 : 1 + Math.sin(time * 9 + i * 2) * 0.05)
        const parts: [number, number][] = [[27, 12.5], [22.5, 9.4], [15.5, 5.6]]
        layers[i].forEach((path, n) => {
          path.setAttribute("transform", `translate(${x.toFixed(2)} ${(y + 1.5).toFixed(2)})`)
          path.setAttribute("d", m.fire < 0.02 ? "M0 0" : flame(parts[n][0] * size, parts[n][1] * Math.sqrt(size), m.lean * size * (parts[n][0] / 27), still ? 0 : time + i * 7))
        })
        halos[i].setAttribute("transform", `translate(${(x + m.lean * 0.4).toFixed(1)} ${(y - 11 * size).toFixed(1)}) scale(${Math.sqrt(Math.max(0, size)).toFixed(3)})`)
        // The flame is the lamp: the button is only as bright as what burns on it.
        halves.forEach((half, side) => {
          half.style.setProperty(`--x${i}`, `${(x - (side ? w() / 2 : 0)).toFixed(1)}px`)
          half.style.setProperty(`--f${i}`, Math.min(1, m.fire * 0.5 * (still ? 1 : 1 + Math.sin(time * 13 + i) * 0.06)).toFixed(3))
        })
      })
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    play.current = (next) => {
      story?.kill()
      const mid = w() / 2
      scope.add(() => {
        const tl = (story = gsap.timeline({ defaults: { immediateRender: false } }))
        if (next) {
          tl.to("[data-label]", { y: -12, autoAlpha: 0, filter: "blur(4px)", duration: 0.28, ease: "power2.in" }, 0)
            .to(match[0], { x: mid - 23, turn: 30, duration: 0.62, ease: "power3.inOut" }, 0.04)
            .to(match[0], { y: 52, duration: 0.62, ease: "sine.inOut" }, 0.04)
            .fromTo(match[1], { x: mid + 52, y: H + 44, turn: 18, fire: 0 }, { x: mid + 23, y: 52, turn: -30, duration: 0.58, ease: "back.out(1.5)" }, 0.2)
            // They touch. Yours leans over and stretches, theirs catches all at once.
            .to(match[0], { fire: 1.75, duration: 0.2, ease: "power2.out" }, 0.62)
            .to(match[1], { fire: 2.35, duration: 0.2, ease: "power4.out" }, 0.74)
            .to(el, { scale: 1.035, duration: 0.14, ease: "power2.out" }, 0.74)
            .to(match, { fire: 1, duration: 1.1, ease: "elastic.out(1, 0.35)" }, 0.98)
            .to(el, { scale: 1, duration: 0.8, ease: "elastic.out(1, 0.4)" }, 0.9)
            // One button comes apart into two.
            .to("[data-half='0'], [data-under='0']", { x: -5, borderTopRightRadius: 32, borderBottomRightRadius: 32, duration: 0.95, ease: "elastic.out(1, 0.45)" }, 0.96)
            .to("[data-half='1'], [data-under='1']", { x: 5, borderTopLeftRadius: 32, borderBottomLeftRadius: 32, duration: 0.95, ease: "elastic.out(1, 0.45)" }, 0.96)
            .to(match[0], { x: 21, y: 47, turn: 0, duration: 0.85, ease: "back.out(1.35)" }, 0.94)
            .to(match[1], { x: mid + 31, y: 47, turn: 0, duration: 0.85, ease: "back.out(1.35)" }, 0.94)
            .fromTo("[data-side]", { autoAlpha: 0, x: (i) => (i ? -14 : 14), filter: "blur(4px)" }, { autoAlpha: 1, x: 0, filter: "blur(0px)", duration: 0.5, ease: "power3.out", stagger: 0.07 }, 1.1)
          embers.forEach((ember, i) => {
            const a = gsap.utils.random(-2.7, -0.45)
            const far = gsap.utils.random(22, 54)
            tl.fromTo(ember, { attr: { cx: mid, cy: 20, r: gsap.utils.random(1.4, 3.2) }, opacity: 1 }, { attr: { cx: mid + Math.cos(a) * far, cy: 20 + Math.sin(a) * far }, duration: gsap.utils.random(0.5, 1), ease: "power3.out" }, 0.76 + i * 0.006)
              .to(ember, { opacity: 0, attr: { r: 0 }, duration: 0.45, ease: "power1.in" }, 1)
          })
        } else {
          tl.to("[data-side]", { autoAlpha: 0, filter: "blur(4px)", duration: 0.22 }, 0)
            .to("[data-half], [data-under]", { x: 0, borderRadius: (i) => (i % 2 ? "0px 32px 32px 0px" : "32px 0px 0px 32px"), duration: 0.42, ease: "power3.inOut" }, 0.06)
            .to(match[1], { fire: 0, duration: 0.3, ease: "power2.in" }, 0)
            .to(match[1], { y: H + 44, duration: 0.42, ease: "power2.in" }, 0.16)
            .to(match[0], { x: 33, y: 47, turn: 0, fire: 1, duration: 0.6, ease: "back.out(1.6)" }, 0.12)
            .fromTo("[data-label]", { y: 12, filter: "blur(4px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.5, ease: "power3.out" }, 0.34)
        }
        if (still) {
          tl.progress(1)
          for (const m of match) Object.assign(m, { lean: 0, speed: 0, was: m.x + Math.sin((m.turn * Math.PI) / 180) * STICK })
          draw(0)
        }
      })
    }

    draw(0)
    if (still) return () => scope.revert()
    // It only burns while somebody can see it.
    let lit = false
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === lit) return
      lit = e.isIntersecting
      if (lit) gsap.ticker.add(draw)
      else gsap.ticker.remove(draw)
    }, { rootMargin: "80px" })
    seen.observe(el)
    return () => {
      seen.disconnect()
      gsap.ticker.remove(draw)
      scope.revert()
    }
  }, [])

  const shown = React.useRef(shared)
  React.useEffect(() => {
    if (shown.current !== shared) play.current(shared)
    shown.current = shared
    if (!shared || !resetAfter) return
    const t = setTimeout(() => setShared(false), resetAfter)
    return () => clearTimeout(t)
  }, [shared, resetAfter])

  const light = "radial-gradient(7rem 5rem at var(--x0, 33px) 30%, rgb(255 150 70 / calc(var(--f0, 0.5) * 0.72)), rgb(214 92 28 / calc(var(--f0, 0.5) * 0.3)) 38%, transparent 76%), radial-gradient(7rem 5rem at var(--x1, 400px) 30%, rgb(255 150 70 / calc(var(--f1, 0) * 0.72)), rgb(214 92 28 / calc(var(--f1, 0) * 0.3)) 38%, transparent 76%), linear-gradient(180deg, rgb(255 232 214 / 0.16), rgb(255 232 214 / 0.03) 30%, transparent 55%, rgb(0 0 0 / 0.38))"
  return (
    <button
      ref={root}
      type="button"
      data-slot="flame-button"
      data-shared={shared || undefined}
      aria-disabled={shared || undefined}
      onClick={(e) => {
        if (shared) return
        setShared(true)
        onClick?.(e)
      }}
      className={cn("group relative isolate inline-block h-16 w-[296px] max-w-full select-none rounded-full text-[17px] font-medium text-[#fff1df] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", className)}
      {...props}
    >
      {/* The shadows lie under both halves, so neither falls on the other. */}
      {[0, 1].map((i) => <span key={i} data-under={i} style={{ borderRadius: i ? "0 32px 32px 0" : "32px 0 0 32px" }} className={cn("absolute inset-y-0 w-1/2 shadow-[0_1px_2px_rgb(40_20_10/0.35),0_14px_22px_rgb(60_28_8/0.28)]", i ? "right-0" : "left-0")} />)}
      {[mine, theirs].map((text, i) => (
        <span key={i} data-half={i} style={{ borderRadius: i ? "0 32px 32px 0" : "32px 0 0 32px", backgroundImage: light }} className={cn("absolute inset-y-0 overflow-hidden bg-[#2a1f1a] dark:bg-[#3a2a22]", i ? "right-0 w-1/2" : "left-0 w-[calc(50%+1px)]")}>
          <span data-side aria-hidden={!shared} className={"invisible absolute inset-y-0 left-10 right-0 flex items-center whitespace-nowrap text-sm"}>{text}</span>
        </span>
      ))}
      <span data-label aria-hidden={shared} className="absolute inset-0 grid place-items-center pl-5">{label}</span>
      <svg ref={svg} aria-hidden="true" style={{ left: -ROOM, top: -ROOM, width: `calc(100% + ${ROOM * 2}px)`, height: H + ROOM * 2 }} className="pointer-events-none absolute max-w-none">
        <defs>
          {/* Runs the two flames together while they touch, like drops of water. */}
          <filter id={goo} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="2" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 5 -1.1" />
            <feGaussianBlur stdDeviation="1.1" />
          </filter>
          <filter id={`${goo}-soft`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.1" /></filter>
          {/* Blue where the gas burns clean, white where it is hottest, orange where it cools. */}
          {FIRE.map((stops, n) => (
            <linearGradient key={n} id={`${goo}-${n}`} x1="0" y1="1" x2="0" y2="0">
              {stops.map(([at, color, alpha]) => <stop key={at} offset={at} stopColor={color} stopOpacity={alpha} />)}
            </linearGradient>
          ))}
          <radialGradient id={`${goo}-halo`}><stop stopColor="#ffb25e" stopOpacity="0.36" /><stop offset="0.35" stopColor="#ff8a2e" stopOpacity="0.13" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${goo}-ember`}><stop stopColor="#fff3cf" /><stop offset="0.35" stopColor="#ffb340" /><stop offset="1" stopColor="#ff6a1a" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${goo}-wood`}><stop stopColor="#b98a56" /><stop offset="0.3" stopColor="#f3d7ab" /><stop offset="0.6" stopColor="#e2b97f" /><stop offset="1" stopColor="#8d6238" /></linearGradient>
          <linearGradient id={`${goo}-char`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1d110c" /><stop offset="0.45" stopColor="#2a1710" stopOpacity="0.9" /><stop offset="1" stopColor="#5a3319" stopOpacity="0" /></linearGradient>
          <radialGradient id={`${goo}-tip0`} cx="0.4" cy="0.3" r="0.8"><stop stopColor="#8a4a2c" /><stop offset="0.5" stopColor="#3a1d13" /><stop offset="1" stopColor="#140a07" /></radialGradient>
          <radialGradient id={`${goo}-tip1`} cx="0.36" cy="0.28" r="0.85"><stop stopColor="#ff9c86" /><stop offset="0.4" stopColor="#d9402c" /><stop offset="1" stopColor="#841a10" /></radialGradient>
          {/* A match waits below the button, so nothing may show there. */}
          <clipPath id={`${goo}-in`}><rect x="0" y={-ROOM} width="4000" height={ROOM + H} /></clipPath>
        </defs>
        <g transform={`translate(${ROOM} ${ROOM})`}>
          <g clipPath={`url(#${goo}-in)`}>
            {[0, 1].map((i) => (
              <g key={i} data-match={i} transform={i ? `translate(160 ${H + 40})` : "translate(33 47)"}>
                <rect x="-2" y={-STICK} width="4" height={STICK + 1} rx="0.8" fill={`url(#${goo}-wood)`} />
                <path d={`M-0.5 -2V${-STICK + 6}M0.9 -5V${-STICK + 10}`} stroke="#9a6c3c" strokeWidth="0.35" opacity="0.7" />
                <rect x="-2" y={-STICK} width="4" height="11" fill={`url(#${goo}-char)`} opacity={i ? 0.35 : 1} />
                <ellipse cy={-STICK} rx="2.9" ry="3.9" fill={`url(#${goo}-tip${i})`} />
              </g>
            ))}
          </g>
          {[0, 1].map((i) => <circle key={i} data-halo="" r="52" fill={`url(#${goo}-halo)`} transform="scale(0)" />)}
          {FIRE.map((_, n) => (
            <g key={n} filter={`url(#${goo}${n ? "-soft" : ""})`} fill={`url(#${goo}-${n})`}>
              {[0, 1].map((i) => <path key={i} data-flame={i} d="M0 0" />)}
            </g>
          ))}
          {Array.from({ length: 14 }, (_, i) => <circle key={i} data-ember="" r="0" fill={`url(#${goo}-ember)`} />)}
        </g>
      </svg>
      <span role="status" className="sr-only">{shared ? <>{mine}, {theirs}</> : null}</span>
    </button>
  )
}
