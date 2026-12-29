"use client"

import * as React from "react"
import { Pipette } from "lucide-react"

import { cn } from "@/lib/utils"
import { slideKey, useSlide } from "@/registry/inputs/hooks/use-slide"

export interface ColorPickerProps {
  label: string
  /** As "#rrggbb". */
  value: string
  onValueChange: (value: string) => void
  /** Colours to pick in one tap. */
  swatches?: string[]
  className?: string
}

type Hsv = [h: number, s: number, v: number]
const COLS = 22
const ROWS = 14
// Room around the field, so dots at the edge can swell too.
const EDGE = 14

function toHex([h, s, v]: Hsv) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0")
  }
  return `#${f(5)}${f(3)}${f(1)}`
}
function toHsv(hex: string, hue = 0): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const v = Math.max(r, g, b)
  const c = v - Math.min(r, g, b)
  const h = !c ? hue : v === r ? ((g - b) / c) * 60 : v === g ? ((b - r) / c + 2) * 60 : ((r - g) / c + 4) * 60
  return [(h + 360) % 360, v ? c / v : 0, v]
}

/** A field of dots, each one a colour. They swell under your finger like a lens, so you see what you are about to pick. */
export function ColorPicker({ label, value, onValueChange, swatches, className }: ColorPickerProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const [hsv, setHsv] = React.useState<Hsv>(() => toHsv(value))
  const [text, setText] = React.useState<string>()
  const [dropper, setDropper] = React.useState(false)
  const [h, s, v] = hsv
  const state = React.useRef({ hsv, x: s, y: 1 - v, size: 0, goal: 0.55, frame: 0 })
  state.current.hsv = hsv

  // A colour from outside moves the handles. Our own colours already have.
  if (value.toLowerCase() !== toHex(hsv) && /^#[\da-f]{6}$/i.test(value)) setHsv(toHsv(value, h))

  React.useEffect(() => setDropper("EyeDropper" in window), [])

  const paint = React.useCallback(() => {
    const el = canvas.current
    const now = state.current
    now.frame = 0
    const ctx = el?.getContext("2d")
    if (!el || !ctx || !el.clientWidth) return
    const w = el.clientWidth - EDGE * 2
    const hh = el.clientHeight - EDGE * 2
    const scale = Math.min(3, devicePixelRatio || 1)
    if (el.width !== Math.round(el.clientWidth * scale)) {
      el.width = Math.round(el.clientWidth * scale)
      el.height = Math.round(el.clientHeight * scale)
    }
    const [hue, sat, val] = now.hsv
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const ease = still ? 1 : 0.24
    now.x += (sat - now.x) * ease
    now.y += (1 - val - now.y) * ease
    now.size += (now.goal - now.size) * ease
    ctx.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale)
    ctx.clearRect(-EDGE, -EDGE, el.clientWidth, el.clientHeight)
    const cell = Math.min(w / COLS, hh / ROWS)
    const px = now.x * w
    const py = now.y * hh
    const reach = cell * 4.2
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        let x = ((c + 0.5) / COLS) * w
        let y = ((r + 0.5) / ROWS) * hh
        const dx = x - px
        const dy = y - py
        const near = Math.exp(-((dx * dx + dy * dy) / (reach * reach))) * now.size
        x += dx * near * 0.55
        y += dy * near * 0.55
        ctx.fillStyle = toHex([hue, c / (COLS - 1), 1 - r / (ROWS - 1)])
        ctx.beginPath()
        ctx.arc(x, y, cell * (0.36 + near * 0.42), 0, 7)
        ctx.fill()
      }
    if (Math.abs(sat - now.x) + Math.abs(1 - val - now.y) + Math.abs(now.goal - now.size) > 0.002) now.frame = requestAnimationFrame(paint)
  }, [])
  const draw = React.useCallback(() => {
    if (!state.current.frame) state.current.frame = requestAnimationFrame(paint)
  }, [paint])
  React.useEffect(draw, [hsv, draw])
  React.useEffect(() => {
    const now = state.current
    const watch = new ResizeObserver(draw)
    watch.observe(canvas.current!)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(now.frame)
      now.frame = 0
    }
  }, [draw])

  const set = (next: Hsv) => {
    setHsv(next)
    setText(undefined)
    onValueChange(toHex(next))
  }
  const field = useSlide(({ x, y }) => {
    state.current.goal = 1
    set([h, x, 1 - y])
  }, () => { state.current.goal = 0.55; draw() }, "both")
  const strip = useSlide(({ x }) => set([x * 359.9, s, v]))
  const hex = toHex(hsv)
  return (
    <div data-slot="color-picker" role="group" aria-label={label} className={cn("w-full select-none text-left", className)}>
      <div
        {...field}
        role="slider"
        tabIndex={0}
        aria-label="Shade"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s * 100)}
        aria-valuetext={`Strength ${Math.round(s * 100)}%, brightness ${Math.round(v * 100)}%`}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
          if (!by) return
          e.preventDefault()
          const step = e.shiftKey ? 0.1 : 0.02
          const keep = (n: number) => Math.max(0, Math.min(1, n))
          set([h, keep(s + by[0] * step), keep(v + by[1] * step)])
        }}
        className="relative w-full cursor-crosshair touch-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-8 focus-visible:ring-offset-background"
        style={{ aspectRatio: `${COLS} / ${ROWS}` }}
      >
        <canvas ref={canvas} aria-hidden="true" style={{ inset: -EDGE, width: `calc(100% + ${EDGE * 2}px)`, height: `calc(100% + ${EDGE * 2}px)` }} className="absolute max-w-none" />
        <span aria-hidden="true" style={{ left: `${s * 100}%`, top: `${100 - v * 100}%`, backgroundColor: hex }} className="pointer-events-none absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_8px_16px_-4px_rgb(0_0_0/0.5)]" />
      </div>
      <div
        {...strip}
        role="slider"
        tabIndex={0}
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(h)}
        onKeyDown={(e) => {
          const next = slideKey(e, h, { min: 0, max: 359.9, step: 2 })
          if (next !== null) set([next, s, v])
        }}
        className="group relative mt-5 h-11 cursor-pointer touch-pan-y outline-none"
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-5 -translate-y-1/2 rounded-full [background:linear-gradient(90deg,red,#ff0,lime,cyan,blue,magenta,red)]" />
        <span aria-hidden="true" style={{ left: `calc(1rem + (100% - 2rem) * ${h / 360})`, backgroundColor: toHex([h, 1, 1]) }} className="absolute top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_4px_8px_rgb(0_0_0/0.35)] group-focus-visible:ring-2 group-focus-visible:ring-ring" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-input bg-card pl-1.5 pr-4 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring dark:bg-background">
          <span aria-hidden="true" style={{ backgroundColor: hex }} className="size-8 rounded-full" />
          <span className="sr-only">Colour code</span>
          <input
            value={text ?? hex}
            spellCheck={false}
            onChange={(e) => {
              const typed = `#${e.target.value.replace(/[^\da-f]/gi, "").slice(0, 6)}`
              setText(typed)
              if (typed.length === 7) { setHsv(toHsv(typed, h)); onValueChange(typed.toLowerCase()) }
            }}
            onBlur={() => setText(undefined)}
            className="w-[5.2rem] select-text bg-transparent font-mono text-base outline-none"
          />
        </label>
        {dropper ? (
          <button type="button" aria-label="Pick a colour from the screen" onClick={() => new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open().then((r) => /^#[\da-f]{6}$/i.test(r.sRGBHex) && set(toHsv(r.sRGBHex, h)), () => {})} className="grid size-11 place-items-center rounded-full border border-input bg-card outline-none transition-[scale] duration-500 ease-bounce hover:bg-accent active:scale-90 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none dark:bg-background"><Pipette aria-hidden="true" className="size-[18px]" /></button>
        ) : null}
        <span className="ml-auto flex">
          {swatches?.map((c) => (
            <button key={c} type="button" aria-label={`Use ${c}`} aria-pressed={c === hex} onClick={() => set(toHsv(c, h))} className="group grid h-11 w-9 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span style={{ backgroundColor: c }} className={cn("size-7 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] transition-[scale] duration-500 ease-bounce group-hover:scale-115 group-active:scale-90 motion-reduce:transition-none", c === hex && "scale-125")} />
            </button>
          ))}
        </span>
      </div>
    </div>
  )
}
