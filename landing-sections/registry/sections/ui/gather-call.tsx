"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface GatherCallProps {
  title: React.ReactNode
  /** The button or link everything gathers behind. */
  action: React.ReactNode
  /** Up to eight pictures. Each fills its frame. */
  media: React.ReactNode[]
  as?: "h2" | "h3"
  className?: string
}

/** Where each one floats, as a share of the section, with its turn and how close it is to you. */
const wide = [[8, 24, -9, 1], [91, 22, 8, 0.8], [6, 78, 6, 0.7], [93, 76, -7, 1], [25, 91, 10, 0.5], [76, 93, 5, 0.6], [27, 6, 7, 0.6], [73, 5, -6, 0.5]]
const slim = [[10, 9, -9, 1], [47, 5, 5, 0.6], [88, 10, 8, 0.8], [12, 92, 7, 0.7], [54, 96, -5, 1], [92, 90, -8, 0.6], [-4, 30, 6, 0.5], [104, 32, -6, 0.5]]

/**
 * A closing section. Pictures float around the edges and drift with your
 * pointer. Point at the button, or focus it, and they all come and stand behind it.
 */
export function GatherCall({ title, action, media, as: Title = "h2", className }: GatherCallProps) {
  const root = React.useRef<HTMLElement>(null)
  const nest = React.useRef<HTMLDivElement>(null)
  const [box, setBox] = React.useState({ w: 0, h: 0, x: 0, y: 0 })
  const [out, setOut] = React.useState(false)
  const [near, setNear] = React.useState(false)
  const pics = media.slice(0, 8)

  React.useLayoutEffect(() => {
    const read = () => {
      const a = root.current!.getBoundingClientRect()
      const b = nest.current!.getBoundingClientRect()
      setBox({ w: a.width, h: a.height, x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 })
    }
    read()
    const sized = new ResizeObserver(read)
    sized.observe(root.current!)
    // They start in a pile, and scatter the first time you see them.
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setOut(true)
      watch.disconnect()
    }, { threshold: 0.5 })
    watch.observe(root.current!)
    return () => {
      sized.disconnect()
      watch.disconnect()
    }
  }, [])

  const together = near || !out
  const spots = box.w < 760 ? slim : wide
  const size = Math.min(208, Math.max(96, box.w * 0.17))

  return (
    <section
      ref={root}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const b = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty("--px", String((e.clientX - b.left) / b.width - 0.5))
        e.currentTarget.style.setProperty("--py", String((e.clientY - b.top) / b.height - 0.5))
      }}
      className={cn("@container relative isolate overflow-clip bg-background text-foreground", className)}
    >
      <div aria-hidden="true" className={cn("absolute inset-0 -z-10", !box.w && "invisible")}>
        {pics.map((m, i) => {
          const [x, y, turn, close] = spots[i]
          const mid = i - (pics.length - 1) / 2
          return (
            <div
              key={i}
              style={{
                width: size,
                marginLeft: -size / 2,
                marginTop: size * -0.625,
                transitionDelay: `${(together ? i : pics.length - i) * 28}ms`,
                transform: together
                  ? `translate(${box.x + mid * size * 0.34}px, ${box.y + size * 0.2 + Math.abs(mid) ** 1.6 * size * 0.035}px) rotate(${mid * 6}deg) scale(0.8)`
                  : `translate(${(x / 100) * box.w}px, ${(y / 100) * box.h}px) rotate(${turn}deg)`,
              }}
              className="absolute left-0 top-0 aspect-[4/5] transition-transform duration-[900ms] ease-spring motion-reduce:transition-none"
            >
              <div
                style={{ transform: together ? undefined : `translate(calc(var(--px, 0) * ${close * -56}px), calc(var(--py, 0) * ${close * -40}px))` }}
                className="size-full overflow-clip rounded-[1.1rem] bg-muted shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] transition-transform duration-700 ease-out motion-reduce:transition-none [&_img]:size-full [&_img]:object-cover"
              >
                {m}
              </div>
            </div>
          )
        })}
      </div>
      <div className="mx-auto flex min-h-[46rem] max-w-[60rem] flex-col items-center justify-center px-6 py-40 text-center">
        <Title className="max-w-[11ch] text-[clamp(2.9rem,9cqw,7rem)] font-semibold leading-[0.93] tracking-[-0.05em] font-(family-name:--font-heading)">{title}</Title>
        <div
          ref={nest}
          onPointerEnter={(e) => e.pointerType === "mouse" && setNear(true)}
          onPointerLeave={() => setNear(false)}
          onPointerDown={() => setNear(true)}
          onFocus={() => setNear(true)}
          onBlur={() => setNear(false)}
          className="mt-12 @3xl:mt-20"
        >
          {action}
        </div>
      </div>
    </section>
  )
}
