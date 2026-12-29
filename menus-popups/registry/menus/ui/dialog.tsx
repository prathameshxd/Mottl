"use client"

import * as React from "react"
import { flushSync } from "react-dom"

import { cn } from "@/lib/utils"

export interface DialogProps {
  /** What the button that opens it shows. */
  label: React.ReactNode
  title: string
  text?: React.ReactNode
  /** The rest of it. Call close when you are done. */
  children: (close: () => void) => React.ReactNode
  /** A press outside shakes it instead of closing it, for questions that need an answer. */
  mustAnswer?: boolean
  /** Runs after it has closed. */
  onClosed?: () => void
  /** Styles the button. The dialog starts from its colour and shape. */
  className?: string
  /** Styles the dialog. */
  dialogClassName?: string
}

/** The button you press becomes the dialog, and folds back into the button when you're done. */
export function Dialog({ label, title, text, children, mustAnswer, onClosed, className, dialogClassName }: DialogProps) {
  const id = React.useId()
  const trigger = React.useRef<HTMLButtonElement>(null)
  const box = React.useRef<HTMLDialogElement>(null)
  const skin = React.useRef<HTMLSpanElement>(null)
  const ghost = React.useRef<HTMLSpanElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const busy = React.useRef(false)

  /** Moves the skin between the button and the full dialog. */
  function morph(way: "open" | "close") {
    const a = trigger.current!.getBoundingClientRect()
    const b = box.current!.getBoundingClientRect()
    const from = getComputedStyle(trigger.current!)
    const to = getComputedStyle(box.current!)
    const small = { left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px`, borderRadius: `${Math.min(parseFloat(from.borderRadius) || 0, a.height / 2)}px`, backgroundColor: from.backgroundColor }
    const large = { left: "0px", top: "0px", width: `${b.width}px`, height: `${b.height}px`, borderRadius: "28px", backgroundColor: to.getPropertyValue("--popover") || "#fff" }
    const opening = way === "open"
    const easing = opening ? to.getPropertyValue("--ease-spring") || "ease-out" : "cubic-bezier(0.3, 0, 0.1, 1)"
    const time = opening ? 620 : 300
    const text = { color: from.color, font: from.font }
    Object.assign(ghost.current!.style, text)
    ghost.current!.animate([{ opacity: opening ? 1 : 0 }, { opacity: opening ? 0 : 1 }], { duration: opening ? 130 : 140, delay: opening ? 0 : 150, fill: "both" })
    body.current!.animate(
      opening ? [{ opacity: 0, transform: "translateY(18px) scale(0.97)" }, { opacity: 1, transform: "none" }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: opening ? 420 : 110, delay: opening ? 190 : 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" },
    )
    return skin.current!.animate(opening ? [small, large] : [large, small], { duration: time, easing, fill: "both" })
  }
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

  function show() {
    // The content has to be there first, so its size is known.
    flushSync(() => setOpen(true))
    box.current!.showModal()
    box.current!.dataset.shown = ""
    if (still()) return
    const move = morph("open")
    // Let go at the end, so the dialog can still grow with its content.
    move.onfinish = () => move.cancel()
  }
  function close() {
    if (busy.current || !box.current?.open) return
    const done = () => {
      busy.current = false
      box.current?.close()
      for (const el of [skin.current, ghost.current, body.current]) el?.getAnimations().forEach((a) => a.cancel())
      setOpen(false)
      onClosed?.()
    }
    delete box.current.dataset.shown
    if (still()) return done()
    busy.current = true
    morph("close").onfinish = done
  }
  function refuse() {
    if (!mustAnswer) return close()
    if (!still()) box.current?.animate([{ translate: "0" }, { translate: "-9px" }, { translate: "8px" }, { translate: "-5px" }, { translate: "2px" }, { translate: "0" }], { duration: 380, easing: "ease-out" })
  }

  return (
    <>
      <button ref={trigger} type="button" data-slot="dialog-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={show} className={cn("inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none [&_svg]:size-[18px]", className, open && "opacity-0 transition-none")}>{label}</button>
      <dialog
        ref={box}
        data-slot="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={text ? `${id}-text` : undefined}
        onCancel={(e) => { e.preventDefault(); close() }}
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget) return
          const b = e.currentTarget.getBoundingClientRect()
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) refuse()
        }}
        className={cn("m-auto w-[min(27rem,calc(100vw-2rem))] max-w-none overflow-visible bg-transparent p-0 text-popover-foreground outline-none backdrop:bg-black/45 backdrop:opacity-0 backdrop:transition-opacity backdrop:duration-300 data-shown:backdrop:opacity-100", dialogClassName)}
      >
        <span ref={skin} aria-hidden="true" className="absolute left-0 top-0 block size-full overflow-hidden rounded-[28px] bg-popover shadow-[0_50px_100px_-30px_rgb(0_0_0/0.6)]">
          <span ref={ghost} className="absolute inset-0 flex items-center justify-center gap-2 whitespace-nowrap opacity-0 [&_svg]:size-[18px]">{label}</span>
        </span>
        <div ref={body} className="relative p-7">
          <h2 id={`${id}-title`} className="text-[1.7rem] font-semibold leading-[1.1] tracking-[-0.035em]">{title}</h2>
          {text ? <p id={`${id}-text`} className="mt-2.5 text-pretty text-[17px] leading-snug text-muted-foreground">{text}</p> : null}
          <div className="mt-6">{open ? children(close) : null}</div>
        </div>
      </dialog>
    </>
  )
}
