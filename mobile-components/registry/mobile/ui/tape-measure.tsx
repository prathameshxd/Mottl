"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface TapeMeasureProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  value: number
  onValueChange: (value: number) => void
  max?: number
  step?: number
  unit?: string
  label?: string
}

const CASE = 108

/** Pull the tape to pick a number. It locks where you stop. Press the case and it whips back in. */
export function TapeMeasure({ value, onValueChange, max = 20, step = 0.5, unit = "cm", label = "Length", className, ...props }: TapeMeasureProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const tape = React.useRef<HTMLDivElement>(null)
  const hook = React.useRef<HTMLDivElement>(null)
  const body = React.useRef<HTMLButtonElement>(null)
  const hold = React.useRef<number | null>(null)
  const last = React.useRef(value)
  const [scale, setScale] = React.useState(10)
  const px = React.useRef(10)

  const out = useSpring((x, speed) => {
    const long = Math.max(0, x)
    if (!tape.current || !hook.current) return
    tape.current.style.width = `${long}px`
    // Steel tape shivers when it moves fast and droops when it is long.
    const shake = Math.sin(performance.now() / 14) * Math.min(5, Math.abs(speed) / 500)
    const droop = (long / (px.current * max)) ** 3 * 2.2
    tape.current.style.transform = `rotate(${droop}deg) translateY(${shake}px)`
    hook.current.style.transform = `translate(${long}px, ${long * Math.sin((droop * Math.PI) / 180) + shake}px)`
  }, { stiffness: 190, damping: 24 })

  React.useLayoutEffect(() => {
    const watch = new ResizeObserver(() => {
      px.current = Math.max(4, (root.current!.clientWidth - CASE - 34) / max)
      setScale(px.current)
      out.set(last.current * px.current)
    })
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [max, out])
  React.useEffect(() => {
    last.current = value
    if (hold.current === null) out.to(value * px.current)
  }, [value, out])

  const change = (next: number) => {
    const clean = Math.round(Math.max(0, Math.min(max, next)) / step) * step
    const tidy = Number(clean.toFixed(4))
    if (tidy === last.current) return
    last.current = tidy
    navigator.vibrate?.(3)
    onValueChange(tidy)
  }
  function whip() {
    if (!last.current) return
    const far = last.current * px.current
    last.current = 0
    onValueChange(0)
    out.to(0, -far * 7)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    body.current?.animate([{ transform: "none" }, { transform: "translateX(-9px) rotate(-5deg)" }, { transform: "translateX(4px) rotate(2deg)" }, { transform: "none" }], { duration: 420, delay: 130, easing: "ease-out" })
    setTimeout(() => navigator.vibrate?.(25), 140)
  }
  function release() {
    if (hold.current === null) return
    hold.current = null
    out.to(last.current * px.current)
  }

  return (
    <div ref={root} data-slot="tape-measure" className={cn("relative h-36 w-full select-none", className)} {...props}>
      <div className="absolute top-[74px] h-10" style={{ left: CASE - 6, right: 0 }}>
        <div ref={tape} aria-hidden="true" className="absolute inset-y-0 left-0 origin-left overflow-hidden rounded-r-[2px] bg-[linear-gradient(#ffe14a,#ffcf1c_45%,#f0b500)] text-neutral-950 shadow-[0_10px_14px_-8px_rgb(0_0_0/0.5)]">
          <div className="absolute inset-y-0 right-0" style={{ width: max * scale }}>
            <span className="absolute inset-x-0 top-0 h-2.5 bg-[image:linear-gradient(to_left,currentColor_1.5px,transparent_1.5px)] bg-right" style={{ backgroundSize: `${scale}px 100%` }} />
            <span className="absolute inset-x-0 top-0 h-5 bg-[image:linear-gradient(to_left,currentColor_2px,transparent_2px)] bg-right" style={{ backgroundSize: `${scale * 5}px 100%` }} />
            {Array.from({ length: Math.floor(max / 5) }, (_, i) => (
              <span key={i} style={{ right: (i + 1) * 5 * scale }} className="absolute bottom-0.5 translate-x-1/2 text-[13px] font-bold leading-none">{(i + 1) * 5}</span>
            ))}
          </div>
        </div>
        <div
          ref={hook}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value} ${unit}`}
          onKeyDown={(e) => {
            const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key]
            if (by) change(last.current + by)
            else if (e.key === "Home") whip()
            else if (e.key === "End") change(max)
            else return
            e.preventDefault()
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            hold.current = e.clientX - out.value
          }}
          onPointerMove={(e) => {
            if (hold.current === null) return
            const far = e.clientX - hold.current
            const end = max * px.current
            out.set(far > end ? end + 14 * (1 - Math.exp((end - far) / 40)) : Math.max(0, far))
            change(far / px.current)
          }}
          onPointerUp={release}
          onPointerCancel={release}
          className="group absolute -inset-y-3 -left-3 w-12 cursor-ew-resize touch-none outline-none"
        >
          <span className="absolute left-3 top-2.5 h-12 w-2.5 rounded-[3px] bg-[linear-gradient(90deg,#8b8d90,#e9eaec_45%,#9a9c9f)] shadow-[0_6px_10px_-4px_rgb(0_0_0/0.6)] group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2" />
        </div>
      </div>
      <button
        ref={body}
        type="button"
        onClick={whip}
        aria-label={`${value} ${unit}. Let the tape go`}
        style={{ width: CASE }}
        className="absolute bottom-3 left-0 h-[124px] rounded-[2rem_2.6rem_0.9rem_1.4rem] bg-[linear-gradient(160deg,#3a3b3d,#1b1c1d_60%)] text-white shadow-[0_24px_36px_-20px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.18)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span className="absolute inset-x-3 top-3 grid h-[70px] place-items-center rounded-[1.4rem] bg-black/45 shadow-[inset_0_2px_5px_rgb(0_0_0/0.6)]">
          <span className="text-center leading-none"><span className="block text-[1.75rem] font-semibold tabular-nums tracking-[-0.04em]">{value}</span><span className="mt-1 block text-[13px] text-white/70">{unit}</span></span>
        </span>
        <span aria-hidden="true" className="absolute bottom-3 left-1/2 h-4 w-10 -translate-x-1/2 rounded-full bg-[#ffcf1c]" />
      </button>
    </div>
  )
}
