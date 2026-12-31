import * as React from "react"
import { Star, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLooks } from "./face"
import { to } from "./go"
import { count } from "./site"
import { edge, openRepo, REPO } from "./star"

/** Seconds on the site before it asks. Only while the tab is in front, and moving between pages keeps the count. */
const WAIT = 15
/** After a press it waits this many seconds, and longer when the cursor is still in a text field. */
const [QUIET, TYPING] = [2, 5]
/** Once it was up this long, it doesn't come back after making room. */
const SEEN = 6
const field = "input:not([type=checkbox], [type=radio], [type=range], [type=button]), textarea, select, [contenteditable]"
/** Something is open over the page: search, the code, a pop-up in an example, or the list of packages. */
const covered = "dialog[open], [aria-modal=true], header [aria-expanded=true]"
/** It never lies on these. The yellow star on the first page asks the same thing, so there it isn't needed. */
const keepClear = "[data-slot=site-button], footer a, [aria-labelledby=star]"

/** A browser can refuse to store anything. Then it just asks again next time. */
const memory = {
  get(where: "localStorage" | "sessionStorage", key: string) {
    try { return window[where].getItem(key) } catch { return null }
  },
  set(where: "localStorage" | "sessionStorage", key: string, value: string) {
    try { window[where].setItem(key, value) } catch { /* It is only a courtesy. */ }
  },
}
const ANSWERED = "mottl:asked"
const SPENT = "mottl:here"

/** The face from the logo and a star, on one grid of dots. Each dot knows how big it is in both. */
const SIDE = 13
const eyes = [[4, 4], [4, 5], [8, 4], [8, 5]]
const smile = [[4, 8], [8, 8], [5, 9], [6, 9], [7, 9]]
const dots = Array.from({ length: SIDE * SIDE }, (_, i) => {
  const [x, y] = [i % SIDE, Math.floor(i / SIDE)]
  const deep = -edge((x + 0.5 - SIDE / 2) / 6.9, (SIDE / 2 + 0.5 - (y + 0.5)) / 6.9, 0.4, 0.1) * 6.9
  const star = Math.min(1, Math.max(0, 0.5 + deep * 0.6))
  return { x, y, star: star < 0.24 ? 0 : star, face: smile.some(([a, b]) => a === x && b === y) ? 1 : 0, wait: `${Math.round(Math.hypot(x - 6, y - 6) * 16)}ms` }
})
const dot = "origin-center transition-[scale] duration-500 ease-spring [transform-box:fill-box] motion-reduce:transition-none"

/** Near the star button the face turns into a star, and with a press it leaves through the top of the card. */
function DotFace({ mood }: { mood: "face" | "star" | "gone" }) {
  const face = mood === "face"
  return (
    <span data-face="" aria-hidden="true" className="relative block size-[5.25rem] shrink-0 max-[359px]:size-16">
      <svg viewBox={`0 0 ${SIDE} ${SIDE}`} className="absolute inset-0 size-full">
        {dots.map(({ x, y }) => <circle key={`${x} ${y}`} cx={x + 0.5} cy={y + 0.5} r={0.11} fill="currentColor" />)}
      </svg>
      <svg viewBox={`0 0 ${SIDE} ${SIDE}`} className={cn("absolute inset-0 size-full overflow-visible transition-[translate] motion-reduce:transition-none", mood === "gone" ? "-translate-y-[9rem] delay-200 duration-[420ms] ease-in" : "duration-700 ease-bounce")}>
        {dots.map(({ x, y, star, face: on, wait }) => (star || on ? <circle key={`${x} ${y}`} cx={x + 0.5} cy={y + 0.5} r={0.47} fill="currentColor" style={{ scale: face ? on : star, transitionDelay: wait }} className={dot} /> : null))}
        <g className="transition-[translate] duration-500 ease-spring motion-reduce:transition-none [translate:calc(var(--look-x,0)*1px)_calc(var(--look-y,0)*0.8px)]">
          <g style={{ transformOrigin: "6.5px 5.5px" }} className="animate-[site-blink_4.6s_infinite] motion-reduce:animate-none">
            {eyes.map(([x, y]) => <circle key={`${x} ${y}`} cx={x + 0.5} cy={y + 0.5} r={0.47} fill="currentColor" style={{ scale: face ? 1 : 0 }} className={dot} />)}
          </g>
        </g>
      </svg>
    </span>
  )
}

type Phase = "waiting" | "asking" | "sent" | "back" | "over"
const words = {
  asking: ["Still poking around?", "Mottl is free. A star on GitHub helps other people find it."],
  sent: ["One more press", "The Star button is near the top of the page on GitHub."],
  back: ["Welcome back", "If you gave us a star, thank you."],
}

/**
 * A small card for people who go straight to a component and never see the rest. It asks once for a star or a component.
 * It isn't in the page's HTML, it never takes the focus, and it moves out of the way of the buttons people came for.
 */
export function Ask() {
  const [phase, setPhase] = React.useState<Phase>("waiting")
  const [up, setUp] = React.useState(false)
  /** The right corner first. The left one when there is a button in the way. */
  const [left, setLeft] = React.useState(false)
  const [eager, setEager] = React.useState(false)
  const card = useLooks()
  const cameFrom = React.useRef<HTMLElement | null>(null)
  const now = React.useRef(phase)
  now.current = phase

  const leave = React.useCallback(() => {
    const el = card.current
    if (el?.contains(document.activeElement)) (cameFrom.current?.isConnected ? cameFrom.current : (document.activeElement as HTMLElement)).focus({ preventScroll: true })
    if (el?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
    setUp(false)
    setPhase("over")
  }, [card])
  const answer = React.useCallback(() => memory.set("localStorage", ANSWERED, "1"), [])

  React.useEffect(() => {
    if (memory.get("localStorage", ANSWERED) || memory.get("sessionStorage", SPENT) === "over") return
    let spent = Number(memory.get("sessionStorage", SPENT)) || 0
    let [last, seen, pressed, scrolled, said] = [performance.now(), 0, -Infinity, -Infinity, 0]
    let [isUp, isLeft] = [false, false]
    const down = new Set<number>()

    const show = (yes: boolean) => { isUp = yes; setUp(yes) }
    const clear = (onLeft: boolean) => {
      const el = card.current
      if (!el) return false
      // Where it would be, not where it is on its way to.
      const gap = innerHeight - el.offsetTop - el.offsetHeight
      const from = onLeft ? gap : document.documentElement.clientWidth - gap - el.offsetWidth
      const [left, top, right, bottom] = [from - 8, el.offsetTop - 8, from + el.offsetWidth + 8, innerHeight]
      return ![...document.querySelectorAll(keepClear)].some((b) => {
        const r = b.getBoundingClientRect()
        return r.width > 0 && r.right > left && r.left < right && r.bottom > top && r.top < bottom
      })
    }
    const busy = (time: number) => {
      const wait = document.activeElement?.matches(field) ? TYPING : QUIET
      return down.size > 0 || time - pressed < wait * 1000 || Boolean(document.querySelector(covered))
    }
    /** Makes room. If people had time to read it, that was it for this visit. */
    const duck = () => {
      show(false)
      if (seen < SEEN) return
      memory.set("sessionStorage", SPENT, "over")
      setPhase("over")
    }

    const tick = () => {
      const time = performance.now()
      const step = Math.min(1, (time - last) / 1000)
      last = time
      if (document.hidden || now.current === "over") return
      if (now.current === "waiting") {
        spent += step
        memory.set("sessionStorage", SPENT, spent.toFixed(1))
        if (spent >= WAIT && !busy(time)) setPhase("asking")
        return
      }
      if (now.current !== "asking") {
        said += step
        if (said > (now.current === "back" ? 5 : 9) || !clear(isLeft)) leave()
        return
      }
      if (isUp) seen += step
      const inside = card.current?.contains(document.activeElement)
      if (isUp && !inside && !clear(isLeft)) return duck()
      if (isUp || time - scrolled < 500 || busy(time)) return
      const side = [false, true].find(clear)
      if (side === undefined) return
      isLeft = side
      setLeft(side)
      show(true)
    }
    const timer = setInterval(tick, 250)

    const press = (e: Event) => {
      if (card.current?.contains(e.target as Node)) return
      pressed = performance.now()
      if (e.type === "pointerdown") down.add((e as PointerEvent).pointerId)
      else if (e.type !== "keydown" && e.type !== "input") down.delete((e as PointerEvent).pointerId)
    }
    let frame = 0
    const scroll = () => {
      scrolled = performance.now()
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (now.current === "asking" && isUp && !card.current?.contains(document.activeElement) && !clear(isLeft)) duck()
      })
    }
    const turned = () => {
      last = performance.now()
      down.clear()
      if (document.hidden || now.current !== "sent") return
      said = 0
      setPhase("back")
    }
    /** They went to GitHub some other way, so there is nothing left to ask. */
    const went = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]")
      if (link?.href !== REPO || card.current?.contains(link)) return
      answer()
      leave()
    }
    const presses = ["pointerdown", "pointerup", "pointercancel", "keydown", "input"] as const
    for (const p of presses) addEventListener(p, press, { capture: true, passive: true })
    addEventListener("scroll", scroll, { passive: true })
    document.addEventListener("visibilitychange", turned)
    document.addEventListener("click", went)
    return () => {
      clearInterval(timer)
      cancelAnimationFrame(frame)
      for (const p of presses) removeEventListener(p, press, { capture: true })
      removeEventListener("scroll", scroll)
      document.removeEventListener("visibilitychange", turned)
      document.removeEventListener("click", went)
    }
  }, [answer, card, leave])

  // It stays in the page a moment longer, to slide out.
  const [here, setHere] = React.useState(false)
  const last = React.useRef<keyof typeof words>("asking")
  if (phase !== "waiting" && phase !== "over") last.current = phase
  React.useEffect(() => {
    if (phase === "waiting") return
    if (phase !== "over") return setHere(true)
    const t = setTimeout(() => setHere(false), 500)
    return () => clearTimeout(t)
  }, [phase])

  function give(e: React.MouseEvent) {
    answer()
    count("GitHub star", "Star card")
    setPhase("sent")
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // The star leaves first, so you get to see it, and then GitHub opens.
    e.preventDefault()
    setTimeout(openRepo, 700)
  }

  const [title, text] = words[last.current]
  const asking = last.current === "asking"
  const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[#1d1503] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ffc22e]"
  return (
    <>
      <div role="status" className="sr-only">{up ? `${title} ${text}${asking ? " There is a card about it at the end of the page." : ""}` : ""}</div>
      {here ? (
        <aside
          ref={card}
          aria-label="Help Mottl"
          data-nosnippet=""
          inert={!up}
          onFocus={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) cameFrom.current = e.relatedTarget as HTMLElement | null }}
          onKeyDown={(e) => { if (e.key === "Escape") { answer(); leave() } }}
          className={cn(
            "fixed bottom-3 z-50 w-[calc(100%-1.5rem)] max-w-[23rem] overflow-hidden rounded-[1.75rem] bg-[#ffc22e] p-4 text-[#1d1503] shadow-[0_24px_50px_-24px_rgb(29_21_3/0.6)] transition-[translate,visibility] motion-reduce:transition-none print:hidden sm:bottom-6",
            left ? "left-3 sm:left-6" : "right-3 sm:right-6",
            up ? "duration-700 ease-spring" : "invisible translate-y-[calc(100%+3rem)] duration-300 ease-in",
          )}
        >
          <div className="flex items-center gap-4">
            <DotFace mood={last.current === "sent" ? "gone" : eager && asking ? "star" : "face"} />
            <div className="min-w-0 flex-1">
              <h2 className="pr-9 font-display text-[1.375rem] font-semibold leading-[1.05] tracking-[-0.03em]">{title}</h2>
              <p className="mt-1.5 text-pretty text-[15px] leading-snug">{text}</p>
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={() => { answer(); leave() }} className={cn("absolute right-1.5 top-1.5 grid size-11 place-items-center rounded-full", ring)}><X aria-hidden="true" className="size-[18px]" /></button>
          <div inert={!asking} className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-agent motion-reduce:transition-none", asking ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
            <div className="-m-1 min-h-0 overflow-hidden p-1">
              <div className="mt-3 flex flex-wrap items-center gap-x-1">
                <a
                  href={REPO}
                  target="_blank"
                  rel="noopener"
                  onClick={give}
                  onPointerEnter={() => setEager(true)}
                  onPointerLeave={() => setEager(false)}
                  onFocus={() => setEager(true)}
                  onBlur={() => setEager(false)}
                  className={cn("inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#1d1503] px-4 text-[15px] font-semibold text-white transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 motion-reduce:transition-none", ring)}
                >
                  <Star aria-hidden="true" className="size-4 fill-[#ffc22e] text-[#ffc22e]" />
                  Star on GitHub
                </a>
                <a href={to("community-submit")} onClick={() => { answer(); leave() }} className={cn("inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold underline-offset-4 hover:underline", ring)}>
                  Send a component
                </a>
              </div>
            </div>
          </div>
        </aside>
      ) : null}
    </>
  )
}
