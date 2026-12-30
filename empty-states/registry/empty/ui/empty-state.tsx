"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useScene, type Scene } from "@/registry/empty/hooks/use-scene"

export interface EmptyStateProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The line that says what is empty. Leave it out for the picture alone. */
  title?: React.ReactNode
  /** What to do about it, such as a button. */
  action?: React.ReactNode
  /** "card" runs the picture's ground on under the words, "plain" sets them on your own, and "row" puts a small picture beside them. */
  layout?: "card" | "plain" | "row"
  /** For the picture by itself, such as its height. */
  pictureClassName?: string
}

interface SceneProps extends EmptyStateProps {
  make: () => Scene
  /** What the picture shows, for screen readers when there is no title. */
  alt: string
  /** The colours at the very top and the very bottom of the picture, and of words on the bottom one. */
  colors: { top: string; ground: string; words: string }
  /** Draws a still picture again when this changes. */
  redraw?: string
}

/** The frame that all empty states share: a picture that fits any space, a title, a text and an action. */
export function EmptyState({ make, alt, colors, redraw, title, action, layout = "card", pictureClassName, className, children, style, ...props }: SceneProps) {
  const canvas = useScene(make, redraw)
  const bare = title == null && children == null && action == null
  const [card, row] = [layout === "card" || bare, layout === "row" && !bare]
  return (
    <div
      className={cn("flex min-w-0 overflow-hidden", row ? "items-center gap-4 text-left" : "flex-col text-center", card && "rounded-[2rem]", className)}
      style={{ ...(card && { background: colors.ground, color: colors.words }), ...style }}
      {...props}
    >
      <div
        role={bare ? "img" : undefined}
        aria-label={bare ? alt : undefined}
        aria-hidden={bare ? undefined : true}
        className={cn("relative touch-manipulation select-none overflow-hidden", row ? "aspect-square w-28 shrink-0 rounded-2xl" : "min-h-0 w-full flex-1 basis-auto", !row && !card && "rounded-[2rem]", !row && "aspect-[7/5]", pictureClassName)}
        style={{ background: `linear-gradient(${colors.top} 50%, ${colors.ground} 50%)` }}
      >
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      </div>
      {!bare && (
        <div className={cn("min-w-0", row ? "flex-1 py-1" : "flex flex-col items-center px-6 pt-5", !row && (card ? "pb-8" : "pb-2"))}>
          {title != null && <p className={cn("text-balance font-semibold tracking-[-0.02em]", row ? "text-lg leading-snug" : "text-2xl leading-tight")}>{title}</p>}
          {children != null && <div className={cn("text-pretty", row ? "text-[15px] leading-snug text-muted-foreground" : cn("mt-1.5 max-w-[34ch] text-[17px] leading-snug", !card && "text-muted-foreground"))}>{children}</div>}
          {action != null && <div className={row ? "mt-2.5" : "mt-5"}>{action}</div>}
        </div>
      )}
    </div>
  )
}
