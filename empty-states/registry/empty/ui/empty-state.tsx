import * as React from "react"

import { cn } from "@/lib/utils"

export interface EmptyStateProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The line that says what is empty. Leave it out for the picture alone. */
  title?: React.ReactNode
  /** What to do about it, such as a button. */
  action?: React.ReactNode
  /** "stack" sets the words under the picture, and "row" puts them beside a small one, for lists. */
  layout?: "stack" | "row"
  /** For the picture by itself, such as its height or its corners. */
  pictureClassName?: string
}

interface FrameProps extends EmptyStateProps {
  picture: React.ReactNode
  /** What the picture shows, for screen readers when there are no words. */
  alt: string
  /** The picture has words that are read out. */
  spoken?: boolean
}

/** The frame that all empty states share: a picture that fits any space, a title, a text and an action. */
export function EmptyState({ picture, alt, spoken = false, title, action, layout = "stack", pictureClassName, className, children, ...props }: FrameProps) {
  const bare = title == null && children == null && action == null
  const row = layout === "row"
  return (
    <div className={cn("flex min-w-0", row ? "items-center gap-4 text-left" : "flex-col text-center", className)} {...props}>
      <div
        role={bare && !spoken ? "img" : undefined}
        aria-label={bare && !spoken ? alt : undefined}
        aria-hidden={bare || spoken ? undefined : true}
        className={cn("relative select-none overflow-hidden", row ? "aspect-square w-28 shrink-0 rounded-2xl" : "aspect-[7/6] min-h-0 w-full flex-1 basis-auto rounded-[2rem]", pictureClassName)}
      >
        <div className="absolute inset-0">{picture}</div>
      </div>
      {!bare && (
        <div className={cn("min-w-0", row ? "flex-1 py-1" : "flex flex-col items-center px-6 pt-6 pb-3")}>
          {title != null && <p className={cn("text-balance font-semibold tracking-[-0.02em]", row ? "text-lg leading-snug" : "text-2xl leading-tight")}>{title}</p>}
          {children != null && <div className={cn("text-pretty leading-snug text-muted-foreground", row ? "text-[15px]" : "mt-1.5 max-w-[34ch] text-[17px]")}>{children}</div>}
          {action != null && <div className={row ? "mt-2.5" : "mt-5"}>{action}</div>}
        </div>
      )}
    </div>
  )
}

/** What the metal objects fall back to where WebGL is missing. */
export function Engraved({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-3 text-center [container-type:size]">
      <p className="text-balance text-[clamp(0.75rem,6cqw,1.375rem)] font-semibold leading-tight tracking-[-0.01em] text-foreground/45 [text-shadow:0_1px_0_rgb(255_255_255/0.5)] dark:[text-shadow:0_-1px_0_rgb(0_0_0/0.6)]">{children}</p>
    </div>
  )
}
