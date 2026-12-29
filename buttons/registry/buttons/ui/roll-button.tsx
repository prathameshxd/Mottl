import * as React from "react"

import { cn } from "@/lib/utils"

export interface RollButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  label: string
  /** What rolls into view. The same words if you leave it out. */
  hoverLabel?: string
  icon?: React.ReactNode
}

/** Letters roll over one after another, like a barrel lock. */
export function RollButton({ label, hoverLabel = label, icon, className, ...props }: RollButtonProps) {
  const line = (text: string, second?: boolean) => (
    <span aria-hidden="true" className="flex justify-center whitespace-pre [grid-area:1/1]">
      {[...text].map((c, i) => (
        <span
          key={i}
          style={{ transitionDelay: `${i * 22}ms` }}
          className={cn(
            "inline-block transition-[transform,opacity] duration-[550ms] ease-spring motion-reduce:transition-none",
            second
              ? "origin-top opacity-0 [transform:translateY(100%)_rotateX(-90deg)] group-hover:opacity-100 group-hover:[transform:none] group-focus-visible:opacity-100 group-focus-visible:[transform:none] group-active:opacity-100 group-active:[transform:none]"
              : "origin-bottom group-hover:opacity-0 group-hover:[transform:translateY(-100%)_rotateX(90deg)] group-focus-visible:opacity-0 group-focus-visible:[transform:translateY(-100%)_rotateX(90deg)] group-active:opacity-0 group-active:[transform:translateY(-100%)_rotateX(90deg)]",
          )}
        >
          {c}
        </span>
      ))}
    </span>
  )
  return (
    <button
      type="button"
      data-slot="roll-button"
      aria-label={label}
      className={cn(
        "group inline-flex h-16 select-none items-center gap-4 rounded-full bg-primary pl-9 text-lg font-medium text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.95] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
        icon ? "pr-2" : "pr-9",
        className,
      )}
      {...props}
    >
      <span className="grid overflow-hidden leading-8 [perspective:300px]">
        {line(label)}
        {line(hoverLabel, true)}
      </span>
      {icon ? <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-primary-foreground text-primary transition-[rotate] duration-700 ease-bounce group-hover:-rotate-45 motion-reduce:transition-none [&_svg]:size-5">{icon}</span> : null}
    </button>
  )
}
