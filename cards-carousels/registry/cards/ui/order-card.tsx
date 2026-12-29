"use client"

import * as React from "react"

import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface OrderStep {
  id: string
  /** Such as "On the road". */
  name: string
  /** Such as "Should be with you by 4:20". */
  text: string
}

export interface OrderCardProps {
  title: string
  /** Two to five. They are spread evenly along the road. */
  steps: OrderStep[]
  /** The step it has reached. */
  value: string
  className?: string
}

const ROAD = "M42 214C42 168 58 150 104 150H164C204 150 214 128 214 98C214 66 236 52 268 52H300C336 52 358 74 358 108V136"

/** Where is my parcel? The van drives along the map to the step it has reached, and leans into the corners. */
export function OrderCard({ title, steps, value, className }: OrderCardProps) {
  const road = React.useRef<SVGPathElement>(null)
  const done = React.useRef<SVGPathElement>(null)
  const van = React.useRef<SVGGElement>(null)
  const at = Math.max(0, steps.findIndex((s) => s.id === value))
  const goal = (at / (steps.length - 1)) * 100
  const spring = useSpring(
    (raw) => {
      const path = road.current
      if (!path || !van.current) return
      const long = path.getTotalLength()
      const far = (Math.min(100, Math.max(0, raw)) / 100) * long
      const p = path.getPointAtLength(far)
      const a = path.getPointAtLength(Math.max(0, far - 5))
      const b = path.getPointAtLength(Math.min(long, far + 5))
      van.current.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})`)
      done.current?.setAttribute("stroke-dasharray", `${far} ${long}`)
    },
    { start: goal, stiffness: 9, damping: 5.6 },
  )
  React.useEffect(() => spring.to(goal), [goal, spring])
  const here = at === steps.length - 1

  return (
    <article data-slot="order-card" className={cn("w-full overflow-hidden rounded-[1.75rem] bg-[#ff6a2b] text-[#2b0d00]", className)}>
      <svg aria-hidden="true" viewBox="0 0 400 260" className="block w-full bg-[#f2ead9]">
        {/* Blocks, a park and a river. */}
        <g fill="#e3d8c1">
          <path d="M-10 -10H76V62H-10ZM92 -10H190V62H92ZM-10 78H30V122H-10ZM66 78H190V124H66ZM246 82H330V140H246ZM246 156H330V200H246ZM126 176H214V270H126ZM386 82H410V200H386ZM230 216H330V270H230ZM346 216H410V270H346Z" />
        </g>
        <path d="M206 -10H410V26H284C250 26 232 30 206 40Z" fill="#c4dba6" />
        <path d="M-10 236C40 226 70 250 110 270H-10Z" fill="#a9d6e6" />
        <g fill="#8fb56d">{[[232, 8, 9], [262, 14, 7], [318, 6, 10], [350, 15, 8], [384, 7, 9]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>
        <path ref={road} d={ROAD} fill="none" stroke="#fffaf0" strokeWidth="19" strokeLinecap="round" />
        <path d={ROAD} fill="none" stroke="#cdbf9f" strokeWidth="2.5" strokeDasharray="1 9" strokeLinecap="round" />
        <path ref={done} d={ROAD} fill="none" stroke="#ff6a2b" strokeWidth="7" strokeLinecap="round" />
        {/* Home, which wakes up when it arrives. */}
        <g className={cn("origin-[358px_170px] transition-transform duration-700 ease-bounce motion-reduce:transition-none", here && "scale-125")}>
          <path d="M336 166L358 146L380 166V190H336Z" fill="#2b0d00" /><path d="M351 173H365V190H351Z" fill={here ? "#ffd84a" : "#f2ead9"} />
        </g>
        <g ref={van}>
          <g transform="translate(0 -1)">
            <rect x="-22" y="-12" width="45" height="26" rx="6" fill="#2b0d00" opacity="0.2" transform="translate(2 4)" />
            <rect x="-22" y="-13" width="31" height="26" rx="4" fill="#fff" />
            <path d="M9 -12H16C21 -12 24 -7 24 0S21 12 16 12H9Z" fill="#ff6a2b" />
            <path d="M12 -9.5H15.5C18 -9.5 19.5 -5 19.5 0S18 9.5 15.5 9.5H12Z" fill="#2b0d00" />
            <path d="M-22 -3H9V3H-22Z" fill="#ff6a2b" />
          </g>
        </g>
      </svg>
      <div className="p-6">
        <div className="flex items-end justify-between gap-4">
          <div role="status" key={value} className="ui-rise">
            <h3 className="text-[2rem] font-semibold leading-none tracking-[-0.045em]">{steps[at].name}</h3>
            <p className="mt-2">{steps[at].text}</p>
          </div>
        </div>
        <ol aria-label={title} className="mt-6 flex gap-1.5">
          {steps.map((s, i) => (
            <li key={s.id} aria-current={i === at ? "step" : undefined} className="h-2 flex-1 overflow-hidden rounded-full bg-[#2b0d00]/20">
              <span className="sr-only">{s.name}{i < at ? ", done" : ""}</span>
              <span aria-hidden="true" className="block h-full origin-left rounded-full bg-[#2b0d00] transition-transform duration-1000 ease-agent motion-reduce:transition-none" style={{ transform: `scaleX(${i <= at ? 1 : 0})` }} />
            </li>
          ))}
        </ol>
        <p className="mt-3">{title}</p>
      </div>
    </article>
  )
}
