"use client"

import * as React from "react"
import { Delete } from "lucide-react"

import { cn } from "@/lib/utils"
import { tick } from "@/registry/mobile/hooks/haptics"

export interface AmountPadProps {
  /** Plain digits, such as "1250.5". Empty means nothing yet. */
  value: string
  onValueChange: (value: string) => void
  max?: number
  /** Said when they go over. */
  overText?: string
  currency?: string
  locale?: string
  /** Sits between the number and the keys. */
  children?: React.ReactNode
  className?: string
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"]

/** A keypad for money. Digits drop in, the number shrinks to fit, and it shakes its head when it's too much. */
export function AmountPad({ value, onValueChange, max = Infinity, overText = "That’s more than you have", currency = "INR", locale = "en-IN", children, className }: AmountPadProps) {
  const number = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const [over, setOver] = React.useState(false)
  const parts = new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(0)
  const sign = parts.find((p) => p.type === "currency")!.value
  const point = parts.find((p) => p.type === "decimal")?.value ?? "."
  const [whole, cents] = value.split(".")
  const shown = new Intl.NumberFormat(locale).format(Number(whole || 0)) + (cents === undefined ? "" : point + cents)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  function press(key: string) {
    let next = value
    if (key === "back") next = value.slice(0, -1)
    else if (key === ".") next = value.includes(".") ? value : `${value || "0"}.`
    else if (cents?.length !== 2) next = value === "0" ? key : value + key
    if (next === value) return
    if (Number(next) > max) {
      tick(30)
      setOver(true)
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        number.current?.animate([0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: "ease-out" })
      return
    }
    tick()
    setOver(false)
    onValueChange(next)
  }

  const size = shown.length <= 5 ? "4.75rem" : shown.length <= 7 ? "3.9rem" : shown.length <= 9 ? "3.1rem" : "2.4rem"
  let digits = 0
  return (
    <div
      data-slot="amount-pad"
      role="group"
      aria-label="Amount"
      onKeyDown={(e) => {
        const key = e.key === "Backspace" ? "back" : e.key === "," ? "." : e.key
        if (e.metaKey || e.ctrlKey || !KEYS.includes(key)) return
        e.preventDefault()
        press(key)
      }}
      className={cn("flex select-none flex-col", className)}
    >
      <div ref={number} aria-hidden="true" style={{ fontSize: size }} className={cn("flex h-24 items-center justify-center font-semibold tabular-nums leading-none tracking-[-0.04em] transition-[font-size,opacity] duration-500 ease-spring motion-reduce:transition-none", !value && "opacity-35")}>
        <span className="mr-[0.08em] text-[0.55em] font-medium">{sign}</span>
        {[...shown].map((c) => (
          <span key={/\d/.test(c) ? `d${digits++}` : `s${digits}`} className="inline-block animate-[amount-drop_420ms_var(--ease-bounce)_both] motion-reduce:animate-none">{c}</span>
        ))}
      </div>
      <p role="status" className="h-6 text-center text-[15px]">{over ? overText : <span className="sr-only">{sign}{shown}</span>}</p>
      {children}
      <div className="grid grid-cols-3">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === "back" ? "Delete" : key === "." ? "Decimal point" : undefined}
            onClick={() => press(key)}
            onPointerDown={() => key === "back" && (timer.current = setTimeout(() => { tick(20); setOver(false); onValueChange("") }, 550))}
            onPointerUp={() => clearTimeout(timer.current)}
            onPointerLeave={() => clearTimeout(timer.current)}
            className="group relative isolate grid h-[3.75rem] touch-manipulation place-items-center text-[1.75rem] font-medium outline-none"
          >
            <span aria-hidden="true" className="absolute inset-y-0.5 left-1/2 -z-10 w-[88%] -translate-x-1/2 scale-75 rounded-full bg-current opacity-0 transition-[scale,opacity] duration-500 ease-bounce group-hover:scale-100 group-hover:opacity-[0.06] group-focus-visible:scale-100 group-focus-visible:opacity-15 group-active:scale-100 group-active:opacity-15 group-active:duration-75 motion-reduce:transition-none" />
            <span className="transition-transform duration-500 ease-bounce group-active:scale-125 group-active:duration-75 motion-reduce:transition-none">{key === "back" ? <Delete aria-hidden="true" className="size-7" strokeWidth={1.8} /> : key === "." ? point : key}</span>
          </button>
        ))}
      </div>
      <style href="mottl-amount-pad" precedence="default">{"@keyframes amount-drop{from{opacity:0;transform:translateY(-0.45em) scale(.7)}}"}</style>
    </div>
  )
}
