"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface RollingNumberProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number
  format?: Intl.NumberFormatOptions
  locale?: string
}

/** Digits roll to their new place, each a little after the one to its right. */
export function RollingNumber({ value, format, locale, className, ...props }: RollingNumberProps) {
  const text = new Intl.NumberFormat(locale, format).format(value)
  const chars = [...text]
  return (
    <span data-slot="rolling-number" className={cn("inline-flex tabular-nums leading-[1.3]", className)} {...props}>
      <span className="sr-only">{text}</span>
      {chars.map((c, i) => {
        // Counted from the right, so 99 to 100 adds a digit in front.
        const place = chars.length - i
        const digit = /\d/.test(c) ? Number(c) : null
        return digit === null ? (
          <span key={`mark-${place}`} aria-hidden="true">{c}</span>
        ) : (
          <span key={`digit-${place}`} aria-hidden="true" className="relative h-[1.3em] w-[1ch] overflow-hidden [mask-image:linear-gradient(transparent,#000_9%,#000_91%,transparent)]">
            <span
              style={{ translate: `0 ${digit * -10}%`, transitionDelay: `${(place - 1) * 40}ms` }}
              className="absolute inset-x-0 top-0 flex flex-col items-center transition-[translate] duration-[650ms] ease-spring motion-reduce:transition-none"
            >
              {Array.from({ length: 10 }, (_, n) => <span key={n} className="h-[1.3em]">{n}</span>)}
            </span>
          </span>
        )
      })}
    </span>
  )
}
