"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface LetterSwapProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** What is happening now, such as "Reading". Change it as often as you like. Leave out the dots at the end. */
  text: string
  /** True once there is nothing to wait for. The dots then leave. */
  done?: boolean
}

interface Letter {
  id: number
  char: string
  x: number
  /** Set while it leaves, into one of the dots. */
  leaving?: boolean
}
const curve = "linear(0, 0.025, 0.09, 0.18, 0.285, 0.397, 0.507, 0.611, 0.705, 0.789, 0.86, 0.919, 0.966, 1.002, 1.028, 1.046, 1.057, 1.062, 1.063, 1.061, 1.056, 1.05, 1.043, 1.036, 1.03, 1.023, 1.017, 1.012, 1.008, 1.004, 1.002, 0.999, 0.998, 0.997, 0.996, 0.996, 0.996, 0.996, 0.997, 0.997, 1)"

/** Which old letter becomes which new one: the most letters that can stay in the same order. */
function keep(from: string[], to: string[]) {
  const best = Array.from({ length: from.length + 1 }, () => new Array<number>(to.length + 1).fill(0))
  const same = (a: string, b: string) => a === b && a.trim() !== ""
  for (let i = from.length - 1; i >= 0; i--) for (let j = to.length - 1; j >= 0; j--) best[i][j] = same(from[i], to[j]) ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1])
  const pairs = new Map<number, number>()
  for (let i = 0, j = 0; i < from.length && j < to.length; ) {
    if (same(from[i], to[j]) && best[i][j] === best[i + 1][j + 1] + 1) pairs.set(j++, i++)
    else if (best[i + 1][j] >= best[i][j + 1]) i++
    else j++
  }
  // The rest may cross over: any letter that is needed somewhere else hops there.
  const used = new Set(pairs.values())
  to.forEach((char, j) => {
    if (pairs.has(j)) return
    const i = from.findIndex((old, k) => !used.has(k) && same(old, char))
    if (i < 0) return
    used.add(i)
    pairs.set(j, i)
  })
  return pairs
}

/** A line that says what is happening. Letters the next word can use move over, the others drop into the dots, and new ones come out of them. */
export function LetterSwap({ text, done = false, className, ...props }: LetterSwapProps) {
  const ruler = React.useRef<HTMLSpanElement>(null)
  const marks = React.useRef(new Map<number, HTMLSpanElement>())
  const dots = React.useRef<(HTMLSpanElement | null)[]>([])
  const last = React.useRef({ letters: [] as Letter[], width: 0, id: 0 })
  const [view, setView] = React.useState<{ letters: Letter[]; width: number; from?: Letter[]; before: number }>({ letters: [], width: 0, before: 0 })

  // Look where the browser puts each letter, so that the spacing is that of real text.
  const measure = React.useCallback(() => {
    const el = ruler.current
    const node = el?.firstChild
    if (!el || !node) return { chars: [] as string[], places: [] as number[], width: 0 }
    const range = document.createRange()
    const start = el.getBoundingClientRect()
    const scale = start.width / (el.offsetWidth || 1) || 1
    const chars = Array.from(node.textContent ?? "")
    let at = 0
    const places = chars.map((char) => {
      range.setStart(node, at)
      range.setEnd(node, (at += char.length))
      return (range.getBoundingClientRect().left - start.left) / scale
    })
    return { chars, places, width: start.width / scale }
  }, [])

  React.useLayoutEffect(() => {
    const { chars, places, width } = measure()
    const old = last.current.letters
    const pairs = keep(old.map((l) => l.char), chars)
    const letters = chars.map((char, j) => ({ id: pairs.has(j) ? old[pairs.get(j)!].id : ++last.current.id, char, x: places[j] }))
    const stay = new Set(letters.map((l) => l.id))
    const gone = old.filter((l) => !stay.has(l.id) && l.char.trim()).map((l) => ({ ...l, leaving: true }))
    setView({ letters: [...letters, ...gone], width, from: old, before: last.current.width })
    last.current = { ...last.current, letters, width }
  }, [text, measure])

  // Fonts can arrive late and sizes can change. Then the letters go to their new places without a show.
  React.useEffect(() => {
    const el = ruler.current
    if (!el) return
    const watch = new ResizeObserver(() => {
      const { places, width } = measure()
      if (Math.abs(width - last.current.width) < 0.5 || places.length !== last.current.letters.length) return
      const letters = last.current.letters.map((l, i) => ({ ...l, x: places[i] }))
      last.current = { ...last.current, letters, width }
      setView({ letters, width, before: width })
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [measure])

  React.useLayoutEffect(() => {
    const { from, letters, width, before } = view
    if (!from?.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const dot = (i: number) => dots.current[i % 3]?.offsetLeft ?? 0
    const size = parseFloat(getComputedStyle(ruler.current!).fontSize)
    let [out, into] = [0, 0]
    for (const letter of letters) {
      const el = marks.current.get(letter.id)
      if (!el || !letter.char.trim()) continue
      const old = from.find((l) => l.id === letter.id)
      const half = el.offsetWidth / 2
      if (letter.leaving) {
        const i = out++
        const way = before + dot(i) - letter.x - half + size * 0.1
        el.animate(
          [
            { transform: "none", opacity: 1 },
            { transform: `translate(${way * 0.45}px, ${-size * 0.42}px) scale(0.62)`, opacity: 1, offset: 0.45 },
            { transform: `translate(${way + (width - before)}px, ${size * 0.27}px) scale(0.12)`, opacity: 1, offset: 0.98 },
            { transform: `translate(${way + (width - before)}px, ${size * 0.27}px) scale(0.12)`, opacity: 0 },
          ],
          { duration: 420, delay: i * 26, easing: "cubic-bezier(0.45, 0, 0.6, 1)", fill: "both" },
        )
        dots.current[i % 3]?.animate([{ scale: 1 }, { scale: 1.75, offset: 0.35 }, { scale: 1 }], { duration: 340, delay: 380 + i * 26, easing: "ease-out" })
      } else if (old) {
        if (Math.abs(old.x - letter.x) < 0.5) continue
        el.animate([{ translate: `${old.x - letter.x}px 0` }, { translate: "0 0" }], { duration: 620, easing: curve, fill: "backwards" })
        // One that has to pass others hops over them.
        const hop = Math.min(size * 0.5, Math.abs(old.x - letter.x) * 0.22)
        el.animate([{ transform: "none" }, { transform: `translateY(${-hop}px)`, offset: 0.35 }, { transform: "none" }], { duration: 460, easing: "ease-in-out" })
      } else {
        const i = into++
        const way = width + dot(2 - (i % 3)) - letter.x - half + size * 0.1
        el.animate(
          [
            { transform: `translate(${way}px, ${size * 0.27}px) scale(0.1)`, opacity: 0 },
            { transform: `translate(${way}px, ${size * 0.27}px) scale(0.12)`, opacity: 1, offset: 0.02 },
            { transform: `translate(${way * 0.4}px, ${-size * 0.36}px) scale(0.8)`, opacity: 1, offset: 0.5 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 520, delay: 170 + i * 34, easing: "cubic-bezier(0.3, 0.1, 0.3, 1)", fill: "backwards" },
        )
      }
    }
  }, [view])

  return (
    <span data-slot="letter-swap" className={cn("relative inline-flex whitespace-pre align-baseline [font-variant-ligatures:none]", className)} {...props}>
      <span role="status" className="sr-only">{text}</span>
      <span ref={ruler} aria-hidden="true" className="invisible absolute left-0 top-0">{text}</span>
      <span aria-hidden="true" className="relative inline-block transition-[width] duration-[560ms] ease-spring motion-reduce:transition-none" style={{ width: view.width }}>
        &#8203;
        {view.letters.map((letter) => (
          <span
            key={letter.id}
            ref={(el) => void (el ? marks.current.set(letter.id, el) : marks.current.delete(letter.id))}
            className={cn("absolute top-0", letter.leaving && "motion-reduce:hidden", letter.leaving && !view.from && "hidden")}
            style={{ left: letter.x }}
          >
            {letter.char}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="relative inline-block w-[0.85em]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            ref={(el) => void (dots.current[i] = el)}
            className={cn("absolute bottom-[0.33em] size-[0.14em] rounded-full bg-current transition-[scale] duration-500 ease-bounce motion-reduce:transition-none", done && "scale-0")}
            style={{ left: `${0.1 + i * 0.26}em`, transitionDelay: `${i * 60}ms` }}
          />
        ))}
      </span>
    </span>
  )
}
