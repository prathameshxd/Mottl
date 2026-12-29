"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export interface SentenceChoice {
  id: string
  /** Read out with the choice, such as "Day". */
  label: string
  options: string[]
}

export interface SentenceHeroProps {
  /** The headline in order: plain words, and the words people can change. */
  sentence: (string | SentenceChoice)[]
  text?: React.ReactNode
  /** The words on the button, from what has been picked. */
  action: (picked: Record<string, string>) => string
  onSubmit: (picked: Record<string, string>) => void | Promise<void>
  /** The headline once it has gone through. */
  done?: (picked: Record<string, string>) => string
  defaultPicked?: Record<string, string>
  media?: React.ReactNode
  as?: "h1" | "h2" | "h3"
  className?: string
}

/**
 * The headline is the form. Tap an underlined word to change it, or focus it and
 * press up and down. The rest of the sentence makes room.
 */
export function SentenceHero({ sentence, text, action, onSubmit, done, defaultPicked, media, as: Title = "h1", className }: SentenceHeroProps) {
  const choices = sentence.filter((s): s is SentenceChoice => typeof s !== "string")
  const [picked, setPicked] = React.useState<Record<string, string>>(() => ({ ...Object.fromEntries(choices.map((c) => [c.id, c.options[0]])), ...defaultPicked }))
  const [open, setOpen] = React.useState("")
  const [state, setState] = React.useState<"" | "busy" | "done" | "failed">("")
  const line = React.useRef<HTMLHeadingElement>(null)
  const before = React.useRef<Map<Element, DOMRect> | null>(null)
  const id = React.useId()

  const said = state === "done" ? done?.(picked) : undefined

  // Where every word was, so each one can glide to its new place.
  const remember = () => {
    before.current = new Map(Array.from(line.current?.querySelectorAll("[data-word]") ?? [], (w) => [w, w.getBoundingClientRect()]))
  }
  React.useLayoutEffect(() => {
    const was = before.current
    before.current = null
    if (!was || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    was.forEach((a, el) => {
      const b = el.getBoundingClientRect()
      const [x, y] = [a.left - b.left, a.top - b.top]
      if (x || y) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 650, easing: getComputedStyle(el).getPropertyValue("--ease-spring") || "ease-out" })
    })
  }, [picked])

  const pick = (c: SentenceChoice, value: string) => {
    remember()
    setPicked({ ...picked, [c.id]: value })
  }
  const step = (c: SentenceChoice, by: number) => pick(c, c.options[(c.options.indexOf(picked[c.id]) + by + c.options.length) % c.options.length])

  async function send() {
    setOpen("")
    setState("busy")
    try {
      await onSubmit(picked)
      setState("done")
    } catch {
      setState("failed")
    }
  }

  return (
    <section className={cn("@container relative isolate bg-background text-foreground", className)}>
      <div className="mx-auto grid min-h-[inherit] max-w-[84rem] @4xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col justify-center px-6 py-12 @4xl:py-16 @4xl:pl-14 @4xl:pr-8">
          {/* The answer lies over the question, so the section keeps its height. */}
          <Title ref={line} className="grid text-[clamp(2.75rem,8.6cqw,6.25rem)] leading-[1.1] tracking-[-0.03em] font-(family-name:--font-heading)">
            <span className={cn("[grid-area:1/1]", said && "invisible")}>
              {sentence.map((part, i) =>
                typeof part === "string" ? (
                  part.split(" ").filter(Boolean).map((w, j) => <React.Fragment key={`${i}-${j}`}><span data-word className="inline-block">{w}</span>{" "}</React.Fragment>)
                ) : (
                  <React.Fragment key={part.id}>
                    <span data-word className="inline-block">
                      <Picker id={`${id}-${part.id}`} choice={part} value={picked[part.id]} open={open === part.id} onOpen={(o) => setOpen(o ? part.id : "")} onPick={(v) => pick(part, v)} onStep={(by) => step(part, by)} disabled={state === "busy"} />
                    </span>{" "}
                  </React.Fragment>
                ),
              )}
            </span>
            {said ? <span className="ui-rise text-balance [grid-area:1/1]">{said}</span> : null}
          </Title>
          {text ? <p className="mt-6 max-w-[34ch] text-pretty text-lg leading-snug @4xl:text-xl">{text}</p> : null}
          <div className="mt-8 flex min-h-14 flex-wrap items-center gap-x-5 gap-y-3">
            {state === "done" ? (
              <button type="button" onClick={() => setState("")} className="inline-flex h-14 items-center gap-2.5 rounded-full border-2 border-current px-7 text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">Change it</button>
            ) : (
              <button type="button" disabled={state === "busy"} onClick={send} className="inline-flex h-14 items-center gap-2.5 rounded-full bg-primary px-7 text-lg font-semibold text-primary-foreground outline-none transition-[scale] duration-300 ease-spring active:scale-95 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none">{action(picked)}</button>
            )}
            <span role="status" className={state === "failed" ? "font-medium" : "sr-only"}>{state === "failed" ? "That didn’t go through. Please try again." : state === "done" ? "Done" : ""}</span>
          </div>
        </div>
        {media ? <div className="relative aspect-square min-w-0 overflow-clip @4xl:aspect-auto"><div className="absolute inset-0">{media}</div></div> : null}
      </div>
    </section>
  )
}

function Picker({ id, choice, value, open, onOpen, onPick, onStep, disabled }: { id: string; choice: SentenceChoice; value: string; open: boolean; onOpen: (open: boolean) => void; onPick: (value: string) => void; onStep: (by: number) => void; disabled: boolean }) {
  const root = React.useRef<HTMLSpanElement>(null)
  const list = React.useRef<HTMLSpanElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const [at, setAt] = React.useState({ x: 0, up: false })

  React.useLayoutEffect(() => {
    if (!open) return
    // Keeps the list inside the section, and on the screen.
    const word = root.current!.getBoundingClientRect()
    const box = root.current!.closest("section")!.getBoundingClientRect()
    const { offsetWidth: w, offsetHeight: h } = list.current!
    const x = Math.min(0, Math.min(box.right, innerWidth) - 16 - word.left - w)
    setAt({ x, up: word.bottom + h + 16 > Math.min(innerHeight, box.bottom) && word.top - h - 16 > Math.max(0, box.top) })
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && onOpen(false)
    addEventListener("pointerdown", away)
    return () => removeEventListener("pointerdown", away)
  }, [open])

  return (
    <span ref={root} className="relative inline-block">
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${choice.options.indexOf(value)}` : undefined}
        aria-label={choice.label}
        disabled={disabled}
        onClick={() => onOpen(!open)}
        onBlur={() => onOpen(false)}
        onKeyDown={(e) => {
          const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0
          if (by) onStep(by)
          else if (e.key === "Escape" && open) onOpen(false)
          else return
          e.preventDefault()
        }}
        className="group relative inline-flex rounded-[0.12em] outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="overflow-y-clip pb-[0.1em] [overflow-clip-margin:0.08em]"><span key={value} className="inline-block [animation:ui-word-in_460ms_var(--ease-spring)_both] motion-reduce:[animation:none]">{value}</span></span>
        <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-[0.06em] h-[0.055em] origin-bottom rounded-full bg-current transition-[scale] duration-300 ease-spring group-hover:scale-y-200 motion-reduce:transition-none", open && "scale-y-200")} />
      </button>
      {open ? (
        <span
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={choice.label}
          // Pressing in here must not take the focus from the word.
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          style={{ left: at.x, transformOrigin: `${-at.x + 32}px ${at.up ? "100%" : "0"}` }}
          className={cn("absolute z-20 grid max-h-[min(24rem,70svh)] min-w-44 overflow-y-auto overscroll-contain rounded-[1.6rem] bg-popover p-2 font-sans text-xl font-medium leading-tight tracking-[-0.01em] text-popover-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)] [animation:ui-pop_380ms_var(--ease-spring)_both] motion-reduce:[animation:none]", at.up ? "bottom-full mb-2" : "top-full mt-2")}
        >
          {choice.options.map((o, i) => (
            <span
              key={o}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o === value}
              onClick={() => { onPick(o); onOpen(false) }}
              className="flex min-h-12 cursor-pointer items-center justify-between gap-6 whitespace-nowrap rounded-[1.1rem] px-4 hover:bg-accent hover:text-accent-foreground"
            >
              {o}
              <Check aria-hidden="true" className={cn("size-5", o !== value && "invisible")} />
            </span>
          ))}
        </span>
      ) : null}
    </span>
  )
}
