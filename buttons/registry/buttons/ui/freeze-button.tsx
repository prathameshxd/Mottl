"use client"

import * as React from "react"
import { gsap } from "gsap"

import { cn } from "@/lib/utils"

export interface FreezeButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  frozen: boolean
  onFrozenChange: (frozen: boolean) => void
  offLabel: string
  onLabel: string
}

const W = 284
const H = 80
const ROUND = 20
/** How much has to be rubbed clear before the rest lets go. */
const ENOUGH = 0.42
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
/** One needle of ice: from, to, how wide, how bright, and when it grows. */
interface Needle { ax: number; ay: number; bx: number; by: number; wide: number; bright: number; born: number }

/** Frost grows the way ferns do: a stem, leaves at sixty degrees, and leaves on those. */
function grow(fromX: number, fromY: number) {
  const needles: Needle[] = []
  const fern = (x: number, y: number, angle: number, length: number, level: number, born: number) => {
    const steps = Math.max(2, Math.round(length / 3.4))
    let turn = angle
    for (let i = 0; i < steps; i++) {
      turn += gsap.utils.random(-0.07, 0.07)
      const reach = length / steps
      const [bx, by] = [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach]
      const k = i / steps
      needles.push({ ax: x, ay: y, bx, by, wide: [1.7, 1, 0.6][level] * (1 - k * 0.6), bright: [0.9, 0.62, 0.42][level], born })
      born += reach * 0.0052
      ;[x, y] = [bx, by]
      if (level < 2 && i > 0)
        for (const side of [-1, 1]) if (Math.random() < 0.86) fern(x, y, turn + side * gsap.utils.random(0.92, 1.1), length * (1 - k) * (level ? 0.34 : 0.42), level + 1, born)
      if (x < -6 || y < -6 || x > W + 6 || y > H + 6) return
    }
  }
  // It starts at the cold edge, first where you touched it.
  const seeds = 34
  for (let i = 0; i < seeds; i++) {
    const along = ((i + gsap.utils.random(-0.3, 0.3)) / seeds) * 2 * (W + H)
    const [x, y, angle] = along < W ? [along, 0, Math.PI / 2] : along < W + H ? [W, along - W, Math.PI] : along < 2 * W + H ? [2 * W + H - along, H, -Math.PI / 2] : [0, 2 * (W + H) - along, 0]
    fern(x, y, angle + gsap.utils.random(-0.6, 0.6), gsap.utils.random(34, 66), 0, Math.hypot(x - fromX, y - fromY) * 0.0009 + gsap.utils.random(0, 0.08))
  }
  for (let i = 0; i < 6; i++) fern(fromX, fromY, (i / 6) * Math.PI * 2 + 0.3, gsap.utils.random(26, 40), 0, 0)
  const end = Math.max(...needles.map((n) => n.born))
  for (const n of needles) n.born /= end
  return needles.sort((a, b) => a.born - b.born)
}

/** Freeze a card. Frost grows over it and locks it. Rub the ice off with a finger to use it again. */
export function FreezeButton({ frozen, onFrozenChange, offLabel, onLabel, className, ...props }: FreezeButtonProps) {
  const id = React.useId()
  const root = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(frozen)
  const act = React.useRef({ go: (_: boolean) => {}, rub: (_x: number, _y: number): boolean => false, rest: () => {} })
  const hand = React.useRef<{ x: number; y: number; moved: boolean; done: boolean } | null>(null)
  const touch = React.useRef({ x: W / 2, y: H / 2 })

  React.useLayoutEffect(() => {
    const el = root.current
    const canvas = el?.querySelector("canvas")
    const ink = canvas?.getContext("2d")
    if (!el || !canvas || !ink) return
    const all = <T extends Element>(name: string) => [...el.querySelectorAll<T>(`[data-${name}]`)]
    const icicles = all<SVGGElement>("icicle")
    const drops = all<SVGGElement>("drop")
    const sharp = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
    canvas.width = W * sharp
    canvas.height = H * sharp
    ink.scale(sharp, sharp)
    ink.lineCap = "round"
    const spot = (r: number, rgb: string, a: number) => {
      const c = document.createElement("canvas")
      c.width = c.height = r * 2
      const g = c.getContext("2d")!
      const fill = g.createRadialGradient(r, r, 0, r, r, r)
      fill.addColorStop(0, `rgba(${rgb},${a})`)
      fill.addColorStop(0.5, `rgba(${rgb},${a * 0.55})`)
      fill.addColorStop(1, `rgba(${rgb},0)`)
      g.fillStyle = fill
      g.fillRect(0, 0, r * 2, r * 2)
      return c
    }
    const haze = spot(20, "222,238,248", 0.042)
    const warm = spot(24, "0,0,0", 0.9)

    let needles: Needle[] = []
    let drawn = 0
    const frost = (upto: number) => {
      ink.globalCompositeOperation = "source-over"
      while (drawn < needles.length && needles[drawn].born <= upto) {
        const n = needles[drawn++]
        // Milky ice fills in behind the needles.
        if (drawn % 5 === 0) ink.drawImage(haze, n.bx - 20, n.by - 20)
        // Each needle has a shadow side, so the ice has a surface.
        for (const [color, off, wide] of [[`rgba(28,70,98,${n.bright * 0.34})`, 0.6, n.wide], [`rgba(247,252,255,${n.bright})`, 0, n.wide * 0.8]] as const) {
          ink.strokeStyle = color
          ink.lineWidth = wide
          ink.beginPath()
          ink.moveTo(n.ax + off, n.ay + off)
          ink.lineTo(n.bx + off, n.by + off)
          ink.stroke()
        }
      }
    }
    const clear = () => {
      ink.globalCompositeOperation = "source-over"
      ink.clearRect(0, 0, W, H)
      drawn = 0
    }
    // Which parts a finger has been over.
    const [cols, rows] = [24, 7]
    const wiped = new Set<number>()
    const s = { frost: shown.current ? 1 : 0, ice: shown.current ? 1 : 0, melt: 0 }
    const draw = () => {
      icicles.forEach((ice, i) => ice.setAttribute("transform", `translate(${ice.dataset.icicle} ${H - 2}) scale(${Math.min(1, s.ice * 1.6).toFixed(3)} ${gsap.utils.clamp(0, 1, s.ice * 1.5 - (i % 4) * 0.13).toFixed(3)})`))
    }

    const scope = gsap.context(() => {}, el)
    let story: gsap.core.Timeline | undefined
    let next = 0
    /** A bead of water. It waits, then runs down and falls. */
    const drip = (x: number, y: number) => {
      if (calm()) return
      const drop = drops[next++ % drops.length]
      scope.add(() => {
        gsap.killTweensOf(drop)
        gsap.timeline()
          .set(drop, { x, y, scale: 0.2, opacity: 1 })
          .to(drop, { scale: gsap.utils.random(0.7, 1.25), duration: 0.35, ease: "power2.out" })
          .to(drop, { y: H + 2, scaleY: 1.35, duration: gsap.utils.random(0.5, 1), ease: "power2.in" }, "+=" + gsap.utils.random(0.05, 0.5))
          .to(drop, { y: H + 62, scaleY: 1.6, duration: 0.34, ease: "power2.in" })
          .to(drop, { opacity: 0, duration: 0.12 }, "-=0.12")
      })
    }
    const run = (build: (tl: gsap.core.Timeline) => void) => {
      story?.kill()
      scope.add(() => {
        const tl = (story = gsap.timeline({ onUpdate: draw, defaults: { immediateRender: false } }))
        build(tl)
        if (calm()) {
          tl.progress(1)
          draw()
        }
      })
    }
    act.current = {
      go: (cold) => {
        if (cold) {
          clear()
          wiped.clear()
          needles = grow(touch.current.x, touch.current.y)
          run((tl) => {
            tl.fromTo(s, { frost: 0 }, { frost: 1, duration: 1.3, ease: "sine.in", onUpdate: () => frost(s.frost) }, 0)
              .fromTo(s, { ice: 0 }, { ice: 1, duration: 1.5, ease: "power2.out" }, 0.5)
              .to("[data-cold]", { opacity: 1, duration: 1.1, ease: "power1.in" }, 0)
              // It shivers, harder and harder, and then it is stuck.
              .to("[data-card]", { keyframes: { x: [0, 0.7, -0.9, 1.1, -1.3, 1.4, -1.5, 1.4, -1, 0] }, duration: 0.95, ease: "none" }, 0.15)
              .to("[data-card]", { scale: 0.975, duration: 0.07, ease: "power2.out" }, 1.12)
              .to("[data-card]", { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" }, 1.19)
              .to("[data-off]", { autoAlpha: 0, filter: "blur(4px)", duration: 0.35 }, 0.3)
              .fromTo("[data-set]", { autoAlpha: 0, filter: "blur(7px)", scale: 1.06 }, { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: 0.6, ease: "power2.out" }, 0.66)
              .fromTo("[data-gleam]", { xPercent: -160, opacity: 1 }, { xPercent: 560, duration: 0.85, ease: "power2.inOut" }, 1.15)
          })
          return
        }
        run((tl) => {
          tl.fromTo(s, { melt: 0 }, {
            melt: 1,
            duration: 0.85,
            ease: "none",
            onUpdate: () => {
              ink.globalCompositeOperation = "destination-out"
              for (let i = 0; i < 5; i++) ink.drawImage(warm, gsap.utils.random(-24, W - 24), gsap.utils.random(-24, H - 24))
              ink.fillStyle = `rgba(0,0,0,${0.02 + s.melt * 0.16})`
              ink.fillRect(0, 0, W, H)
            },
            onComplete: clear,
          }, 0)
            .to(s, { ice: 0, duration: 0.75, ease: "power2.in" }, 0)
            .to("[data-cold]", { opacity: 0, duration: 0.7 }, 0)
            .to("[data-set]", { autoAlpha: 0, filter: "blur(4px)", duration: 0.25 }, 0)
            .fromTo("[data-off]", { autoAlpha: 0, filter: "blur(4px)" }, { autoAlpha: 1, filter: "blur(0px)", duration: 0.5 }, 0.3)
            .to("[data-card]", { x: 0, scale: 1, duration: 0.2 }, 0)
        })
        for (let i = 0; i < 9; i++) drip(gsap.utils.random(18, W - 18), gsap.utils.random(14, H - 16))
      },
      rub: (x, y) => {
        // A warm finger clears the ice along its way.
        story?.progress(1)
        const from = hand.current ?? { x, y }
        const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 5))
        ink.globalCompositeOperation = "destination-out"
        for (let i = 1; i <= steps; i++) {
          const [px, py] = [from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps]
          ink.drawImage(warm, px - 24, py - 24)
          for (let cx = 0; cx < cols; cx++)
            for (let cy = 0; cy < rows; cy++) if (Math.hypot(((cx + 0.5) / cols) * W - px, ((cy + 0.5) / rows) * H - py) < 17) wiped.add(cy * cols + cx)
        }
        if (Math.random() < steps * 0.07) drip(x + gsap.utils.random(-12, 12), y + 6)
        return wiped.size / (cols * rows) > ENOUGH
      },
      // Left alone, it freezes over again.
      rest: () => {
        if (!wiped.size) return
        wiped.clear()
        needles = grow(W / 2, H / 2)
        drawn = 0
        run((tl) => tl.fromTo(s, { frost: 0 }, { frost: 1, duration: 1.4, ease: "power1.in", onUpdate: () => frost(s.frost) }, 0.5))
      },
    }
    if (shown.current) {
      needles = grow(W / 2, H / 2)
      frost(1)
    }
    gsap.set(el.querySelectorAll("[data-off]"), { autoAlpha: shown.current ? 0 : 1 })
    gsap.set(el.querySelectorAll("[data-set]"), { autoAlpha: shown.current ? 1 : 0 })
    gsap.set(el.querySelectorAll("[data-cold]"), { opacity: shown.current ? 1 : 0 })
    draw()
    return () => {
      story?.kill()
      scope.revert()
    }
  }, [])

  React.useEffect(() => {
    if (shown.current === frozen) return
    shown.current = frozen
    act.current.go(frozen)
  }, [frozen])

  const drop = () => {
    const h = hand.current
    if (h?.moved && !h.done) act.current.rest()
  }
  const place = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  return (
    <button
      ref={root}
      type="button"
      data-slot="freeze-button"
      aria-pressed={frozen}
      aria-label={frozen ? onLabel : offLabel}
      onPointerDown={(e) => {
        hand.current = null
        if (e.button) return
        touch.current = place(e)
        if (!frozen) return
        hand.current = { ...touch.current, moved: false, done: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const h = hand.current
        if (!h || h.done) return
        const at = place(e)
        if (!h.moved && Math.hypot(at.x - h.x, at.y - h.y) < 6) return
        h.moved = true
        const enough = act.current.rub(at.x, at.y)
        Object.assign(h, at)
        if (!enough) return
        h.done = true
        onFrozenChange(false)
      }}
      onPointerUp={drop}
      onPointerCancel={() => {
        drop()
        hand.current = null
      }}
      onClick={() => {
        const dragged = hand.current?.moved
        hand.current = null
        if (!dragged) onFrozenChange(!frozen)
      }}
      style={{ width: W, height: H, borderRadius: ROUND, touchAction: frozen ? "none" : "manipulation" }}
      className={cn("relative isolate mb-6 inline-block select-none text-[17px] font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
      {...props}
    >
      <span data-card="" className="absolute inset-0 block">
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id={`${id}-ice`}><stop stopColor="#8fb7cc" stopOpacity="0.9" /><stop offset="0.28" stopColor="#fbfeff" stopOpacity="0.95" /><stop offset="0.55" stopColor="#c3deeb" stopOpacity="0.72" /><stop offset="1" stopColor="#7ba6bf" stopOpacity="0.88" /></linearGradient>
            <radialGradient id={`${id}-water`} cx="0.5" cy="0.35" r="0.7"><stop stopColor="#eefaff" stopOpacity="0.35" /><stop offset="0.7" stopColor="#bfe0ee" stopOpacity="0.5" /><stop offset="1" stopColor="#4f8199" stopOpacity="0.75" /></radialGradient>
          </defs>
          <g className="[filter:drop-shadow(0_3px_3px_rgb(20_50_70/0.3))]">
            {[[24, 15, 4.2], [40, 27, 5.2], [57, 12, 3.6], [86, 20, 4.4], [103, 10, 3.2], [139, 17, 4], [157, 31, 5.6], [174, 14, 3.8], [206, 22, 4.6], [222, 11, 3.4], [248, 26, 5], [263, 13, 3.6]].map(([x, long, wide]) => (
              <g key={x} data-icicle={x} transform="scale(0)">
                <path d={`M${-wide} 0C${-wide * 0.62} ${long * 0.34} ${-wide * 0.3} ${long * 0.7} 0 ${long}C${wide * 0.3} ${long * 0.7} ${wide * 0.62} ${long * 0.34} ${wide} 0Z`} fill={`url(#${id}-ice)`} />
                <path d={`M${-wide * 0.36} 1.5Q${-wide * 0.3} ${long * 0.4} -0.3 ${long * 0.74}`} fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.9" />
              </g>
            ))}
          </g>
        </svg>
        <span className="absolute inset-0 overflow-hidden rounded-[inherit] bg-[linear-gradient(112deg,#2f7f86,#1c5b68_46%,#123f4d)] shadow-[0_2px_3px_rgb(10_40_50/0.3),0_18px_26px_-10px_rgb(10_40_50/0.5)]" style={{ borderRadius: ROUND }}>
          <span className="absolute inset-0 bg-[linear-gradient(112deg,transparent_22%,rgb(255_255_255/0.16)_36%,transparent_47%,transparent_66%,rgb(255_255_255/0.08)_78%,transparent_88%)]" />
          {/* The chip. */}
          <svg aria-hidden="true" width="34" height="26" viewBox="0 0 34 26" className="absolute left-[18px] top-[27px] overflow-visible [filter:drop-shadow(0_1px_1px_rgb(0_20_28/0.45))]">
            <defs><linearGradient id={`${id}-chip`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fbeec0" /><stop offset="0.45" stopColor="#dcb764" /><stop offset="0.7" stopColor="#f3d994" /><stop offset="1" stopColor="#b28a3a" /></linearGradient></defs>
            <rect width="34" height="26" rx="5.5" fill={`url(#${id}-chip)`} />
            <path d="M0 8.5H11M0 17.5H11M23 8.5H34M23 17.5H34M11 0V26M23 0V26M11 13H23" stroke="#7d5c1e" strokeWidth="0.8" opacity="0.6" fill="none" />
            <rect x="0.5" y="0.5" width="33" height="25" rx="5" fill="none" stroke="#fff" strokeWidth="0.8" opacity="0.5" />
          </svg>
          <span data-cold="" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(196_224_238/0.42),rgb(134_184_208/0.34))] opacity-0" />
          <canvas className="absolute inset-0 size-full" />
          <span data-gleam="" className="absolute inset-y-0 left-0 w-16 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.6),transparent)] opacity-0 blur-[3px]" />
          <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_1.5px_1px_rgb(255_255_255/0.45),inset_0_-6px_10px_-3px_rgb(0_25_35/0.4)]" />
        </span>
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i} data-drop="" opacity="0">
              <path d="M0 -4.6C1.6 -2.2 3 -0.4 3 1.4A3 3 0 0 1 -3 1.4C-3 -0.4 -1.6 -2.2 0 -4.6Z" fill={`url(#${id}-water)`} />
              <ellipse cx="-0.9" cy="0.2" rx="0.7" ry="1.1" fill="#fff" opacity="0.95" />
            </g>
          ))}
        </svg>
        <span data-off="" className="absolute inset-y-0 left-[60px] right-4 grid place-items-center">{offLabel}</span>
        <span data-set="" className="invisible absolute inset-y-0 left-[60px] right-4 grid place-items-center text-[#0f3b4b] [text-shadow:0_0_7px_rgb(240_250_255/0.95),0_0_2px_rgb(240_250_255/0.9)]">{onLabel}</span>
      </span>
    </button>
  )
}
