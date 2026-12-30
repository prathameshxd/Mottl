"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { clamp, mix, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

export interface SundialProps extends LoaderProps {
  /** The word that stands in the sun. It takes the size, weight and colour of the text around it. */
  text?: string
  /** What it says once everything is there. */
  doneText?: string
}

const compose = (text: string, doneText: string) => (): Scene => ({ c, w, h, t, p, known, end, ink, font, weight, dark }) => {
  // The canvas is 3.8 lines high: sky, word and ground, with room around the box for the longest shadows.
  const em = h / 3.8
  const line = em * 2.26
  c.font = `${weight} ${em}px ${font}`
  c.textAlign = "center"
  c.textBaseline = "alphabetic"
  const swap = end ? smooth(0.1, 0.4, end) : 0
  const word = swap > 0.5 ? doneText : text
  const wide = c.measureText(word).width
  // One day per wait. Without a number the days go by, and every other one is a night with a moon.
  const days = t / 3.1
  const night = !known && !p && Math.floor(days) % 2 === 1
  const day = known ? p : p ? mix(days % 1, 1, p) : days % 1
  const hour = end ? mix(1, 0.5, smooth(0, 0.7, end)) : day
  const arc = Math.PI * (0.06 + hour * 0.88)
  const [sx, sy] = [-Math.cos(arc), Math.sin(arc)]
  const low = 1 - sy
  const soft = known || end ? 1 : smooth(0, 0.14, day) * smooth(1, 0.86, day)

  // The shadow falls towards you, long in the morning and evening and short at noon.
  const long = 0.5 + low * 0.95
  const lean = -sx * (0.35 + low * 1.75)
  const shade = c.createLinearGradient(0, 0, 0, -em * 0.95)
  const tint = dark ? (night ? "140 190 255" : low > 0.5 ? "255 122 70" : "255 190 70") : night ? "70 90 190" : low > 0.5 ? "206 66 52" : "52 48 90"
  shade.addColorStop(0, `rgb(${tint} / ${(dark ? 0.75 : 0.6) * soft})`)
  shade.addColorStop(0.55, `rgb(${tint} / ${(dark ? 0.3 : 0.26) * soft})`)
  shade.addColorStop(1, `rgb(${tint} / 0)`)
  c.save()
  c.translate(w / 2, line)
  c.transform(1, 0, -lean, -long, 0, 0)
  c.fillStyle = shade
  c.fillText(word, 0, 0)
  c.restore()

  // The sun or the moon, behind the word.
  const [x, y] = [w / 2 + sx * (wide / 2 + em * 0.28), line - em * 0.05 - sy * em * 1.42]
  const r = em * (night ? 0.12 : mix(0.15, 0.2, low))
  c.globalAlpha = soft
  c.fillStyle = night ? (dark ? "#dbe8ff" : "#7d95e0") : low > 0.55 ? "#ff5a36" : "#ffb52e"
  c.beginPath()
  if (night) {
    c.arc(x, y, r, 0.9, 0.9 + Math.PI * 1.25)
    c.arc(x + r * 0.42, y + r * 0.02, r * 0.78, 0.9 + Math.PI * 1.2, 0.95, true)
  } else c.arc(x, y, r, 0, tau)
  c.fill()
  if (end) {
    c.strokeStyle = "#ffb52e"
    c.lineWidth = em * 0.055
    c.lineCap = "round"
    const n = spring(clamp((end - 0.35) / 0.6))
    c.beginPath()
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * tau + t * 0.3
      c.moveTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45)
      c.lineTo(x + Math.cos(a) * r * (1.45 + 0.6 * n), y + Math.sin(a) * r * (1.45 + 0.6 * n))
    }
    if (n > 0.02) c.stroke()
  }
  c.globalAlpha = 1

  // The word stands on the line. At the end it lies down and the next one stands up.
  c.save()
  c.translate(w / 2, line)
  if (end) c.scale(1, swap <= 0.5 ? 1 - swap * 2 : spring(clamp((end - 0.25) / 0.6)))
  c.fillStyle = ink
  c.fillText(word, 0, 0)
  c.restore()
}

/** The word stands in the sun and its shadow tells how far the day is. It fits in a line of text or fills a screen. */
export function Sundial({ text = "Loading", doneText = "Ready", progress, done, label, onFinished, className, ...props }: SundialProps) {
  const scene = React.useMemo(() => compose(text, doneText), [text, doneText])
  const { box, canvas } = useLoader(scene, { progress, done, label: label ?? text, onFinished }, { ending: 1.1, still: { t: 0.9, p: 0.3 } })
  return (
    <div data-slot="sundial" {...box} className={cn("relative inline-grid place-items-center px-[0.6em] py-[1em] text-5xl font-bold leading-none tracking-normal", className)} {...props}>
      {/* The real words hold the space open. */}
      {[text, doneText].map((word, i) => <span key={i} aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-nowrap">{word}</span>)}
      <span className="pointer-events-none absolute -inset-x-[1.8em] -inset-y-[0.4em]"><canvas {...canvas} /></span>
    </div>
  )
}
