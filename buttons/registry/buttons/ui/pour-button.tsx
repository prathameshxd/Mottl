"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface PourButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** From 0 to 1. The water rises to match. */
  progress: number
  /** What it reads now. */
  label: string
  icon?: React.ReactNode
}

const GAP = 6

/** Fills with water as the work gets done. The surface sloshes when you touch it. */
export function PourButton({ progress, label, icon, className, onPointerDown, ...props }: PourButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null)
  const water = React.useRef<HTMLSpanElement>(null)
  const back = React.useRef<HTMLSpanElement>(null)
  const goal = React.useRef(progress)
  const wake = React.useRef(() => {})
  const splash = React.useRef<(x: number, force: number) => void>(() => {})
  goal.current = Math.max(0, Math.min(1, progress))

  React.useEffect(() => wake.current(), [progress])
  React.useLayoutEffect(() => {
    const el = button.current
    if (!el) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    let level = goal.current
    let tops: { y: number; speed: number }[] = []
    let frame = 0
    let old = 0
    const draw = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const n = Math.ceil(w / GAP) + 1
      if (tops.length !== n) tops = Array.from({ length: n }, () => ({ y: 0, speed: 0 }))
      // Shallow water makes small waves.
      const deep = Math.min(1, level * 3 + 0.05)
      const line = (shift: number, push: number) => tops.map((_, i) => `${i * GAP} ${((1 - level) * (h + 14) - 7 + tops[(i + shift) % n].y * push * deep).toFixed(1)}`).join("L")
      if (water.current) water.current.style.clipPath = `path("M0 ${h}L${line(0, 1)}L${n * GAP} ${h}Z")`
      if (back.current) back.current.style.clipPath = `path("M0 ${h}L${line(9, -1.1)}L${n * GAP} ${h}Z")`
    }
    const step = (now: number) => {
      // Rising water keeps itself moving.
      const rise = goal.current - level
      level += rise * 0.06
      const stir = Math.min(0.5, Math.abs(rise) * 6)
      const was = tops.map((t) => t.y)
      let busy = Math.abs(rise) * 40
      tops.forEach((t, i) => {
        const beside = ((was[i - 1] ?? was[i]) + (was[i + 1] ?? was[i])) / 2
        t.speed = (t.speed + (beside - t.y) * 0.42 - t.y * 0.018 + Math.sin(now / 170 + i * 0.32) * stir * 0.35) * 0.975
        t.y = Math.max(-13, Math.min(13, t.y + t.speed))
        busy = Math.max(busy, Math.abs(t.speed), Math.abs(t.y) * 0.2)
      })
      draw()
      frame = busy > 0.03 ? requestAnimationFrame(step) : 0
    }
    wake.current = () => {
      if (calm.matches) {
        level = goal.current
        draw()
      } else if (!frame) frame = requestAnimationFrame(step)
    }
    splash.current = (x, force) => {
      tops.forEach((t, i) => (t.speed += Math.exp(-(((i * GAP - x) / 26) ** 2)) * force))
      wake.current()
    }
    const move = (e: PointerEvent) => {
      const x = e.clientX - el.getBoundingClientRect().left
      splash.current(x, Math.max(-1.6, Math.min(1.6, (x - old) * 0.12)))
      old = x
    }
    const enter = (e: PointerEvent) => (old = e.clientX - el.getBoundingClientRect().left)
    draw()
    const watch = new ResizeObserver(draw)
    watch.observe(el)
    el.addEventListener("pointerenter", enter)
    el.addEventListener("pointermove", move)
    return () => {
      cancelAnimationFrame(frame)
      frame = 0
      watch.disconnect()
      el.removeEventListener("pointerenter", enter)
      el.removeEventListener("pointermove", move)
    }
  }, [])

  const face = (
    <span className="flex items-center justify-center gap-2.5 whitespace-nowrap [&_svg]:size-6">
      {icon}
      <span className="tabular-nums">{label}</span>
    </span>
  )
  return (
    <button
      ref={button}
      type="button"
      data-slot="pour-button"
      onPointerDown={(e) => {
        splash.current(e.clientX - e.currentTarget.getBoundingClientRect().left, 7)
        onPointerDown?.(e)
      }}
      className={cn(
        "relative isolate inline-grid h-24 min-w-72 select-none place-items-center overflow-hidden rounded-full bg-card px-12 dark:bg-secondary text-2xl font-semibold tracking-[-0.02em] text-card-foreground outline-none",
        "shadow-[inset_0_0_0_1px_var(--input),0_18px_32px_-24px_rgb(0_0_0/0.5)] transition-[scale] duration-500 ease-bounce active:scale-[0.96] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {face}
      <span ref={back} aria-hidden="true" className="absolute inset-0 bg-[#8fd0ff]" />
      {/* The same words in white, seen only under water. */}
      <span ref={water} aria-hidden="true" className="absolute inset-0 grid place-items-center bg-[linear-gradient(#1c7dff,#0a45d6)] text-white">{face}</span>
    </button>
  )
}
