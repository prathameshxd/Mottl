"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface MorphProps extends Omit<React.ComponentProps<"div">, "children"> {
  open: boolean
  /** The small shape. */
  closed: React.ReactNode
  /** The large shape. */
  children: React.ReactNode
  /** Width of the large shape in pixels. It never grows past the space available. */
  openWidth?: number
  align?: "start" | "center" | "end"
  /** Opens over the page in this direction, without pushing anything around it. */
  float?: "up" | "down"
}

/**
 * One surface that springs between two sizes. Both sides stay mounted and are
 * measured, so either can change while the other shows.
 */
export function Morph({
  open,
  closed,
  children,
  openWidth = 360,
  align = "center",
  float,
  className,
  ...props
}: MorphProps) {
  const outer = React.useRef<HTMLDivElement>(null)
  const small = React.useRef<HTMLDivElement>(null)
  const large = React.useRef<HTMLDivElement>(null)
  const [size, setSize] = React.useState<{ sw: number; sh: number; lw: number; lh: number; room: number } | null>(null)
  const [ready, setReady] = React.useState(false)

  React.useLayoutEffect(() => {
    const measure = () => {
      if (!outer.current || !small.current || !large.current) return
      const room = float ? window.innerWidth - 32 : outer.current.clientWidth
      const next = {
        sw: small.current.offsetWidth,
        sh: small.current.offsetHeight,
        lw: Math.min(openWidth, room),
        lh: large.current.offsetHeight,
        room,
      }
      setSize((old) => (old && old.sw === next.sw && old.sh === next.sh && old.lw === next.lw && old.lh === next.lh && old.room === next.room ? old : next))
    }
    measure()
    const watch = new ResizeObserver(measure)
    for (const el of [outer.current, small.current, large.current]) if (el) watch.observe(el)
    window.addEventListener("resize", measure)
    // Take the first size without moving to it.
    const frame = requestAnimationFrame(() => setReady(true))
    return () => {
      watch.disconnect()
      window.removeEventListener("resize", measure)
      cancelAnimationFrame(frame)
    }
  }, [openWidth, float])

  const side = align === "start" ? "left-0" : align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"
  const layer = cn("absolute", side, float === "up" ? "bottom-0" : "top-0")
  const leave = "pointer-events-none scale-90 opacity-0 blur-[6px] duration-150 ease-out"
  const enter = "scale-100 opacity-100 blur-0 delay-75 duration-500 ease-spring"

  return (
    <div
      ref={outer}
      data-slot="morph"
      style={float && size ? { width: size.sw, height: size.sh } : undefined}
      className={cn("relative flex", !float && "w-full", align === "center" ? "justify-center" : align === "end" ? "justify-end" : "justify-start")}
    >
      <div
        data-open={open}
        style={size ? { width: open ? size.lw : size.sw, height: open ? size.lh : size.sh } : undefined}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-[1.75rem] bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08),0_24px_48px_-24px_rgb(0_0_0/0.45)]",
          float && cn("absolute z-20", side, float === "up" ? "bottom-0" : "top-0"),
          ready && "transition-[width,height,border-radius] duration-[650ms] ease-spring motion-reduce:transition-none",
          className,
        )}
        {...props}
      >
        <div
          ref={small}
          inert={open}
          // Limited by the space around the shape, not by the size it has now.
          style={{ maxWidth: size?.room }}
          className={cn(size && layer, "w-max origin-center transition-[opacity,scale,filter] motion-reduce:transition-none", open ? leave : enter)}
        >
          {closed}
        </div>
        <div
          ref={large}
          inert={!open}
          style={{ width: size?.lw ?? openWidth }}
          className={cn(layer, "origin-center transition-[opacity,scale,filter] motion-reduce:transition-none", open ? enter : leave)}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
