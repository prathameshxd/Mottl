"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Swing, useGlass } from "@/registry/inputs/hooks/use-glass"

export interface GlassSwitchProps extends Omit<React.ComponentProps<"input">, "type" | "onChange" | "size" | "checked" | "defaultChecked"> {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** The groove when it is off, and the light when it is on. */
  colors?: readonly [off: string, on: string]
}

const [W, H] = [112, 56]
/** How far the pebble goes to either side of the middle. */
const TRAVEL = 27

/** A glass pebble in a groove. Turned on, it lights up inside and colours whatever is near. */
export function GlassSwitch({ label, checked, onCheckedChange, colors = ["#34353b", "#ff7a1f"], className, ...props }: GlassSwitchProps) {
  const [s] = React.useState(() => ({ x: new Swing(checked ? 1 : -1, 230, 17), press: new Swing(0, 420, 20), flood: new Swing(checked ? 1 : 0, 90, 19) }))
  const drag = React.useRef<{ from: number; start: number; moved: boolean } | null>(null)
  const { canvas, state, wake, repaint } = useGlass({
    under: (c) => {
      const f = Math.min(1, Math.max(0, s.flood.value))
      c.beginPath()
      c.roundRect(-W / 2, -H / 2, W, H, H / 2)
      c.clip()
      c.fillStyle = colors[0]
      c.fillRect(-W / 2, -H / 2, W, H)
      // The colour runs in from the side the pebble went to.
      c.fillStyle = `color-mix(in oklab, ${colors[1]} 55%, ${colors[0]})`
      c.beginPath()
      c.arc(TRAVEL, 0, f * W * 0.95, 0, 7)
      c.fill()
      // The groove is cut into the page.
      c.shadowColor = "rgb(0 0 0 / 0.45)"
      c.shadowBlur = 16
      c.shadowOffsetY = 7
      c.lineWidth = 12
      c.beginPath()
      c.roundRect(-W / 2 - 6, -H / 2 - 6, W + 12, H + 12, H / 2 + 6)
      c.stroke()
    },
    frame: (dt, reduced) => {
      const moving = [s.x, s.press, s.flood].map((o) => o.step(dt, reduced)).some(Boolean)
      const fast = Math.min(1, Math.abs(s.x.speed) / 9)
      const p = s.press.value
      return {
        moving, x: s.x.value * TRAVEL, z: 25 + p * 4,
        width: 50 + fast * 20 + p * 7, height: 50 - fast * 7 + p * 7, depth: 38, round: 999, dome: 0.5,
        lean: -Math.max(-0.5, Math.min(0.5, s.x.speed * 0.045)), zoom: 0.12, shadow: 0.5 - 0.3 * s.flood.value,
        glow: { color: colors[1], power: Math.max(0, s.flood.value) * (0.8 + p * 0.2) },
      }
    },
  })
  React.useEffect(() => {
    s.x.to = checked ? 1 : -1
    s.flood.to = checked ? 1 : 0
    // The flood is painted, so it is painted again until it is done.
    let frame = 0
    let left = 90
    const pour = () => {
      repaint()
      if (s.flood.value !== s.flood.to && left--) frame = requestAnimationFrame(pour)
    }
    pour()
    return () => cancelAnimationFrame(frame)
  }, [checked, s, repaint])

  return (
    <label
      data-slot="glass-switch"
      data-state={state}
      className={cn("relative inline-block h-14 w-28 shrink-0 cursor-pointer touch-pan-y select-none rounded-full has-disabled:pointer-events-none has-disabled:opacity-45 has-focus-visible:ring-2 has-focus-visible:ring-current has-focus-visible:ring-offset-4 has-focus-visible:ring-offset-transparent", className)}
      onPointerDown={(e) => {
        drag.current = { from: e.clientX, start: s.x.to, moved: false }
        e.currentTarget.setPointerCapture(e.pointerId)
        s.press.to = 1
        wake()
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const by = (e.clientX - d.from) / TRAVEL
        if (Math.abs(by) > 0.2) d.moved = true
        if (d.moved) s.x.to = Math.max(-1.12, Math.min(1.12, d.start + by))
        wake()
      }}
      onPointerUp={() => {
        s.press.to = 0
        if (drag.current?.moved) {
          const on = s.x.to > 0
          s.x.to = on ? 1 : -1
          if (on !== checked) onCheckedChange(on)
        }
        wake()
      }}
      onPointerCancel={() => {
        drag.current = null
        s.press.to = 0
        s.x.to = checked ? 1 : -1
        wake()
      }}
      onClick={(e) => {
        // A drag has already decided.
        if (drag.current?.moved) e.preventDefault()
        drag.current = null
      }}
    >
      <input type="checkbox" role="switch" aria-label={label} {...props} checked={checked} onChange={(e) => onCheckedChange(e.target.checked)} className="sr-only" />
      {state === "ready" ? null : (
        <span aria-hidden="true" className="absolute inset-0 rounded-full" style={{ background: colors[checked ? 1 : 0] }}>
          <span className={cn("absolute top-1 size-12 rounded-full bg-white/90 shadow-[0_2px_6px_rgb(0_0_0/0.4)]", checked ? "right-1" : "left-1")} />
        </span>
      )}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute -inset-14 h-42 w-56 max-w-none" />
    </label>
  )
}
