"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Spring, useFrames } from "@/registry/loaders/hooks/use-frames"

export interface PatientSwitchProps extends Omit<React.ComponentProps<"input">, "type" | "onChange" | "size" | "checked" | "defaultChecked"> {
  checked?: boolean
  defaultChecked?: boolean
  /** Save it here. The switch only lands once the promise is kept, and springs back when it is broken. */
  onChange: (next: boolean) => Promise<unknown> | void
}

/** A switch that waits for the server. The handle reaches for the other side and pulls, but only lets go of this one when it's saved. */
export function PatientSwitch({ checked, defaultChecked = false, onChange, className, disabled, ...props }: PatientSwitchProps) {
  const [own, setOwn] = React.useState(checked ?? defaultChecked)
  const on = checked ?? own
  /** Where it wants to go. */
  const [wish, setWish] = React.useState<boolean>()
  const [failed, setFailed] = React.useState(false)
  const waiting = wish !== undefined && wish !== on
  const root = React.useRef<HTMLSpanElement>(null)
  const knob = React.useRef<HTMLSpanElement>(null)
  const colour = React.useRef<HTMLSpanElement>(null)
  const alive = React.useRef(true)
  React.useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])

  async function flip() {
    if (waiting) return
    const next = !on
    setFailed(false)
    setWish(next)
    try {
      await onChange(next)
      if (alive.current) setOwn(next)
    } catch {
      if (alive.current) setFailed(true)
    }
    if (alive.current) setWish(undefined)
  }

  // Both ends of the handle, from 0 to 1 along the track. Each has a spring of its own.
  const ends = React.useRef<[Spring, Spring]>(undefined)
  ends.current ??= [new Spring(on ? 0.4 : 0, 300, 20), new Spring(on ? 1 : 0.6, 300, 20)]
  useFrames(root, (t, dt, calm) => {
    const [left, right] = ends.current!
    const home = on ? [0.4, 1] : [0, 0.6]
    if (waiting) {
      // It reaches, holds, slips back a little and tries again.
      const round = (t * 0.95) % 1
      const pull = calm ? 0.5 : round < 0.55 ? 1 - (1 - round / 0.55) ** 3 : 1 - ((round - 0.55) / 0.45) ** 2
      const shake = calm ? 0 : pull > 0.9 ? Math.sin(t * 60) * 0.006 : 0
      if (wish) home[1] = 0.76 + 0.17 * pull + shake
      else home[0] = 0.24 - 0.17 * pull + shake
    }
    const a = calm ? left.set(home[0]) : left.to(home[0], dt)
    const b = calm ? right.set(home[1]) : right.to(home[1], dt)
    const box = root.current
    if (!box || !knob.current || !colour.current) return
    const [w, h] = [box.clientWidth, box.clientHeight]
    const pad = h * 0.11
    const track = w - pad * 2
    const long = Math.max(0.3, b - a) * track
    // Rubber gets thinner when it is stretched.
    const thin = Math.min(1.08, Math.max(0.66, 1 - ((b - a) / 0.6 - 1) * 0.42))
    const high = (h - pad * 2) * thin
    knob.current.style.cssText = `left:${pad + a * track}px;width:${long}px;height:${high}px;top:${(h - high) / 2}px`
    // The colour follows the end that reaches.
    const full = (a + b - 0.6) / 0.8
    colour.current.style.opacity = String(Math.min(1, Math.max(0, full)))
    return !waiting && left.at(home[0]) && right.at(home[1])
  })

  return (
    <span ref={root} data-slot="patient-switch" data-waiting={waiting || undefined} className={cn("relative inline-block h-10 w-[4.25rem] shrink-0 align-middle before:absolute before:-inset-1 has-disabled:opacity-50", className)}>
      <input
        type="checkbox"
        role="switch"
        checked={waiting ? wish : on}
        aria-busy={waiting}
        disabled={disabled}
        onChange={flip}
        className="peer absolute inset-0 z-[1] m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-default"
        {...props}
      />
      <span
        key={failed ? "failed" : "fine"}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 overflow-hidden rounded-full bg-current/20 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
          failed && "animate-[ui-shake_420ms_ease-out] motion-reduce:animate-none",
        )}
      >
        <span ref={colour} className="absolute inset-0 bg-[oklch(0.62_0.17_150)]" style={{ opacity: on ? 1 : 0 }} />
        <span ref={knob} className="absolute rounded-full bg-white shadow-[0_2px_5px_rgb(0_0_0/0.35)]" />
      </span>
      <span role="status" className="sr-only">{waiting ? "Saving" : failed ? "Not saved" : ""}</span>
    </span>
  )
}
