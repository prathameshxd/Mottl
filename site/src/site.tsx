import * as React from "react"

import { cn } from "@/lib/utils"

export function SmallButton({ solid, className, ...props }: React.ComponentProps<"button"> & { solid?: boolean }) {
  return (
    <button
      type="button"
      data-slot="site-button"
      className={cn(
        "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium outline-none transition-[background-color,scale] duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:active:scale-100 pointer-coarse:min-h-11 [&_svg]:size-4",
        solid ? "bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)] hover:bg-primary/90" : "border border-input bg-card hover:bg-accent",
        className,
      )}
      {...props}
    />
  )
}

export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  const name = React.useId()
  return (
    <fieldset className="flex min-w-0 flex-wrap justify-center sm:gap-1">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label
          key={o}
          className="flex min-h-9 cursor-pointer items-center rounded-lg px-[7px] text-[13px] text-muted-foreground sm:px-3 sm:text-sm transition-colors first-letter:uppercase hover:text-foreground has-checked:bg-card has-checked:font-medium has-checked:text-foreground has-checked:shadow-[0_1px_2px_rgb(0_0_0/0.08)] has-focus-visible:ring-2 has-focus-visible:ring-ring pointer-coarse:min-h-11 dark:has-checked:bg-accent"
        >
          <input type="radio" name={name} className="sr-only" checked={value === o} onChange={() => onChange(o)} />
          {o[0].toUpperCase() + o.slice(1)}
        </label>
      ))}
    </fieldset>
  )
}

/** Tells Umami what was copied or opened. It does nothing where visitors aren't counted, such as in a preview or behind an ad blocker. */
export const count = (what: "Copy prompt" | "Copy code" | "Copy command" | "Get code" | "GitHub star", component: string) => (window as { umami?: { track?: (what: string, about: object) => void } }).umami?.track?.(what, { component })

export function CopyButton({ text, children, solid, className, counts, ...props }: Omit<React.ComponentProps<"button">, "onClick"> & { text: string; solid?: boolean; /** The component this copy is counted for. */ counts?: { what: "Copy prompt" | "Copy code" | "Copy command"; component: string } }) {
  const [state, setState] = React.useState<"" | "Copied" | "Couldn’t copy">("")
  React.useEffect(() => {
    if (!state) return
    const t = setTimeout(() => setState(""), 1600)
    return () => clearTimeout(t)
  }, [state])
  return (
    <SmallButton
      solid={solid}
      className={className}
      {...props}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setState("Copied")
          if (counts) count(counts.what, counts.component)
        } catch {
          setState("Couldn’t copy")
        }
      }}
    >
      <span aria-live="polite">{state || children}</span>
    </SmallButton>
  )
}
