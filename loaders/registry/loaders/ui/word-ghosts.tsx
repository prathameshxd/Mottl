"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useFrames } from "@/registry/loaders/hooks/use-frames"

export interface WordGhostsProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The real thing once you have it. Until then something of about the same shape: any words will do, nobody gets to read them. */
  children: React.ReactNode
  /** True once the children are the real thing. */
  done?: boolean
  /** From 0 to 1, if you know it. The words fill with colour in reading order. */
  progress?: number
  /** What is loading, for screen readers. */
  label?: string
  onFinished?: () => void
}

interface Bar {
  x: number
  y: number
  w: number
  h: number
  r: number
  /** A picture or a button rather than a word. */
  block: boolean
}
const blocks = "img, svg, video, canvas, button, input, textarea, select, hr, [data-ghost]"
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3
const mix = (a: number, b: number, n: number) => a + (b - a) * n

/** Finds every word and every picture, and where they are. */
function look(el: HTMLElement) {
  const home = el.getBoundingClientRect()
  const scale = home.width / (el.offsetWidth || 1) || 1
  const bars: Bar[] = []
  const range = document.createRange()
  const add = (box: DOMRect, block: boolean, r: number) => {
    if (box.width < 1 || box.height < 1) return
    bars.push({ x: (box.left - home.left) / scale, y: (box.top - home.top) / scale, w: box.width / scale, h: box.height / scale, r, block })
  }
  const walk = (node: Node) => {
    if (node instanceof Element) {
      if (node.matches(blocks)) return add(node.getBoundingClientRect(), true, Math.min(parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0, 999))
      node.childNodes.forEach(walk)
    } else if (node.nodeType === Node.TEXT_NODE) {
      for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
        range.setStart(node, word.index)
        range.setEnd(node, word.index + word[0].length)
        for (const box of range.getClientRects()) add(box, false, 0)
      }
    }
  }
  walk(el)
  return bars
}

/** A placeholder with the exact shape of the content, word for word. When the content comes, every bar slides to its own word and opens. */
export function WordGhosts({ children, done = false, progress, label = "Loading", onFinished, className, ...props }: WordGhostsProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = React.useState(done)
  const now = React.useRef({ bars: [] as Bar[], from: undefined as Bar[] | undefined, start: -1, p: 0, dirty: true })
  const told = React.useRef(onFinished)
  told.current = onFinished
  const was = React.useRef(done)
  if (was.current !== done) {
    was.current = done
    now.current.from = done ? now.current.bars : undefined
    now.current.start = -1
    now.current.dirty = true
    if (!done) now.current.p = 0
  }
  React.useLayoutEffect(() => {
    if (!done) setOpen(false)
  }, [done])
  React.useLayoutEffect(() => {
    const el = inner.current
    if (!el || open) return
    const watch = new ResizeObserver(() => (now.current.dirty = true))
    watch.observe(el)
    return () => watch.disconnect()
  }, [open])

  useFrames(root, (t, dt, calm) => {
    const [el, board] = [inner.current, canvas.current]
    const state = now.current
    if (!el || !board || open) return true
    if (state.dirty) {
      state.dirty = false
      state.bars = look(el)
    }
    const [w, h] = [el.offsetWidth, el.offsetHeight]
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (board.width !== Math.round(w * ratio) || board.height !== Math.round(h * ratio)) {
      board.width = Math.round(w * ratio)
      board.height = Math.round(h * ratio)
    }
    const c = board.getContext("2d")!
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    c.fillStyle = getComputedStyle(el).color
    state.p += ((done ? 1 : (progress ?? 0)) - state.p) * (calm ? 1 : 1 - Math.exp(-dt * 7))
    if (done && state.start < 0) state.start = t
    const time = done ? t - state.start : 0
    const { bars, from } = state
    const many = Math.max(bars.length, done ? (from?.length ?? 0) : 0)
    // However long the text is, it opens in about a second.
    const late = Math.min(0.035, 0.75 / Math.max(1, many))
    let shown = ""
    for (let i = 0; i < many; i++) {
      const goal = bars[i]
      const old = done ? from?.[i] : undefined
      const go = done ? ease((time - i * late * 0.5) / 0.42) : 1
      const a = old ?? (goal && { ...goal, w: done ? 0 : goal.w })
      const b = goal ?? { ...old!, x: old!.x + old!.w / 2, y: old!.y, w: 0 }
      const bar = { x: mix(a.x, b.x, go), y: mix(a.y, b.y, go), w: mix(a.w, b.w, go), h: mix(a.h, b.h, go) }
      const block = (goal ?? old!).block
      // A wave runs along the lines, the way eyes do.
      const wave = calm || done ? 0 : Math.max(0, Math.cos(t * 3.4 - i * 0.42)) ** 8
      const filled = progress === undefined && !done ? 0 : clamp(state.p * many - i)
      const strong = block ? 0.1 + 0.06 * wave : 0.13 + 0.16 * wave
      const lift = mix(strong, block ? 0.22 : 0.42, done ? 1 - go * 0.4 : filled)
      const wide = done ? clamp((time - 0.3 - i * late) / 0.24) : 0
      const thick = block ? bar.h : bar.h * (0.46 + 0.1 * wave)
      const top = block ? bar.y : bar.y + (bar.h - thick) / 2
      // It opens from the left, and the word is behind it. A picture fades in.
      if (goal && wide > 0) shown += block ? `M${goal.x} ${goal.y}h${goal.w}v${goal.h}h${-goal.w}z` : `M${goal.x - 3} ${goal.y - 4}h${(goal.w + 6) * wide}v${goal.h + 8}h${-(goal.w + 6) * wide}z`
      if (wide >= 1) continue
      c.globalAlpha = block ? lift * (1 - wide) : lift
      c.beginPath()
      c.roundRect(bar.x + (block ? 0 : bar.w * wide), top, Math.max(0, bar.w * (block ? 1 : 1 - wide)), thick, Math.min(thick / 2, block ? (goal ?? old!).r : 7))
      c.fill()
    }
    el.style.clipPath = shown ? `path("${shown}")` : "inset(100%)"
    if (done && (calm || time > 0.6 + many * late)) {
      el.style.clipPath = ""
      setOpen(true)
      told.current?.()
      return true
    }
  })

  return (
    <div ref={root} data-slot="word-ghosts" aria-busy={!done} className={cn("relative", className)} {...props}>
      {done ? null : <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress === undefined ? undefined : Math.round(clamp(progress) * 100)} className="sr-only" />}
      <div ref={inner} inert={!done} style={open ? undefined : { clipPath: "inset(100%)" }}>{children}</div>
      {open ? null : <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-full" />}
    </div>
  )
}
