"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Spring, useFrames } from "@/registry/loaders/hooks/use-frames"

export interface CaretFieldProps extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange"> {
  label: string
  hint?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Look it up here. Return nothing when it is fine, or what is wrong with it. */
  check: (value: string) => Promise<string | undefined | void>
  /** Shown when it is fine. */
  fineText?: string
}
type Stage = "typing" | "checking" | "fine" | "wrong"

/** The points of the caret, and of what it can turn into. */
const shapes = {
  caret: [[0, -1], [0, 0], [0, 1]],
  tick: [[-0.85, 0.02], [-0.25, 0.62], [0.95, -0.72]],
}

/** Stop typing and the caret steps out, reads what you wrote letter by letter, and comes back as a tick, or with what is wrong. */
export function CaretField({ label, hint, defaultValue = "", onValueChange, check, fineText = "That one is free", className, id, ...props }: CaretFieldProps) {
  const auto = React.useId()
  const name = id ?? auto
  const [value, setValue] = React.useState(defaultValue)
  const [stage, setStage] = React.useState<Stage>("typing")
  const [problem, setProblem] = React.useState("")
  /** The show is over: the letters are those of the input again, with the typist's own caret. */
  const [settled, setSettled] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const letters = React.useRef<(HTMLSpanElement | null)[]>([])
  const pen = React.useRef<SVGGElement>(null)
  const line = React.useRef<SVGPolylineElement>(null)
  const ask = React.useRef(check)
  ask.current = check

  React.useEffect(() => {
    const text = value.trim()
    if (!text) return
    let current = true
    const pause = setTimeout(async () => {
      setStage("checking")
      const wrong = await ask.current(text).catch(() => "Could not check it. Try again")
      if (!current) return
      setProblem(wrong || "")
      setSettled(false)
      setStage(wrong ? "wrong" : "fine")
    }, 550)
    return () => {
      current = false
      clearTimeout(pause)
    }
  }, [value])

  React.useEffect(() => {
    if (stage !== "fine" && stage !== "wrong") return
    const rest = setTimeout(() => setSettled(true), 1100)
    return () => clearTimeout(rest)
  }, [stage])

  const chars = Array.from(value)
  const spot = React.useRef(new Spring(0, 190, 21))
  const morph = React.useRef(new Spring(0, 260, 17))
  const began = React.useRef(-1)
  const before = React.useRef<Stage>("typing")
  const away = stage !== "typing"
  const acting = away && !settled
  useFrames(root, (t, dt, calm) => {
    if (before.current !== stage) {
      // It starts from the end of the text, where the caret was.
      if (stage === "checking") {
        spot.current.set(chars.length)
        morph.current.set(0)
      }
      before.current = stage
      began.current = t
    }
    const time = t - began.current
    const box = root.current
    const first = letters.current[0]
    if (!box || !first || !pen.current || !line.current || !away) return true
    const n = chars.length
    // There and back along the word.
    const walk = n * (0.5 + 0.5 * Math.cos((time * Math.PI) / Math.min(1.5, 0.35 + n * 0.09)))
    const goal = stage === "checking" ? walk : stage === "fine" ? n + 0.9 : n
    const place = calm ? spot.current.set(stage === "checking" ? n : goal) : spot.current.to(goal, dt)
    const turn = calm ? morph.current.set(stage === "fine" ? 1 : 0) : morph.current.to(stage === "fine" && place > n - 0.6 ? 1 : 0, dt)
    const edge = (i: number) => {
      const el = letters.current[Math.min(n - 1, Math.max(0, Math.floor(i)))]
      return el ? el.offsetLeft + (i >= n ? el.offsetWidth + (i - n) * 14 : (i - Math.floor(i)) * el.offsetWidth) : 0
    }
    const home = first.offsetParent as HTMLElement
    const x = Math.min(edge(Math.max(0, place)) + 1, home.offsetWidth - 14)
    let busy = false
    letters.current.slice(0, n).forEach((el, i) => {
      if (!el) return
      const near = calm || stage !== "checking" ? 0 : Math.max(0, 1 - Math.abs(i + 0.5 - place) / 1.7)
      const shake = calm || stage !== "wrong" ? 0 : Math.sin(time * 42 + i * 0.9) * 5 * Math.exp(-time * 7)
      const wave = calm || stage !== "fine" ? 0 : Math.max(0, Math.sin(Math.min(Math.PI, Math.max(0, time * 9 - i * 0.55)))) * 5
      el.style.transform = near || shake || wave ? `translate(${shake}px, ${-near * near * 7 - wave}px)` : ""
      if (near || Math.abs(shake) > 0.05 || wave) busy = true
    })
    const lean = calm ? 0 : Math.max(-16, Math.min(16, spot.current.v * 1.5)) * (1 - turn)
    pen.current.setAttribute("transform", `translate(${x} 28) rotate(${lean})`)
    line.current.setAttribute("points", shapes.caret.map(([a, b], i) => `${(a + (shapes.tick[i][0] - a) * turn) * 10 + turn * 6},${(b + (shapes.tick[i][1] - b) * turn) * 11}`).join(" "))
    return stage !== "checking" && !busy && time > 1 && spot.current.at(goal)
  })

  const type = (next: string) => {
    setValue(next)
    setSettled(false)
    setStage("typing")
    onValueChange?.(next)
  }
  const note = stage === "checking" ? "Checking" : stage === "wrong" ? problem : stage === "fine" ? fineText : hint
  return (
    <div ref={root} data-slot="caret-field" data-stage={stage} className={cn("w-full text-left", className)}>
      <label htmlFor={name} className="mb-1.5 block px-1 text-[15px] font-medium">{label}</label>
      <div className={cn("relative h-14 rounded-2xl bg-card text-lg ring-1 ring-input transition-shadow duration-300 focus-within:ring-2 focus-within:ring-ring dark:bg-background", stage === "wrong" && "ring-destructive focus-within:ring-destructive")}>
        <input
          ref={input}
          id={name}
          value={value}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${name}-note`}
          aria-invalid={stage === "wrong" || undefined}
          onChange={(e) => type(e.target.value)}
          className={cn("size-full rounded-2xl bg-transparent pl-4 pr-10 outline-none [font-kerning:none] [letter-spacing:0]", acting && "text-transparent caret-transparent selection:bg-transparent")}
          {...props}
        />
        {away ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <span className="absolute inset-y-0 left-4 right-3 flex items-center whitespace-pre [font-kerning:none]">
              {chars.map((char, i) => <span key={i} ref={(el) => void (letters.current[i] = el)} className={cn("inline-block shrink-0", settled && "invisible")}>{char}</span>)}
              <svg className="absolute inset-0 size-full overflow-visible">
                <g ref={pen} className={cn("transition-[color,opacity] duration-300", settled && stage === "wrong" && "opacity-0", stage === "fine" ? "text-[oklch(0.56_0.15_150)] dark:text-[oklch(0.78_0.17_150)]" : stage === "wrong" ? "text-destructive" : "text-ring")}>
                  <polyline ref={line} fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </svg>
            </span>
          </span>
        ) : null}
      </div>
      <p id={`${name}-note`} role="status" className={cn("mt-1.5 min-h-6 px-1 text-[15px] leading-snug", stage === "wrong" ? "text-destructive" : "text-muted-foreground")}>{note}</p>
    </div>
  )
}
