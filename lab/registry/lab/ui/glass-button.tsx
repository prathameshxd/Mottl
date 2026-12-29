"use client"

import * as React from "react"

import { Spring, useGlass, write } from "@/registry/lab/hooks/use-glass"
import { cn } from "@/lib/utils"

export interface GlassButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** The words, which float inside the glass. */
  children: string
  /** Colour of the glass. Leave it out for clear glass. */
  tint?: string
  /** The picture it lies on. With it, the glass bends the picture. */
  behind?: React.RefObject<HTMLImageElement | HTMLCanvasElement | null>
}

/** A thick piece of glass with the words cast inside. It leans after the pointer, and a press lights it from within. */
export function GlassButton({ children, tint, behind, className, ...props }: GlassButtonProps) {
  // Coloured glass always holds a little light, clear glass only while pressed.
  const rest = tint ? 0.3 : 0
  const lit = tint ? 0.62 : 0.2
  const button = React.useRef<HTMLButtonElement>(null)
  const label = React.useRef<HTMLSpanElement>(null)
  const [s] = React.useState(() => ({ x: new Spring(0, 170, 14), y: new Spring(0, 170, 14), press: new Spring(0, 520, 17), light: new Spring(rest, 60, 15) }))
  const { canvas, state, wake } = useGlass({
    behind,
    ink: (c) => write(c, label.current, children, 0, 0),
    frame: (dt, reduced) => {
      const moving = [s.x, s.y, s.press, s.light].map((o) => o.step(dt, reduced)).some(Boolean)
      const p = s.press.value
      const [w, h] = [button.current!.offsetWidth, button.current!.offsetHeight]
      return {
        moving,
        lean: [s.y.value * 0.3, s.x.value * 0.2, 0],
        // Pressed, it spreads and gets thinner, as if it were a little soft.
        shapes: [{ x: 0, y: 0, z: 24 - p * 9, width: w + p * 7, height: h + p * 3, depth: 36 - p * 11, round: 999, dome: 0.35, tint, dye: 1.2 }],
        shadow: 0.42 + p * 0.1,
        glow: { color: tint ?? "#fff", power: Math.max(0, s.light.value) },
      }
    },
  })
  const press = (on: boolean) => {
    s.press.to = on ? 1 : 0
    s.light.to = on ? lit : rest
    if (on) s.light.value = lit
    wake()
  }
  return (
    <button
      type="button"
      {...props}
      ref={button}
      data-slot="glass-button"
      data-state={state}
      onPointerMove={(e) => {
        props.onPointerMove?.(e)
        if (e.pointerType === "touch") return
        const b = e.currentTarget.getBoundingClientRect()
        s.x.to = ((e.clientX - b.left) / b.width) * 2 - 1
        s.y.to = ((e.clientY - b.top) / b.height) * 2 - 1
        wake()
      }}
      onPointerDown={(e) => {
        props.onPointerDown?.(e)
        press(true)
      }}
      onPointerUp={(e) => {
        props.onPointerUp?.(e)
        press(false)
      }}
      onPointerLeave={(e) => {
        props.onPointerLeave?.(e)
        s.x.to = s.y.to = 0
        press(false)
      }}
      onPointerCancel={() => press(false)}
      onKeyDown={(e) => {
        props.onKeyDown?.(e)
        if (e.key === "Enter" || e.key === " ") press(true)
      }}
      onKeyUp={(e) => {
        props.onKeyUp?.(e)
        press(false)
      }}
      className={cn("relative inline-flex h-16 select-none items-center justify-center rounded-full px-9 text-xl font-semibold tracking-[-0.01em] outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-current disabled:pointer-events-none disabled:opacity-45", state === "failed" && "bg-white/30 backdrop-blur", className)}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute -inset-9 h-[calc(100%+4.5rem)] w-[calc(100%+4.5rem)] max-w-none" />
      <span ref={label} className={cn("whitespace-nowrap", state !== "failed" && "opacity-0")}>{children}</span>
    </button>
  )
}
