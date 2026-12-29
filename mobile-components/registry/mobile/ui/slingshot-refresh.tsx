"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface SlingshotRefreshProps extends React.ComponentProps<"div"> {
  /** Fetch the new things here. The ball keeps bouncing until it settles. */
  onRefresh: () => Promise<unknown>
}

const READY = 92
const REST = 84
const BALL = 11
const PULL = 1500

/** Pull the list to load a slingshot. Let go and the ball flies, then bounces until the news is in. */
export function SlingshotRefresh({ onRefresh, className, children, ...props }: SlingshotRefreshProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const band = React.useRef<SVGPathElement>(null)
  const ball = React.useRef<SVGCircleElement>(null)
  const sky = React.useRef<SVGSVGElement>(null)
  const go = React.useRef(onRefresh)
  go.current = onRefresh
  const start = React.useRef(() => {})
  const [status, setStatus] = React.useState("")

  React.useEffect(() => {
    const root = box.current!
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let mode: "still" | "pull" | "home" | "play" = "still"
    let gap = 0
    let gapSpeed = 0
    let x = 0
    let y = 0
    let fall = 0
    let dip = 0
    let dipSpeed = 0
    let ready = false
    let done = false
    let frame = 0
    let last = 0
    let from: { x: number; y: number } | null = null

    const paint = () => {
      const wide = root.clientWidth
      const line = Math.max(0, gap - 30)
      list.current!.style.transform = gap ? `translateY(${gap}px)` : ""
      sky.current!.style.opacity = String(Math.min(1, gap / 40))
      sky.current!.style.height = `${Math.max(0, gap)}px`
      const peg = Math.min(line, 24)
      const low = mode === "pull" ? line + BALL : (mode === "play" ? line : peg) + dip
      const side = mode === "play" ? line : peg
      const reach = 34
      band.current!.setAttribute("d", `M20 ${side}Q${(20 + x - reach) / 2} ${(side + low) / 2} ${x - reach / 2} ${low}Q${x} ${low + (mode === "pull" ? 7 : 0)} ${x + reach / 2} ${low}Q${(wide - 20 + x + reach) / 2} ${(side + low) / 2} ${wide - 20} ${side}`)
      ball.current!.setAttribute("cx", String(x))
      ball.current!.setAttribute("cy", String(mode === "pull" ? line : y))
      const squash = mode === "play" && dip > 1 ? Math.min(0.25, dip / 50) : 0
      ball.current!.setAttribute("transform", squash ? `translate(${x} ${y}) scale(${1 + squash} ${1 - squash}) translate(${-x} ${-y})` : "")
      ball.current!.style.opacity = mode === "home" ? "0" : "1"
      ball.current!.style.fill = ready || mode === "play" ? "var(--love)" : "currentColor"
    }
    const tick = (now: number) => {
      const time = Math.min(0.032, (now - last) / 1000) / 4
      last = now
      const goal = mode === "play" ? REST : 0
      for (let i = 0; i < 4; i++) {
        gapSpeed += ((goal - gap) * 260 - gapSpeed * 24) * time
        gap += gapSpeed * time
        if (mode !== "play") {
          dipSpeed += (-dip * 900 - dipSpeed * 10) * time
          dip += dipSpeed * time
          continue
        }
        const floor = Math.max(0, gap - 30) - BALL
        const deep = y - floor
        fall += (deep > 0 ? PULL - deep * 1100 : PULL) * time
        y += fall * time
        if (deep > 0) {
          dip = deep
          dipSpeed = fall
          // It leaves with the same kick every time, or flies off when the work is done.
          if (fall < 0 && y - floor < 3) {
            if (done) {
              mode = "home"
              fall = 0
            } else fall = -330
          }
        } else {
          dipSpeed += (-dip * 900 - dipSpeed * 10) * time
          dip += dipSpeed * time
        }
      }
      if (mode === "home" && Math.abs(gap) < 0.3 && Math.abs(gapSpeed) < 4) {
        mode = "still"
        gap = gapSpeed = dip = dipSpeed = 0
        ready = false
        frame = 0
        return paint()
      }
      paint()
      frame = requestAnimationFrame(tick)
    }
    const run = () => {
      last = performance.now()
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const refresh = () => {
      if (mode === "play") return
      const flying = mode === "pull"
      if (!flying) x = root.clientWidth / 2
      mode = "play"
      done = false
      ready = true
      y = flying ? gap - 30 : -20
      fall = flying ? -(500 + gap * 3) : 0
      dip = 0
      setStatus("Refreshing")
      const end = () => {
        done = true
        setStatus("Up to date")
        if (!calm.matches) return
        mode = "still"
        gap = 0
        ready = false
        paint()
      }
      go.current().then(end, () => {
        end()
        setStatus("Couldn’t refresh")
      })
      if (!calm.matches) return run()
      gap = REST
      y = REST - 30 - BALL
      paint()
    }
    start.current = refresh

    const grab = (cx: number, cy: number) => {
      if (mode === "still" && root.scrollTop <= 0) from = { x: cx, y: cy }
    }
    const drag = (cx: number, cy: number, e: Event) => {
      if (!from) return
      const far = cy - from.y
      if (mode === "still") {
        if (far < -4 || Math.abs(cx - from.x) > Math.abs(far) + 6) return void (from = null)
        if (far < 6) return
        mode = "pull"
      }
      if (e.cancelable) e.preventDefault()
      const edge = root.getBoundingClientRect()
      gap = 170 * (1 - Math.exp(-Math.max(0, far - 6) / 190))
      x = Math.max(60, Math.min(edge.width - 60, cx - edge.left))
      const now = gap > READY
      if (now && !ready) navigator.vibrate?.(10)
      ready = now
      paint()
    }
    const drop = () => {
      from = null
      if (mode !== "pull") return
      if (ready) return refresh()
      mode = "home"
      dip = 20
      run()
    }

    const touch = (e: TouchEvent) => grab(e.touches[0].clientX, e.touches[0].clientY)
    const touching = (e: TouchEvent) => drag(e.touches[0].clientX, e.touches[0].clientY, e)
    const mouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button) return
      grab(e.clientX, e.clientY)
    }
    const mousing = (e: PointerEvent) => e.pointerType === "mouse" && drag(e.clientX, e.clientY, e)
    const up = (e: PointerEvent) => e.pointerType === "mouse" && drop()
    root.addEventListener("touchstart", touch, { passive: true })
    root.addEventListener("touchmove", touching, { passive: false })
    root.addEventListener("touchend", drop)
    root.addEventListener("touchcancel", drop)
    root.addEventListener("pointerdown", mouse)
    addEventListener("pointermove", mousing)
    addEventListener("pointerup", up)
    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener("touchstart", touch)
      root.removeEventListener("touchmove", touching)
      root.removeEventListener("touchend", drop)
      root.removeEventListener("touchcancel", drop)
      root.removeEventListener("pointerdown", mouse)
      removeEventListener("pointermove", mousing)
      removeEventListener("pointerup", up)
    }
  }, [])

  return (
    <div ref={box} data-slot="slingshot-refresh" className={cn("relative select-none overflow-y-auto overflow-x-hidden overscroll-contain", className)} {...props}>
      <button type="button" onClick={() => start.current()} className="absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-none ring-ring focus-visible:ring-2 [&:not(:focus-visible)]:sr-only">Refresh</button>
      <svg ref={sky} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0 w-full overflow-hidden text-foreground">
        <path ref={band} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle ref={ball} r={BALL} className="transition-[fill] duration-200" />
      </svg>
      <div ref={list}>{children}</div>
      <span role="status" className="sr-only">{status}</span>
    </div>
  )
}
