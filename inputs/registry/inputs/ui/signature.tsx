"use client"

import * as React from "react"
import { Keyboard, PenLine, Undo2, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface SignatureProps {
  label?: string
  /** A see-through PNG, or null when it's empty. */
  onValueChange?: (image: string | null) => void
  /** Any CSS colour. */
  ink?: string
  className?: string
}

const HAND = "\"Snell Roundhand\", \"Segoe Script\", \"Bradley Hand\", \"Dancing Script\", cursive"

interface Point { x: number; y: number; w: number }

/** Sign with a finger or a mouse. The line gets thinner as you speed up, the way real ink does. */
export function Signature({ label = "Sign here", onValueChange, ink = "#1b2a6b", className }: SignatureProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  // Kept as parts of the width, so it stays sharp when the page changes size.
  const lines = React.useRef<Point[][]>([])
  const last = React.useRef({ x: 0, y: 0, time: 0, w: 0 })
  const drawing = React.useRef(false)
  const [count, setCount] = React.useState(0)
  const [typing, setTyping] = React.useState(false)
  const [name, setName] = React.useState("")

  const paint = React.useCallback((from = 0) => {
    const el = canvas.current!
    const ctx = el.getContext("2d")!
    const size = el.width
    if (!from) ctx.clearRect(0, 0, el.width, el.height)
    ctx.strokeStyle = ctx.fillStyle = ink
    ctx.lineCap = ctx.lineJoin = "round"
    const some = from ? lines.current.slice(-1) : lines.current
    for (const line of some) {
      const p = line[0]
      if (p && from <= 1) {
        ctx.beginPath()
        ctx.arc(p.x * size, p.y * size, (p.w * size) / 2, 0, 7)
        ctx.fill()
      }
      for (let i = Math.max(1, from); i < line.length; i++) {
        const [a, b, c] = [line[i - 2] ?? line[i - 1], line[i - 1], line[i]]
        // From one midpoint to the next, bending through the point between them.
        ctx.beginPath()
        ctx.lineWidth = ((b.w + c.w) / 2) * size
        ctx.moveTo(((a.x + b.x) / 2) * size, ((a.y + b.y) / 2) * size)
        ctx.quadraticCurveTo(b.x * size, b.y * size, ((b.x + c.x) / 2) * size, ((b.y + c.y) / 2) * size)
        ctx.stroke()
      }
    }
  }, [ink])

  React.useEffect(() => {
    const el = canvas.current!
    const fit = () => {
      const scale = Math.max(2, devicePixelRatio || 1)
      const w = Math.round(el.clientWidth * scale)
      if (!w) return
      if (w !== el.width) { el.width = w; el.height = Math.round(el.clientHeight * scale) }
      paint()
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [paint])

  function add(e: PointerEvent | React.PointerEvent, line: Point[]) {
    const b = canvas.current!.getBoundingClientRect()
    const x = e.clientX - b.left
    const y = e.clientY - b.top
    const old = last.current
    const time = e.timeStamp
    const far = Math.hypot(x - old.x, y - old.y)
    if (line.length && far < 1.5) return
    const speed = line.length ? far / Math.max(1, time - old.time) : 0.5
    const aim = e.pointerType === "pen" && e.pressure ? 1 + e.pressure * 5 : Math.max(1.3, 5 - speed * 1.7)
    const w = line.length ? old.w * 0.72 + aim * 0.28 : 3
    last.current = { x, y, time, w }
    line.push({ x: x / b.width, y: y / b.width, w: w / b.width })
  }
  function finish() {
    if (!drawing.current) return
    drawing.current = false
    setCount(lines.current.length)
    onValueChange?.(canvas.current!.toDataURL("image/png"))
  }
  function undo(all: boolean) {
    lines.current = all ? [] : lines.current.slice(0, -1)
    paint()
    setCount(lines.current.length)
    onValueChange?.(lines.current.length ? canvas.current!.toDataURL("image/png") : null)
  }
  /** For people who can't draw, or don't want to: a typed name becomes the picture. */
  function type(text: string) {
    setName(text)
    const el = document.createElement("canvas")
    el.width = 800
    el.height = 240
    const ctx = el.getContext("2d")!
    ctx.fillStyle = ink
    ctx.font = `100px ${HAND}`
    ctx.fillText(text, 20, 160, 760)
    onValueChange?.(text.trim() ? el.toDataURL("image/png") : null)
  }
  function swap() {
    undo(true)
    setName("")
    setTyping(!typing)
  }
  const small = "grid size-11 place-items-center rounded-full outline-none transition-[opacity,scale] duration-300 ease-spring hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:scale-75 disabled:opacity-0 motion-reduce:transition-none [&_svg]:size-5"
  return (
    <div data-slot="signature" data-signed={count > 0 || Boolean(name.trim())} className={cn("relative w-full", className)}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={count ? "Your signature" : `${label}. Empty`}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drawing.current = true
          const line: Point[] = []
          lines.current.push(line)
          add(e, line)
          paint(1)
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const line = lines.current.at(-1)!
          const from = line.length
          const all = e.nativeEvent.getCoalescedEvents?.() ?? []
          for (const p of all.length ? all : [e.nativeEvent]) add(p, line)
          if (line.length > from) paint(Math.max(1, from))
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        className={cn("relative z-[1] block h-48 w-full cursor-crosshair touch-none", typing && "invisible")}
      />
      {typing ? <input autoFocus aria-label={label} value={name} maxLength={40} autoComplete="name" onChange={(e) => type(e.target.value)} style={{ color: ink, fontFamily: HAND }} className="absolute inset-x-0 bottom-9 z-[1] h-16 bg-transparent pl-8 text-4xl outline-none" /> : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-10 flex items-end gap-2 border-b-2 border-current/50 pb-1">
        <X aria-hidden="true" className="size-5 opacity-60" />
        <span className={cn("text-[15px] transition-[opacity,translate] duration-500 ease-spring motion-reduce:transition-none", count || typing ? "translate-y-2 opacity-0" : "opacity-70")}>{label}</span>
      </div>
      <div className="absolute right-0 top-0 z-[2] flex">
        <button type="button" aria-label="Undo the last line" disabled={!count} onClick={() => undo(false)} className={small}><Undo2 aria-hidden="true" /></button>
        <button type="button" aria-label="Clear" disabled={!count} onClick={() => undo(true)} className={small}><X aria-hidden="true" /></button>
        <button type="button" aria-label={typing ? "Draw it instead" : "Type it instead"} onClick={swap} className={small}>{typing ? <PenLine aria-hidden="true" /> : <Keyboard aria-hidden="true" />}</button>
      </div>
    </div>
  )
}
