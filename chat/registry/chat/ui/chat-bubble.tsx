import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The fill of a message. Yours is in your primary colour. Theirs is muted; on a muted background, set
 * `--bubble` to something else.
 */
export const fill = (mine?: boolean) => (mine ? "bg-primary text-primary-foreground" : "bg-(--bubble,var(--muted)) text-foreground")
/** Round, but for the corner on its own side. */
export const shape = (mine?: boolean) => cn("rounded-[22px]", mine ? "rounded-br-[7px]" : "rounded-bl-[7px]")
export const words = "px-4 py-2.5 text-[17px] leading-[1.35] [overflow-wrap:anywhere]"
export const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-(--behind,var(--background))"

export interface ChatBubbleProps extends React.ComponentProps<"div"> {
  /** Sent by the person who is looking at it. */
  mine?: boolean
}

/** One plain message. The other components use the same shape, so they fit between these. */
export function ChatBubble({ mine, className, ...props }: ChatBubbleProps) {
  return <div data-slot="chat-bubble" className={cn("w-fit max-w-[82%]", mine && "ml-auto", fill(mine), shape(mine), words, className)} {...props} />
}
