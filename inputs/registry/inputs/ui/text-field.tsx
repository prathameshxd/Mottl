"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextFieldProps extends Omit<React.ComponentProps<"input">, "placeholder"> {
  label: string
  /** A line under the field. An error writes itself over it. */
  hint?: string
  error?: string
  /** Draws a tick at the end. */
  valid?: boolean
  /** Sits before the text. */
  icon?: React.ReactNode
  /** Sits after the text, for example a button. */
  trailing?: React.ReactNode
}

/** The label moves up into the border, the border draws itself around the field, and an error rewrites the hint in place. */
export function TextField({ label, hint, error, valid, icon, trailing, className, id, ...props }: TextFieldProps) {
  const auto = React.useId()
  const name = id ?? auto
  const box = React.useRef<HTMLDivElement>(null)
  useShake(box, error)
  return (
    <div data-slot="text-field" className={cn("w-full text-left", className)}>
      <div ref={box} className="relative h-14">
        <span aria-hidden="true" className="absolute inset-0 rounded-2xl bg-card dark:bg-background" />
        <input
          id={name}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? `${name}-hint` : undefined}
          className={cn("peer relative size-full rounded-2xl bg-transparent text-[17px] outline-none disabled:opacity-50", icon ? "pl-12" : "pl-4", trailing ? "pr-14" : valid ? "pr-12" : "pr-4")}
          {...props}
        />
        <FieldFrame invalid={Boolean(error)} />
        <FieldLabel htmlFor={name} indent={Boolean(icon)} invalid={Boolean(error)}>{label}</FieldLabel>
        {icon ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-muted-foreground transition-[color,scale] duration-500 ease-bounce peer-focus:scale-110 peer-focus:text-foreground motion-reduce:transition-none [&_svg]:size-5">{icon}</span> : null}
        {trailing ? <span className="absolute inset-y-0 right-1.5 grid place-items-center">{trailing}</span> : (
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={cn("pointer-events-none absolute right-4 top-4 size-6 text-[oklch(0.56_0.15_150)] transition-[scale,opacity] duration-500 ease-bounce motion-reduce:transition-none dark:text-[oklch(0.78_0.17_150)]", !valid && "scale-50 opacity-0")}>
            <path d="M5 12.8 10 17.5 19.5 7" pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-500 ease-agent motion-reduce:transition-none" style={{ strokeDashoffset: valid ? 0 : 1 }} />
          </svg>
        )}
      </div>
      {hint || error ? <Rewrite id={`${name}-hint`} text={error || hint || ""} className={cn("mt-1.5 min-h-6 px-4 text-[15px] leading-snug", error ? "text-destructive" : "text-muted-foreground")} /> : null}
    </div>
  )
}

/** A small shake each time a new error arrives. */
export function useShake(ref: React.RefObject<HTMLElement | null>, error: unknown) {
  React.useEffect(() => {
    if (!error || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    ref.current?.animate([0, -8, 7, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: "ease-out" })
  }, [error, ref])
}

/** Goes right after an input with the class "peer". The line starts at the label and meets itself on the far side. */
export function FieldFrame({ invalid }: { invalid?: boolean }) {
  return (
    <span aria-hidden="true" data-field-frame="" className="pointer-events-none absolute inset-0 text-ring [--line:0_1_0] peer-focus:[--line:0.5_0_0.5] peer-focus-visible:[--line:0.5_0_0.5]">
      <svg className="absolute inset-0 size-full">
        <rect x="0.5" y="0.5" rx="15.5" className="fill-none stroke-input [height:calc(100%-1px)] [width:calc(100%-1px)]" />
        <rect
          x="1" y="1" rx="15" pathLength="1" strokeWidth="2"
          style={{ strokeDasharray: invalid ? "0.5 0 0.5" : "var(--line)" }}
          className={cn("fill-none transition-[stroke-dasharray,stroke] duration-[600ms] ease-agent [height:calc(100%-2px)] [width:calc(100%-2px)] motion-reduce:transition-none", invalid ? "stroke-destructive" : "stroke-current")}
        />
      </svg>
      <style href="mottl-field-frame" precedence="default">{`
[data-field-frame]{mask:linear-gradient(#000 0 0),linear-gradient(#000 0 0) 12px 0/0 6px no-repeat;mask-composite:exclude;transition:mask-size 300ms var(--ease-agent)}
.peer:is(:focus,:autofill,:not(:placeholder-shown))~[data-field-frame]{mask-size:auto,var(--label,0) 6px}
@media (prefers-reduced-motion:reduce){[data-field-frame]{transition:none}}`}</style>
    </span>
  )
}

/** Goes after FieldFrame. It measures itself, so the gap in the border fits the word. */
export function FieldLabel({ indent, invalid, className, children, ...props }: React.ComponentProps<"label"> & { indent?: boolean; invalid?: boolean }) {
  const ref = React.useRef<HTMLLabelElement>(null)
  React.useLayoutEffect(() => {
    const el = ref.current!
    const watch = new ResizeObserver(() => el.parentElement?.style.setProperty("--label", `${el.offsetWidth * 0.8 + 8}px`))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return (
    <label
      ref={ref}
      className={cn(
        "pointer-events-none absolute left-4 top-[1.0625rem] origin-left whitespace-nowrap text-[17px] leading-[1.375rem] text-muted-foreground transition-[translate,scale,color] duration-500 ease-spring motion-reduce:transition-none",
        indent && "translate-x-8",
        "peer-focus:translate-x-0 peer-focus:-translate-y-[1.7rem] peer-focus:scale-80 peer-focus:text-foreground peer-autofill:translate-x-0 peer-autofill:-translate-y-[1.7rem] peer-autofill:scale-80 peer-[:not(:placeholder-shown)]:translate-x-0 peer-[:not(:placeholder-shown)]:-translate-y-[1.7rem] peer-[:not(:placeholder-shown)]:scale-80",
        invalid && "text-destructive peer-focus:text-destructive",
        className,
      )}
      {...props}
    >
      {children}
    </label>
  )
}

/** One line of text that types itself over the last one. */
export function Rewrite({ text, className, ...props }: { text: string; id?: string; className?: string }) {
  const [shown, setShown] = React.useState(text)
  const from = React.useRef(text)
  React.useEffect(() => {
    if (from.current === text) return
    const old = from.current
    from.current = text
    const end = Math.max(old.length, text.length)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(text)
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const at = Math.floor((now - start) / 9)
      setShown(at >= end ? text : text.slice(0, at) + old.slice(at))
      if (at < end) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [text])
  return (
    <p className={className} {...props}>
      <span className="sr-only" aria-live="polite">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </p>
  )
}
