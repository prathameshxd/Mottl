"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface PopUpLayer {
  id: string
  /** How far it stands from the back, from 0 to 1. Tall pieces need to stand near the back, or they stick out when the card is shut. */
  depth: number
  /** A cut paper shape, such as an SVG. It fills the width and stands on the floor. */
  content: React.ReactNode
}

export interface PopUpProps {
  /** What the button is called, such as "Birthday card". */
  label: string
  /** The front of the closed card. */
  cover: React.ReactNode
  /** The wall behind the scene. */
  back: React.ReactNode
  /** The ground it stands on. */
  floor: React.ReactNode
  layers: PopUpLayer[]
  open: boolean
  onOpenChange: (open: boolean) => void
  className?: string
}

/**
 * A greeting card with a scene folded inside. It opens like a laptop, and every
 * layer is pulled up by the fold, the way real pop-up paper works.
 */
export function PopUp({ label, cover, back, floor, layers, open, onOpenChange, className }: PopUpProps) {
  const root = React.useRef<HTMLButtonElement>(null)
  const scene = React.useRef<HTMLSpanElement>(null)
  const page = React.useRef<HTMLSpanElement>(null)
  const papers = React.useRef<(HTMLSpanElement | null)[]>([])
  const shade = React.useRef<HTMLSpanElement>(null)
  const start = React.useRef(0)

  // The fold, from 0 when closed to 90 when the floor lies flat.
  const fold = useSpring(
    (deg) => {
      const lift = ((90 - deg) * Math.PI) / 180
      if (page.current) page.current.style.transform = `rotateX(${-deg}deg)`
      layers.forEach((layer, i) => {
        const el = papers.current[i]
        if (!el) return
        // Its foot is glued to the floor, and it always stands straight.
        el.style.transform = `translate3d(0, calc(var(--deep) * ${(-layer.depth * Math.sin(lift)).toFixed(4)}), calc(var(--deep) * ${(layer.depth * Math.cos(lift)).toFixed(4)} + ${i * 0.5 + 0.5}px))`
      })
      if (shade.current) shade.current.style.opacity = String(Math.max(0, 0.5 - deg / 130))
      scene.current?.style.setProperty("--open", String(deg / 90))
    },
    { start: open ? 90 : 0, stiffness: 70, damping: 8.5 },
  )
  const look = useSpring((deg) => scene.current?.style.setProperty("--look", `${deg}deg`), { stiffness: 90, damping: 11 })

  React.useEffect(() => fold.to(open ? 90 : 0), [open, fold])

  useDrag(root, {
    axis: "x",
    claim: () => void (start.current = look.value),
    move: (d) => look.set(Math.max(-38, Math.min(38, start.current + d.dx * 0.22))),
    end: () => look.to(0),
  })

  return (
    <button
      ref={root}
      type="button"
      data-slot="pop-up"
      aria-label={label}
      aria-expanded={open}
      onClick={() => onOpenChange(!open)}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || e.buttons) return
        const box = e.currentTarget.getBoundingClientRect()
        look.to(((e.clientX - box.left) / box.width - 0.5) * 34)
      }}
      onPointerLeave={() => look.to(0)}
      className={cn("group block w-full touch-pan-y select-none outline-none [container-type:inline-size] [perspective:1100px]", className)}
    >
      <span aria-hidden="true" className="relative block h-[96cqw] [--deep:58cqw] [transform-style:preserve-3d]">
        <span ref={scene} className="absolute inset-x-[8cqw] top-[calc(10cqw-var(--open,0)*4cqw)] block h-[62cqw] [transform-style:preserve-3d]" style={{ transform: "translateZ(-12cqw) rotateX(calc(-8deg - var(--open, 0) * 14deg)) rotateY(var(--look, 0deg))" }}>
          <span className="absolute inset-0 block overflow-hidden rounded-t-[2cqw] shadow-[0_0_0_1px_rgb(0_0_0/0.05)]">{back}<span ref={shade} className="absolute inset-0 bg-black" /></span>
          {layers.map((layer, i) => (
            <span key={layer.id} ref={(el) => void (papers.current[i] = el)} className="absolute inset-x-0 bottom-0 block drop-shadow-[0_-1px_5px_rgb(40_20_30/0.28)] [&>svg]:block [&>svg]:w-full">
              {layer.content}
            </span>
          ))}
          <span ref={page} className="absolute inset-x-0 bottom-0 block h-[calc(var(--deep)+4cqw)] origin-bottom [transform-style:preserve-3d]">
            {/* The floor faces the wall when the card is shut, and the cover faces you. */}
            <span className="absolute inset-0 block overflow-hidden rounded-t-[2cqw] [backface-visibility:hidden] [transform:rotateY(180deg)]">{floor}</span>
            <span className="absolute inset-0 block overflow-hidden rounded-t-[2cqw] shadow-[0_2px_10px_rgb(0_0_0/0.15)] [backface-visibility:hidden] [transform:translateZ(6px)] group-focus-visible:ring-2 group-focus-visible:ring-ring">{cover}</span>
          </span>
        </span>
      </span>
    </button>
  )
}
