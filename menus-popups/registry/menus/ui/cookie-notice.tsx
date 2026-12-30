"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface CookieOption {
  id: string
  label: string
  text: string
  /** Always on, for cookies the site can't work without. */
  required?: boolean
}

export interface CookieNoticeProps {
  open: boolean
  options: CookieOption[]
  /** Gets every option, on or off. Close it here. */
  onSave: (choice: Record<string, boolean>) => void
  title?: string
  text?: React.ReactNode
  /** It sits at the bottom of the nearest positioned parent. Pass "fixed" for the page. */
  className?: string
}

const chips = [[34, 30, 7.5], [62, 26, 6], [72, 52, 7.5], [50, 50, 6.5], [27, 56, 6], [44, 74, 7.5], [66, 74, 5.5], [48, 15, 4.5]] as const
/** Each bite is a cluster of round teeth marks. */
const bites = [
  [[92, 14, 15], [101, 32, 14], [76, 3, 13], [104, 8, 16]],
  [[98, 56, 17], [84, 38, 14], [66, 20, 15], [50, 2, 16], [96, 78, 15]],
  [[74, 62, 24], [48, 34, 24], [26, 10, 22], [84, 98, 22]],
  [[30, 64, 60], [60, 100, 40]],
] as const

/** A cookie banner with a cookie. Turn a kind off and its chips fall out. Accept, and it gets eaten. */
export function CookieNotice({ open, options, onSave, title = "Cookies?", text = "We use a few to keep the site working and learn what people like.", className }: CookieNoticeProps) {
  const id = React.useId().replace(/\W/g, "")
  const [more, setMore] = React.useState(false)
  const [on, setOn] = React.useState<Record<string, boolean>>(() => Object.fromEntries(options.map((o) => [o.id, true])))
  const [eaten, setEaten] = React.useState(0)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const [away, setAway] = React.useState(false)
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  React.useEffect(() => { if (open) { setEaten(0); setAway(false); setMore(false) } }, [open])

  function save(choice: Record<string, boolean>, eat: boolean) {
    if (eaten || away) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onSave(choice)
    const steps = eat ? [0, 230, 460, 690] : []
    timers.current = steps.map((t, i) => setTimeout(() => setEaten(i + 1), t))
    if (!eat) setAway(true)
    timers.current.push(setTimeout(() => onSave(choice), eat ? 1000 : 620))
  }
  const every = (yes: boolean) => Object.fromEntries(options.map((o) => [o.id, yes || Boolean(o.required)]))
  // The chips are dealt out between the kinds of cookies.
  const owner = (i: number) => options[i % options.length]
  const solid = "h-12 flex-1 whitespace-nowrap rounded-full px-4 font-semibold outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover motion-reduce:transition-none"

  return (
    <section
      data-slot="cookie-notice"
      aria-label="Cookies"
      inert={!open}
      className={cn("absolute inset-x-4 bottom-4 z-50 mx-auto max-w-[25rem] rounded-[1.9rem] bg-popover p-5 text-popover-foreground shadow-[0_30px_60px_-24px_rgb(60_20_0/0.55)] transition-[translate,opacity] motion-reduce:transition-none", open ? "duration-[700ms] ease-spring" : "translate-y-[115%] opacity-0 duration-[380ms] ease-in", className)}
    >
      <div className="flex items-end gap-4">
        <svg
          aria-hidden="true"
          viewBox="-4 -4 108 112"
          className={cn("-mt-14 size-28 shrink-0 overflow-visible transition-transform duration-[620ms] motion-reduce:transition-none [filter:drop-shadow(0_10px_10px_rgb(80_35_0/0.35))]", away ? "translate-x-[-240px] rotate-[-420deg] ease-in" : "ease-spring", eaten > 0 && eaten < 4 && (eaten % 2 ? "rotate-6 scale-95" : "-rotate-6"))}
        >
          <defs>
            <radialGradient id={`${id}d`} cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#f0c078" /><stop offset="0.55" stopColor="#d99a4a" /><stop offset="1" stopColor="#a8651f" /></radialGradient>
            <filter id={`${id}r`} x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" /></filter>
            <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="130" height="130">
              <rect x="-10" y="-10" width="130" height="130" fill="#fff" />
              {bites.slice(0, eaten).flat().map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
            </mask>
          </defs>
          <g mask={`url(#${id}m)`}>
            <g filter={`url(#${id}r)`}>
              <circle cx="50" cy="50" r="47" fill="#8f5418" />
              <circle cx="49" cy="48" r="46" fill={`url(#${id}d)`} />
              {[[20, 38], [40, 40], [58, 40], [84, 38], [36, 60], [60, 62], [22, 72], [56, 88], [80, 66], [33, 14], [68, 12]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill="#9a5b1c" opacity="0.55" />)}
            </g>
            {chips.map(([x, y, r], i) => {
              const kept = on[owner(i).id]
              return (
                <g key={i} className={cn("transition-[translate,rotate,opacity] motion-reduce:transition-none", kept ? "duration-500 ease-bounce" : "translate-y-[86px] rotate-90 opacity-0 duration-[520ms] ease-in")} style={{ transitionDelay: `${i * 22}ms`, transformBox: "fill-box", transformOrigin: "center" }}>
                  <path d={`M${x - r} ${y + r * 0.3}Q${x - r * 0.7} ${y - r} ${x + r * 0.2} ${y - r * 0.9}Q${x + r * 1.1} ${y - r * 0.5} ${x + r * 0.9} ${y + r * 0.5}Q${x + r * 0.2} ${y + r * 1.1} ${x - r} ${y + r * 0.3}Z`} fill="#40200c" />
                  <path d={`M${x - r * 0.5} ${y - r * 0.2}Q${x - r * 0.2} ${y - r * 0.65} ${x + r * 0.3} ${y - r * 0.55}`} fill="none" stroke="#8b5a35" strokeWidth="1.5" strokeLinecap="round" />
                </g>
              )
            })}
          </g>
          {eaten ? Array.from({ length: 9 }, (_, i) => <circle key={`${eaten}-${i}`} cx={78 - eaten * 11} cy={18 + eaten * 13} r={1.3 + (i % 3)} fill="#c98a3d" className="animate-[ui-cookie-crumb_640ms_ease-in_both]" style={{ "--cx": `${(i - 4) * 9}px`, "--cy": `${46 + (i % 4) * 16}px` } as React.CSSProperties} />) : null}
        </svg>
        <h2 className="pb-1 text-[1.75rem] font-semibold leading-none tracking-[-0.04em]">{title}</h2>
      </div>
      <p className="mt-3 text-pretty text-[16px] leading-snug text-muted-foreground">{text}</p>
      <div id={`${id}-more`} inert={!more} className={cn("grid transition-[grid-template-rows,opacity] duration-[480ms] ease-agent motion-reduce:transition-none", more ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <ul className="min-h-0 overflow-hidden">
          {options.map((o, i) => (
            <li key={o.id} className={cn("flex items-center gap-4 py-2.5", i === 0 && "mt-2")}>
              <span className="min-w-0 flex-1 leading-snug"><span id={`${id}-${o.id}`} className="block font-semibold">{o.label}</span><span className="block text-[15px] text-muted-foreground">{o.text}</span></span>
              <button
                type="button"
                role="switch"
                aria-checked={on[o.id]}
                aria-labelledby={`${id}-${o.id}`}
                disabled={o.required}
                onClick={() => setOn({ ...on, [o.id]: !on[o.id] })}
                className={cn("relative h-8 w-[3.25rem] shrink-0 rounded-full outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover disabled:opacity-45", on[o.id] ? "bg-primary" : "bg-input")}
              >
                <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-popover shadow-sm transition-transform duration-500 ease-spring motion-reduce:transition-none", on[o.id] && "translate-x-5")} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {/* Yes and no get the same size and the same colour. */}
      <div className="mt-4 flex gap-2">
        {more ? (
          <button type="button" onClick={() => save(on, Object.values(on).every(Boolean))} className={cn(solid, "bg-primary text-primary-foreground")}>Save my choice</button>
        ) : (
          <>
            <button type="button" onClick={() => save(every(false), false)} className={cn(solid, "bg-primary text-primary-foreground")}>No thanks</button>
            <button type="button" onClick={() => save(every(true), true)} className={cn(solid, "bg-primary text-primary-foreground")}>Accept all</button>
          </>
        )}
      </div>
      <button type="button" aria-expanded={more} aria-controls={`${id}-more`} onClick={() => setMore(!more)} className="mx-auto mt-1 -mb-2 flex h-11 items-center rounded-full px-4 text-[15px] font-medium text-muted-foreground outline-none hover:text-popover-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">{more ? "Never mind" : "Let me choose"}</button>
    </section>
  )
}
