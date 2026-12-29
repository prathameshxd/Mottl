"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { BankCard, type BankCardMaterial } from "@/registry/cards/ui/bank-card"
import { TextField } from "@/registry/inputs/ui/text-field"

export interface CardDetailsValue {
  /** Digits only. */
  number: string
  name: string
  /** Digits only, month then year, such as "0931". */
  expires: string
  code: string
}

export interface CardDetailsProps {
  value: CardDetailsValue
  onValueChange: (value: CardDetailsValue) => void
  /** Printed on the card. */
  bank?: string
  kind?: string
  material?: BankCardMaterial
  className?: string
}

type Part = keyof CardDetailsValue
// Where each part is on the card, in hundredths of its width.
const SPOTS: Record<Part, React.CSSProperties> = {
  number: { left: "5cqw", top: "33.4cqw", width: "80cqw", height: "11.6cqw" },
  name: { left: "5cqw", top: "51cqw", width: "46cqw", height: "8cqw" },
  expires: { left: "5cqw", top: "51cqw", width: "20cqw", height: "8cqw" },
  code: { left: "54cqw", top: "24cqw", width: "14.6cqw", height: "8.6cqw" },
}

/** True when the digits pass the check that every real card number passes. */
export function validCardNumber(digits: string) {
  const sum = [...digits].reverse().reduce((n, d, i) => n + (i % 2 ? (Number(d) * 2 > 9 ? Number(d) * 2 - 9 : Number(d) * 2) : Number(d)), 0)
  return digits.length >= 13 && sum % 10 === 0
}
function validDate(d: string) {
  if (d.length !== 4) return false
  const month = Number(d.slice(0, 2))
  return month >= 1 && month <= 12 && new Date(2000 + Number(d.slice(2)), month) > new Date()
}

/** A bank card that fills in as you type and turns over for the security code. A light frame shows where you are on it. */
export function CardDetails({ value, onValueChange, bank = "Mottl", kind, material = "matte", className }: CardDetailsProps) {
  const [at, setAt] = React.useState<Part | null>(null)
  const [left, setLeft] = React.useState<Partial<Record<Part, boolean>>>({})
  const card = React.useRef<HTMLDivElement>(null)
  const [spot, setSpot] = React.useState<React.CSSProperties>(SPOTS.number)
  const set = (part: Part, text: string) => onValueChange({ ...value, [part]: text })

  // The expiry sits after the name, so its place depends on how long the name is.
  React.useLayoutEffect(() => {
    if (!at) return
    const box = card.current!
    const name = box.querySelector<HTMLElement>("[data-slot=bank-card] .uppercase")
    if (!name || (at !== "name" && at !== "expires")) return setSpot(SPOTS[at])
    const w = box.clientWidth / 100
    const el = at === "name" ? name : (name.nextElementSibling as HTMLElement)
    // Measured without the turn of the card, which would squash it.
    const start = at === "name" ? 7.4 : 7.4 + name.offsetWidth / w + 7
    setSpot({ ...SPOTS[at], left: `${start - 2.4}cqw`, width: `${el.offsetWidth / w + 4.8}cqw` })
  }, [at, value])

  const number = value.number.padEnd(16, "•").match(/.{1,4}/g)!.join(" ")
  const expires = `${value.expires.slice(0, 2).padEnd(2, "•")}/${value.expires.slice(2).padEnd(2, "•")}`
  const bad: Record<Part, string | undefined> = {
    number: left.number && value.number && !validCardNumber(value.number) ? "Check the number. A digit looks wrong" : undefined,
    expires: left.expires && value.expires && !validDate(value.expires) ? "This date has passed, or isn’t one" : undefined,
    code: left.code && value.code && value.code.length < 3 ? "Three or four digits" : undefined,
    name: undefined,
  }
  const field = (part: Part) => ({ onFocus: () => setAt(part), onBlur: () => { setAt(null); setLeft((l) => ({ ...l, [part]: true })) } })
  return (
    <div data-slot="card-details" role="group" aria-label="Card details" className={cn("w-full", className)}>
      <div ref={card} aria-hidden="true" className="relative mx-auto max-w-[25rem] [container-type:inline-size]">
        <BankCard bank={bank} kind={kind} material={material} number={number} holder={value.name || "Your name"} expires={expires} code={value.code.padEnd(3, "•")} flipped={at === "code"} />
        <span style={{ ...spot, transitionDelay: at === "code" ? "260ms" : "0ms" }} className={cn("absolute rounded-[2.4cqw] shadow-[0_0_0_2px_#fff,0_0_0_4px_rgb(0_0_0/0.35),0_0_24px_4px_rgb(255_255_255/0.45)] transition-[left,top,width,height,opacity] duration-500 ease-spring motion-reduce:transition-none", !at && "opacity-0")} />
      </div>
      <div className="mt-7 grid grid-cols-2 gap-3">
        <Digits label="Card number" autoComplete="cc-number" digits={value.number} most={19} shape={(d) => d.replace(/(.{4})(?=.)/g, "$1 ")} onDigits={(d) => set("number", d)} valid={validCardNumber(value.number)} error={bad.number} className="col-span-2" {...field("number")} />
        <TextField label="Name on card" autoComplete="cc-name" value={value.name} onChange={(e) => set("name", e.target.value.slice(0, 26))} className="col-span-2" {...field("name")} />
        <Digits label="Expires" autoComplete="cc-exp" digits={value.expires} most={4} shape={(d) => (d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d)} onDigits={(d) => set("expires", /^[2-9]/.test(d) ? `0${d}`.slice(0, 4) : d)} valid={validDate(value.expires)} error={bad.expires} {...field("expires")} />
        <Digits label="Security code" autoComplete="cc-csc" digits={value.code} most={4} shape={(d) => d} onDigits={(d) => set("code", d)} error={bad.code} {...field("code")} />
      </div>
    </div>
  )
}

/** Adds the spaces for you, and keeps the caret where you were typing. */
function Digits({ digits, most, shape, onDigits, ...props }: { digits: string; most: number; shape: (digits: string) => string; onDigits: (digits: string) => void } & Omit<React.ComponentProps<typeof TextField>, "value" | "onChange">) {
  const caret = React.useRef<{ el: HTMLInputElement; before: number } | null>(null)
  const text = shape(digits)
  React.useLayoutEffect(() => {
    const c = caret.current
    caret.current = null
    if (!c || document.activeElement !== c.el) return
    let at = 0
    for (let n = 0; n < c.before && at < text.length; at++) if (/\d/.test(text[at])) n++
    c.el.setSelectionRange(at, at)
  })
  return (
    <TextField
      inputMode="numeric"
      value={text}
      onChange={(e) => {
        const el = e.target
        const next = el.value.replace(/\D/g, "").slice(0, most)
        const before = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, "").length
        const added = next.length > digits.length && before === next.length
        caret.current = { el, before: added ? most : before }
        onDigits(next)
      }}
      {...props}
    />
  )
}
