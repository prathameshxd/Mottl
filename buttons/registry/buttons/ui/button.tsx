"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const variants = {
  solid: "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_10px_24px_-12px_rgb(0_0_0/0.55)]",
  soft: "bg-foreground/9 text-foreground",
  outline: "bg-card text-card-foreground shadow-[inset_0_0_0_1px_var(--input)]",
  ghost: "text-foreground hover:bg-accent",
  destructive: "bg-destructive-solid text-destructive-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_10px_24px_-12px_var(--destructive-solid)]",
}
const sizes = {
  sm: "h-9 gap-1.5 px-4 text-sm pointer-coarse:h-11",
  md: "h-11 gap-2 px-5 text-[15px]",
  lg: "h-14 gap-2.5 px-7 text-[17px]",
  icon: "size-11",
}

export interface ButtonLook {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

/** The same look for a link: `<a className={buttonLook({ variant: "soft" })}>`. */
export function buttonLook({ variant = "solid", size = "md" }: ButtonLook = {}, className?: string) {
  return cn(
    "group/button relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-hidden whitespace-nowrap rounded-full font-medium outline-none [&_svg]:size-[1.15em] [&_svg]:shrink-0",
    // Down is instant, up is a spring.
    "transition-[scale,background-color,opacity] duration-500 ease-bounce active:scale-[0.94] active:duration-100 active:ease-out motion-reduce:transition-none motion-reduce:active:scale-100",
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40",
    // Dots drift in from the edge on hover.
    variant !== "ghost" &&
      "before:ui-dots before:absolute before:inset-0 before:-z-10 before:translate-x-1/2 before:opacity-0 before:transition-[translate,opacity] before:duration-500 before:ease-agent before:[mask-image:linear-gradient(to_left,#000,transparent_65%)] hover:before:translate-x-0 hover:before:opacity-45 motion-reduce:before:transition-none",
    variants[variant],
    sizes[size],
    className,
  )
}

export interface ButtonProps extends React.ComponentProps<"button">, ButtonLook {
  /** Shows moving dots, keeps the width and ignores presses. */
  pending?: boolean
}

export function Button({ variant, size, pending = false, className, children, onClick, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      aria-busy={pending || undefined}
      aria-disabled={pending || undefined}
      onClick={(e) => {
        if (pending) return e.preventDefault()
        onClick?.(e)
      }}
      className={buttonLook({ variant, size }, className)}
      {...props}
    >
      <span className={cn("inline-flex items-center gap-[inherit] transition-[opacity,translate,filter] duration-300 ease-agent motion-reduce:transition-none", pending && "-translate-y-2 opacity-0 blur-[3px]")}>
        {children}
      </span>
      <span
        aria-hidden="true"
        className={cn("absolute inset-0 flex items-center justify-center gap-1.5 transition-[opacity,translate] duration-300 ease-agent motion-reduce:transition-none", !pending && "translate-y-2 opacity-0")}
      >
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ animationDelay: `${i * 130}ms` }} className={cn("size-1.5 rounded-full bg-current", pending && "animate-[ui-hop_900ms_ease-in-out_infinite] motion-reduce:animate-none")} />
        ))}
      </span>
    </button>
  )
}
