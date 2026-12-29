"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ZipButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onChange" | "onClick"> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Printed on the cloth. */
  label: string
  /** What is inside. */
  children: React.ReactNode
}

const END = 22

/** Cloth with a working zip. Press it, or drag the puller across. */
export function ZipButton({ open, onOpenChange, label, children, className, ...props }: ZipButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null)
  const cloth = React.useRef<HTMLSpanElement>(null)
  const teeth = React.useRef<(SVGPathElement | null)[]>([])
  const puller = React.useRef<HTMLSpanElement>(null)
  const zip = React.useRef({ at: open ? 1 : 0, speed: 0, to: open ? 1 : 0, held: false, frame: 0, draw: () => {}, run: () => {} })
  const press = React.useRef<{ x: number; from: number; moved: boolean } | null>(null)

  React.useLayoutEffect(() => {
    const el = button.current
    const z = zip.current
    if (!el) return
    z.draw = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const mid = h * 0.72
      const x = END + z.at * (w - END - 13)
      // Behind the puller the two edges fall apart, wider the further back you look.
      const up: string[] = []
      const low: string[] = []
      for (let i = 0; i <= 40; i++) {
        const px = (x * i) / 40
        const back = Math.min(1, (x - px) / 52)
        const gap = back * back * (3 - 2 * back) * Math.min(1, z.at * 3)
        up.push(`${px.toFixed(1)} ${(mid - gap * (mid - 9)).toFixed(1)}`)
        low.push(`${px.toFixed(1)} ${(mid + gap * (h - mid - 7)).toFixed(1)}`)
      }
      const top = up.join("L")
      const bottom = low.join("L")
      if (cloth.current) cloth.current.style.clipPath = `path("M0 0L${top}L${w} ${mid}V0ZM0 ${h}L${bottom}L${w} ${mid}V${h}Z")`
      teeth.current[0]?.setAttribute("d", `M${top}L${w} ${mid}`)
      teeth.current[1]?.setAttribute("d", `M${bottom}L${w} ${mid}`)
      if (puller.current) puller.current.style.transform = `translate(${x}px, ${mid}px) rotate(${Math.max(-50, Math.min(50, -z.speed * 900))}deg)`
    }
    const step = () => {
      z.speed = (z.speed + (z.to - z.at) * 0.022) * 0.82
      z.at = Math.max(0, Math.min(1, z.at + z.speed))
      const rest = Math.abs(z.to - z.at) < 0.001 && Math.abs(z.speed) < 0.0004
      if (rest) Object.assign(z, { at: z.to, speed: 0 })
      z.draw()
      z.frame = rest || z.held ? 0 : requestAnimationFrame(step)
    }
    z.run = () => {
      if (!z.frame) z.frame = requestAnimationFrame(step)
    }
    z.draw()
    const watch = new ResizeObserver(z.draw)
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(z.frame)
      z.frame = 0
    }
  }, [])

  const go = React.useCallback((to: number) => {
    const z = zip.current
    z.to = to
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      z.at = to
      z.draw()
    } else z.run()
  }, [])
  React.useEffect(() => go(open ? 1 : 0), [open, go])

  const release = () => {
    const z = zip.current
    if (!press.current?.moved) return
    z.held = false
    const next = open ? z.at > 0.75 : z.at > 0.25
    go(next ? 1 : 0)
    if (next !== open) onOpenChange(next)
  }

  return (
    <button
      ref={button}
      type="button"
      data-slot="zip-button"
      aria-pressed={open}
      onPointerDown={(e) => {
        if (e.button) return
        press.current = { x: e.clientX, from: zip.current.at, moved: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const p = press.current
        const z = zip.current
        if (!p || !e.buttons) return
        if (!p.moved && Math.abs(e.clientX - p.x) < 5) return
        p.moved = true
        z.held = true
        const was = z.at
        z.at = Math.max(0, Math.min(1, p.from + (e.clientX - p.x) / (e.currentTarget.offsetWidth - END - 13)))
        z.speed = (z.at - was) * 0.5
        z.draw()
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onClick={() => {
        // The end of a drag is a click too.
        if (press.current?.moved) return void (press.current = null)
        press.current = null
        onOpenChange(!open)
      }}
      className={cn(
        "relative isolate inline-block h-24 w-72 touch-pan-y select-none overflow-hidden rounded-[1.75rem] bg-[#24304d] text-xl font-semibold tracking-[-0.01em] text-[#2a0d00] outline-none",
        "shadow-[0_18px_32px_-20px_rgb(0_0_0/0.7)] transition-[scale] duration-500 ease-bounce active:scale-[0.97] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <span aria-hidden={!open} className="absolute inset-y-0 left-0 right-1.5 flex items-center justify-center gap-2.5 bg-[#ff5a1f] pl-6 pr-12 shadow-[inset_0_8px_18px_rgb(80_10_0/0.45)] [&_svg]:size-6">{children}</span>
      <span ref={cloth} aria-hidden={open} className="absolute inset-0 bg-[#24304d] text-[#f2efe6]">
        {/* Woven cloth and a line of stitches. */}
        <span className="absolute inset-0 bg-[repeating-linear-gradient(45deg,rgb(255_255_255/0.07)_0_1px,transparent_1px_3px)]" />
        <span className="absolute inset-[5px] rounded-[1.45rem] border-[1.5px] border-dashed border-[#e2b768]/70" />
        <span className="absolute inset-x-0 top-0 grid h-[70%] place-items-center">{label}</span>
      </span>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
        {[0, 1].map((i) => (
          <path key={i} ref={(e) => void (teeth.current[i] = e)} stroke="#e8c27a" strokeWidth="8" strokeDasharray="2.6 2.6" strokeDashoffset={i * 2.6} className="[filter:drop-shadow(0_1px_0_rgb(0_0_0/0.45))]" />
        ))}
      </svg>
      <span ref={puller} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-0">
        <span className="absolute -left-[11px] -top-[9px] h-[18px] w-[22px] rounded-[6px] bg-[linear-gradient(#fff0cc,#d6a550_45%,#9a6d24)] shadow-[0_2px_4px_rgb(0_0_0/0.5)]" />
        <span className="absolute -left-[5px] top-[2px] h-[25px] w-[10px] rounded-full bg-[linear-gradient(90deg,#fbe3ae,#c9963f)] shadow-[0_3px_5px_rgb(0_0_0/0.45)]"><span className="absolute bottom-[3px] left-1/2 h-2.5 w-1 -translate-x-1/2 rounded-full bg-[#5d3f10]/60" /></span>
      </span>
    </button>
  )
}
