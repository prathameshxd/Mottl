"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface BlisterPackProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The ones that are used, counted from 0. */
  popped: number[]
  onPoppedChange: (popped: number[]) => void
  /** What is printed on the pack. */
  children: (left: number) => React.ReactNode
  /** What one of them does, for screen readers, such as "Use invite 2". */
  itemLabel: (n: number) => string
  count?: number
}

const H = 124
const PITCH = 52
const [DOME_W, DOME_H, DOME_Y] = [40, 62, 45]
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
/** The same tear for the same place every time. */
const jitter = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
/** Foil that tore open: a ragged hole, and the flaps around it. */
const tear = (seed: number) => {
  const points = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 13) * Math.PI * 2
    const r = 0.72 + jitter(seed * 31 + i) * 0.36
    return [Math.cos(a) * 9.5 * r, Math.sin(a) * 18 * r]
  })
  return {
    hole: `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`,
    flaps: points.map(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length]
      const far = 1.45 + jitter(seed * 17 + i) * 0.5
      const [mx, my] = [((x + nx) / 2) * far, ((y + ny) / 2) * (1 + (far - 1) * 0.5)]
      return { d: `M${x.toFixed(1)} ${y.toFixed(1)}L${mx.toFixed(1)} ${my.toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}Z`, light: my < 0 ? 0.2 + jitter(i + seed) * 0.4 : 0.6 + jitter(i + seed) * 0.4 }
    }),
  }
}
/** Plastic that was pushed in keeps its dents. */
const dents = (seed: number) =>
  Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 + 0.5 + jitter(seed + i * 3) * 0.9
    const [x, y] = [Math.cos(a), Math.sin(a)]
    const mid = 0.8 + jitter(seed * 5 + i) * 0.15
    return `M${(x * 16.5).toFixed(1)} ${(y * 27).toFixed(1)}Q${(x * 13 * mid - y * 4).toFixed(1)} ${(y * 24 * mid + x * 4).toFixed(1)} ${(x * 10 - y * 3).toFixed(1)} ${(y * 17 + x * 4).toFixed(1)}`
  })

function Capsule({ id }: { id: string }) {
  return (
    <>
      <rect x="-11.5" y="-22.5" width="23" height="45" rx="11.5" fill={`url(#${id}-cream)`} />
      <path d="M-11.5 -0.5V-11A11.5 11.5 0 0 1 11.5 -11V-0.5Q0 2.2 -11.5 -0.5Z" fill={`url(#${id}-coral)`} />
      <path d="M-11.4 0.1Q0 2.8 11.4 0.1" fill="none" stroke="#7a2a20" strokeOpacity="0.35" strokeWidth="0.9" />
      <rect x="-7.6" y="-17.5" width="4.2" height="33" rx="2.1" fill="#fff" opacity="0.62" />
      <rect x="6.6" y="-13" width="1.7" height="25" rx="0.85" fill="#fff" opacity="0.28" />
    </>
  )
}

/** Something you only have a few of. Push one through the foil, and it drops out of the back and stays gone. */
export function BlisterPack({ popped, onPoppedChange, children, itemLabel, count = 5, className, ...props }: BlisterPackProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const shown = React.useRef(popped)
  const act = React.useRef({ show: (_: number[]) => {}, lean: (_n: number, _down: boolean) => {} })
  const W = count * PITCH + 24
  const at = (i: number) => 12 + PITCH * (i + 0.5)

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const all = <T extends Element>(name: string) => [...el.querySelectorAll<T>(`[data-${name}]`)]
    const [pills, skins, scars, loose] = [all<SVGGElement>("pill"), all<SVGGElement>("skin"), all<SVGGElement>("scar"), all<SVGSVGElement>("loose")]
    const flecks = all<HTMLElement>("fleck")
    const pack = el.querySelector("[data-pack]")!
    const scope = gsap.context(() => {}, el)
    const middle = { transformOrigin: "50% 50%" }
    const tip = (i: number) => ((at(i) - W / 2) / W) * 2
    gsap.set([...pills, ...skins, ...scars], middle)
    gsap.set(scars, { opacity: (i) => (shown.current.includes(i) ? 1 : 0) })
    gsap.set(pills, { opacity: (i) => (shown.current.includes(i) ? 0 : 1) })
    act.current = {
      // A thumb on the dome: the plastic gives, and the whole pack leans with it.
      lean: (i, down) => {
        if (calm()) return
        scope.add(() => {
          gsap.to(pack, { rotationY: down ? tip(i) * 7 : 0, rotationX: down ? 4 : 0, y: down ? 1.5 : 0, duration: down ? 0.16 : 0.7, ease: down ? "power2.out" : "elastic.out(1, 0.4)", overwrite: "auto" })
          if (shown.current.includes(i)) return
          gsap.to(pills[i], { scale: down ? 0.9 : 1, duration: down ? 0.14 : 0.5, ease: down ? "power2.out" : "elastic.out(1, 0.4)", overwrite: true })
          gsap.to(skins[i], { scaleX: down ? 0.95 : 1, scaleY: down ? 0.9 : 1, duration: down ? 0.14 : 0.5, ease: down ? "power2.out" : "elastic.out(1, 0.4)", overwrite: true })
        })
      },
      show: (next) => {
        const fresh = next.filter((i) => !shown.current.includes(i))
        const back = shown.current.filter((i) => !next.includes(i))
        shown.current = next
        scope.add(() => {
          for (const i of fresh) {
            if (calm()) {
              gsap.set(pills[i], { opacity: 0 })
              gsap.set(scars[i], { opacity: 1, scale: 1 })
              continue
            }
            gsap.killTweensOf([pills[i], skins[i], scars[i], loose[i]])
            const turn = gsap.utils.random(70, 170) * (Math.random() < 0.5 ? -1 : 1)
            const drift = gsap.utils.random(-26, 26)
            gsap.timeline()
              .to(pills[i], { scale: 0.74, duration: 0.09, ease: "power2.in" }, 0)
              .set(pills[i], { opacity: 0 }, 0.09)
              .fromTo(scars[i], { opacity: 1, scale: 0.5 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.1, 0.4)", immediateRender: false }, 0.07)
              .to(skins[i], { scaleX: 0.9, scaleY: 0.86, duration: 0.08, ease: "power2.in" }, 0)
              .to(skins[i], { scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1, 0.35)" }, 0.1)
              // It is behind the pack now, and falls out from under it.
              .set(loose[i], { opacity: 1, x: 0, y: 0, rotation: 0, scale: 0.92 }, 0.09)
              .to(loose[i], { y: 196, duration: 0.8, ease: "power1.in" }, 0.09)
              .to(loose[i], { x: drift, rotation: turn, duration: 0.8, ease: "none" }, 0.09)
              .to(loose[i], { opacity: 0, duration: 0.18 }, 0.71)
            gsap.timeline()
              .to(pack, { rotationY: tip(i) * 13, rotationX: 8, y: 4, duration: 0.09, ease: "power2.out", overwrite: true }, 0)
              .to(pack, { rotationY: 0, rotationX: 0, y: 0, duration: 1, ease: "elastic.out(1.1, 0.32)" }, 0.1)
            flecks.forEach((fleck, n) => {
              const x = at(i) + gsap.utils.random(-12, 12)
              gsap.killTweensOf(fleck)
              gsap.timeline({ delay: 0.14 + n * 0.02 })
                .set(fleck, { x, y: H - 12, opacity: 1, scale: gsap.utils.random(0.5, 1.2), rotation: gsap.utils.random(0, 360) })
                .to(fleck, { y: H + gsap.utils.random(34, 70), x: x + gsap.utils.random(-34, 34), rotation: "+=420", duration: gsap.utils.random(0.6, 1), ease: "power1.in" })
                .to(fleck, { opacity: 0, duration: 0.2 }, "-=0.2")
            })
          }
          back.forEach((i, n) => {
            const late = calm() ? 0 : n * 0.06
            gsap.killTweensOf([pills[i], skins[i], scars[i]])
            gsap.to(scars[i], { opacity: 0, duration: calm() ? 0 : 0.2, delay: late })
            gsap.fromTo(pills[i], { opacity: 1, scale: calm() ? 1 : 0 }, { scale: 1, duration: calm() ? 0 : 0.7, ease: "elastic.out(1, 0.5)", delay: late })
          })
        })
      },
    }
    return () => scope.revert()
  }, [W])

  React.useEffect(() => act.current.show(popped), [popped])

  const left = count - popped.length
  return (
    <div ref={root} role="group" data-slot="blister-pack" style={{ width: W, height: H, perspective: 700 }} className={cn("relative isolate inline-block select-none text-[17px] font-medium text-[#23262c]", className)} {...props}>
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          <linearGradient id={`${id}-coral`}><stop stopColor="#b8402f" /><stop offset="0.28" stopColor="#f4836c" /><stop offset="0.6" stopColor="#e2614c" /><stop offset="1" stopColor="#9c3023" /></linearGradient>
          <linearGradient id={`${id}-cream`}><stop stopColor="#c9bda6" /><stop offset="0.28" stopColor="#fffaf0" /><stop offset="0.62" stopColor="#efe5d2" /><stop offset="1" stopColor="#b3a58b" /></linearGradient>
        </defs>
      </svg>
      {/* The ones that fell out. They are behind the pack. */}
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} data-loose="" aria-hidden="true" viewBox="-14 -25 28 50" style={{ left: at(i) - 14, top: DOME_Y - 25 }} className="pointer-events-none absolute h-[50px] w-7 opacity-0 [filter:drop-shadow(0_3px_3px_rgb(30_20_15/0.35))]"><Capsule id={id} /></svg>
      ))}
      <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
        {Array.from({ length: 7 }, (_, i) => <span key={i} data-fleck="" className="absolute h-1 w-1.5 rounded-[1px] bg-[linear-gradient(120deg,#fff,#9a9fa8)] opacity-0" />)}
      </span>
      <div data-pack="" className="absolute inset-0">
        <span className="absolute inset-0 overflow-hidden rounded-[18px] bg-[linear-gradient(158deg,#f6f7f9,#cfd3d9_32%,#eef0f2_52%,#bcc1c9_78%,#dfe2e6)] shadow-[inset_0_1px_1px_#fff,inset_0_-1.5px_2px_rgb(60_66_78/0.4),0_2px_3px_rgb(40_44_54/0.25),0_16px_24px_-10px_rgb(40_44_54/0.5)]">
          {/* The little diamonds that every foil has. */}
          <span className="absolute inset-0 opacity-50 [background-image:repeating-linear-gradient(45deg,rgb(255_255_255/0.7)_0_0.8px,transparent_0.8px_4px),repeating-linear-gradient(-45deg,rgb(70_78_92/0.28)_0_0.8px,transparent_0.8px_4px)]" />
          <span className="absolute inset-x-0 bottom-0 h-[38px] bg-[linear-gradient(180deg,rgb(250_250_251/0.94),rgb(232_234_238/0.94))] shadow-[0_-1px_0_rgb(70_78_92/0.18)]" />
        </span>
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id={`${id}-well`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8b919c" /><stop offset="0.3" stopColor="#bcc1c9" /><stop offset="1" stopColor="#f1f3f5" /></linearGradient>
            <linearGradient id={`${id}-dome`} x1="0" y1="0" x2="0.25" y2="1"><stop stopColor="#fff" stopOpacity="0.5" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.06" /><stop offset="0.75" stopColor="#6e7a8e" stopOpacity="0.06" /><stop offset="1" stopColor="#414b5e" stopOpacity="0.28" /></linearGradient>
            <radialGradient id={`${id}-dark`}><stop stopColor="#8d939e" /><stop offset="1" stopColor="#5d636e" /></radialGradient>
            <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.8" /></filter>
          </defs>
          {Array.from({ length: count }, (_, i) => {
            const { hole, flaps } = tear(i + 1)
            return (
              <g key={i} transform={`translate(${at(i)} ${DOME_Y})`}>
                <rect x={-DOME_W / 2 - 1.5} y={-DOME_H / 2 - 1.5} width={DOME_W + 3} height={DOME_H + 3} rx={DOME_W / 2 + 1.5} fill={`url(#${id}-well)`} />
                <rect x={-DOME_W / 2 + 1} y={-DOME_H / 2 + 1} width={DOME_W - 2} height={DOME_H - 2} rx={DOME_W / 2 - 1} fill="#dfe2e7" />
                <g data-scar="" opacity="0">
                  <rect x="-18" y="-29" width="36" height="58" rx="18" fill="none" />
                  <path d={hole} fill={`url(#${id}-dark)`} />
                  {flaps.map((f, k) => <path key={k} d={f.d} fill={`rgb(${Math.round(150 + f.light * 105)} ${Math.round(154 + f.light * 101)} ${Math.round(162 + f.light * 93)})`} stroke="#5d6470" strokeOpacity="0.45" strokeWidth="0.5" strokeLinejoin="round" />)}
                  {dents(i + 1).map((d) => <g key={d}><path d={d} fill="none" stroke="#3f4858" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" transform="translate(0.7 1)" /><path d={d} fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="1" strokeLinecap="round" /></g>)}
                </g>
                <g data-pill="">
                  <ellipse cx="1" cy="6" rx="12" ry="21" fill="#2e3442" opacity="0.32" filter={`url(#${id}-soft)`} />
                  <Capsule id={id} />
                </g>
                <g data-skin="">
                  <rect x={-DOME_W / 2} y={-DOME_H / 2} width={DOME_W} height={DOME_H} rx={DOME_W / 2} fill={`url(#${id}-dome)`} stroke="#fff" strokeOpacity="0.85" strokeWidth="1.2" />
                  <path d="M-14.5 9V-11.5A14.5 14.5 0 0 1 -5 -25.2" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" opacity="0.92" filter={`url(#${id}-soft)`} />
                  <circle cx="-14.3" cy="15.5" r="1.7" fill="#fff" opacity="0.85" filter={`url(#${id}-soft)`} />
                  <path d="M15.4 -3V12.5A15 15 0 0 1 5.5 26.6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" filter={`url(#${id}-soft)`} />
                </g>
              </g>
            )
          })}
        </svg>
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={itemLabel(i + 1)}
            aria-disabled={popped.includes(i)}
            onPointerDown={(e) => e.button === 0 && act.current.lean(i, true)}
            onPointerUp={() => act.current.lean(i, false)}
            onPointerLeave={(e) => e.buttons && act.current.lean(i, false)}
            onPointerCancel={() => act.current.lean(i, false)}
            onClick={() => popped.includes(i) || onPoppedChange([...popped, i])}
            style={{ left: at(i) - PITCH / 2, top: DOME_Y - 36, width: PITCH, height: 74 }}
            className="absolute touch-manipulation rounded-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#23262c]"
          />
        ))}
        <span role="status" className="absolute inset-x-0 bottom-0 grid h-[38px] place-items-center tabular-nums">
          <span key={left} className="ui-rise motion-reduce:animate-none">{children(left)}</span>
        </span>
      </div>
    </div>
  )
}
