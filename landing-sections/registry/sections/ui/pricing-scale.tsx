"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export interface PricingScalePlan {
  id: string
  name: string
  text: string
  /** The most people it takes. Leave it out for no limit. */
  upTo?: number
  /** What it costs each month, for this many people. */
  price: (people: number, yearly: boolean) => number
  features: string[]
  action: string
}

export interface PricingScaleProps {
  title: React.ReactNode
  /** From smallest to largest. Three work best. */
  plans: PricingScalePlan[]
  /** Called with the plan, the number of people and how they pay. */
  onChoose: (plan: string, people: number, yearly: boolean) => void
  /** What is being counted. */
  unit?: [one: string, many: string]
  max?: number
  defaultPeople?: number
  currency?: string
  /** Such as "2 months free", beside Yearly. */
  yearlyNote?: string
  as?: "h2" | "h3"
  className?: string
}

const TICKS = 61

/**
 * Pricing that starts with the visitor. Drag the scale to the size of your team,
 * and the plan that fits steps forward with the real price.
 */
export function PricingScale({ title, plans, onChoose, unit = ["person", "people"], max = 60, defaultPeople = 8, currency = "USD", yearlyNote, as: Title = "h2", className }: PricingScaleProps) {
  const [people, setPeople] = React.useState(defaultPeople)
  const [yearly, setYearly] = React.useState(true)
  const id = React.useId()
  const fits = (p: PricingScalePlan) => people <= (p.upTo ?? Infinity)
  const best = plans.find(fits) ?? plans[plans.length - 1]
  const at = (people - 1) / (max - 1)
  const money = new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 })

  return (
    <section className={cn("@container bg-background text-foreground", className)}>
      <div className="mx-auto max-w-[84rem] px-5 py-14 @3xl:px-12 @3xl:py-20">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <Title className="max-w-[12ch] text-[clamp(2.75rem,7.6cqw,5.75rem)] font-semibold leading-[0.94] tracking-[-0.045em] font-(family-name:--font-heading)">{title}</Title>
          <fieldset className="relative grid grid-cols-2 rounded-full bg-foreground/10 p-1">
            <legend className="sr-only">How you pay</legend>
            <span aria-hidden="true" className={cn("absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-card transition-[translate] duration-500 ease-spring motion-reduce:transition-none", yearly && "translate-x-full")} />
            {[false, true].map((y) => (
              <label key={String(y)} className={cn("relative flex h-11 cursor-pointer items-center justify-center rounded-full px-6 font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring", y === yearly && "text-card-foreground")}>
                <input type="radio" name={`${id}-pay`} className="sr-only" checked={y === yearly} onChange={() => setYearly(y)} />
                {y ? "Yearly" : "Monthly"}
              </label>
            ))}
          </fieldset>
        </div>

        <div className="mt-10 @3xl:mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <label htmlFor={`${id}-people`} className="flex items-baseline gap-3 text-2xl font-semibold tracking-[-0.03em] @3xl:text-3xl">
              <Digits text={String(people)} className="text-[4.5rem] leading-none tracking-[-0.05em] @3xl:text-[6rem]" />
              {people === 1 ? unit[0] : unit[1]}
            </label>
            {yearlyNote ? <p className={cn("font-medium transition-opacity duration-300", !yearly && "opacity-0")}>{yearlyNote}</p> : null}
          </div>
          <div className="relative mt-3 h-20">
            <div aria-hidden="true" className="absolute inset-x-1 inset-y-0 flex items-end justify-between">
              {Array.from({ length: TICKS }, (_, i) => {
                const far = Math.abs(i / (TICKS - 1) - at) * (TICKS - 1)
                return <span key={i} style={{ scale: `1 ${0.24 + 0.76 * Math.exp(-((far / 3.2) ** 2))}` }} className={cn("h-full w-[3px] origin-bottom rounded-full bg-current transition-[scale,opacity] duration-300 ease-agent motion-reduce:transition-none", i / (TICKS - 1) > at + 0.008 && "opacity-30")} />
              })}
            </div>
            <input
              id={`${id}-people`}
              type="range"
              min={1}
              max={max}
              value={people}
              aria-valuetext={`${people} ${people === 1 ? unit[0] : unit[1]}. ${best.name} fits.`}
              onChange={(e) => setPeople(Number(e.target.value))}
              className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
            />
            <span aria-hidden="true" className="pointer-events-none absolute -inset-2 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
          </div>
        </div>

        <ul className="mt-10 grid gap-3 @3xl:mt-12 @3xl:grid-cols-3 @3xl:items-stretch">
          {plans.map((p) => {
            const on = p === best
            const ok = fits(p)
            return (
              <li key={p.id} className={cn("flex flex-col rounded-[2rem] p-6 transition-[background-color,color,translate] duration-500 ease-spring motion-reduce:transition-none @3xl:p-8", on ? "bg-primary text-primary-foreground @max-3xl:order-first @3xl:-translate-y-4" : "bg-card text-card-foreground")}>
                <div className="flex items-baseline justify-between gap-3">
                  <h4 className="text-2xl font-semibold tracking-[-0.03em]">{p.name}</h4>
                  <span className={cn("text-[15px] font-medium transition-opacity duration-300", !on && "opacity-0")} aria-hidden={!on}>Fits you</span>
                </div>
                <p className="mt-1 text-pretty @3xl:min-h-12">{p.text}</p>
                <p className={cn("mt-6 flex items-baseline gap-2 transition-opacity duration-300", !ok && "opacity-35")}>
                  <Digits text={money.format(p.price(Math.min(people, p.upTo ?? people), yearly))} className="text-[3.5rem] font-semibold leading-none tracking-[-0.05em]" />
                  <span>a month</span>
                </p>
                <ul className="mb-8 mt-6 grid gap-2.5">
                  {p.features.map((f) => <li key={f} className="flex gap-3"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{f}</li>)}
                </ul>
                {ok ? (
                  <button type="button" onClick={() => onChoose(p.id, people, yearly)} className={cn("mt-auto h-14 rounded-full text-lg font-semibold outline-none transition-[scale] duration-300 ease-spring active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none", on ? "bg-primary-foreground text-primary" : "border-2 border-current")}>{p.action}</button>
                ) : (
                  <p className="mt-auto flex min-h-14 items-center justify-center rounded-full text-center font-medium">Takes up to {p.upTo} {unit[1]}</p>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/** Digits that roll to their new place. */
function Digits({ text, className }: { text: string; className?: string }) {
  const chars = [...text]
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((c, i) => {
        const place = chars.length - i
        return /\d/.test(c) ? (
          <span key={`d${place}`} aria-hidden="true" className="relative inline-block h-[1.1em] overflow-hidden leading-[1.1]">
            <span className="invisible">0</span>
            <span style={{ translate: `0 ${Number(c) * -10}%`, transitionDelay: `${place * 25}ms` }} className="absolute inset-x-0 top-0 grid justify-items-center transition-[translate] duration-500 ease-agent motion-reduce:transition-none">
              {Array.from({ length: 10 }, (_, n) => <span key={n} className="h-[1.1em]">{n}</span>)}
            </span>
          </span>
        ) : (
          <span key={`m${place}`} aria-hidden="true" className="inline-block leading-[1.1]">{c}</span>
        )
      })}
    </span>
  )
}
