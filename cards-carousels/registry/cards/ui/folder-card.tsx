"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FolderCardProps {
  name: string
  text?: string
  /** One to four look best. Images, or anything else that fills its box. */
  papers: { id: string; title: string; media: React.ReactNode }[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Any CSS colours. */
  colour?: string
  ink?: string
  className?: string
}

/** A folder with something in it. Point at it and it peeks. Tap, and the papers fan out. */
export function FolderCard({ name, text, papers, open, onOpenChange, colour = "#ffc21f", ink = "#2a1c00", className }: FolderCardProps) {
  const count = papers.length
  return (
    <div data-slot="folder-card" data-open={open || undefined} className={cn("group/folder w-full [container-type:inline-size]", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className="group relative block h-[104cqw] w-full select-none text-left outline-none [perspective:240cqw]"
        style={{ color: ink }}
      >
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[72cqw]">
          <span className="absolute left-0 top-[-7cqw] h-[16cqw] w-[40cqw] rounded-tl-[5cqw] [clip-path:polygon(0_0,82%_0,100%_100%,0_100%)]" style={{ backgroundColor: colour }}><span className="absolute inset-0 bg-black/20" /></span>
          <span className="absolute inset-0 rounded-[5cqw] rounded-tl-none shadow-[0_8cqw_12cqw_-7cqw_rgb(0_0_0/0.5)]" style={{ backgroundColor: colour }}><span className="absolute inset-0 rounded-[inherit] bg-black/20" /></span>
        </span>
        {papers.map((p, i) => {
          const side = count > 1 ? i / (count - 1) - 0.5 : 0
          return (
            <span
              key={p.id}
              aria-hidden="true"
              className={cn(
                "absolute bottom-[8cqw] left-[calc(50%-23cqw)] h-[58cqw] w-[46cqw] origin-[50%_120%] rounded-[2.4cqw] bg-white p-[1.8cqw] shadow-[0_1cqw_4cqw_-1cqw_rgb(0_0_0/0.45)] transition-transform duration-[850ms] ease-bounce motion-reduce:transition-none",
                "[transform:translate(calc(var(--side)*18cqw),calc(var(--lift)*1cqw))_rotate(calc(var(--side)*5deg))] group-hover:[transform:translate(calc(var(--side)*26cqw),calc(var(--lift)*1cqw-6cqw))_rotate(calc(var(--side)*11deg))]",
                "group-data-open/folder:[transform:translate(calc(var(--side)*38cqw),calc(var(--lift)*2cqw-30cqw))_rotate(calc(var(--side)*26deg))]!",
              )}
              style={{ "--side": side, "--lift": Math.abs(side) * 5, transitionDelay: `${i * 35}ms` } as React.CSSProperties}
            >
              <span className="block size-full overflow-hidden rounded-[1.2cqw] bg-muted [&>img]:size-full [&>img]:object-cover">{p.media}</span>
            </span>
          )
        })}
        <span
          className="absolute inset-x-0 bottom-0 flex h-[61cqw] origin-bottom flex-col justify-end rounded-[5cqw] p-[7cqw] shadow-[inset_0_0.5cqw_0_rgb(255_255_255/0.5),0_-1.4cqw_4cqw_-1cqw_rgb(0_0_0/0.28)] transition-transform duration-[850ms] ease-bounce [transform:rotateX(0deg)] group-hover:[transform:rotateX(-12deg)] group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background group-data-open/folder:[transform:rotateX(-30deg)]! motion-reduce:transition-none"
          style={{ backgroundColor: colour }}
        >
          <span className="text-[10cqw] font-semibold leading-none tracking-[-0.045em]">{name}</span>
          {text ? <span className="mt-[2cqw] text-[max(15px,4.4cqw)]">{text}</span> : null}
        </span>
      </button>
      <span role="status" className="sr-only">{open ? papers.map((p) => p.title).join(", ") : ""}</span>
    </div>
  )
}
