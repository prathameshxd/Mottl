"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface BillboardItem {
  id: string
  title: string
  /** The address of a picture. Each slat cuts its own strip from it. */
  src: string
  /** The part to keep in view when it is cropped, such as "50% 30%". */
  focus?: string
}

export interface BillboardProps {
  label: string
  items: BillboardItem[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

const wrap = (n: number, by: number) => ((n % by) + by) % by
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))

/**
 * The kind of roadside sign that turns. Every slat is a prism with three sides,
 * and they turn in a wave that starts where you touched it.
 */
export function Billboard({ label, items, value, onValueChange, className }: BillboardProps) {
  const board = React.useRef<HTMLDivElement>(null)
  const prisms = React.useRef<(HTMLDivElement | null)[]>([])
  const [slats, setSlats] = React.useState(14)
  const count = items.length
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const turn = React.useRef(at)
  const engine = React.useRef({ to: (_turn: number, _x: number) => {}, pull: (_by: number, _x: number) => {} })
  const list = React.useRef(items)
  list.current = items

  React.useLayoutEffect(() => {
    const el = board.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const angle = new Float32Array(slats).fill(turn.current)
    const speed = new Float32Array(slats)
    const goal = new Float32Array(slats).fill(turn.current)
    const due = new Float64Array(slats)
    const next = new Float32Array(slats).fill(turn.current)
    let hover = -1
    let lean = 0
    let frame = 0
    let last = 0
    let width = 0

    const draw = () => {
      for (let i = 0; i < slats; i++) {
        const prism = prisms.current[i]
        if (!prism) continue
        const near = hover >= 0 ? Math.exp(-(((i + 0.5) / slats - hover) ** 2) / 0.012) * lean : 0
        const a = angle[i] + near * 0.09 * ((i + 0.5) / slats < hover ? 1 : -1)
        const face = width / slats
        prism.style.transform = `translateZ(${-face / (2 * Math.sqrt(3))}px) rotateY(${-a * 120}deg)`
        const whole = Math.round(a)
        for (let f = 0; f < 3; f++) {
          const side = prism.children[f] as HTMLElement
          // Which picture this side carries. It changes only while the side is turned away.
          const n = whole + (wrap(f - whole + 1, 3) - 1)
          const item = list.current[wrap(n, count)]
          const image = side.firstElementChild as HTMLImageElement
          if (item && side.dataset.id !== item.id) {
            side.dataset.id = item.id
            image.src = item.src
            image.style.objectPosition = item.focus ?? "center"
          }
          ;(side.lastElementChild as HTMLElement).style.opacity = String(clamp(Math.abs(n - a) * 1.15, 0, 0.85))
        }
      }
    }
    const loop = (now: number) => {
      const time = Math.min(0.034, (now - last) / 1000)
      last = now
      let busy = false
      for (let i = 0; i < slats; i++) {
        if (now >= due[i]) goal[i] = next[i]
        else busy = true
        for (let k = 0; k < 3; k++) {
          speed[i] += ((goal[i] - angle[i]) * 130 - speed[i] * 13) * (time / 3)
          angle[i] += speed[i] * (time / 3)
        }
        if (Math.abs(speed[i]) > 0.004 || Math.abs(goal[i] - angle[i]) > 0.001) busy = true
        else angle[i] = goal[i]
      }
      const want = hover >= 0 ? 1 : 0
      lean += (want - lean) * Math.min(1, time * 10)
      if (Math.abs(want - lean) > 0.01) busy = true
      draw()
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (calm.matches) {
        goal.set(next)
        angle.set(next)
        speed.fill(0)
        return draw()
      }
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    engine.current = {
      to(where, x) {
        const now = performance.now()
        for (let i = 0; i < slats; i++) {
          next[i] = where
          due[i] = now + Math.abs((i + 0.5) / slats - x) * 620
        }
        wake()
      },
      // Slats near the finger turn first, and the rest follow as it moves on.
      pull(by, x) {
        for (let i = 0; i < slats; i++) {
          due[i] = 0
          next[i] = turn.current + Math.sign(by) * clamp(Math.abs(by) * 1.7 - Math.abs((i + 0.5) / slats - x) * 0.8)
        }
        wake()
      },
    }
    const measure = () => {
      width = el.clientWidth
      if (!width) return
      el.style.setProperty("--board", `${width}px`)
      const fit = Math.round(clamp(width / 46, 9, 20))
      if (fit !== slats) setSlats(fit)
      draw()
    }
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(el)
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons || calm.matches) return
      const box = el.getBoundingClientRect()
      hover = (e.clientX - box.left) / box.width
      draw()
      wake()
    }
    const leave = () => {
      hover = -1
      wake()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    el.addEventListener("pointerdown", leave)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("pointerdown", leave)
    }
  }, [slats, count])

  React.useEffect(() => {
    const by = Math.round(wrap(at - turn.current + count / 2, count) - count / 2)
    if (by) engine.current.to((turn.current += by), 0)
  }, [at, count])

  const go = (by: number, x: number) => {
    turn.current += by
    engine.current.to(turn.current, x)
    const next = items[wrap(turn.current, count)]
    if (by && next) onValueChange(next.id)
  }
  const across = (x: number) => {
    const box = board.current!.getBoundingClientRect()
    return clamp((x - box.left) / box.width)
  }
  const pulled = (dx: number) => clamp(-dx / ((board.current?.clientWidth ?? 1) * 0.6), -1, 1)
  useDrag(board, {
    axis: "x",
    move: (d) => engine.current.pull(pulled(d.dx), across(d.x)),
    end: (d) => {
      const far = pulled(d.dx)
      go(Math.abs(far) > 0.3 || Math.abs(d.vx) > 400 ? Math.sign(far) : 0, across(d.x))
    },
  })

  return (
    <div data-slot="billboard" className={cn("relative w-full", className)}>
      <div aria-hidden="true" className="absolute inset-x-[9%] -top-5 flex justify-around">
        {[0, 1, 2].map((n) => (
          <span key={n} className="relative h-7 w-[3px] bg-[#3a3a3c]"><span className="absolute -left-[13px] -top-1 h-[9px] w-7 rounded-t-full rounded-b-[3px] bg-[#3a3a3c] shadow-[0_3px_9px_2px_rgb(255_240_205/0.75)]" /></span>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={at + 1}
        aria-valuetext={`${items[at]?.title}, ${at + 1} of ${count}`}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
          if (!by) return
          e.preventDefault()
          go(by, by > 0 ? 1 : 0)
        }}
        onClick={(e) => go(1, across(e.clientX))}
        className="relative z-10 cursor-pointer touch-pan-y select-none rounded-[10px] bg-[#262628] p-[7px] shadow-[0_30px_50px_-26px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.2)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-[10px]"
      >
        <div ref={board} className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-[#070707] sm:aspect-[2/1]">
          <div aria-hidden="true" className="absolute inset-0 flex">
            {Array.from({ length: slats }, (_, i) => (
              <div key={i} className="h-full flex-1 [perspective:900px]">
                <div ref={(el) => void (prisms.current[i] = el)} className="relative size-full [transform-style:preserve-3d]">
                  {[0, 1, 2].map((f) => (
                    <div key={f} className="absolute inset-0 overflow-hidden [backface-visibility:hidden]" style={{ transform: `rotateY(${f * 120}deg) translateZ(calc(var(--board) / ${slats * 2 * Math.sqrt(3)}))` }}>
                      <img alt="" draggable={false} className="absolute top-0 h-full w-[var(--board)] max-w-none object-cover" style={{ left: `calc(var(--board) / ${-slats} * ${i})` }} />
                      <span className="absolute inset-0 bg-linear-to-r from-white/25 via-transparent to-black/30 opacity-45" />
                      <span className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_18%_60%_at_20%_-8%,rgb(255_240_205/0.4),transparent),radial-gradient(ellipse_18%_60%_at_50%_-8%,rgb(255_240_205/0.4),transparent),radial-gradient(ellipse_18%_60%_at_80%_-8%,rgb(255_240_205/0.4),transparent)]" />
        </div>
      </div>
      <div aria-hidden="true" className="mx-[16%] flex h-16 justify-between sm:h-20">
        {[0, 1].map((n) => <span key={n} className="h-full w-4 bg-linear-to-r from-[#55555a] via-[#3a3a3d] to-[#1f1f21]" />)}
      </div>
    </div>
  )
}
