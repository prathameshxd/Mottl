"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, isCalm, mix, Spring, stretch, useClock } from "@/registry/chat/hooks/chat-spring"
import { fill, ring, shape, words } from "@/registry/chat/ui/chat-bubble"

export interface Version {
  text: string
  /** When it was written, such as "10:42". */
  when?: string
}

export interface CarbonCopyProps extends Omit<React.ComponentProps<"div">, "children">, Version {
  /** What it said before, the newest first. */
  before: Version[]
  mine?: boolean
}

/** The words of `old` that are not in `now` any more. */
function gone(old: string[], now: string[]) {
  const same = Array.from({ length: old.length + 1 }, () => new Array<number>(now.length + 1).fill(0))
  for (let i = old.length - 1; i >= 0; i--) for (let k = now.length - 1; k >= 0; k--) same[i][k] = old[i] === now[k] ? same[i + 1][k + 1] + 1 : Math.max(same[i + 1][k], same[i][k + 1])
  const out = old.map(() => false)
  for (let i = 0, k = 0; i < old.length; ) {
    if (k < now.length && old[i] === now[k]) i++, k++
    else if (k < now.length && same[i][k + 1] > same[i + 1][k]) k++
    else out[i++] = true
  }
  return out
}

function Old({ text, next }: { text: string; next: string }) {
  const list = text.split(/\s+/)
  const lost = gone(list, next.split(/\s+/))
  return list.map((word, i) => (
    <React.Fragment key={i}>
      {i > 0 && (lost[i] && lost[i - 1] ? <s className="decoration-2"> </s> : " ")}
      {lost[i] ? <s className="decoration-2">{word}</s> : word}
    </React.Fragment>
  ))
}

const carbon = "bg-[color-mix(in_oklab,var(--ring)_15%,var(--background))] text-ring"

/** An edited message. Slide it aside, and what it said before is still there underneath, with the changed words struck out. */
export function CarbonCopy({ text, when, before, mine, className, ...props }: CarbonCopyProps) {
  const versions: Version[] = [{ text, when }, ...before]
  const count = versions.length
  const side = mine ? -1 : 1
  const [at, setAt] = React.useState(0)
  const box = React.useRef<HTMLDivElement>(null)
  const sheets = React.useRef<(HTMLDivElement | null)[]>([])
  const sizers = React.useRef<(HTMLDivElement | null)[]>([])
  const grab = React.useRef<{ x: number; from: number; moved: boolean; time: number } | null>(null)
  const s = React.useRef({ x: [] as Spring[], deep: [] as Spring[], w: new Spring(0, 380, 32), h: new Spring(0, 380, 32), leaving: -1, over: false, set: false }).current
  const under = (i: number, top: number) => (i - top + count) % count

  const wake = useClock((dt) => {
    const el = box.current
    if (!el) return true
    el.style.setProperty("--most", `${el.offsetWidth * 0.82}px`)
    const sizes = sizers.current.map((n) => [n?.offsetWidth ?? 0, n?.offsetHeight ?? 0])
    if (!sizes[at]) return true
    const top = (s.x[at] ??= new Spring(0, 300, 27))
    if (s.leaving < 0 && !grab.current) top.goal = s.over && count > 1 ? side * 9 : 0
    ;[s.w.goal, s.h.goal] = sizes[at]
    if (!s.set) {
      s.w.set(sizes[at][0])
      s.h.set(sizes[at][1])
      s.set = true
    }
    const [w, h] = [s.w.step(dt), s.h.step(dt)]
    const next = sizes[(at + 1) % count]
    const open = clamp((Math.abs(top.now) - 12) / Math.max(60, w * 0.6))
    let still = s.w.resting && s.h.resting
    for (let i = 0; i < count; i++) {
      const sheet = sheets.current[i]
      if (!sheet) continue
      const x = (s.x[i] ??= new Spring(0, 300, 27))
      const deep = (s.deep[i] ??= new Spring(under(i, at), 260, 26))
      deep.goal = Math.max(0, under(i, at) - open)
      x.step(dt)
      deep.step(dt)
      still &&= x.resting && deep.resting
      const d = Math.min(2.4, Math.max(0, deep.now))
      const first = i === at
      const [wide, tall] = first ? [w, h] : [mix(w, next[0], open), mix(h, next[1], open)]
      sheet.style.width = `${wide}px`
      sheet.style.height = `${tall}px`
      sheet.style.transform = `translate(${x.now - side * d * 4}px, ${d * 5}px) rotate(${(x.now / 90) * (first || Math.abs(x.now) > 1 ? 1 : 0)}deg)`
      // At rest only the edge of an older version shows, not its words.
      ;(sheet.firstElementChild as HTMLElement).style.opacity = String(first ? 1 : Math.max(clamp(open * 6), clamp(Math.abs(x.now) / 40)))
      sheet.style.zIndex = String(count - under(i, at))
      sheet.style.visibility = under(i, at) > 2 && Math.abs(x.now) < 1 ? "hidden" : ""
    }
    el.style.height = `${mix(h, Math.max(h, next[1]), open) + Math.min(2, count - 1) * 5}px`
    // Slid all the way off: now it goes back in at the bottom of the pile.
    if (s.leaving === at && Math.abs(top.now) > Math.abs(top.goal) - 14) {
      const away = s.leaving
      s.leaving = -1
      s.x[away].goal = 0
      s.w.set(next[0])
      s.h.set(next[1])
      setAt((at + 1) % count)
      return
    }
    return still && !grab.current
  })
  React.useLayoutEffect(() => {
    wake()
    const seen = new ResizeObserver(() => wake())
    sizers.current.forEach((n) => n && seen.observe(n))
    return () => seen.disconnect()
  }, [at, text, count, wake])

  const slide = () => {
    if (s.leaving >= 0 || count < 2) return
    s.leaving = at
    s.x[at].goal = side * (s.w.now + 14)
    wake()
  }
  const release = (e: React.PointerEvent) => {
    const g = grab.current
    if (!g) return
    grab.current = null
    const x = s.x[at]
    const speed = ((e.clientX - g.x) / Math.max(40, performance.now() - g.time)) * side
    if (e.type === "pointerup" && (x.now * side > s.w.now * 0.3 || (speed > 0.45 && x.now * side > 30))) slide()
    wake()
  }

  const now = versions[at]
  return (
    <div data-slot="carbon-copy" className={cn("relative w-full", className)} {...props}>
      <div ref={box} className="relative">
        {/* These measure how big each version wants to be. The first also holds the place until the page is awake. */}
        {versions.map((v, i) => <div key={i} ref={(n) => { sizers.current[i] = n }} aria-hidden="true" className={cn("invisible w-fit max-w-[82%]", i > 0 && "absolute", words)}>{v.text}</div>)}
        {versions.map((v, i) => (
          <div
            key={i}
            ref={(n) => { sheets.current[i] = n }}
            aria-hidden={i !== at}
            onPointerDown={(e) => {
              if (i !== at || e.button || s.leaving >= 0 || count < 2) return
              e.currentTarget.setPointerCapture(e.pointerId)
              grab.current = { x: e.clientX, from: s.x[at].now, moved: false, time: performance.now() }
            }}
            onPointerMove={(e) => {
              const g = grab.current
              if (!g || i !== at) return
              const x = g.from + e.clientX - g.x
              if (!g.moved && Math.abs(e.clientX - g.x) < 4) return
              g.moved = true
              s.x[at].now = x * side > 0 ? x : stretch(x, 24)
              s.x[at].goal = s.x[at].now
              s.x[at].speed = 0
              wake()
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse" || i !== at) return
              s.over = true
              wake()
            }}
            onPointerLeave={() => {
              s.over = false
              wake()
            }}
            className={cn("absolute top-0 w-fit overflow-hidden", mine ? "right-0" : "left-0", count > 1 && "cursor-grab touch-pan-y select-none active:cursor-grabbing", i ? carbon : fill(mine), shape(mine))}
          >
            <div className={cn("w-max", words)} style={{ maxWidth: "var(--most, 18rem)" }}>{i ? <Old text={v.text} next={versions[i - 1].text} /> : v.text}</div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <button type="button" onClick={() => (isCalm() ? setAt((at + 1) % count) : slide())} className={cn("mt-1 block min-h-8 rounded-md px-1 text-[15px] tabular-nums", at ? "text-ring" : "text-muted-foreground", mine && "ml-auto", ring)}>
          {at ? "Before" : "Edited"}
          {now.when ? ` ${now.when}` : ""}
          <span className="sr-only">. {at + 1 < count ? "Show what it said before" : "Back to how it is now"}</span>
        </button>
      )}
      <span role="status" className="sr-only">{at ? now.text : ""}</span>
    </div>
  )
}
