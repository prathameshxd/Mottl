"use client"

import * as React from "react"
import { Plus, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ExpandCardProps {
  title: string
  subtitle?: string
  /** An image or anything else that fills its box. Shown in both sizes. */
  media: React.ReactNode
  /** The detail, shown once the card is open. */
  children: React.ReactNode
  className?: string
}

const OPEN = 620
const CLOSE = 380

/** A card that grows out of its own place into a full view, and goes back to it. */
export function ExpandCard({ title, subtitle, media, children, className }: ExpandCardProps) {
  const card = React.useRef<HTMLButtonElement>(null)
  const dialog = React.useRef<HTMLDialogElement>(null)
  const picture = React.useRef<HTMLDivElement>(null)
  const detail = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const [closing, setClosing] = React.useState(false)
  const id = React.useId()

  // Moves the open view between the card's place and its own.
  function travel(out: boolean) {
    const from = card.current?.getBoundingClientRect()
    const el = dialog.current
    if (!from || !el || !picture.current || !detail.current) return
    const to = el.getBoundingClientRect()
    const tall = picture.current.offsetHeight
    const place = (r: { left: number; top: number; width: number; height: number }) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", maxWidth: "none", maxHeight: "none" })
    const spring = getComputedStyle(el).getPropertyValue("--ease-spring") || "ease-out"
    const timing: KeyframeAnimationOptions = out
      ? { duration: OPEN, easing: spring }
      : { duration: CLOSE, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)", fill: "forwards" }
    const run = (node: Element, small: Keyframe, large: Keyframe, more?: KeyframeAnimationOptions) =>
      node.animate(out ? [small, large] : [large, small], { ...timing, ...more })
    // Text keeps its final width, so its lines don't reflow on the way.
    detail.current.style.width = `${to.width}px`
    run(picture.current, { height: `${from.height}px` }, { height: `${tall}px` })
    run(detail.current, { opacity: 0 }, { opacity: 1 }, out ? { duration: 300, delay: 120, easing: "ease-out", fill: "backwards" } : { duration: 140 })
    return run(el, place(from), place(to))
  }

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

  React.useLayoutEffect(() => {
    if (!open) return
    dialog.current?.showModal()
    const page = document.documentElement
    const before = page.style.overflow
    page.style.overflow = "hidden"
    if (!calm()) {
      const move = travel(true)
      move?.finished.then(() => detail.current?.style.removeProperty("width"), () => {})
    }
    return () => {
      page.style.overflow = before
    }
  }, [open])

  async function close() {
    if (closing) return
    setClosing(true)
    if (!calm()) await travel(false)?.finished.catch(() => {})
    dialog.current?.close()
    setOpen(false)
    setClosing(false)
    card.current?.focus({ preventScroll: true })
  }

  const caption = (
    <span className="absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t from-black/70 via-black/35 to-transparent p-5 pt-20 text-left text-white">
      <span className="text-2xl font-semibold leading-7 tracking-[-0.02em]" id={open ? id : undefined}>{title}</span>
      {subtitle ? <span className="mt-1 text-[15px]">{subtitle}</span> : null}
    </span>
  )
  const fill = "[&>img]:size-full [&>img]:object-cover"
  const badge = "absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white text-neutral-950"

  return (
    <>
      <button
        ref={card}
        type="button"
        data-slot="expand-card"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(
          "group relative block aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] bg-muted outline-none",
          "transition-[scale] duration-500 ease-bounce active:scale-[0.96] active:duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
          open && "invisible",
          className,
        )}
      >
        <span className={cn("absolute inset-0 transition-[scale] duration-700 ease-agent group-hover:scale-[1.05] motion-reduce:transition-none", fill)}>{media}</span>
        {caption}
        <span className={cn(badge, "transition-[rotate,scale] duration-500 ease-bounce group-hover:rotate-90 group-hover:scale-110 motion-reduce:transition-none")}><Plus aria-hidden="true" className="size-5" /></span>
      </button>
      {open ? (
        <dialog
          ref={dialog}
          aria-labelledby={id}
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
          onClick={(e) => e.target === e.currentTarget && close()}
          className={cn(
            "fixed inset-0 m-auto h-fit max-h-[calc(100dvh-1.5rem)] w-[min(34rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-[1.75rem] bg-card text-card-foreground shadow-[0_40px_80px_-24px_rgb(0_0_0/0.5)] outline-none",
            "backdrop:animate-[ui-fade_300ms_ease-out] backdrop:bg-black/55 backdrop:transition-opacity backdrop:duration-300",
            closing && "backdrop:opacity-0",
          )}
        >
          <div className="h-full max-h-[calc(100dvh-1.5rem)] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div ref={picture} className={cn("relative h-[min(24rem,48dvh)] shrink-0 overflow-hidden bg-muted", fill)}>
              {media}
              {caption}
            </div>
            <div ref={detail} className="p-5 sm:p-6">{children}</div>
          </div>
          <button type="button" aria-label="Close" onClick={close} className={cn(badge, "outline-none transition-[scale] duration-500 ease-bounce hover:scale-110 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none")}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </dialog>
      ) : null}
    </>
  )
}
