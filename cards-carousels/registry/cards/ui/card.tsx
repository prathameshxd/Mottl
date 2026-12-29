import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The base card. Put a CardLink or CardButton inside and the whole surface
 * becomes pressable, while other buttons in the card keep working.
 */
export function Card({ className, ...props }: React.ComponentProps<"article">) {
  return (
    <article
      data-slot="card"
      className={cn(
        "group/card relative isolate flex min-w-0 flex-col rounded-[1.75rem] bg-card p-2 text-card-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]",
        "transition-[scale,translate,box-shadow] duration-500 ease-spring motion-reduce:transition-none",
        "has-data-[slot=card-press]:hover:-translate-y-1 has-data-[slot=card-press]:hover:shadow-[0_0_0_1px_var(--border),0_28px_48px_-28px_rgb(0_0_0/0.4)] has-[[data-slot=card-press]:active]:scale-[0.97] has-[[data-slot=card-press]:active]:duration-150",
        "has-[[data-slot=card-press]:focus-visible]:ring-2 has-[[data-slot=card-press]:focus-visible]:ring-ring has-[[data-slot=card-press]:focus-visible]:ring-offset-2 has-[[data-slot=card-press]:focus-visible]:ring-offset-background",
        className,
      )}
      {...props}
    />
  )
}

/** Holds a picture. Its corners follow the card's own curve. */
export function CardMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-media"
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted [&>img]:size-full [&>img]:object-cover [&>img]:transition-[scale] [&>img]:duration-700 [&>img]:ease-agent motion-reduce:[&>img]:transition-none",
        "group-has-data-[slot=card-press]/card:group-hover/card:[&>img]:scale-[1.06]",
        className,
      )}
      {...props}
    />
  )
}

export function CardBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-body" className={cn("flex flex-1 flex-col gap-1 px-3 pb-3 pt-4", className)} {...props} />
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn("text-lg font-semibold leading-6 tracking-[-0.01em]", className)} {...props} />
}

export function CardText({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-text" className={cn("text-pretty text-muted-foreground", className)} {...props} />
}

/** Sits above the card's press area, so its buttons can be pressed on their own. */
export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("relative z-10 mt-auto flex items-center justify-between gap-3 px-1 pb-1 pt-2", className)} {...props} />
}

const press = "outline-none after:absolute after:inset-0 after:rounded-[1.75rem]"

export function CardLink({ className, ...props }: React.ComponentProps<"a">) {
  return <a data-slot="card-press" className={cn(press, className)} {...props} />
}

export function CardButton({ className, ...props }: React.ComponentProps<"button">) {
  return <button type="button" data-slot="card-press" className={cn("text-left", press, className)} {...props} />
}
