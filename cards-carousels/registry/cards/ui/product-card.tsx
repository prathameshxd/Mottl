"use client"

import * as React from "react"
import { Check, Plus } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ProductOption {
  id: string
  name: string
  /** Fills the card, and its swatch. */
  colour: string
  /** The text colour that reads well on it. */
  ink: string
  /** The product in this colour. A cut out picture or an SVG works best. */
  media: React.ReactNode
}

export interface ProductCardProps {
  name: string
  text?: string
  price: string
  options: ProductOption[]
  value: string
  onValueChange: (id: string) => void
  /** Called with the chosen option. */
  onAdd: (id: string) => void
  className?: string
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** Pick a colour and it floods the card from its swatch. Add it, and the product drops into the button. */
export function ProductCard({ name, text, price, options, value, onValueChange, onAdd, className }: ProductCardProps) {
  const root = React.useRef<HTMLElement>(null)
  const flood = React.useRef<HTMLDivElement>(null)
  const product = React.useRef<HTMLDivElement>(null)
  const from = React.useRef({ x: 0, y: 0 })
  const now = options.find((o) => o.id === value) ?? options[0]
  const [under, setUnder] = React.useState(now)
  const [added, setAdded] = React.useState(false)
  const group = React.useId()
  const first = React.useRef(true)

  React.useLayoutEffect(() => {
    if (first.current) return void (first.current = false)
    if (calm()) return setUnder(now)
    const { x, y } = from.current
    const spill = flood.current?.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)` }], { duration: 750, easing: "cubic-bezier(0.5, 0, 0.2, 1)" })
    const spring = getComputedStyle(root.current!).getPropertyValue("--ease-bounce") || "ease-out"
    product.current?.animate([{ transform: "translateY(10%) scale(0.86) rotate(-7deg)" }, { transform: "none" }], { duration: 950, easing: spring })
    spill?.finished.then(() => setUnder(now), () => {})
    // Only a new colour starts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now.id])

  React.useEffect(() => {
    if (!added) return
    const later = setTimeout(() => setAdded(false), 1900)
    return () => clearTimeout(later)
  }, [added])

  return (
    <article ref={root} data-slot="product-card" className={cn("relative isolate flex aspect-[4/5] w-full flex-col overflow-hidden rounded-[1.75rem] p-5 [container-type:inline-size]", className)} style={{ backgroundColor: under.colour, color: now.ink }}>
      <div ref={flood} aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundColor: now.colour }} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[8cqw] font-semibold leading-none tracking-[-0.04em]">{name}</h3>
          {text ? <p className="mt-2 text-[15px]">{text}</p> : null}
        </div>
        <p className="shrink-0 text-lg font-semibold tabular-nums">{price}</p>
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={product} role="img" aria-label={`${name} in ${now.name}`} className="absolute inset-0 grid place-items-center [&>img]:size-full [&>img]:object-contain [&>svg]:size-full">{now.media}</div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <fieldset className="-ml-0.5 flex shrink-0">
          <legend className="mb-1 ml-0.5 text-[15px] font-medium">{now.name}</legend>
          {options.map((o) => (
            <label key={o.id} className="group/swatch grid h-11 w-8 cursor-pointer place-items-center rounded-full has-focus-visible:ring-2 has-focus-visible:ring-current">
              <input
                type="radio"
                name={group}
                aria-label={o.name}
                checked={o.id === now.id}
                onChange={(e) => {
                  const box = root.current!.getBoundingClientRect()
                  const dot = e.currentTarget.parentElement!.getBoundingClientRect()
                  from.current = { x: dot.left + dot.width / 2 - box.left, y: dot.top + dot.height / 2 - box.top }
                  onValueChange(o.id)
                }}
                className="sr-only"
              />
              <span className="size-6 rounded-full shadow-[0_0_0_2px_currentColor] transition-[scale] duration-500 ease-bounce group-hover/swatch:scale-110 group-has-checked/swatch:scale-[0.62] motion-reduce:transition-none" style={{ backgroundColor: o.colour }} />
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          onClick={(e) => {
            onAdd(now.id)
            setAdded(true)
            const el = product.current
            if (!el || calm()) return
            const a = el.getBoundingClientRect()
            const b = e.currentTarget.getBoundingClientRect()
            const x = b.left + b.width / 2 - a.left - a.width / 2
            const y = b.top + b.height / 2 - a.top - a.height / 2
            el.animate(
              [
                { transform: "none", opacity: 1, easing: "cubic-bezier(0.3, 0, 0.4, 1)" },
                { transform: `translate(${x * 0.2}px, -9%) scale(0.92) rotate(5deg)`, opacity: 1, offset: 0.22, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)" },
                { transform: `translate(${x}px, ${y}px) scale(0.06) rotate(28deg)`, opacity: 1, offset: 0.5 },
                { transform: "translateY(16%) scale(0.7)", opacity: 0, offset: 0.52, easing: "cubic-bezier(0.2, 1.5, 0.4, 1)" },
                { transform: "none", opacity: 1 },
              ],
              { duration: 1250 },
            )
          }}
          className="relative grid h-12 min-w-24 place-items-center whitespace-nowrap rounded-full px-4 font-semibold outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.93] active:duration-100 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none"
          style={{ backgroundColor: now.ink, color: now.colour }}
        >
          <span key={String(added)} className="ui-rise flex items-center gap-1.5">
            {added ? <Check aria-hidden="true" className="size-[18px]" /> : <Plus aria-hidden="true" className="size-[18px]" />}
            {added ? "Added" : "Add"}
          </span>
        </button>
        <span role="status" className="sr-only">{added ? `${name} added` : ""}</span>
      </div>
    </article>
  )
}
