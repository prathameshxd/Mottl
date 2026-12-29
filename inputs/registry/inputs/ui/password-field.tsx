"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { TextField, type TextFieldProps } from "@/registry/inputs/ui/text-field"

export interface PasswordRule {
  label: string
  test: (password: string) => boolean
}

export interface PasswordFieldProps extends Omit<TextFieldProps, "value" | "onChange" | "type" | "trailing" | "valid"> {
  value: string
  onValueChange: (value: string) => void
  /** One pin in the lock for each. Pass an empty list for a plain sign-in field. */
  rules?: PasswordRule[]
}

const usual: PasswordRule[] = [
  { label: "8 letters", test: (p) => p.length >= 8 },
  { label: "A capital", test: (p) => /\p{Lu}/u.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
  { label: "A symbol", test: (p) => /[^\p{L}\d\s]/u.test(p) },
]
// Where each pin rests before its rule is met: some too high, some too low.
const REST = [9, -10, 12, -8, 10, -11]

/** Under the field is a lock, cut open. Each rule you meet lifts one pin into line, and the last one lets it turn. */
export function PasswordField({ value, onValueChange, rules = usual, label = "Password", className, ...props }: Omit<PasswordFieldProps, "label"> & { label?: string }) {
  const [seen, setSeen] = React.useState(false)
  const met = rules.map((r) => r.test(value))
  const open = rules.length > 0 && met.every(Boolean)
  return (
    <div data-slot="password-field" data-open={open} className={cn("w-full", className)}>
      <TextField
        label={label}
        type={seen ? "text" : "password"}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        autoComplete={rules.length ? "new-password" : "current-password"}
        autoCapitalize="none"
        spellCheck={false}
        trailing={
          <button type="button" aria-label="Show password" aria-pressed={seen} onClick={() => setSeen(!seen)} className="group grid size-11 place-items-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[22px]">
              {/* The lid closes over the eye, and lashes show. */}
              <g style={{ scale: seen ? "1 1" : "1 0.06" }} className="origin-[12px_13px] transition-[scale] duration-300 ease-spring motion-reduce:transition-none"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" /></g>
              <path d="M5.5 15.5 4 17.5M10 17.2l-.6 2.4M14 17.2l.6 2.4M18.5 15.5l1.5 2" className={cn("transition-opacity duration-200", seen && "opacity-0")} />
            </svg>
          </button>
        }
        {...props}
      />
      {rules.length ? (
        <>
          <div aria-hidden="true" className="relative mt-3 h-24 overflow-hidden rounded-2xl shadow-[0_1px_1px_rgb(0_0_0/0.25),0_16px_24px_-18px_rgb(60_35_0/0.8)]">
            {/* The body of the lock, then the part that turns. */}
            <Brass className="top-0 h-[46%] bg-[linear-gradient(#f0cf86,#c99640_55%,#b98430)]" />
            <Brass className={cn("bottom-0 h-[53%] bg-[linear-gradient(#e2b45b,#f3d999_35%,#a87326)] transition-[translate] delay-300 duration-700 ease-spring motion-reduce:transition-none", open && "translate-x-2")} />
            <span className={cn("absolute inset-x-0 top-[46%] h-[1.5px] transition-[background-color,box-shadow] duration-500", open ? "bg-[#eaffd0] shadow-[0_0_10px_2px_#c8ff7a]" : "bg-[#5b3a08]")} />
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${rules.length}, 1fr)` }}>
              {rules.map((r, i) => {
                const y = met[i] ? 0 : REST[i % REST.length]
                const move = "transition-[translate] duration-700 ease-bounce motion-reduce:transition-none"
                return (
                  <div key={r.label} className="relative mx-auto w-5">
                    <span className="absolute inset-x-0 top-1.5 h-[calc(46%-0.375rem)] rounded-t-md bg-[#3d2706] shadow-[inset_2px_0_3px_rgb(0_0_0/0.6)]" />
                    <span className={cn("absolute inset-x-0 bottom-2.5 h-[calc(54%-0.625rem)] rounded-b-md bg-[#3d2706] shadow-[inset_2px_0_3px_rgb(0_0_0/0.6)] transition-[translate] delay-300 duration-700 ease-spring motion-reduce:transition-none", open && "translate-x-2")} />
                    <svg viewBox="0 0 16 20" preserveAspectRatio="none" fill="none" stroke="#e9ecef" strokeWidth="1.6" style={{ scale: `1 ${1 + y / 20}` }} className="absolute inset-x-0.5 top-2 h-5 w-4 origin-top transition-[scale] duration-700 ease-bounce motion-reduce:transition-none"><path d="M2 1 14 4 2 8 14 11 2 15 14 18" /></svg>
                    <span style={{ translate: `0 ${y}px` }} className={cn("absolute inset-x-[3px] top-[calc(46%-1rem)] h-4 rounded-[3px] bg-[linear-gradient(90deg,#8b9299,#f3f5f7_35%,#aab1b8_70%,#6f767d)]", move)} />
                    <span style={{ translate: `${open ? 8 : 0}px ${y}px` }} className={cn("absolute inset-x-[3px] top-[calc(46%+1.5px)] h-6 bg-[linear-gradient(90deg,#8a3d10,#ffb072_35%,#d9702c_70%,#8a3d10)] [clip-path:polygon(0_0,100%_0,100%_72%,50%_100%,0_72%)]", move, open && "delay-300")} />
                  </div>
                )
              })}
            </div>
          </div>
          <ul aria-label="A good password has" className="mt-2 grid text-center text-[13px] leading-tight sm:text-[15px]" style={{ gridTemplateColumns: `repeat(${rules.length}, 1fr)` }}>
            {rules.map((r, i) => <li key={r.label} className={cn("transition-colors duration-300", met[i] ? "font-medium text-foreground" : "text-muted-foreground")}>{r.label}<span className="sr-only">{met[i] ? ", done" : ", not yet"}</span></li>)}
          </ul>
          <span role="status" className="sr-only">{open ? "Strong enough" : ""}</span>
        </>
      ) : null}
    </div>
  )
}

const Brass = ({ className }: { className?: string }) => (
  <span className={cn("absolute -inset-x-2", className)}><span className="absolute inset-0 opacity-60 mix-blend-soft-light ui-brushed" /></span>
)
