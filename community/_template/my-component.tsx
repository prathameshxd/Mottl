"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface MyComponentProps extends Omit<React.ComponentProps<"button">, "children"> {
  label: string
}

/** Say in a line or two what it does. People read this in their own project. */
export function MyComponent({ label, className, ...props }: MyComponentProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 font-medium text-primary-foreground outline-none transition-[scale] duration-500 ease-spring active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {label}
    </button>
  )
}
