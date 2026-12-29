"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { rubber, useDrag } from "@/registry/mobile/hooks/use-drag"
import { useSpring } from "@/registry/mobile/hooks/use-spring"

export interface ViewerPhoto {
  src: string
  alt: string
}

export interface PhotoViewerProps {
  photos: ViewerPhoto[]
  /** The photo on show, or null when it is closed. */
  index: number | null
  onIndexChange: (index: number | null) => void
  /** Finds the thumbnail of a photo, so it can grow out of it and go back. */
  thumb?: (index: number) => HTMLElement | null | undefined
  /** Sits at the bottom, for a caption or buttons. */
  footer?: React.ReactNode
  /** It fills the nearest positioned parent. Pass "fixed" to cover the whole screen. */
  className?: string
}

const GAP = 20
const MOST = 4
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** Full screen photos. They grow out of their thumbnail, swipe, zoom under two fingers, and drop back when you pull down. */
export function PhotoViewer({ photos, index, onIndexChange, thumb, footer, className }: PhotoViewerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const shade = React.useRef<HTMLDivElement>(null)
  const extra = React.useRef<HTMLDivElement>(null)
  const close = React.useRef<HTMLButtonElement>(null)
  const view = React.useRef({ zoom: 1, x: 0, y: 0 })
  const start = React.useRef({ x: 0, y: 0, way: "" })
  const lastTap = React.useRef({ time: 0, x: 0, y: 0 })
  const leaving = React.useRef(false)
  const was = React.useRef<number | null>(null)
  const open = index !== null
  const at = index ?? 0

  const image = () => track.current?.children[at]?.querySelector("img") ?? null
  const wide = () => (root.current?.offsetWidth ?? 0) + GAP

  const slide = useSpring((x) => {
    if (track.current) track.current.style.transform = `translateX(${x}px)`
  }, { stiffness: 300, damping: 34 })

  const place = (smooth = false) => {
    const img = image()
    if (!img) return
    const { zoom, x, y } = view.current
    img.style.transition = smooth && !calm() ? "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)" : ""
    img.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`
  }
  const fade = (part: number) => {
    if (shade.current) shade.current.style.opacity = String(part)
    if (extra.current) extra.current.style.opacity = String(part < 1 ? Math.max(0, part * 2 - 1) : 1)
  }

  /** The photo box, inside the root, for the thumbnail and for the full view. */
  const boxOf = (el: Element) => {
    const a = el.getBoundingClientRect()
    const b = root.current!.getBoundingClientRect()
    return { left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px`, borderRadius: getComputedStyle(el).borderRadius }
  }

  // A copy flies between the two places, so nothing else has to move.
  function fly(from: Keyframe, to: Keyframe, focus: string, time: number, easing: string) {
    const img = image()!
    const copy = document.createElement("img")
    copy.src = img.src
    copy.alt = ""
    copy.style.cssText = `position:absolute;object-fit:cover;max-width:none;object-position:${focus};z-index:1`
    root.current!.append(copy)
    img.style.visibility = "hidden"
    return copy.animate([from, to], { duration: time, easing, fill: "both" }).finished.catch(() => {}).then(() => {
      copy.remove()
      img.style.visibility = ""
    })
  }
  const focusOf = (el: Element) => getComputedStyle(el.querySelector("img") ?? el).objectPosition

  React.useLayoutEffect(() => {
    if (index === null) {
      was.current = null
      return
    }
    slide.set(was.current === null ? -index * wide() : slide.value)
    view.current = { zoom: 1, x: 0, y: 0 }
    place()
    if (was.current === null) {
      fade(1)
      close.current?.focus({ preventScroll: true })
      const small = thumb?.(index)
      if (small && !calm()) {
        const img = image()!
        const run = () => {
          shade.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 })
          extra.current!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 520 })
          small.style.visibility = "hidden"
          const spring = getComputedStyle(root.current!).getPropertyValue("--ease-spring") || "ease-out"
          fly(boxOf(small), { ...boxOf(img), borderRadius: "0px" }, focusOf(small), 520, spring).then(() => (small.style.visibility = ""))
        }
        if (img.complete && img.naturalWidth) run()
        else img.decode().then(run, () => {})
      }
    } else if (was.current !== index) slide.to(-index * wide())
    was.current = index
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  async function leave() {
    if (leaving.current || index === null) return
    leaving.current = true
    const small = thumb?.(at)
    const img = image()
    if (small && img && !calm()) {
      const from = boxOf(img)
      const opacity = shade.current!.style.opacity || "1"
      shade.current!.animate([{ opacity }, { opacity: 0 }], { duration: 260, fill: "forwards" })
      fade(Number(opacity) * 0.5)
      small.style.visibility = "hidden"
      await fly({ ...from, borderRadius: "0px" }, boxOf(small), focusOf(small), 380, "cubic-bezier(0.22, 1, 0.36, 1)")
      small.style.visibility = ""
      shade.current?.getAnimations().forEach((a) => a.cancel())
    }
    leaving.current = false
    onIndexChange(null)
    small?.focus({ preventScroll: true })
  }

  const limit = () => {
    const img = image()
    const { zoom } = view.current
    const box = root.current!
    return { x: Math.max(0, ((img?.offsetWidth ?? 0) * zoom - box.offsetWidth) / 2), y: Math.max(0, ((img?.offsetHeight ?? 0) * zoom - box.offsetHeight) / 2) }
  }
  const settle = () => {
    const v = view.current
    v.zoom = Math.max(1, Math.min(MOST, v.zoom))
    const most = limit()
    v.x = Math.max(-most.x, Math.min(most.x, v.x))
    v.y = Math.max(-most.y, Math.min(most.y, v.y))
    place(true)
  }
  const zoomAt = (zoom: number, x: number, y: number) => {
    const v = view.current
    const box = root.current!.getBoundingClientRect()
    const px = x - box.left - box.width / 2
    const py = y - box.top - box.height / 2
    v.x = px - ((px - v.x) * zoom) / v.zoom
    v.y = py - ((py - v.y) * zoom) / v.zoom
    v.zoom = zoom
  }

  useDrag(root, {
    axis: "both",
    claim: ({ dx, dy }) => {
      if (leaving.current) return false
      const way = view.current.zoom > 1 ? "pan" : Math.abs(dx) > Math.abs(dy) ? "swipe" : "drop"
      start.current = way === "swipe" ? { x: slide.value, y: 0, way } : { x: view.current.x, y: view.current.y, way }
    },
    move: ({ dx, dy }) => {
      const { x, y, way } = start.current
      const v = view.current
      if (way === "swipe") {
        const to = x + dx
        const low = -(photos.length - 1) * wide()
        return slide.set(to > 0 ? rubber(to) : to < low ? low + rubber(to - low) : to)
      }
      v.x = x + dx
      if (way === "pan") v.y = y + dy
      else {
        v.y = dy > 0 ? dy : rubber(dy)
        v.zoom = 1 - Math.max(0, Math.min(0.4, dy / 900))
        fade(1 - Math.max(0, Math.min(0.75, dy / 340)))
      }
      place()
    },
    end: ({ dx, vx, vy }) => {
      const { way } = start.current
      const v = view.current
      if (way === "swipe") {
        const far = dx + vx * 0.16
        const next = Math.max(0, Math.min(photos.length - 1, at + (Math.abs(far) > wide() * 0.4 ? -Math.sign(far) : 0)))
        slide.to(-next * wide(), vx)
        if (next !== at) onIndexChange(next)
      } else if (way === "pan") {
        v.x += vx * 0.12
        v.y += vy * 0.12
        settle()
      } else if (v.y + vy * 0.12 > 120) leave()
      else {
        view.current = { zoom: 1, x: 0, y: 0 }
        fade(1)
        place(true)
      }
    },
  })

  // Two fingers zoom around the point between them.
  React.useEffect(() => {
    const el = root.current!
    let from: { far: number; zoom: number } | null = null
    const read = (e: TouchEvent) => {
      const [a, b] = [e.touches[0], e.touches[1]]
      return { far: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }
    }
    const begin = (e: TouchEvent) => {
      if (e.touches.length === 2) from = { far: read(e).far, zoom: view.current.zoom }
    }
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !from) return
      e.preventDefault()
      const now = read(e)
      zoomAt(Math.max(0.7, Math.min(MOST * 1.3, (from.zoom * now.far) / from.far)), now.x, now.y)
      place()
    }
    const end = () => {
      if (!from) return
      from = null
      settle()
    }
    el.addEventListener("touchstart", begin, { passive: true })
    el.addEventListener("touchmove", move, { passive: false })
    el.addEventListener("touchend", end)
    return () => {
      el.removeEventListener("touchstart", begin)
      el.removeEventListener("touchmove", move)
      el.removeEventListener("touchend", end)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, open])

  const round = "grid size-11 place-items-center rounded-full bg-white/15 text-white outline-none transition-[scale,background-color] duration-500 ease-bounce hover:bg-white/25 active:scale-90 focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
  return (
    <div
      ref={root}
      data-slot="photo-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={photos[at]?.alt || "Photo"}
      inert={!open}
      onKeyDown={(e) => {
        const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        if (by && photos[at + by]) onIndexChange(at + by)
        else if (e.key === "Escape") {
          e.stopPropagation()
          leave()
        } else if (e.key === "Tab" && !footer) e.preventDefault()
      }}
      onClick={(e) => {
        if (!(e.target as Element).closest("[data-photo]")) return
        const near = Math.hypot(e.clientX - lastTap.current.x, e.clientY - lastTap.current.y) < 40
        if (e.timeStamp - lastTap.current.time < 320 && near) {
          if (view.current.zoom > 1) view.current = { zoom: 1, x: 0, y: 0 }
          else zoomAt(2.4, e.clientX, e.clientY)
          settle()
          lastTap.current.time = 0
        } else lastTap.current = { time: e.timeStamp, x: e.clientX, y: e.clientY }
      }}
      className={cn("absolute inset-0 z-40 cursor-grab touch-none select-none overflow-hidden text-white active:cursor-grabbing", !open && "invisible", className)}
    >
      <div ref={shade} className="absolute inset-0 bg-black" />
      <div ref={track} className="absolute inset-0 flex" style={{ gap: GAP }}>
        {photos.map((p, i) => (
          <div key={p.src} data-photo aria-hidden={i !== at} className="grid h-full w-full shrink-0 place-items-center overflow-hidden">
            {open && Math.abs(i - at) < 2 ? <img src={p.src} alt={p.alt} draggable={false} className="max-h-full w-full object-contain will-change-transform" /> : null}
          </div>
        ))}
      </div>
      <div ref={extra} className="pointer-events-none absolute inset-0 z-[2] flex flex-col justify-between">
        <div className="flex items-center justify-between px-4 pt-[max(3.25rem,env(safe-area-inset-top))] [&>*]:pointer-events-auto">
          <button ref={close} type="button" aria-label="Close" onClick={leave} className={round}><X aria-hidden="true" className="size-5" /></button>
          <span role="status" className="rounded-full bg-white/15 px-3.5 py-1.5 text-[15px] font-medium tabular-nums">{at + 1} of {photos.length}</span>
        </div>
        {footer ? <div className="pointer-events-auto bg-linear-to-t from-black/70 to-transparent px-5 pb-10 pt-16">{footer}</div> : null}
      </div>
    </div>
  )
}
