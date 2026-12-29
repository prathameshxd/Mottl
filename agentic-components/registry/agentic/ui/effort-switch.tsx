"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface EffortOption {
  id: string
  label: string
  /** One line on what this choice means. */
  hint?: string
}

export interface EffortSwitchProps extends Omit<React.ComponentProps<"fieldset">, "onChange"> {
  /** Lightest first. Three or four work best. */
  options: EffortOption[]
  value: string
  onValueChange: (id: string) => void
  /** Read out by screen readers. */
  label?: string
}

/** Tap, drag or use the arrow keys. The thumb's front edge leaves first, so it stretches. */
export function EffortSwitch({ options, value, onValueChange, label = "Thinking effort", className, ...props }: EffortSwitchProps) {
  const at = Math.max(0, options.findIndex((o) => o.id === value))
  const before = React.useRef(at)
  const [forward, setForward] = React.useState(true)
  const [pressed, setPressed] = React.useState(false)
  const track = React.useRef<HTMLDivElement>(null)
  const name = React.useId()
  const part = 100 / options.length

  React.useLayoutEffect(() => {
    if (at !== before.current) setForward(at > before.current)
    before.current = at
  }, [at])

  React.useEffect(() => {
    if (!pressed) return
    const up = () => setPressed(false)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    return () => {
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
  }, [pressed])

  const fast = "260ms cubic-bezier(0.22, 1, 0.36, 1)"
  const slow = "620ms var(--ease-bounce)"

  return (
    <fieldset data-slot="effort-switch" className={cn("min-w-0 text-sm", className)} {...props}>
      <legend className="sr-only">{label}</legend>
      <div
        ref={track}
        onPointerDown={(e) => e.button === 0 && setPressed(true)}
        onPointerMove={(e) => {
          if (!pressed || !track.current) return
          const box = track.current.getBoundingClientRect()
          const i = Math.min(options.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * options.length)))
          if (options[i].id !== value) onValueChange(options[i].id)
        }}
        className="relative isolate flex touch-pan-y select-none rounded-full bg-foreground/7 p-1 shadow-[inset_0_1px_3px_rgb(0_0_0/0.08)] has-focus-visible:ring-2 has-focus-visible:ring-ring"
      >
        <span aria-hidden="true" className="absolute inset-1 -z-10">
          <span
            style={{
              left: `${at * part}%`,
              right: `${100 - (at + 1) * part}%`,
              transition: `left ${forward ? slow : fast}, right ${forward ? fast : slow}, scale 400ms var(--ease-bounce)`,
            }}
            className={cn(
              "absolute inset-y-0 rounded-full bg-primary shadow-[0_6px_16px_-6px_rgb(0_0_0/0.5)] motion-reduce:transition-none!",
              pressed && "scale-[0.94]",
            )}
          />
        </span>
        {options.map((o, i) => (
          <label
            key={o.id}
            className={cn(
              "flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 px-2 font-medium transition-colors duration-300",
              i === at ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input type="radio" name={name} value={o.id} checked={i === at} onChange={() => onValueChange(o.id)} className="sr-only" />
            <span aria-hidden="true" className="flex h-1.5 items-center gap-[3px]">
              {options.slice(0, i + 1).map((d, j) => (
                <span
                  key={d.id}
                  style={{ transitionDelay: `${j * 60}ms` }}
                  className={cn("size-[5px] rounded-full bg-current transition-[scale] duration-500 ease-bounce motion-reduce:transition-none", i === at ? "scale-125" : "scale-75")}
                />
              ))}
            </span>
            <span className="max-w-full truncate leading-4">{o.label}</span>
          </label>
        ))}
      </div>
      {options[at]?.hint ? (
        <p key={value} className="agent-rise mt-3 text-pretty text-center text-muted-foreground">{options[at].hint}</p>
      ) : null}
    </fieldset>
  )
}
