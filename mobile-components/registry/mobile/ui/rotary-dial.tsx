"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface RotaryDialProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** The digits so far. */
  value: string
  onValueChange: (value: string) => void
  length?: number
  onComplete?: (value: string) => void
  label?: string
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]
const STOP = 126
const GAP = 27
const RING = 112
const hole = (i: number) => STOP - 60 - i * GAP
const turn = (i: number) => 46 + i * GAP
const spot = (angle: number, r = RING): [number, number] => [160 + Math.sin((angle * Math.PI) / 180) * r, 160 - Math.cos((angle * Math.PI) / 180) * r]
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
const WHEEL = circle(160, 160, 148) + DIGITS.map((_, i) => circle(...spot(hole(i)), 25)).join("")

/** A telephone dial for passcodes. Put a finger in a hole, take it round to the stop, let it whirr home. */
export function RotaryDial({ value, onValueChange, length = 4, onComplete, label = "Passcode", className, ...props }: RotaryDialProps) {
  const face = React.useRef<HTMLDivElement>(null)
  const wheel = React.useRef<SVGGElement>(null)
  const at = React.useRef({ angle: 0, frame: 0, click: 0 })
  const hold = React.useRef<{ i: number; last: number; armed: boolean } | null>(null)
  const quiet = React.useRef(false)
  const now = React.useRef(value)
  now.current = value

  const set = React.useCallback((angle: number) => {
    at.current.angle = angle
    wheel.current?.setAttribute("transform", `rotate(${angle} 160 160)`)
    const click = Math.floor(angle / GAP)
    if (click !== at.current.click) navigator.vibrate?.(4)
    at.current.click = click
  }, [])
  /** Turns at one speed, the way the spring and governor in a real one do. */
  const run = React.useCallback((goal: number, speed: number, then?: () => void) => {
    cancelAnimationFrame(at.current.frame)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(goal)
      return then?.()
    }
    let last = performance.now()
    const tick = (time: number) => {
      const step = (speed * (time - last)) / 1000
      last = time
      const left = goal - at.current.angle
      if (Math.abs(left) <= step) {
        set(goal)
        return then?.()
      }
      set(at.current.angle + Math.sign(left) * step)
      at.current.frame = requestAnimationFrame(tick)
    }
    at.current.frame = requestAnimationFrame(tick)
  }, [set])
  React.useEffect(() => () => cancelAnimationFrame(at.current.frame), [])

  function enter(i: number) {
    if (now.current.length >= length) return
    const next = now.current + DIGITS[i]
    now.current = next
    onValueChange(next)
    if (next.length === length) onComplete?.(next)
  }
  function dial(i: number) {
    if (now.current.length >= length || hold.current) return
    run(turn(i), 760, () => {
      enter(i)
      run(0, 420)
    })
  }
  const angleOf = (e: React.PointerEvent) => {
    const box = face.current!.getBoundingClientRect()
    return (Math.atan2(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY) * 180) / Math.PI
  }
  function release() {
    const from = hold.current
    if (!from) return
    hold.current = null
    if (at.current.angle > 4) {
      quiet.current = true
      setTimeout(() => (quiet.current = false))
    }
    if (from.armed) enter(from.i)
    if (at.current.angle > 0) run(0, 420)
  }

  return (
    <div
      data-slot="rotary-dial"
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        const i = DIGITS.indexOf(e.key)
        if (i >= 0) dial(i)
        if (e.key === "Backspace") onValueChange(value.slice(0, -1))
      }}
      className={cn("flex w-full max-w-80 flex-col items-center gap-7 text-foreground", className)}
      {...props}
    >
      <div aria-hidden="true" className="flex gap-3">
        {Array.from({ length }, (_, i) => (
          <span key={i} className={cn("grid h-14 w-11 place-items-center rounded-xl bg-current/10 text-2xl font-semibold tabular-nums", i === value.length && "ring-2 ring-current/40")}>
            {value[i] ? <span key={value[i]} className="ui-pop">{value[i]}</span> : null}
          </span>
        ))}
      </div>
      <span role="status" className="sr-only">{value.length} of {length} digits</span>
      <div ref={face} className="relative aspect-square w-full touch-none select-none rounded-full bg-neutral-100 text-neutral-950 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(0_0_0/0.08)]">
        {DIGITS.map((d, i) => {
          const [x, y] = spot(hole(i))
          return (
            <button
              key={d}
              type="button"
              aria-label={d}
              onPointerDown={(e) => {
                if (e.button !== 0 || value.length >= length) return
                cancelAnimationFrame(at.current.frame)
                e.currentTarget.setPointerCapture(e.pointerId)
                hold.current = { i, last: angleOf(e), armed: false }
              }}
              onPointerMove={(e) => {
                const from = hold.current
                if (!from) return
                const angle = angleOf(e)
                const step = ((angle - from.last + 540) % 360) - 180
                from.last = angle
                const next = Math.max(0, Math.min(turn(i), at.current.angle + step))
                set(next)
                if (next < turn(i) - 7 || from.armed) return
                from.armed = true
                navigator.vibrate?.(14)
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onClick={() => !quiet.current && dial(i)}
              style={{ left: `${x / 3.2}%`, top: `${y / 3.2}%` }}
              className="absolute grid aspect-square w-[15.6%] -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full text-xl font-semibold outline-none active:cursor-grabbing focus-visible:z-20 focus-visible:ring-4 focus-visible:ring-ring"
            >
              {d}
            </button>
          )
        })}
        <svg aria-hidden="true" viewBox="0 0 320 320" className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible">
          <g ref={wheel}>
            <path d={WHEEL} fillRule="evenodd" className="fill-neutral-900 stroke-white/10" />
            {DIGITS.map((d, i) => {
              const [x, y] = spot(hole(i))
              return <circle key={d} cx={x} cy={y} r="25" className="fill-none stroke-black/60" strokeWidth="2" />
            })}
            <circle cx="160" cy="160" r="66" className="fill-neutral-800" />
            {Array.from({ length: 12 }, (_, i) => {
              const [x, y] = spot(i * 30, 54)
              return <circle key={i} cx={x} cy={y} r="2.4" className="fill-white/30" />
            })}
          </g>
          <path d={`M${spot(STOP - 2, 152).join(" ")}L${spot(STOP - 6, 92).join(" ")}`} className="stroke-love" strokeWidth="9" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}
