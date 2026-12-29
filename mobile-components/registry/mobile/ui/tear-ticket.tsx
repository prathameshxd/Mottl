"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface TearTicketProps extends Omit<React.ComponentProps<"div">, "children"> {
  children: React.ReactNode
  /** The part that comes off. */
  stub: React.ReactNode
  torn: boolean
  onTornChange: (torn: boolean) => void
  /** Both parts share this look: colour, and nothing that needs a border. */
  paper?: string
  /** Read out for the stub. */
  label?: string
}

const TEETH = 34
const BITE = 7
/** The same rough edge every time, so both halves fit. */
const rough = Array.from({ length: TEETH + 1 }, (_, i) => (i % 2 ? 0.35 : 0.75) * BITE + Math.sin(i * 12.9) * BITE * 0.25)
const line = rough.map((y, i) => [(i / TEETH) * 100, y] as const)
const TOP = `polygon(0 0,100% 0,${[...line].reverse().map(([x, y]) => `${x.toFixed(2)}% calc(100% - ${(BITE - y).toFixed(2)}px)`).join(",")})`
const BOTTOM = `polygon(${line.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}px`).join(",")},100% 100%,0 100%)`

/** Pull the stub and the perforation gives, tooth by tooth. What is torn stays torn. */
export function TearTicket({ children, stub, torn, onTornChange, paper = "bg-primary text-primary-foreground", label = "Tear off the stub", className, ...props }: TearTicketProps) {
  const part = React.useRef<HTMLDivElement>(null)
  const hold = React.useRef<{ x: number; y: number; from: number } | null>(null)
  const rip = React.useRef(0)
  const hinge = React.useRef<"left" | "right">("right")
  const [near, setNear] = React.useState(false)

  const pull = useSpring((p) => {
    const el = part.current
    if (!el || el.dataset.torn === "true") return
    const way = hinge.current === "right" ? 1 : -1
    el.style.transformOrigin = `${hinge.current === "right" ? 100 - 100 * Math.max(0, p - 0.4) * 0.3 : 100 * Math.max(0, p - 0.4) * 0.3}% 0`
    el.style.transform = `rotate(${-way * p * 13}deg) translateY(${p * 5}px)`
  }, { stiffness: 240, damping: 11 })

  React.useEffect(() => {
    if (torn) return
    rip.current = 0
    pull.set(0)
  }, [torn, pull])

  function off() {
    hold.current = null
    navigator.vibrate?.([12, 30, 20])
    const el = part.current!
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const now = getComputedStyle(el).transform
      const side = hinge.current === "right" ? -1 : 1
      el.animate(
        [{ transform: now, opacity: 1 }, { transform: `translate(${side * 14}px, 34px) rotate(${side * 17}deg)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translate(${side * 46}px, 420px) rotate(${side * 48}deg)`, opacity: 0 }],
        { duration: 900, easing: "cubic-bezier(.2,.8,.4,1)" },
      )
    }
    onTornChange(true)
  }
  function release() {
    if (!hold.current) return
    hold.current = null
    pull.to(rip.current * 0.72)
  }

  return (
    <div data-slot="tear-ticket" className={cn("relative w-full select-none", className)} {...props}>
      <div style={{ clipPath: TOP }} className={cn("relative rounded-t-[1.75rem] pb-2", paper)}>
        {children}
        <Holes className="bottom-0 translate-y-[1px]" />
      </div>
      <div
        ref={part}
        role="button"
        tabIndex={torn ? -1 : 0}
        aria-label={label}
        aria-disabled={torn}
        data-torn={torn}
        inert={torn}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          off()
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const box = e.currentTarget.getBoundingClientRect()
          // Tears away from the side you hold.
          if (!rip.current) hinge.current = e.clientX < box.left + box.width / 2 ? "right" : "left"
          hold.current = { x: e.clientX, y: e.clientY, from: rip.current }
          setNear(true)
        }}
        onPointerMove={(e) => {
          const from = hold.current
          if (!from) return
          const far = Math.max(0, e.clientY - from.y) + Math.abs(e.clientX - from.x) * 0.35
          const p = Math.min(1, from.from + far / 170)
          const teeth = Math.floor(p * TEETH)
          if (teeth > Math.floor(rip.current * TEETH)) navigator.vibrate?.(3)
          rip.current = Math.max(rip.current, p)
          pull.set(Math.max(p, rip.current * 0.72))
          if (p >= 1) off()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        style={{ clipPath: BOTTOM, marginTop: -BITE }}
        className={cn("relative touch-none rounded-b-[1.75rem] pt-2 outline-none after:pointer-events-none after:absolute after:inset-2 after:rounded-[1.25rem] focus-visible:after:ring-2 focus-visible:after:ring-current data-[torn=true]:opacity-0", near ? "active:cursor-grabbing" : "", "cursor-grab", paper)}
      >
        <Holes className="top-0 translate-y-[1px]" />
        {stub}
      </div>
    </div>
  )
}

function Holes({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("pointer-events-none absolute inset-x-3 h-[5px] opacity-35 [background-image:radial-gradient(circle,#000_1.6px,transparent_2px)] [background-size:9px_5px]", className)} />
}
