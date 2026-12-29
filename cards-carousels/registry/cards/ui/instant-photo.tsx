"use client"

import * as React from "react"

import { useDrag } from "@/registry/cards/hooks/use-drag"
import { cn } from "@/lib/utils"

export interface InstantPhotoItem {
  id: string
  /** What the picture shows. */
  title: string
  media: React.ReactNode
}

export interface InstantPhotoProps {
  /** Each press of the shutter takes the next one. */
  items: InstantPhotoItem[]
  onShot?: (id: string) => void
  /** Seconds until a picture is clear, if nobody shakes it. */
  develops?: number
  className?: string
}

/** A camera that prints. The picture comes up slowly from nothing, faster if you shake it. */
export function InstantPhoto({ items, onShot, develops = 9, className }: InstantPhotoProps) {
  const [shot, setShot] = React.useState(0)
  const hold = React.useRef<HTMLDivElement>(null)
  const print = React.useRef<HTMLDivElement>(null)
  const flash = React.useRef<HTMLSpanElement>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const engine = React.useRef({ start: () => {}, grab: () => {}, move: (_x: number, _y: number) => {}, drop: () => {} })
  const now = items[shot % items.length]
  const old = shot > 0 ? items[(shot - 1) % items.length] : undefined

  React.useLayoutEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let ready = 0
    let frame = 0
    let last = 0
    let held = false
    const at = { x: 0, y: 0, vx: 0, vy: 0 }
    const want = { x: 0, y: 0 }
    const draw = () => {
      const el = print.current
      if (!el) return
      const d = ready * ready * (3 - 2 * ready)
      el.style.setProperty("--film", String(Math.max(0, 1 - ready * 1.35) ** 1.3))
      el.style.setProperty("--look", `saturate(${(0.1 + d * 0.9).toFixed(3)}) contrast(${(0.45 + d * 0.55).toFixed(3)}) brightness(${(1.45 - d * 0.45).toFixed(3)})`)
      if (hold.current) hold.current.style.transform = `translate(${at.x}px, ${at.y}px) rotate(${Math.max(-24, Math.min(24, at.vx * 0.012 + at.x * 0.05))}deg)`
    }
    const loop = (time: number) => {
      const dt = Math.min(0.034, (time - last) / 1000)
      last = time
      for (const [p, v, w] of [["x", "vx", "x"], ["y", "vy", "y"]] as const) {
        const force = held ? 900 : 150
        at[v] += ((want[w] - at[p]) * force - at[v] * (held ? 46 : 11)) * dt
        at[p] += at[v] * dt
      }
      // Shaking warms the print, or so people say. Here it works.
      ready = Math.min(1, ready + dt / develops + (held ? Math.hypot(at.vx, at.vy) * dt * 0.00026 : 0))
      draw()
      const still = !held && Math.hypot(at.vx, at.vy) < 2 && Math.hypot(at.x, at.y) < 0.3
      frame = ready < 1 || !still ? requestAnimationFrame(loop) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    engine.current = {
      start() {
        ready = 0
        at.x = at.y = at.vx = at.vy = want.x = want.y = 0
        if (calm.matches) ready = 1
        draw()
        if (!calm.matches) wake()
      },
      grab() {
        held = true
      },
      move(x, y) {
        want.x = x
        want.y = y
        wake()
      },
      drop() {
        held = false
        want.x = want.y = 0
        wake()
      },
    }
    // The first one is waiting inside until you see the camera.
    draw()
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watch.disconnect()
        engine.current.start()
      },
      { threshold: 0.35 },
    )
    if (root.current) watch.observe(root.current)
    return () => {
      cancelAnimationFrame(frame)
      frame = 0
      watch.disconnect()
    }
  }, [develops])

  const press = () => {
    setShot(shot + 1)
    onShot?.(items[(shot + 1) % items.length].id)
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) flash.current?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 520, easing: "ease-out" })
  }
  React.useLayoutEffect(() => {
    if (!shot) return
    engine.current.start()
  }, [shot])

  useDrag(hold, {
    axis: "both",
    // A mouse can go any way. A finger moving up or down is scrolling the page.
    claim: (d) => (d.touch && Math.abs(d.dy) > Math.abs(d.dx) ? false : engine.current.grab()),
    move: (d) => engine.current.move(d.dx, d.dy),
    end: () => engine.current.drop(),
  })

  const paper = "absolute inset-0 rounded-[0.9cqw] bg-[#f7f5ef] shadow-[0_4cqw_6cqw_-3cqw_rgb(0_0_0/0.45),0_0_0_1px_rgb(0_0_0/0.05)]"
  const frame = "absolute inset-x-[2.8cqw] top-[2.8cqw] aspect-square overflow-hidden bg-[#20302f] [&>img]:size-full [&>img]:object-cover"

  return (
    <div ref={root} data-slot="instant-photo" className={cn("w-full select-none [container-type:inline-size]", className)}>
      <div className="relative h-[121cqw]">
        {/* Everything the slot prints is cut off at the slot. */}
        <div className="absolute inset-x-[-30cqw] bottom-[-30cqw] top-[53cqw] [clip-path:inset(0)]">
          {old ? (
            <div key={`old-${shot}`} aria-hidden="true" className="absolute left-1/2 top-[3cqw] -ml-[26cqw] h-[61cqw] w-[52cqw] animate-[ui-photo-away_700ms_ease-in_both] motion-reduce:hidden">
              <div className={paper}><div className={frame}>{old.media}</div></div>
            </div>
          ) : null}
          <div key={shot} className="absolute left-1/2 top-[3cqw] -ml-[26cqw] h-[61cqw] w-[52cqw] animate-[ui-photo-out_1500ms_linear_both] motion-reduce:animate-none">
            <div ref={hold} className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing">
              <div ref={print} className={paper} style={{ "--film": 1 } as React.CSSProperties}>
                <div className={frame}>
                  <div role="img" aria-label={now.title} className="size-full [&>img]:size-full [&>img]:object-cover" style={{ filter: "var(--look, none)" }}>{now.media}</div>
                  <div className="absolute inset-0 bg-[linear-gradient(160deg,#4c5f58,#2b3836_60%,#25302f)]" style={{ opacity: "var(--film)" }} />
                  <div className="absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/0.2),transparent_32%)]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-[7cqw] top-0 h-[55cqw]">
          <div className="absolute right-[9cqw] top-[0.6cqw] h-[5cqw] w-[13cqw] rounded-t-[1.6cqw] bg-[#cfc8ba]" />
          <div className="absolute inset-x-0 bottom-0 top-[4cqw] rounded-[5cqw_5cqw_3cqw_3cqw] bg-[linear-gradient(#fbf8f1,#e9e3d6_62%,#d3ccbd)] shadow-[0_5cqw_7cqw_-4cqw_rgb(0_0_0/0.5),inset_0_0.5cqw_0_#fff,inset_0_-0.8cqw_0.6cqw_rgb(0_0_0/0.1)]" />
          {/* Flash */}
          <div className="absolute left-[6cqw] top-[9cqw] h-[10cqw] w-[17cqw] rounded-[1.8cqw] bg-[#1b1b1d] p-[1cqw]">
            <div className="relative size-full overflow-hidden rounded-[1cqw] bg-[repeating-linear-gradient(90deg,#dfe6ea_0_0.7cqw,#aeb9c0_0.7cqw_1.4cqw)]"><div className="absolute inset-0 bg-linear-to-br from-white/80 to-transparent" /></div>
          </div>
          <span ref={flash} aria-hidden="true" className="pointer-events-none absolute left-[-18cqw] top-[-18cqw] z-30 size-[66cqw] rounded-full bg-[radial-gradient(closest-side,#fff_0,rgb(255_255_255/0.85)_18%,transparent)] opacity-0" />
          {/* Viewfinder */}
          <div className="absolute right-[7cqw] top-[9cqw] size-[10cqw] rounded-[1.8cqw] bg-[#1b1b1d] p-[2cqw]"><div className="size-full rounded-[0.8cqw] bg-[linear-gradient(135deg,#7f95a8,#1d2935_60%)]" /></div>
          {/* Lens */}
          <div className="absolute left-1/2 top-[8cqw] size-[34cqw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#0b0b0d_0_61%,#2a2a2d_62%_72%,#131315_73%_84%,#3a3a3e_85%_89%,#161618_90%)] shadow-[0_2cqw_3cqw_-1cqw_rgb(0_0_0/0.55),0_0_0_1.2cqw_#f5f1e7,0_0_0_1.5cqw_rgb(0_0_0/0.16)]">
            <div className="absolute inset-[23%] rounded-full bg-[radial-gradient(circle_at_50%_50%,#030306_24%,#152647_52%,#3b2358_74%,#07070c_90%)]" />
            <div className="absolute left-[33%] top-[29%] h-[13%] w-[19%] -rotate-[32deg] rounded-full bg-white/75 blur-[0.35cqw]" />
            <div className="absolute bottom-[34%] right-[36%] size-[5%] rounded-full bg-white/45" />
          </div>
          <button
            type="button"
            aria-label="Take a photo"
            onClick={press}
            className="absolute bottom-[8cqw] left-[8.5cqw] size-[12cqw] min-h-11 min-w-11 rounded-full bg-[radial-gradient(circle_at_38%_28%,#ff7a5c,#e2311a_52%,#a81d0b)] shadow-[0_0.9cqw_0_#8a1708,0_1.7cqw_1.8cqw_rgb(0_0_0/0.35),0_0_0_1cqw_#d8d1c2] outline-none transition-[translate,box-shadow] duration-300 ease-bounce active:translate-y-[0.7cqw] active:shadow-[0_0.2cqw_0_#8a1708,0_0.4cqw_0.6cqw_rgb(0_0_0/0.35),0_0_0_1cqw_#d8d1c2] active:duration-75 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
          />
          {/* The slot */}
          <div className="absolute inset-x-[13cqw] bottom-[0.6cqw] h-[2.3cqw] rounded-full bg-[#17171a] shadow-[inset_0_0.6cqw_0.6cqw_#000,0_0.3cqw_0_rgb(255_255_255/0.8)]" />
        </div>
      </div>
    </div>
  )
}
