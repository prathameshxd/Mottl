"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface SnapButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange"> {
  /** The whole bill. */
  total: number
  people: number
  onPeopleChange: (people: number) => void
  min?: number
  /** Up to eight. */
  max?: number
  label?: string
  format?: Intl.NumberFormatOptions
  locale?: string
  /** Runs with every share when it snaps. They always add up to the total. */
  onSplit?: (shares: number[]) => void
}

const W = 272
const H = 76
const MOST = 8
const BITS = 18
/** How far each break wanders from a straight line, from top to bottom. */
const JAGS = Array.from({ length: MOST + 1 }, (_, i) => Array.from({ length: BITS + 1 }, (_, k) => Math.sin(i * 7.3 + k * 0.9) * 2.4 + Math.sin(i * 3.1 + k * 2.3) * 1))
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Fair shares in whole coins. What is left over goes to the first people, one coin each. */
function shareOut(total: number, people: number, digits: number) {
  const coin = 10 ** digits
  const coins = Math.round(total * coin)
  return Array.from({ length: people }, (_, i) => (Math.floor(coins / people) + (i < coins % people ? 1 : 0)) / coin)
}

/** Split the bill. Pick how many people, press, and the bar bends and snaps into that many shares. */
export function SnapButton({ total, people, onPeopleChange, min = 2, max = 6, label = "Split", format, locale, onSplit, onClick, className, ...props }: SnapButtonProps) {
  const [broken, setBroken] = React.useState(false)
  const most = Math.min(max, MOST)
  const count = Math.max(1, Math.min(most, people))
  const money = React.useMemo(() => new Intl.NumberFormat(locale, format), [locale, format])
  const shares = shareOut(total, count, money.resolvedOptions().maximumFractionDigits ?? 0)
  const id = React.useId()
  const svg = React.useRef<SVGSVGElement>(null)
  const shown = React.useRef({ count: 0, broken: false })
  const act = React.useRef({ cut: (_: number) => {}, snap: (_: boolean) => {}, press: (_: boolean) => {} })

  React.useLayoutEffect(() => {
    const art = svg.current
    if (!art) return
    const pick = gsap.utils.selector(art)
    const pieces = pick<SVGGElement>("[data-piece]")
    const outlines = pick<SVGPathElement>("[data-outline]")
    const raw = pieces.map((piece) => [...piece.querySelectorAll<SVGPathElement>("[data-raw]")])
    const squares = pieces.map((piece) => [...piece.querySelectorAll<SVGRectElement>("[data-square]")])
    const amounts = pick<SVGTextElement>("[data-amount]")
    const words = pick<SVGTextElement>("[data-word]")
    const crumbs = pick<SVGRectElement>("[data-crumb]")
    const [back] = pick<SVGRectElement>("[data-back]")
    shown.current = { count: 0, broken: false }
    // Where the breaks are. Unused ones wait at the right end.
    const cuts = Array.from({ length: MOST + 1 }, (_, i) => ({ x: i ? W : 0 }))
    const loose = Array.from({ length: MOST }, () => ({ x: 0, y: 0, turn: 0 }))
    const bar = { bend: 0, shake: 0, open: 0 }
    let n = 1

    const draw = () => {
      const time = gsap.ticker.time
      for (let i = 0; i < MOST; i++) {
        const [a, b] = [Math.min(W, cuts[i].x), Math.min(W, cuts[i + 1].x)]
        const wide = b - a
        pieces[i].style.display = wide < 1 ? "none" : ""
        if (wide < 1) continue
        const first = i === 0
        const last = b > W - 0.5
        const r = 16
        // While it is whole, every piece reaches a little under the next, so no seam shows.
        const lap = bar.open ? 0 : 1
        // Break lines only wander where there is a break.
        const side = (at: number, k: number, edge: boolean) => `${(at + (edge ? 0 : JAGS[k][0])).toFixed(1)}`
        const down = (at: number, k: number) => JAGS[k].map((j, t) => `${(at + j).toFixed(1)} ${((H * t) / BITS).toFixed(1)}`)
        const right = last ? `H${b - r}Q${b} 0 ${b} ${r}V${H - r}Q${b} ${H} ${b - r} ${H}` : `H${side(b + lap, i + 1, false)}L${down(b + lap, i + 1).join("L")}`
        const left = first ? `H${r}Q0 ${H} 0 ${H - r}V${r}Q0 0 ${r} 0Z` : `L${down(a, i).reverse().join("L")}Z`
        outlines[i].setAttribute("d", `M${first ? r : side(a, i, false)} 0${right}${left}`)
        const edges = `${first ? "" : `M${down(a, i).join("L")}`}${last ? "" : `M${down(b, i + 1).join("L")}`}` || "M0 0"
        for (const path of raw[i]) path.setAttribute("d", edges)
        for (const square of squares[i]) {
          const edge = Number(square.dataset.square)
          square.setAttribute("x", (a + edge).toFixed(1))
          square.setAttribute("width", Math.max(0, wide - edge * 2).toFixed(1))
        }
        amounts[i].setAttribute("x", ((a + b) / 2).toFixed(1))
        // The bar bows up in the middle. Every piece sits on that curve, so the breaks start to gape at the top.
        const u = (a + b) / 2 / (W / 2) - 1
        const tremble = bar.shake * Math.sin(time * 95 + i * 1.7)
        const x = loose[i].x
        const y = loose[i].y - 17 * (1 - u * u) * bar.bend + tremble
        const turn = loose[i].turn + u * 12 * bar.bend
        pieces[i].setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)} ${((a + b) / 2).toFixed(1)} ${H / 2})`)
      }
      for (const path of raw.flat()) path.style.opacity = String(bar.open)
      // Hides the hairlines between the pieces for as long as they are one.
      back.style.opacity = bar.open || bar.bend > 0.02 ? "0" : "1"
    }

    const scope = gsap.context(() => {}, art)
    let story: gsap.core.Timeline | undefined
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => {
        const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
        tl.set(crumbs, { opacity: 0 }, 0)
        build(tl)
        if (calm()) tl.progress(1)
      })
    }
    act.current = {
      cut: (next) => {
        const from = n
        n = next
        run((tl) => {
          tl.to(loose, { x: 0, y: 0, turn: 0, duration: 0.3, ease: "power3.in" }, 0)
            .to(bar, { bend: 0, shake: 0, open: 0, duration: 0.3 }, 0)
            .to(amounts, { autoAlpha: 0, duration: 0.15 }, 0)
            .to(words, { autoAlpha: 1, duration: 0.25 }, 0.1)
          // New lines slide in from the right end, and the old ones make room.
          for (let i = 1; i <= MOST; i++) tl.to(cuts[i], { x: i >= next ? W : (W * i) / next, duration: 0.75, ease: "elastic.out(1, 0.62)" }, (next > from ? next - i : i) * 0.025)
          if (from === 1) tl.progress(1)
        })
      },
      press: (down) => {
        if (calm() || bar.open) return
        gsap.to(bar, { bend: down ? 0.42 : 0, duration: down ? 0.25 : 0.5, ease: down ? "power2.out" : "elastic.out(1, 0.4)", onUpdate: draw, overwrite: "auto" })
      },
      snap: (apart) => {
        gsap.killTweensOf(bar)
        if (!apart) {
          run((tl) => {
            tl.to(amounts, { autoAlpha: 0, duration: 0.18 }, 0)
              .to(loose, { x: 0, y: 0, turn: 0, duration: 0.34, ease: "power3.in" }, 0)
              .to(bar, { open: 0, duration: 0.1 }, 0.3)
              // They meet hard enough to make the bar jump.
              .fromTo(bar, { bend: 0 }, { bend: -0.3, duration: 0.07, ease: "power2.out" }, 0.34)
              .to(bar, { bend: 0, duration: 0.7, ease: "elastic.out(1, 0.3)" }, 0.41)
              .to(words, { autoAlpha: 1, duration: 0.3 }, 0.3)
          })
          return
        }
        const gap = Math.min(7, 26 / (n - 1 || 1))
        run((tl) => {
          tl.to(bar, { bend: 1, duration: 0.3, ease: "power2.in" }, 0)
            .to(bar, { shake: 0.9, duration: 0.2, ease: "power2.in" }, 0.1)
            .set(bar, { shake: 0, open: 1 }, 0.3)
            .to(bar, { bend: 0, duration: 0.1, ease: "power4.out" }, 0.3)
          for (let i = 0; i < n; i++) {
            const u = i - (n - 1) / 2
            const late = 0.3 + Math.abs(u) * 0.022
            const high = gsap.utils.random(24, 40)
            tl.to(loose[i], { x: u * gap * 1.9, y: -high, turn: gsap.utils.random(-15, 15) + u * 5, duration: 0.24, ease: "power3.out" }, late)
              .to(loose[i], { x: u * gap, duration: 0.55, ease: "power2.inOut" }, late + 0.24)
              .to(loose[i], { y: 0, duration: 0.62, ease: "bounce.out" }, late + 0.24)
              .to(loose[i], { turn: 0, duration: 0.95, ease: "elastic.out(1.1, 0.4)" }, late + 0.26)
          }
          tl.to(words, { autoAlpha: 0, duration: 0.2 }, 0.5)
            .fromTo(amounts.slice(0, n), { autoAlpha: 0, scale: 0.4, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "back.out(2.4)", stagger: 0.05 }, 0.66)
          // Crumbs, thrown from every break and pulled back down.
          crumbs.forEach((crumb, i) => {
            const at = cuts[1 + (i % Math.max(1, n - 1))].x
            const from = { t: 0 }
            const [vx, vy, spin] = [gsap.utils.random(-95, 95), gsap.utils.random(-250, -70), gsap.utils.random(-500, 500)]
            const y = gsap.utils.random(8, H - 8)
            tl.set(crumb, { opacity: n > 1 ? 1 : 0 }, 0.3)
              .to(from, { t: 0.8, duration: 0.8, ease: "none", onUpdate: () => crumb.setAttribute("transform", `translate(${at + vx * from.t} ${y + vy * from.t + 560 * from.t ** 2}) rotate(${spin * from.t})`) }, 0.3)
              .to(crumb, { opacity: 0, duration: 0.25 }, 0.8)
          })
        })
      },
    }
    draw()
    return () => {
      gsap.killTweensOf(bar)
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useLayoutEffect(() => {
    const was = shown.current
    shown.current = { count, broken }
    if (was.count !== count) {
      // Another number of people means starting again from a whole bar.
      act.current.cut(count)
      setBroken(false)
      shown.current.broken = false
    } else if (was.broken !== broken) act.current.snap(broken)
  }, [count, broken])

  const change = (by: number) => {
    onPeopleChange(Math.max(min, Math.min(most, count + by)))
  }
  const longest = Math.max(...shares.map((s) => money.format(s).length))
  const size = Math.min(19, (W / count - 12) / (longest * 0.56))
  const step = "grid size-11 place-items-center rounded-full bg-foreground/8 text-xl leading-none text-foreground outline-none transition-[scale,background-color] duration-500 ease-bounce hover:bg-foreground/13 active:scale-90 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35 motion-reduce:transition-none"
  return (
    <span className="inline-flex flex-col items-center gap-5">
      <button
        type="button"
        data-slot="snap-button"
        data-broken={broken || undefined}
        aria-label={broken ? "Put it back together" : `${label} ${money.format(total)} between ${count}`}
        onPointerDown={(e) => e.button === 0 && act.current.press(true)}
        onPointerUp={() => act.current.press(false)}
        onPointerLeave={() => act.current.press(false)}
        onPointerCancel={() => act.current.press(false)}
        onClick={(e) => {
          if (!broken) onSplit?.(shares)
          setBroken(!broken)
          onClick?.(e)
        }}
        style={{ width: W, height: H }}
        className={cn("group relative block touch-manipulation select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-8 focus-visible:ring-offset-background", className)}
        {...props}
      >
        <svg ref={svg} aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible [filter:drop-shadow(0_2px_2px_rgb(45_18_6/0.28))_drop-shadow(0_16px_16px_rgb(70_32_12/0.28))]">
          <defs>
            <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#7a4630" /><stop offset="0.12" stopColor="#5c3020" /><stop offset="0.85" stopColor="#4a2417" /><stop offset="1" stopColor="#35170d" /></linearGradient>
            {/* The slopes of a square: lit from above, dark underneath. */}
            <linearGradient id={`${id}-slope`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b07a5c" /><stop offset="0.2" stopColor="#82513a" /><stop offset="0.75" stopColor="#56301f" /><stop offset="1" stopColor="#3c1c10" /></linearGradient>
            <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0.25" y2="1"><stop stopColor="#895540" /><stop offset="0.5" stopColor="#744330" /><stop offset="1" stopColor="#643826" /></linearGradient>
            <linearGradient id={`${id}-sheen`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="110"><stop offset="0.08" stopColor="#ffe9dc" stopOpacity="0" /><stop offset="0.27" stopColor="#ffe9dc" stopOpacity="0.2" /><stop offset="0.42" stopColor="#ffe9dc" stopOpacity="0" /><stop offset="0.66" stopColor="#ffe9dc" stopOpacity="0" /><stop offset="0.8" stopColor="#ffe9dc" stopOpacity="0.11" /><stop offset="0.94" stopColor="#ffe9dc" stopOpacity="0" /></linearGradient>
            <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter>
            <filter id={`${id}-crumb`} x="-40%" y="-10%" width="180%" height="120%"><feGaussianBlur stdDeviation="0.8" /></filter>
          </defs>
          <rect data-back="" width={W} height={H} rx="16" fill="#4f281a" />
          {Array.from({ length: MOST }, (_, i) => (
            <g key={i} data-piece="">
              <clipPath id={`${id}-${i}`}><path data-outline="" d="M0 0" /></clipPath>
              <g clipPath={`url(#${id}-${i})`}>
                <rect x="-10" width={W + 20} height={H} fill={`url(#${id}-base)`} />
                <rect data-square="5" y="8" height={H - 12} rx="10" fill="#2a1008" opacity="0.6" filter={`url(#${id}-soft)`} />
                <rect data-square="6" y="6" height={H - 12} rx="9" fill={`url(#${id}-slope)`} />
                <rect data-square="11.5" y="11" height={H - 23} rx="6.5" fill={`url(#${id}-face)`} filter={`url(#${id}-soft)`} />
                <rect width={W} height={H} fill={`url(#${id}-sheen)`} />
                <text data-word="" x={W / 2} y={H / 2 - 1.2} dy="0.35em" textAnchor="middle" fill="#2c1108" fillOpacity="0.6" className="text-[21px] font-semibold tracking-[-0.01em]">{label} {money.format(total)}</text>
                <text data-word="" x={W / 2} y={H / 2} dy="0.35em" textAnchor="middle" fill="#ffeeda" className="text-[21px] font-semibold tracking-[-0.01em]">{label} {money.format(total)}</text>
                {/* Where it broke, you see the paler inside. */}
                <path data-raw="" d="M0 0" fill="none" stroke="#8d5a41" strokeWidth="7" strokeLinejoin="round" opacity="0" filter={`url(#${id}-crumb)`} />
                <path data-raw="" d="M0 0" fill="none" stroke="#a87357" strokeWidth="2.6" strokeLinejoin="round" opacity="0" filter={`url(#${id}-crumb)`} />
                <path data-raw="" d="M0 0" fill="none" stroke="#c4957a" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 3.7 0.4 5.9 0.1 4.6" opacity="0" />
                <path data-raw="" d="M0 0" fill="none" stroke="#5a2f1e" strokeWidth="1.9" strokeLinecap="round" strokeDasharray="0.1 5.3 0.5 7.1" opacity="0" />
              </g>
              <text data-amount="" y={H / 2} dy="0.35em" textAnchor="middle" fill="#ffeeda" style={{ fontSize: size, visibility: "hidden" }} className="font-semibold tabular-nums">{shares[i] === undefined ? "" : money.format(shares[i])}</text>
            </g>
          ))}
          {Array.from({ length: 18 }, (_, i) => <rect key={i} data-crumb="" x="-2" y="-2" width={2.5 + (i % 3) * 1.3} height={2.5 + (i % 2) * 1.8} rx="0.8" fill={i % 3 ? "#744330" : "#b98262"} opacity="0" />)}
        </svg>
      </button>
      <span role="group" aria-label="People" className="flex items-center gap-2">
        <button type="button" aria-label="One fewer" disabled={count <= min} onClick={() => change(-1)} className={step}>−</button>
        <span className="min-w-24 text-center text-[17px] font-medium tabular-nums">{count} {count === 1 ? "person" : "people"}</span>
        <button type="button" aria-label="One more" disabled={count >= most} onClick={() => change(1)} className={step}>+</button>
      </span>
      <span role="status" className="sr-only">{broken ? shares.map((s) => money.format(s)).join(", ") : `${count} ${count === 1 ? "person" : "people"}`}</span>
    </span>
  )
}
