"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

// A five by seven alphabet. Each pair of digits is one column, top dot first.
const font: Record<string, string> = {
  "0": "3E5149453E", "1": "00427F4000", "2": "4261514946", "3": "2141454B31", "4": "1814127F10",
  "5": "2745454539", "6": "3C4A494930", "7": "0171090503", "8": "3649494936", "9": "064949291E",
  A: "7E1111117E", B: "7F49494936", C: "3E41414122", D: "7F4141221C", E: "7F49494941", F: "7F09090901",
  G: "3E4149497A", H: "7F0808087F", I: "417F41", J: "2040413F01", K: "7F08142241", L: "7F40404040",
  M: "7F020C027F", N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946",
  S: "4649494931", T: "01017F0101", U: "3F4040403F", V: "1F2040201F", W: "3F4038403F", X: "6314081463",
  Y: "0708700807", Z: "6151494543", " ": "000000", ".": "6060", ",": "5030", ":": "3636", "%": "2313086462",
  "-": "080808", "!": "5F", "?": "0201510906", "+": "08083E0808", "/": "2010080402", "'": "0503", "#": "147F147F14",
}

function columns(text: string) {
  const out: number[] = []
  for (const letter of text.toUpperCase().replaceAll("’", "'")) {
    const pairs = (font[letter] ?? font["?"]).match(/../g) ?? []
    if (out.length) out.push(0)
    out.push(...pairs.map((p) => parseInt(p, 16)))
  }
  return out
}

export interface DotTextProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Letters, numbers and simple punctuation. */
  text: string
  /** Width of the display in dots. Longer text scrolls. Defaults to fit the text. */
  width?: number
  align?: "start" | "center" | "end"
  /** Hides the unlit dots. */
  bare?: boolean
}

/** A dot display that writes words and numbers. It fills the width it's given. */
export function DotText({ text, width, align = "start", bare = false, className, ...props }: DotTextProps) {
  const cols = React.useMemo(() => columns(text), [text])
  const size = width ?? cols.length
  const scrolls = cols.length > size
  const [shift, setShift] = React.useState(0)

  React.useEffect(() => {
    setShift(0)
    if (!scrolls || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setShift((s) => s + 1), 75)
    return () => clearInterval(t)
  }, [scrolls, text])

  const loop = cols.length + 12
  const start = scrolls ? 0 : align === "center" ? Math.floor((size - cols.length) / 2) : align === "end" ? size - cols.length : 0

  return (
    <div data-slot="dot-text" className={cn("w-full", className)} {...props}>
      <span className="sr-only">{text}</span>
      <svg viewBox={`0 0 ${size * 4} 28`} fill="currentColor" aria-hidden="true" className="block w-full">
        {Array.from({ length: size }, (_, x) => {
          const column = cols[scrolls ? (x + shift) % loop : x - start] ?? 0
          return Array.from({ length: 7 }, (_, y) => {
            const on = (column >> y) & 1
            if (bare && !on) return null
            return (
              <circle
                key={y}
                cx={x * 4 + 2}
                cy={y * 4 + 2}
                r={on ? 1.7 : 0.8}
                opacity={on ? 1 : 0.22}
                style={scrolls ? undefined : { transitionDelay: `${x * 7}ms` }}
                className={cn(!scrolls && "transition-[r,opacity] duration-300 ease-agent motion-reduce:transition-none")}
              />
            )
          })
        })}
      </svg>
    </div>
  )
}
