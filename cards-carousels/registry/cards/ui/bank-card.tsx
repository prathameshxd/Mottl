"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const materials = {
  titanium: {
    base: "bg-[linear-gradient(125deg,#f1f0ee_0%,#b9b7b3_28%,#e6e4e1_48%,#9f9d99_72%,#d4d2ce_100%)] text-[#24221f]",
    texture: "ui-brushed opacity-60 mix-blend-soft-light",
    raised: "[text-shadow:0_1px_0_rgb(255_255_255/0.65),0_-0.5px_0_rgb(0_0_0/0.45)]",
  },
  matte: {
    base: "bg-[linear-gradient(140deg,#2c2c2e,#151516_55%,#1f1f21)] text-[#efebe2]",
    texture: "ui-grain opacity-35 mix-blend-soft-light",
    raised: "[text-shadow:0_1px_1px_rgb(0_0_0/0.9),0_-0.5px_0_rgb(255_255_255/0.35)]",
  },
  gloss: {
    base: "bg-[radial-gradient(120%_140%_at_0%_0%,#ff8a3c,#f2500f_48%,#c22d05)] text-white",
    texture: "bg-[repeating-radial-gradient(circle_at_108%_120%,rgb(255_255_255/0.16)_0_1px,transparent_1px_11px)]",
    raised: "[text-shadow:0_1px_1px_rgb(90_20_0/0.75),0_-0.5px_0_rgb(255_255_255/0.6)]",
  },
  foil: {
    base: "bg-[linear-gradient(115deg,#f3c9ff,#bfe4ff_22%,#c8ffe6_40%,#fff3b8_56%,#ffc4d6_74%,#cfc6ff)] bg-[length:220%_220%] [background-position:var(--x,30%)_var(--y,40%)] text-[#1d1a33]",
    texture: "ui-grain opacity-40 mix-blend-soft-light",
    raised: "[text-shadow:0_1px_0_rgb(255_255_255/0.8),0_-0.5px_0_rgb(40_30_90/0.4)]",
  },
}

export type BankCardMaterial = keyof typeof materials

export interface BankCardProps extends React.ComponentProps<"div"> {
  bank: string
  holder: string
  /** Use sample or masked digits. Never a full real number. */
  number: string
  expires: string
  /** The digits on the signature strip. Sample ones only. */
  code?: string
  kind?: string
  material?: BankCardMaterial
  /** Shows the magnetic stripe side. */
  flipped?: boolean
}

/** Sized by its width, at the true proportions of a payment card: 85.6 by 54 mm. */
export function BankCard({ bank, holder, number, expires, code = "000", kind = "debit", material = "matte", flipped = false, className, ...props }: BankCardProps) {
  const m = materials[material]
  const side = cn("absolute inset-0 overflow-hidden rounded-[3.7cqw] [backface-visibility:hidden]", m.base)
  const surface = (
    <>
      <span className={cn("absolute inset-0", m.texture)} />
      {/* A moving window of light. Tilt card sets --x and --y. */}
      <span className="absolute inset-0 [background:linear-gradient(112deg,transparent_calc(var(--x,34%)-34%),rgb(255_255_255/0.34)_calc(var(--x,34%)-6%),rgb(255_255_255/0.05)_calc(var(--x,34%)+3%),transparent_calc(var(--x,34%)+26%))]" />
      <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0.28cqw_0_rgb(255_255_255/0.5),inset_0_-0.28cqw_0_rgb(0_0_0/0.3),inset_0.2cqw_0_0_rgb(255_255_255/0.18)]" />
    </>
  )
  return (
    <div data-slot="bank-card" className={cn("w-full [container-type:inline-size]", className)} {...props}>
      <div className="relative [perspective:1200px]" style={{ height: "63.08cqw" }}>
        <div
          style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}
          className="absolute inset-0 rounded-[3.7cqw] shadow-[0_1px_1px_rgb(0_0_0/0.3),0_1.6rem_2.4rem_-1.4rem_rgb(0_0_0/0.6)] transition-transform duration-[900ms] ease-spring [transform-style:preserve-3d] motion-reduce:transition-none"
        >
          <div className={side} aria-hidden={flipped}>
            {surface}
            <span className="absolute left-[6.2cqw] top-[5.6cqw] text-[5.6cqw] font-semibold leading-none tracking-[-0.03em]">{bank}</span>
            <span className="absolute right-[6.2cqw] top-[6cqw] text-[3.6cqw] leading-none">{kind}</span>
            <BankChip className="absolute left-[7.6cqw] top-[20.6cqw] w-[13.4cqw]" />
            <BankContactless className="absolute left-[23.4cqw] top-[22cqw] h-[7.4cqw]" />
            <span className={cn("absolute left-[7.4cqw] top-[36.6cqw] whitespace-nowrap font-mono text-[6.15cqw] leading-none tracking-[0.02em]", m.raised)}>{number}</span>
            <span className={cn("absolute bottom-[6cqw] left-[7.4cqw] flex items-end gap-[7cqw] font-mono text-[3.7cqw] leading-none", m.raised)}>
              <span className="uppercase">{holder}</span>
              <span>{expires}</span>
            </span>
            <BankMark className="absolute bottom-[5.4cqw] right-[6.2cqw] h-[8.4cqw]" />
          </div>
          <div className={cn(side, "[transform:rotateY(180deg)]")} aria-hidden={!flipped}>
            {surface}
            <span className="absolute inset-x-0 top-[6cqw] h-[12.5cqw] bg-[linear-gradient(#171412,#2d2825_45%,#120f0e)]" />
            <span className="absolute left-[6.2cqw] top-[24cqw] flex h-[8.4cqw] w-[62cqw] items-center justify-end bg-[repeating-linear-gradient(-14deg,#fff_0_0.8cqw,#e6e2d8_0.8cqw_1.3cqw)] pr-[2.4cqw] text-neutral-900">
              <span className="absolute left-[3cqw] font-[cursive] text-[4.6cqw] italic">{holder}</span>
              <span className="bg-white px-[1.4cqw] font-mono text-[3.8cqw]">{code}</span>
            </span>
            <span className="absolute bottom-[6cqw] left-[6.2cqw] w-[58cqw] text-[2.7cqw] leading-[1.45]">Sample card. If you find it, hand it to any {bank} branch, or call the number on our site.</span>
            <BankMark className="absolute bottom-[5.4cqw] right-[6.2cqw] h-[8.4cqw]" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function BankChip({ className }: { className?: string }) {
  const id = React.useId()
  return (
    <svg viewBox="0 0 134 104" aria-hidden="true" className={cn("overflow-visible drop-shadow-[0_0.5px_0.5px_rgb(0_0_0/0.5)]", className)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0bd" />
          <stop offset=".35" stopColor="#d9ae55" />
          <stop offset=".6" stopColor="#f3d68c" />
          <stop offset="1" stopColor="#a97a2a" />
        </linearGradient>
      </defs>
      <rect width="134" height="104" rx="18" fill={`url(#${id})`} />
      {/* Contacts, cut into the plate. */}
      <g fill="none" stroke="#6f4d14" strokeWidth="2.4" strokeOpacity=".75">
        <path d="M0 34h38q8 0 8 8v20q0 8-8 8H0M134 34H96q-8 0-8 8v20q0 8 8 8h38M0 52h46M88 52h46M46 42V24q0-8-8-8H22M88 42V24q0-8 8-8h16M46 62v18q0 8-8 8H22M88 62v18q0 8 8 8h16M67 0v26M67 104V78" />
        <rect x="46" y="26" width="42" height="52" rx="9" />
      </g>
      <rect x=".8" y=".8" width="132.4" height="102.4" rx="17.4" fill="none" stroke="#fff6d8" strokeOpacity=".7" strokeWidth="1.4" />
    </svg>
  )
}

export function BankContactless({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M6 17q4 7 0 14M15 11q8 13 0 26M24 5q12 19 0 38" />
    </svg>
  )
}

/** An invented network, so that no real brand is copied. */
export function BankMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 84 60" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M0 60 22 0h14L14 60zM24 60 46 0h14L38 60z" opacity=".55" />
      <path d="M48 60 70 0h14L62 60z" />
    </svg>
  )
}
