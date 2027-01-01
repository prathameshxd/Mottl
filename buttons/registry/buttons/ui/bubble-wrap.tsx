"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface WrappedItem {
  id: string
  /** What popping it does, for screen readers, such as "Clear the message from Asha". */
  label: string
  /** What lies under the plastic: an icon or initials. */
  icon: React.ReactNode
}
export interface BubbleWrapProps extends Omit<React.ComponentProps<"div">, "children"> {
  items: WrappedItem[]
  /** The ids that are popped. */
  popped: string[]
  onPoppedChange: (popped: string[]) => void
  /** What shows once every bubble is popped. */
  children: React.ReactNode
  /** Bubbles in the long rows. The rows between have one less. */
  across?: number
}

const PITCH = 62
const ROW = 55
const SIZE = 56
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const jitter = (n: number) => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5453
  return x - Math.floor(x)
}
/** A popped bubble is a flat bag of creases, and no two are alike. */
const creases = (seed: number) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + jitter(seed * 7 + i) * 0.6
    const [x, y] = [Math.cos(a), Math.sin(a)]
    const [from, to] = [24.5 - jitter(seed + i * 5) * 7, i % 3 ? 6 + jitter(seed * 3 + i) * 12 : -9 - jitter(seed * 3 + i) * 7]
    const bend = (jitter(seed * 13 + i) - 0.5) * 30
    return `M${(x * from).toFixed(1)} ${(y * from).toFixed(1)}Q${(x * ((from + to) / 2) - y * bend).toFixed(1)} ${(y * ((from + to) / 2) + x * bend).toFixed(1)} ${(x * to).toFixed(1)} ${(y * to).toFixed(1)}`
  })

/** Clear a few things at once. Each one is under a bubble: pop them one by one, or run a finger over the lot. */
export function BubbleWrap({ items, popped, onPoppedChange, children, across = 4, className, ...props }: BubbleWrapProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const shown = React.useRef(popped)
  const act = React.useRef({ show: (_: string[]) => {}, dent: (_n: number, _down: boolean) => {} })
  const hand = React.useRef<{ x: number; y: number; moved: boolean; popped: string[] } | null>(null)
  const spots = items.map((_, i) => {
    const pair = Math.floor(i / (across * 2 - 1))
    const k = i % (across * 2 - 1)
    const second = k >= across
    return { x: 12 + PITCH / 2 + (second ? (k - across + 0.5) * PITCH : k * PITCH), y: 12 + SIZE / 2 + (pair * 2 + (second ? 1 : 0)) * ROW }
  })
  const W = across * PITCH + 24
  const H = Math.max(...spots.map((s) => s.y)) + SIZE / 2 + 12
  const ids = items.map((i) => i.id).join(" ")
  const empty = items.every((i) => popped.includes(i.id))

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const order = ids.split(" ")
    const all = (name: string) => [...el.querySelectorAll<HTMLElement>(`[data-${name}]`)]
    const [airs, flats, unders] = [all("air"), all("flat"), all("under")]
    const [sheet, done] = [el.querySelector("[data-sheet]")!, el.querySelector("[data-done]")!]
    const scope = gsap.context(() => {}, el)
    const gone = (i: number) => shown.current.includes(order[i])
    gsap.set(airs, { scale: 1, opacity: (i) => (gone(i) ? 0 : 1) })
    gsap.set(flats, { opacity: (i) => (gone(i) ? 1 : 0) })
    gsap.set(unders, { opacity: (i) => (gone(i) ? 0 : 1), scale: 1.12 })
    const settled = order.every((_, i) => gone(i))
    gsap.set(done, { autoAlpha: settled ? 1 : 0 })
    act.current = {
      dent: (i, down) => {
        if (gone(i) || calm()) return
        scope.add(() => gsap.to(airs[i], { scaleX: down ? 1.05 : 1, scaleY: down ? 0.88 : 1, duration: down ? 0.1 : 0.5, ease: down ? "power2.out" : "elastic.out(1.2, 0.35)", overwrite: true }))
      },
      show: (next) => {
        const fresh = order.map((_, i) => i).filter((i) => next.includes(order[i]) && !gone(i))
        const back = order.map((_, i) => i).filter((i) => !next.includes(order[i]) && gone(i))
        shown.current = next
        if (!fresh.length && !back.length) return
        const still = calm()
        scope.add(() => {
          for (const i of fresh) {
            gsap.killTweensOf([airs[i], flats[i], unders[i]])
            if (still) {
              gsap.set([airs[i], unders[i]], { opacity: 0 })
              gsap.set(flats[i], { opacity: 1, scale: 1 })
              continue
            }
            const away = gsap.utils.random(-14, 14)
            gsap.timeline()
              // Full of air, and then it is not.
              .to(airs[i], { scaleX: 1.13, scaleY: 0.8, duration: 0.05, ease: "power2.in" }, 0)
              .set(airs[i], { opacity: 0 }, 0.05)
              .set(flats[i], { opacity: 1 }, 0.05)
              .fromTo(flats[i], { scale: 1.2, rotation: away }, { scale: 1, rotation: 0, duration: 0.55, ease: "elastic.out(1.2, 0.35)", immediateRender: false }, 0.05)
              .to(unders[i], { scale: 0.86, duration: 0.07, ease: "power2.out" }, 0.04)
              .to(unders[i], { scale: 1.5, opacity: 0, filter: "blur(5px)", duration: 0.42, ease: "power2.out" }, 0.13)
              .set(unders[i], { filter: "none" })
            // The ones around it feel it, the near ones most.
            airs.forEach((air, n) => {
              if (n === i || next.includes(order[n])) return
              const [dx, dy] = [spots[n].x - spots[i].x, spots[n].y - spots[i].y]
              const near = Math.max(0, 1 - Math.hypot(dx, dy) / 190)
              if (!near) return
              const far = Math.hypot(dx, dy)
              gsap.timeline({ delay: 0.03 + far * 0.0006, overwrite: true })
                .to(air, { x: (dx / far) * near * 6, y: (dy / far) * near * 6, scaleX: 1 - near * 0.1, scaleY: 1 + near * 0.08, duration: 0.07, ease: "power2.out" })
                .to(air, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1.2, 0.3)" })
            })
            gsap.timeline()
              .to(sheet, { rotation: ((spots[i].x - W / 2) / W) * 2.4, y: 2.5, duration: 0.06, ease: "power2.out", overwrite: true })
              .to(sheet, { rotation: 0, y: 0, duration: 0.8, ease: "elastic.out(1.1, 0.32)" })
          }
          back.forEach((i, n) => {
            const late = still ? 0 : n * 0.05
            const time = still ? 0 : 1
            gsap.killTweensOf([airs[i], flats[i], unders[i]])
            gsap.to(flats[i], { opacity: 0, duration: 0.15 * time, delay: late })
            gsap.fromTo(unders[i], { opacity: 0, scale: 0.6, filter: "none" }, { opacity: 1, scale: 1.12, duration: 0.4 * time, ease: "back.out(2)", delay: late })
            gsap.fromTo(airs[i], { opacity: 1, scale: 0, x: 0, y: 0 }, { scale: 1, duration: 0.8 * time, ease: "elastic.out(1, 0.42)", delay: late })
          })
          const over = order.every((d) => next.includes(d))
          gsap.to(done, { autoAlpha: over ? 1 : 0, scale: over ? 1 : 0.9, filter: over ? "blur(0px)" : "blur(5px)", duration: still ? 0 : over ? 0.5 : 0.15, delay: still || !over ? 0 : 0.32, ease: "power2.out", overwrite: true })
          gsap.to(flats, { filter: over ? "opacity(0.38)" : "opacity(1)", duration: still ? 0 : 0.4, delay: still || !over ? 0 : 0.3 })
        })
      },
    }
    return () => scope.revert()
    // The places only change with the items.
  }, [ids, across])

  React.useEffect(() => act.current.show(popped), [popped])

  /** Pops every bubble between the last point and this one, so a quick finger misses none. */
  const sweep = (e: React.PointerEvent) => {
    const h = hand.current!
    const box = root.current!.getBoundingClientRect()
    const [ax, ay] = [h.x - box.left, h.y - box.top]
    const [dx, dy] = [e.clientX - h.x, e.clientY - h.y]
    ;[h.x, h.y] = [e.clientX, e.clientY]
    const hit = items.filter((item, i) => {
      const { x, y } = spots[i]
      const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
      return !h.popped.includes(item.id) && Math.hypot(x - ax - dx * along, y - ay - dy * along) < SIZE * 0.44
    })
    if (!hit.length) return
    h.popped = [...h.popped, ...hit.map((i) => i.id)]
    onPoppedChange(h.popped)
  }
  return (
    <div
      ref={root}
      role="group"
      data-slot="bubble-wrap"
      onPointerDown={(e) => {
        hand.current = e.button ? null : { x: e.clientX, y: e.clientY, moved: false, popped }
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h) return
        if (!e.buttons) return void (hand.current = null)
        if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 10) return
        h.moved = true
        sweep(e)
      }}
      onPointerCancel={() => (hand.current = null)}
      style={{ width: W, height: H }}
      className={cn("relative isolate inline-block touch-pan-y select-none text-[17px] font-medium text-[#3b2600]", className)}
      {...props}
    >
      <div data-sheet="" className="absolute inset-0">
        {/* What is being wrapped, and the plastic over it. */}
        <span className="absolute inset-0 rounded-[22px] bg-[linear-gradient(170deg,#ffcf5c,#f3b02b_55%,#dd9412)] shadow-[inset_0_1.5px_1px_rgb(255_246_214/0.9),inset_0_-5px_10px_-3px_rgb(120_66_0/0.45),0_2px_3px_rgb(90_54_0/0.25),0_18px_26px_-10px_rgb(90_54_0/0.5)]" />
        <span className="absolute inset-0 rounded-[22px] bg-[linear-gradient(115deg,rgb(255_255_255/0.28)_8%,transparent_24%,rgb(255_255_255/0.12)_52%,transparent_64%,rgb(255_255_255/0.2)_92%)]" />
        {/* The edge, where the two sheets are sealed. */}
        <span className="absolute inset-[5px] rounded-[17px] border border-white/55 shadow-[0_1px_1px_rgb(140_84_0/0.35),inset_0_1px_1px_rgb(140_84_0/0.25)]" />
        {items.map((item, i) => {
          const marks = creases(i + 1)
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-disabled={popped.includes(item.id)}
              onPointerDown={(e) => {
                // Let go of the pointer, so a finger can run on to the next one.
                if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
                if (e.button === 0) act.current.dent(i, true)
              }}
              onPointerUp={() => act.current.dent(i, false)}
              onPointerLeave={() => act.current.dent(i, false)}
              onPointerCancel={() => act.current.dent(i, false)}
              onClick={() => popped.includes(item.id) || hand.current?.popped.includes(item.id) || onPoppedChange([...popped, item.id])}
              style={{ left: spots[i].x - SIZE / 2, top: spots[i].y - SIZE / 2, width: SIZE, height: SIZE }}
              className="absolute grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#3b2600]"
            >
              <span data-under="" aria-hidden="true" className="grid place-items-center">{item.icon}</span>
              <svg data-flat="" aria-hidden="true" viewBox="-28 -28 56 56" className="absolute inset-0 size-full overflow-visible opacity-0">
                <circle r="25" fill="#fff" fillOpacity="0.13" stroke="#fff" strokeOpacity="0.55" strokeWidth="1" />
                <path d="M-25 0A25 25 0 0 0 25 0" fill="none" stroke="#7a4700" strokeOpacity="0.28" strokeWidth="1.2" />
                {marks.map((d) => <path key={d} d={d} fill="none" stroke="#7a4700" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" transform="translate(0.8 1.1)" />)}
                {marks.map((d) => <path key={d} d={d} fill="none" stroke="#fff" strokeOpacity="0.62" strokeWidth="1.3" strokeLinecap="round" />)}
              </svg>
              <svg data-air="" aria-hidden="true" viewBox="-28 -28 56 56" className="absolute inset-0 size-full overflow-visible">
                <ellipse cx="1.5" cy="6.5" rx="25" ry="23.5" fill="#6b3d00" opacity="0.36" filter={`url(#${id}-far)`} />
                <circle r="26" fill={`url(#${id}-body)`} />
                <circle r="25.3" fill="none" stroke="#fff" strokeOpacity="0.62" strokeWidth="1.1" />
                {/* Light from the window goes in at the top, and comes together at the bottom. */}
                <path d="M-17.5 11.5A21 21 0 0 0 17.5 11.5Q0 21.5 -17.5 11.5Z" fill="#fff" opacity="0.62" filter={`url(#${id}-near)`} />
                <path d="M-19.5 -4.5A20 20 0 0 1 -3.5 -19.8Q-4 -13.5 -8.5 -10.2T-19.5 -4.5Z" fill="#fff" opacity="0.96" filter={`url(#${id}-near)`} />
                <circle cx="12.5" cy="-14" r="2" fill="#fff" opacity="0.85" filter={`url(#${id}-near)`} />
              </svg>
            </button>
          )
        })}
        <span data-done="" role="status" className="invisible pointer-events-none absolute inset-0 grid place-items-center text-xl font-semibold tracking-[-0.02em]">{empty ? children : null}</span>
      </div>
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          <radialGradient id={`${id}-body`} cx="0.5" cy="0.44" r="0.56"><stop stopColor="#fff" stopOpacity="0.05" /><stop offset="0.66" stopColor="#fff" stopOpacity="0.14" /><stop offset="0.88" stopColor="#8a5200" stopOpacity="0.22" /><stop offset="1" stopColor="#fff" stopOpacity="0.5" /></radialGradient>
          <filter id={`${id}-near`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.7" /></filter>
          <filter id={`${id}-far`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6" /></filter>
        </defs>
      </svg>
    </div>
  )
}
