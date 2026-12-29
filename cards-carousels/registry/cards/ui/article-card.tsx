"use client"

import * as React from "react"

import { useSpring } from "@/registry/cards/hooks/use-spring"
import { cn } from "@/lib/utils"

export interface ArticleCardProps {
  title: string
  /** Such as the writer and how long it takes to read. */
  meta?: string
  /** The opening lines, kept behind the picture. */
  opening: string
  href: string
  media: React.ReactNode
  className?: string
}

/** The picture is a window blind. Pull the ring and it snaps up, with the opening lines behind it. */
export function ArticleCard({ title, meta, opening, href, media, className }: ArticleCardProps) {
  const [up, setUp] = React.useState(false)
  const blind = React.useRef<HTMLDivElement>(null)
  const ring = React.useRef<HTMLButtonElement>(null)
  const id = React.useId()

  // How far it is up, in percent.
  const spring = useSpring(
    (at, speed) => {
      if (blind.current) blind.current.style.transform = `translateY(${-at * 0.93}%)`
      // The ring keeps going when the blind stops.
      if (ring.current) ring.current.style.rotate = `${Math.max(-50, Math.min(50, speed * 0.045))}deg`
    },
    { stiffness: 130, damping: 13 },
  )
  React.useEffect(() => {
    if (up) spring.to(100, -190)
    else spring.to(0)
  }, [up, spring])

  return (
    <article data-slot="article-card" className={cn("w-full overflow-hidden rounded-[1.75rem] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border),0_28px_48px_-30px_rgb(0_0_0/0.4)]", className)}>
      <div className="relative aspect-square [container-type:size] overflow-hidden bg-[#efe4d0] text-[#2a2118]">
        <p id={id} aria-hidden={!up} className="absolute inset-0 overflow-hidden p-6 pt-12 text-pretty text-[min(1.25rem,5.9cqw)] font-medium leading-[1.4] first-letter:float-left first-letter:mr-2 first-letter:text-[3.5em] first-letter:font-semibold first-letter:leading-[0.8] first-letter:tracking-[-0.05em]">{opening}</p>
        <div ref={blind} className="absolute inset-x-0 bottom-[4.3rem] top-[-10%] shadow-[0_12px_20px_-8px_rgb(0_0_0/0.45)]">
          <div className="absolute inset-0 overflow-hidden [&>img]:size-full [&>img]:object-cover">{media}</div>
          {/* Cloth has a weave, and creases where it was rolled. */}
          <div aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(0_0_0/0.05)_0_1px,transparent_1px_3px),linear-gradient(90deg,rgb(0_0_0/0.18),transparent_5%,transparent_95%,rgb(0_0_0/0.18))]" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-[-9px] h-[18px] bg-linear-to-b from-[#f3e7cf] via-[#d9c39c] to-[#a98f63] shadow-[0_4px_8px_rgb(0_0_0/0.3)]" />
          <button
            ref={ring}
            type="button"
            aria-expanded={up}
            aria-controls={id}
            aria-label={up ? "Pull the picture down" : "Read the opening lines"}
            onClick={() => setUp(!up)}
            className="absolute bottom-[-55px] left-1/2 -ml-7 h-[52px] w-14 origin-top outline-none"
          >
            <span aria-hidden="true" className="absolute left-1/2 top-0 h-4 w-[2px] -translate-x-1/2 bg-[#a98f63]" />
            <span aria-hidden="true" className="absolute left-1/2 top-3.5 size-[30px] -translate-x-1/2 rounded-full border-[5px] border-[#d8432b] shadow-[0_3px_5px_rgb(0_0_0/0.35),inset_0_2px_2px_rgb(0_0_0/0.25)] transition-[scale] duration-300 ease-bounce [button:hover>&]:scale-110 [button:active>&]:translate-y-1 [button:focus-visible>&]:ring-2 [button:focus-visible>&]:ring-ring [button:focus-visible>&]:ring-offset-2" />
          </button>
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-4 bg-linear-to-b from-[#f3e7cf] via-[#d9c39c] to-[#a98f63] shadow-[0_5px_9px_rgb(0_0_0/0.3)]" />
      </div>
      <div className="relative z-10 bg-card p-5 pt-5">
        <h3 className="text-balance text-[1.7rem] font-semibold leading-[1.05] tracking-[-0.035em]"><a href={href} className="rounded-md underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{title}</a></h3>
        {meta ? <p className="mt-2.5 text-muted-foreground">{meta}</p> : null}
      </div>
    </article>
  )
}
