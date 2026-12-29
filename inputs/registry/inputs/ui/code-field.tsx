"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface CodeFieldProps {
  value: string
  onValueChange: (value: string) => void
  /** Runs when the last digit lands. */
  onComplete?: (code: string) => void
  length?: number
  /** What your check said. "right" joins the boxes into a tick, "wrong" shakes them. */
  status?: "idle" | "checking" | "wrong" | "right"
  label?: string
  className?: string
}

/** Paste a code and it is dealt across the boxes like cards. When it's right, the boxes close up into one tick. */
export function CodeField({ value, onValueChange, onComplete, length = 6, status = "idle", label = "Code from your message", className }: CodeFieldProps) {
  const row = React.useRef<HTMLDivElement>(null)
  const [focus, setFocus] = React.useState(false)
  // Digits that came together are dealt one after another.
  const [dealt, setDealt] = React.useState({ from: 0, many: false })
  const right = status === "right"
  const wrong = status === "wrong"

  React.useEffect(() => {
    if (!wrong || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    row.current?.animate([0, -10, 9, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 420, easing: "ease-out" })
  }, [wrong])

  function change(text: string) {
    const next = text.replace(/\D/g, "").slice(0, length)
    if (next === value) return
    setDealt({ from: value.length, many: next.length - value.length > 1 })
    onValueChange(next)
    if (next.length === length) onComplete?.(next)
  }

  return (
    <div data-slot="code-field" data-status={status} className={cn("relative w-full max-w-[25rem]", className)}>
      <div ref={row} aria-hidden="true" className="flex h-[4.5rem] justify-center">
        {Array.from({ length }, (_, i) => {
          const digit = value[i]
          const here = focus && !right && i === Math.min(value.length, length - 1)
          const mid = (length - 1) / 2
          return (
            <span
              key={i}
              style={{ transitionDelay: right ? `${Math.abs(i - mid) * 30}ms` : undefined }}
              className={cn(
                "relative grid h-full min-w-0 place-items-center border bg-card text-[1.9rem] font-semibold tabular-nums tracking-[-0.03em] transition-[flex-basis,flex-grow,margin,background-color,border-radius,box-shadow] duration-[650ms] ease-spring motion-reduce:transition-none dark:bg-background",
                right ? "shrink-0 grow-0 basis-3 rounded-none border-[oklch(0.62_0.17_150)] bg-[oklch(0.62_0.17_150)] dark:bg-[oklch(0.62_0.17_150)]" : "grow basis-0 rounded-2xl",
                right && i > 0 && "-ml-0.5",
                right && i === 0 && "rounded-l-[1.4rem]",
                right && i === length - 1 && "rounded-r-[1.4rem]",
                !right && i > 0 && (length % 2 === 0 && i === length / 2 ? "ml-4" : "ml-1.5"),
                wrong ? "border-destructive" : here ? "border-ring shadow-[0_0_0_1px_var(--ring)]" : "border-input",
              )}
            >
              {digit && !right ? (
                <span
                  key={digit + dealt.from}
                  style={{ "--from": dealt.many ? `${-105 * (i - dealt.from) - 30}%` : "0", "--turn": dealt.many ? "-24deg" : "0deg", animationDelay: dealt.many ? `${(i - dealt.from) * 55}ms` : undefined } as React.CSSProperties}
                  className={cn("absolute inset-0 grid place-items-center animate-[code-deal_520ms_var(--ease-spring)_both] motion-reduce:animate-none", status === "checking" && "opacity-50 transition-opacity")}
                >
                  {digit}
                </span>
              ) : null}
              {here && !digit ? <span className="h-8 w-0.5 animate-[code-caret_1.1s_steps(1)_infinite] rounded-full bg-ring motion-reduce:animate-none" /> : null}
            </span>
          )
        })}
      </div>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2">
        <path d="M5 12.8 10 17.5 19.5 7" pathLength="1" strokeDasharray="1 2" style={{ strokeDashoffset: right ? 0 : 1.1 }} className={cn("motion-reduce:transition-none", right && "transition-[stroke-dashoffset] delay-[420ms] duration-500 ease-agent")} />
      </svg>
      <input
        value={value}
        onChange={(e) => change(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        // The caret always sits after the last digit.
        onSelect={(e) => e.currentTarget.setSelectionRange(value.length, value.length)}
        readOnly={right || status === "checking"}
        aria-label={label}
        aria-invalid={wrong || undefined}
        inputMode="numeric"
        autoComplete="one-time-code"
        className="absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none"
      />
      <span role="status" className="sr-only">{right ? "That’s right" : wrong ? "That code doesn’t match" : status === "checking" ? "Checking" : ""}</span>
      <style href="mottl-code-field" precedence="default">{"@keyframes code-deal{from{opacity:0;transform:translate(var(--from),-55%) rotate(var(--turn)) scale(.8)}35%{opacity:1}}@keyframes code-caret{50%{opacity:0}}"}</style>
    </div>
  )
}
