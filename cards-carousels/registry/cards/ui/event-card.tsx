"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface EventCardProps {
  title: string
  day: string
  month: string
  /** Such as "Saturday, 8 pm". */
  time: string
  place: string
  /** Small round pictures of people who are going. */
  guests?: React.ReactNode[]
  /** How many are going, without you. */
  count?: number
  /** Your own picture, which joins the others. */
  you?: React.ReactNode
  going: boolean
  onGoingChange: (going: boolean) => void
  className?: string
}

/** A ticket for something. Say you are going and it gets stamped, hard. */
export function EventCard({ title, day, month, time, place, guests = [], count = 0, you, going, onGoingChange, className }: EventCardProps) {
  const ticket = React.useRef<HTMLDivElement>(null)
  const face = "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#5b1030] shadow-[0_0_0_3px_#ff9db4] [&>img]:size-full [&>img]:object-cover"

  return (
    <article data-slot="event-card" className={cn("w-full [filter:drop-shadow(0_20px_22px_rgb(91_16_48/0.24))]", className)}>
      <div ref={ticket} className="text-[#5b1030]">
        <div className="relative rounded-t-[1.75rem] bg-[#ff9db4] p-6 pb-7 [mask-composite:intersect] [mask-image:radial-gradient(circle_13px_at_0_100%,transparent_97%,#000),radial-gradient(circle_13px_at_100%_100%,transparent_97%,#000)]">
          <div className="flex items-start justify-between">
            <p className="flex flex-col"><span className="text-[7.5rem] font-semibold leading-[0.74] tracking-[-0.085em]">{day}</span><span className="mt-4 text-2xl font-semibold tracking-[-0.03em]">{month}</span></p>
            <div className="flex pt-1">
              {guests.map((g, i) => <span key={i} className={cn(face, i && "-ml-3")}>{g}</span>)}
              <span className={cn(face, "transition-[margin,scale,opacity] duration-700 ease-bounce motion-reduce:transition-none", going ? "-ml-3 scale-100 opacity-100" : "-ml-10 scale-0 opacity-0")}>{you}</span>
            </div>
          </div>
          <h3 className="mt-7 text-balance text-[2.1rem] font-semibold leading-[0.98] tracking-[-0.045em]">{title}</h3>
          <p className="mt-3 leading-snug">{time}<br />{place}</p>
          {/* The stamp. */}
          <span
            aria-hidden="true"
            className={cn("pointer-events-none absolute right-5 top-[4.7rem] grid size-[7.2rem] rotate-[-16deg] place-items-center rounded-full border-[5px] border-[#1c3fc4] text-[#1c3fc4] mix-blend-multiply [mask-image:radial-gradient(circle_at_30%_70%,#000_30%,rgb(0_0_0/0.62)_60%,#000)]", going ? "animate-[ui-stamp_420ms_cubic-bezier(0.5,0,0.9,0.4)_both] motion-reduce:animate-none" : "opacity-0")}
          >
            <span className="absolute inset-[5px] rounded-full border-2 border-current" />
            <span className="text-[1.65rem] font-semibold leading-none tracking-[-0.05em]">Going</span>
          </span>
        </div>
        <div className="relative rounded-b-[1.75rem] bg-[#ff9db4] p-5 pt-6 [mask-composite:intersect] [mask-image:radial-gradient(circle_13px_at_0_0,transparent_97%,#000),radial-gradient(circle_13px_at_100%_0,transparent_97%,#000)]">
          <span aria-hidden="true" className="absolute inset-x-5 top-[-1.5px] h-[3px] bg-[radial-gradient(circle,#5b1030_1.4px,transparent_1.7px)] bg-[length:10px_3px]" />
          <div className="flex items-center justify-between gap-4">
            <p role="status" className="pl-1">{count + Number(going)} going{going ? ", you too" : ""}</p>
            <button
              type="button"
              aria-pressed={going}
              onClick={() => {
                onGoingChange(!going)
                if (going || matchMedia("(prefers-reduced-motion: reduce)").matches) return
                // The table shakes when the stamp lands.
                ticket.current?.animate([{ transform: "none" }, { transform: "none", offset: 0.4 }, { transform: "translateY(7px) rotate(0.9deg) scale(0.985)", offset: 0.5 }, { transform: "translateY(-3px) rotate(-0.4deg)", offset: 0.68 }, { transform: "none" }], { duration: 640, easing: "ease-out" })
              }}
              className="h-12 shrink-0 whitespace-nowrap rounded-full bg-[#5b1030] px-5 font-semibold text-[#ffe3ea] outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.93] active:duration-100 focus-visible:ring-2 focus-visible:ring-[#5b1030] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff9db4] motion-reduce:transition-none"
            >
              {going ? "I can’t go" : "I’m going"}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
