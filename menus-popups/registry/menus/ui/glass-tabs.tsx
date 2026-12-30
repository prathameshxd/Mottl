"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Swing, useGlass, write } from "@/registry/menus/hooks/use-glass"

export interface GlassTabsProps<T extends string = string> {
  label: string
  options: readonly { id: T; name: string }[]
  value: T
  onValueChange: (id: T) => void
  /** The colour of the word under the glass. */
  accent?: string
  /** The picture it lies on, so the glass can bend that too. */
  behind?: React.RefObject<HTMLImageElement | HTMLCanvasElement | null>
  className?: string
}

/** Room around the words for the glass and its shadow. */
const PAD = 28

/** A row of words with one piece of glass that slides over them. Pull it, and the words bend as it passes. */
export function GlassTabs<T extends string>({ label, options, value, onValueChange, accent, behind, className }: GlassTabsProps<T>) {
  const root = React.useRef<HTMLFieldSetElement>(null)
  const words = React.useRef<(HTMLSpanElement | null)[]>([])
  const name = React.useId()
  const index = Math.max(0, options.findIndex((o) => o.id === value))
  const [s] = React.useState(() => ({ x: new Swing(0, 210, 17), w: new Swing(0, 260, 22), press: new Swing(0, 380, 18), set: false }))
  const drag = React.useRef<{ from: number; start: number; moved: boolean } | null>(null)
  const spot = (i: number) => {
    const el = words.current[i]?.parentElement
    return el ? { x: el.offsetLeft + el.offsetWidth / 2 - root.current!.offsetWidth / 2, w: el.offsetWidth } : { x: 0, w: 60 }
  }
  const draw = (c: CanvasRenderingContext2D, colour?: string) => options.forEach((o, i) => write(c, words.current[i], o.name, spot(i).x, 0, colour))
  const { canvas, state, wake } = useGlass({
    behind,
    under: (c) => draw(c),
    through: (c) => draw(c, accent),
    frame: (dt, reduced) => {
      if (!s.set) {
        const at = spot(index)
        s.x.value = s.x.to = at.x
        s.w.value = s.w.to = at.w
        s.set = true
      }
      const moving = [s.x, s.w, s.press].map((o) => o.step(dt, reduced)).some(Boolean)
      const fast = Math.min(1, Math.abs(s.x.speed) / 1400)
      const p = s.press.value
      return {
        moving, x: s.x.value, z: 15 + p * 6,
        width: s.w.value + fast * 34 + p * 10, height: root.current!.offsetHeight - 6 - fast * 9 + p * 8, depth: 27, round: 999, dome: 0.15,
        lean: -Math.max(-0.16, Math.min(0.16, s.x.speed * 0.00012)), zoom: 0.1 + p * 0.08, shadow: 0.36,
      }
    },
  })
  const go = React.useRef(() => {})
  React.useEffect(() => {
    go.current = () => {
      const at = spot(index)
      s.x.to = at.x
      s.w.to = at.w
      wake()
    }
    if (!drag.current?.moved) go.current()
  })
  React.useEffect(() => {
    const sizes = new ResizeObserver(() => go.current())
    sizes.observe(root.current!)
    return () => sizes.disconnect()
  }, [])
  const nearest = (x: number) => options.reduce((best, _, i) => (Math.abs(spot(i).x - x) < Math.abs(spot(best).x - x) ? i : best), 0)
  const end = (cancel: boolean) => {
    s.press.to = 0
    if (drag.current?.moved) {
      const i = cancel ? index : nearest(s.x.to)
      if (options[i].id !== value) onValueChange(options[i].id)
      go.current()
      const at = spot(i)
      s.x.to = at.x
      s.w.to = at.w
    }
    if (cancel) drag.current = null
    wake()
  }

  return (
    <fieldset
      ref={root}
      data-slot="glass-tabs"
      data-state={state}
      className={cn("relative m-0 inline-flex h-16 min-w-0 touch-pan-y select-none rounded-full border-0 p-0 text-[17px] font-semibold has-focus-visible:ring-2 has-focus-visible:ring-current", className)}
      onPointerDown={(e) => {
        drag.current = { from: e.clientX, start: s.x.to, moved: false }
        s.press.to = 1
        wake()
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d || !e.buttons) return
        const by = e.clientX - d.from
        if (Math.abs(by) > 6 && !d.moved) {
          d.moved = true
          e.currentTarget.setPointerCapture(e.pointerId)
        }
        if (!d.moved) return
        s.x.to = Math.max(spot(0).x - 8, Math.min(spot(options.length - 1).x + 8, d.start + by))
        s.w.to = spot(nearest(s.x.to)).w
        wake()
      }}
      onPointerUp={() => end(false)}
      onPointerCancel={() => end(true)}
      onPointerLeave={() => !drag.current?.moved && end(false)}
      onClickCapture={(e) => {
        // Letting go after a pull is not a tap on the word underneath.
        if (drag.current?.moved) {
          e.preventDefault()
          e.stopPropagation()
        }
        drag.current = null
      }}
    >
      <legend className="sr-only">{label}</legend>
      {options.map((o, i) => (
        <label key={o.id} className={cn("relative flex h-full cursor-pointer items-center rounded-full px-4 sm:px-6", state !== "ready" && "has-checked:bg-current/20")}>
          <input type="radio" name={name} checked={o.id === value} onChange={() => onValueChange(o.id)} className="sr-only" />
          <span ref={(el) => void (words.current[i] = el)} className={cn("whitespace-nowrap", state === "ready" && "opacity-0")}>{o.name}</span>
        </label>
      ))}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ inset: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)` }} />
    </fieldset>
  )
}
