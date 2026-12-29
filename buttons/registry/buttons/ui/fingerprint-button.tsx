"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FingerprintButtonProps extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  label: string
  /** A second line, such as the amount. */
  detail?: string
  readingLabel?: string
  confirmedLabel?: string
  /** How long to hold, in milliseconds. */
  duration?: number
  onConfirm?: () => void
}

// Ridges, from the core outwards. Each one arches over the last, with a few breaks.
const RIDGES = Array.from({ length: 9 }, (_, i) => {
  const r = 2.5 + i * 4.2
  const lean = 1.5 - i * 0.35
  return {
    d: `M${32 - r - lean} ${50 + i * 2.2}C${32 - r - 1} ${44 + i} ${32 - r} ${38} ${32 - r} ${32}A${r} ${r * 1.12} 0 0 1 ${32 + r} 32C${32 + r} ${39 + i * 0.6} ${32 + r - lean} ${46 + i} ${32 + r - lean * 2} ${54 + i * 1.6}`,
    gaps: ["100", "26 5 70", "12 4 34 5 60", "44 6 90", "20 5 40 5 90", "70 6 90", "30 5 52 6 90", "9 5 84 6 90", "50 7 60 6 90"][i],
  }
})

/**
 * Reads your finger while you hold. Mouse, touch, Space and Enter all hold.
 * Screen readers and voice control, which can't hold, press twice instead.
 */
export function FingerprintButton({ label, detail, readingLabel = "Keep holding", confirmedLabel = "Confirmed", duration = 1400, onConfirm, className, ...props }: FingerprintButtonProps) {
  const [stage, setStage] = React.useState<"idle" | "reading" | "armed" | "done">("idle")
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = React.useRef(false)
  const id = React.useId()
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(fn, ms)
  }
  const confirm = () => {
    setStage("done")
    onConfirm?.()
    later(() => setStage("idle"), 2400)
  }
  const start = () => {
    if (stage === "done" || stage === "reading") return
    held.current = true
    setStage("reading")
    later(confirm, duration)
  }
  const stop = () => {
    // Long enough to swallow the click that follows a press, if there is one.
    setTimeout(() => (held.current = false), 50)
    if (stage !== "reading") return
    clearTimeout(timer.current)
    setStage("idle")
  }

  const reading = stage === "reading"
  const done = stage === "done"
  const text = done ? confirmedLabel : reading ? readingLabel : stage === "armed" ? "Press again" : label
  const ridges = RIDGES.map((r, i) => <path key={i} d={r.d} strokeDasharray={r.gaps} />)
  return (
    <button
      type="button"
      data-slot="fingerprint-button"
      data-stage={stage}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return
        e.preventDefault()
        if (!e.repeat) start()
      }}
      onKeyUp={stop}
      onClick={() => {
        // A click with no press before it comes from assistive technology.
        if (held.current) return void (held.current = false)
        if (stage === "armed") return confirm()
        if (done) return
        setStage("armed")
        later(() => setStage("idle"), 4000)
      }}
      className={cn(
        "relative isolate inline-flex h-28 w-80 max-w-full touch-manipulation select-none items-center gap-5 overflow-hidden rounded-[2rem] bg-[#0b1512] pl-5 pr-7 text-left text-white outline-none [-webkit-touch-callout:none]",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_22px_36px_-24px_rgb(0_0_0/0.9)] transition-[scale] duration-500 ease-bounce focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        reading && "scale-[0.97]",
        done && "bg-[#19e68c] transition-[scale,background-color] [transition-delay:0ms,600ms] [transition-duration:500ms,0ms]",
        className,
      )}
      {...props}
    >
      {/* Once it knows you, the colour floods out from the print. */}
      <span aria-hidden="true" style={{ clipPath: `circle(${done ? "120%" : "0%"} at 3.4rem 50%)` }} className={cn("absolute inset-0 -z-10 bg-[#19e68c] transition-[clip-path] ease-agent motion-reduce:transition-none", done ? "duration-700" : "duration-500")} />
      <span aria-hidden="true" className="relative size-[4.5rem] shrink-0">
        <svg viewBox="0 0 64 64" fill="none" strokeWidth="2.3" strokeLinecap="round" className={cn("size-full transition-[opacity,scale] duration-300 motion-reduce:transition-none", done && "scale-75 opacity-0")}>
          <defs>
            <clipPath id={id}><ellipse cx="32" cy="33" rx="25" ry="31" /></clipPath>
          </defs>
          <g clipPath={`url(#${id})`} transform="translate(0 -1)">
            <g stroke="#fff" strokeOpacity="0.26">{ridges}</g>
            <g
              stroke="#19e68c"
              style={{ clipPath: `circle(${reading || done ? 46 : 0}px at 32px 34px)`, transitionDuration: `${reading ? duration : 350}ms` }}
              className={cn("transition-[clip-path]", reading ? "ease-linear" : "ease-agent")}
            >
              {ridges}
            </g>
          </g>
        </svg>
        <svg viewBox="0 0 24 24" fill="none" stroke="#04140c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={cn("absolute inset-3 transition-[opacity,scale] duration-500 ease-bounce motion-reduce:transition-none", !done && "scale-50 opacity-0")}>
          <path d="m4 12.5 5.2 5.2L20 7" />
        </svg>
      </span>
      <span className={cn("min-w-0 flex-1 transition-colors duration-200", done && "text-[#04140c]")}>
        <span key={text} className={cn("block text-xl font-semibold leading-tight tracking-[-0.015em]", text !== label && "ui-rise")}>{text}</span>
        {detail ? <span className={cn("mt-0.5 block text-[15px]", done ? "text-[#04140c]/75" : "text-white/65")}>{detail}</span> : null}
      </span>
      <span role="status" className="sr-only">{done ? confirmedLabel : stage === "armed" ? "Press again to confirm" : ""}</span>
    </button>
  )
}
