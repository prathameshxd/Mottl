"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface TallFooterProps {
  /** Set across the whole width. Four to ten letters look best. */
  name: string
  /** The last thing you want to say. */
  children?: React.ReactNode
  groups: { title: string; links: { label: string; href: string }[] }[]
  /** Small print, such as the year and the address. */
  note?: React.ReactNode
  className?: string
}

/**
 * Your name, as wide as the page. Its letters are elastic: they stretch up
 * towards your pointer or finger, and spring back when you leave.
 */
export function TallFooter({ name, children, groups, note, className }: TallFooterProps) {
  const word = React.useRef<HTMLDivElement>(null)
  const ruler = React.useRef<HTMLSpanElement>(null)
  const letters = React.useRef<(HTMLSpanElement | null)[]>([])
  const count = [...name].length

  React.useEffect(() => {
    const el = word.current!
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const at = new Float32Array(count).fill(calm.matches ? 1 : 0.12)
    const speed = new Float32Array(count)
    const pointer = { x: 0, y: 0, on: false }
    let middles: number[] = []
    let frame = 0
    let last = 0
    /** How tall a letter can get before it meets what is above it. */
    let most = 1.6
    let since = calm.matches ? 0 : Infinity

    const fit = () => {
      // Measured once at 100px, then scaled to the width there is.
      ruler.current!.style.fontSize = "100px"
      const w = ruler.current!.getBoundingClientRect().width
      if (!w) return
      el.style.fontSize = `${(el.clientWidth / w) * 99.4}px`
      most = Math.max(1, 1 + (parseFloat(getComputedStyle(el).marginTop) / el.clientHeight) * 0.86)
      middles = letters.current.map((l) => (l ? l.offsetLeft + l.offsetWidth / 2 : 0))
    }
    const goal = (i: number, now: number) => {
      if (now - since < i * 55) return 0.12
      if (!pointer.on) return 1
      const near = Math.exp(-(((middles[i] - pointer.x) / (el.clientWidth * 0.15)) ** 2))
      return 0.86 + near * (0.2 + pointer.y * (most - 1.06))
    }
    const loop = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000) / 3
      last = now
      let busy = pointer.on || now - since < count * 55 + 60
      for (let i = 0; i < count; i++) {
        const to = goal(i, now)
        for (let k = 0; k < 3; k++) {
          speed[i] += ((to - at[i]) * 210 - speed[i] * 13) * dt
          at[i] += speed[i] * dt
        }
        if (Math.abs(to - at[i]) > 0.001 || Math.abs(speed[i]) > 0.004) busy = true
        const l = letters.current[i]
        if (l) l.style.transform = `scaleY(${Math.max(0.05, at[i])})`
      }
      frame = busy ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (calm.matches || frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    fit()
    document.fonts?.ready.then(fit)
    letters.current.forEach((l, i) => l && (l.style.transform = `scaleY(${at[i]})`))
    const sized = new ResizeObserver(fit)
    sized.observe(el)
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      watch.disconnect()
      if (since === Infinity) since = performance.now()
      wake()
    }, { threshold: 0.3 })
    watch.observe(el)

    // Listens over the whole footer, so the letters notice you coming.
    const area = el.parentElement!
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      pointer.x = e.clientX - b.left
      // Higher up pulls them taller, up to a point.
      pointer.y = Math.min(1, Math.max(0, (b.bottom - e.clientY) / (b.height * 1.5)))
      pointer.on = e.clientY > b.top - b.height * 0.9
      wake()
    }
    const leave = () => {
      pointer.on = false
      wake()
    }
    area.addEventListener("pointermove", move)
    area.addEventListener("pointerdown", move)
    area.addEventListener("pointerleave", leave)
    area.addEventListener("pointercancel", leave)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      watch.disconnect()
      area.removeEventListener("pointermove", move)
      area.removeEventListener("pointerdown", move)
      area.removeEventListener("pointerleave", leave)
      area.removeEventListener("pointercancel", leave)
    }
  }, [name, count])

  return (
    <footer className={cn("@container overflow-clip bg-background text-foreground", className)}>
      <div className="px-5 pt-12 @3xl:px-10 @3xl:pt-16">
        <div className="flex flex-wrap justify-between gap-x-16 gap-y-10">
          {children ? <div className="min-w-0 max-w-[30rem] flex-[1_1_20rem]">{children}</div> : null}
          <nav aria-label="Footer" className="flex flex-wrap gap-x-14 gap-y-8">
            {groups.map((g) => (
              <div key={g.title}>
                <p className="pb-1 text-muted-foreground">{g.title}</p>
                <ul>
                  {g.links.map((l) => <li key={l.label}><a href={l.href} className="inline-flex min-h-11 items-center rounded-lg text-lg font-semibold decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{l.label}</a></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        {note ? <div className="mt-10 flex flex-wrap justify-between gap-x-8 gap-y-1">{note}</div> : null}
        {/* The room above the name is what the letters stretch into. */}
        <div ref={word} role="img" aria-label={name} className="relative mt-[17cqw] flex touch-pan-y select-none items-end whitespace-nowrap leading-[0.78] font-(family-name:--font-heading) @max-3xl:mt-[26cqw]">
          <span ref={ruler} aria-hidden="true" className="invisible absolute left-0 top-0">{[...name].map((c, i) => <span key={i} className="inline-block whitespace-pre">{c}</span>)}</span>
          {[...name].map((c, i) => (
            <span key={i} ref={(l) => { letters.current[i] = l }} aria-hidden="true" className="inline-block origin-bottom whitespace-pre will-change-transform">{c}</span>
          ))}
        </div>
      </div>
    </footer>
  )
}
