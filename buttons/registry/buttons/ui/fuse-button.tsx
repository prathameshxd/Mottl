"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FuseButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  icon?: React.ReactNode
  /** Shown while the fuse burns. */
  undoLabel?: string
  doneLabel?: string
  /** How long people have to change their mind, in milliseconds. */
  duration?: number
  /** Runs when the fuse has burned down. */
  onFire?: () => void
  onUndo?: () => void
  resetAfter?: number
}

const ROOM = 40

/** Undo with a burning fuse. Press to light it, press again before it runs out to call it off. */
export function FuseButton({ label, icon, undoLabel = "Undo", doneLabel = "Deleted", duration = 5000, onFire, onUndo, resetAfter = 2200, className, ...props }: FuseButtonProps) {
  const [stage, setStage] = React.useState<"ready" | "burning" | "done">("ready")
  const button = React.useRef<HTMLButtonElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const fire = React.useRef(onFire)
  fire.current = onFire

  React.useEffect(() => {
    if (stage === "done") {
      const t = setTimeout(() => setStage("ready"), resetAfter)
      return () => clearTimeout(t)
    }
    if (stage !== "burning") return
    const end = setTimeout(() => {
      fire.current?.()
      setStage("done")
    }, duration)
    const el = button.current
    const draw = canvas.current?.getContext("2d")
    if (!el || !draw) return () => clearTimeout(end)

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const w = el.offsetWidth
    const h = el.offsetHeight
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    draw.canvas.width = (w + ROOM * 2) * ratio
    draw.canvas.height = (h + ROOM * 2) * ratio
    draw.scale(ratio, ratio)
    draw.translate(ROOM, ROOM)
    draw.lineCap = "round"
    // The fuse starts at the top middle and runs around the pill.
    const out = 7
    const r = h / 2 + out
    const straight = w - h
    const around = straight * 2 + Math.PI * 2 * r
    const at = (s: number): [number, number] => {
      if (s < straight / 2) return [w / 2 + s, -out]
      s -= straight / 2
      if (s < Math.PI * r) return [w - h / 2 + Math.sin(s / r) * r, h / 2 - Math.cos(s / r) * r]
      s -= Math.PI * r
      if (s < straight) return [w - h / 2 - s, h + out]
      s -= straight
      if (s < Math.PI * r) return [h / 2 - Math.sin(s / r) * r, h / 2 + Math.cos(s / r) * r]
      return [h / 2 + s - Math.PI * r, -out]
    }
    const ink = getComputedStyle(draw.canvas).color
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; size: number }[] = []
    const start = performance.now()
    let frame = 0
    const paint = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      draw.clearRect(-ROOM, -ROOM, w + ROOM * 2, h + ROOM * 2)
      const burnt = t * around
      const line = (width: number, colour: string, dash: number[]) => {
        draw.beginPath()
        for (let s = burnt; s < around; s += 3) draw.lineTo(...at(s))
        draw.lineTo(...at(around))
        draw.lineWidth = width
        draw.strokeStyle = colour
        draw.setLineDash(dash)
        draw.lineDashOffset = burnt
        draw.stroke()
      }
      line(4.5, ink, [])
      draw.lineCap = "butt"
      line(2.5, "#e9b872", [3, 3.5])
      draw.lineCap = "round"
      draw.setLineDash([])
      const [x, y] = at(burnt)
      if (!calm) {
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * Math.PI * 2
          const v = 0.6 + Math.random() * 2.4
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.5, life: 1, size: 0.7 + Math.random() * 1.3 })
        }
        for (const s of sparks) {
          const [ox, oy] = [s.x, s.y]
          s.x += s.vx
          s.y += s.vy
          s.vy += 0.09
          s.life -= 0.045
          if (s.life <= 0) continue
          draw.globalAlpha = s.life
          draw.strokeStyle = s.life > 0.65 ? "#ffd84a" : "#ff6a1f"
          draw.lineWidth = s.size
          draw.beginPath()
          draw.moveTo(ox - s.vx * 2, oy - s.vy * 2)
          draw.lineTo(s.x, s.y)
          draw.stroke()
        }
        while (sparks.length && sparks[0].life <= 0) sparks.shift()
        draw.globalAlpha = 1
      }
      const glow = calm ? 9 : 10 + Math.random() * 4
      const light = draw.createRadialGradient(x, y, 0, x, y, glow)
      light.addColorStop(0, "#fffbe0")
      light.addColorStop(0.25, "#ffd84a")
      light.addColorStop(0.55, "rgb(255 106 31 / 0.55)")
      light.addColorStop(1, "rgb(255 106 31 / 0)")
      draw.fillStyle = light
      draw.beginPath()
      draw.arc(x, y, glow, 0, 7)
      draw.fill()
      if (t < 1) frame = requestAnimationFrame(paint)
    }
    paint(start)
    return () => {
      clearTimeout(end)
      cancelAnimationFrame(frame)
    }
  }, [stage, duration, resetAfter])

  const text = stage === "burning" ? undoLabel : stage === "done" ? doneLabel : label
  return (
    <button
      ref={button}
      type="button"
      data-slot="fuse-button"
      data-stage={stage}
      aria-disabled={stage === "done" || undefined}
      onClick={() => {
        if (stage === "ready") return setStage("burning")
        if (stage === "done") return
        setStage("ready")
        onUndo?.()
      }}
      className={cn(
        "relative inline-flex h-16 select-none items-center justify-center rounded-full bg-primary px-10 text-lg font-medium text-primary-foreground outline-none",
        "transition-[scale,background-color] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-[14px] focus-visible:ring-offset-background motion-reduce:transition-none",
        stage === "done" && "bg-foreground/10 text-foreground",
        className,
      )}
      {...props}
    >
      <span className="grid place-items-center">
        {/* The longest text sets the width, so the fuse always fits. */}
        {[label, undoLabel, doneLabel].map((t) => <span key={t} aria-hidden="true" className="invisible flex gap-2.5 [grid-area:1/1] [&_svg]:size-5">{t === label ? icon : null}{t}</span>)}
        <span key={text} className={cn("flex items-center gap-2.5 [grid-area:1/1] [&_svg]:size-5", stage === "done" ? "ui-pop" : "ui-rise")}>{stage === "ready" ? icon : null}{text}</span>
      </span>
      <canvas ref={canvas} aria-hidden="true" style={{ inset: -ROOM, width: `calc(100% + ${ROOM * 2}px)`, height: `calc(100% + ${ROOM * 2}px)` }} className={cn("pointer-events-none absolute max-w-none text-foreground/60", stage !== "burning" && "hidden")} />
      <span role="status" className="sr-only">{stage === "burning" ? `${undoLabel}: press again within ${Math.round(duration / 1000)} seconds` : stage === "done" ? doneLabel : ""}</span>
    </button>
  )
}
