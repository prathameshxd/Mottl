"use client"

import * as React from "react"
import { Check, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ProfileCardProps {
  name: string
  role: string
  about?: string
  /** A portrait. It is the small round picture and the full one. */
  portrait: React.ReactNode
  /** Where the face is in the card, from 0 to 1 on each axis. */
  face?: [x: number, y: number]
  /** Fills the top of the card, such as an image. */
  cover?: React.ReactNode
  facts?: { label: string; value: string }[]
  following: boolean
  onFollowingChange: (following: boolean) => void
  className?: string
}

/** The round picture grows from its frame until the whole card is the portrait. */
export function ProfileCard({ name, role, about, portrait, face = [0.5, 0.35], cover, facts = [], following, onFollowingChange, className }: ProfileCardProps) {
  const [open, setOpen] = React.useState(false)
  // How small the portrait is inside its circle, and where the circle sits.
  const small = 0.44
  const at = [0.5, 0.31]
  // Opening, the picture grows first and the circle follows. Closing, the other way round.
  const soon = "cubic-bezier(0.2, 0.9, 0.3, 1)"
  const late = "cubic-bezier(0.6, 0, 0.25, 1)"
  const move = `translate(${(at[0] - face[0] * small) * 100}%, ${(at[1] - face[1] * small) * 100}%) scale(${small})`

  return (
    <article data-slot="profile-card" data-open={open || undefined} className={cn("group/profile relative isolate aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border),0_28px_48px_-30px_rgb(0_0_0/0.4)] [container-type:size]", className)}>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[31%] overflow-hidden bg-muted [&>img]:size-full [&>img]:object-cover">{cover}</div>
      <span aria-hidden="true" className="absolute left-1/2 top-[31%] size-[40cqw] -translate-1/2 rounded-full bg-card" />

      <div className="absolute inset-x-5 bottom-5 top-[calc(31%+22cqw)] flex flex-col items-center text-center">
        <div className="transition-[translate,opacity] duration-500 ease-agent group-data-open/profile:translate-y-4 group-data-open/profile:opacity-0 motion-reduce:transition-none">
          {about ? <p className="max-w-[28ch] text-balance pt-[17cqw] leading-snug text-muted-foreground">{about}</p> : null}
        </div>
        <dl className="mt-auto flex w-full justify-around transition-opacity duration-300 group-data-open/profile:opacity-0">
          {facts.map((f) => <div key={f.label} className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">{f.label}</dt><dd className="text-xl font-semibold tracking-[-0.02em] tabular-nums">{f.value}</dd></div>)}
        </dl>
        <span className="h-16 shrink-0" />
      </div>

      {/* The picture always reaches past the circle, so its edges are never seen on the way. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-[clip-path] motion-reduce:transition-none"
        style={{ transitionDuration: open ? "720ms" : "480ms", transitionTimingFunction: open ? late : soon, clipPath: open ? "circle(145cqw at 50% 31%)" : "circle(18.5cqw at 50% 31%)" }}
      >
        <div className="absolute inset-0 origin-top-left transition-transform motion-reduce:transition-none [&>img]:size-full [&>img]:object-cover" style={{ transitionDuration: open ? "480ms" : "720ms", transitionTimingFunction: open ? soon : late, transform: open ? "none" : move }}>{portrait}</div>
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 via-45% to-transparent opacity-0 transition-opacity duration-500 group-data-open/profile:opacity-100" />
      </div>

      <div className="pointer-events-none absolute inset-x-5 top-[calc(31%+22cqw)] text-center transition-[translate,color] duration-[720ms] ease-agent group-data-open/profile:translate-y-[calc(69cqh-22cqw-8.6rem)] group-data-open/profile:text-white motion-reduce:transition-none">
        <h3 className="text-[8cqw] font-semibold leading-[1.05] tracking-[-0.035em]">{name}</h3>
        <p className="mt-1">{role}</p>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close the portrait" : `See ${name}'s portrait`}
        onClick={() => setOpen(!open)}
        className={cn("absolute z-10 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", open ? "right-4 top-4 grid size-11 place-items-center rounded-full bg-white text-neutral-950" : "left-1/2 top-[31%] size-[37cqw] -translate-1/2 rounded-full")}
      >
        {open ? <X aria-hidden="true" className="size-5" /> : null}
      </button>
      <button
        type="button"
        aria-pressed={following}
        onClick={() => onFollowingChange(!following)}
        className={cn(
          "absolute inset-x-5 bottom-5 z-10 h-12 rounded-full font-semibold outline-none transition-[background-color,color,scale] duration-500 ease-bounce active:scale-[0.96] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none",
          following ? "bg-muted text-foreground" : open ? "bg-white text-neutral-950" : "bg-primary text-primary-foreground",
        )}
      >
        <span key={String(following)} className="ui-rise inline-flex items-center gap-2">{following ? <Check aria-hidden="true" className="size-[18px]" /> : null}{following ? "Following" : "Follow"}</span>
      </button>
    </article>
  )
}
