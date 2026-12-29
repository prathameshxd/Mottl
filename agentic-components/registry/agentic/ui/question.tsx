"use client"

import * as React from "react"
import { ArrowUp } from "lucide-react"

import { cn } from "@/lib/utils"
import { DotField } from "@/registry/agentic/ui/dot-field"
import { StatusMark } from "@/registry/agentic/ui/status-mark"

export interface QuestionOption {
  id: string
  label: string
  /** What picking it leads to. */
  hint?: string
}

export interface QuestionProps extends Omit<React.ComponentProps<"div">, "title"> {
  title: string
  /** Two to five work best. Number keys pick them while the card has focus. */
  options: QuestionOption[]
  /** Adds a field for an answer of their own, with this placeholder. */
  otherPlaceholder?: string
  /** An option's id, or the text they wrote. */
  onAnswer?: (answer: { id: string } | { text: string }) => void
}

export function Question({ title, options, otherPlaceholder, onAnswer, className, ...props }: QuestionProps) {
  const [answer, setAnswer] = React.useState<string | null>(null)
  const [other, setOther] = React.useState("")
  const root = React.useRef<HTMLDivElement>(null)
  const id = React.useId()

  function pick(label: string, value: { id: string } | { text: string }) {
    setAnswer(label)
    // The options are about to go, so keep keyboard users in place.
    root.current?.focus()
    onAnswer?.(value)
  }

  return (
    <div
      ref={root}
      role="group"
      tabIndex={-1}
      data-slot="question"
      aria-labelledby={id}
      onKeyDown={(e) => {
        if (answer !== null || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
        const option = options[Number(e.key) - 1]
        if (option) pick(option.label, { id: option.id })
      }}
      className={cn(
        "@container relative isolate overflow-hidden rounded-2xl border text-sm outline-none transition-[background-color,border-color,box-shadow] duration-500 ease-agent focus-visible:ring-2 focus-visible:ring-ring",
        answer === null
          ? "border-transparent bg-signal-solid text-signal-foreground shadow-[0_24px_48px_-24px_var(--signal-solid)]"
          : "border-border bg-card text-foreground",
        className,
      )}
      {...props}
    >
      {answer === null ? (
        <div className="p-4 @sm:p-5">
          <DotField
            mode="waiting"
            origin={[1, 0]}
            className="absolute inset-0 -z-10 opacity-35 [mask-image:radial-gradient(ellipse_42%_60%_at_100%_0,#000_10%,transparent_75%)]"
          />
          <div className="flex gap-3">
            <StatusMark status="waiting" className="mt-0.5 text-current" />
            <p id={id} className="min-w-0 text-pretty text-base font-semibold leading-snug">{title}</p>
          </div>
          <div className="mt-4 grid gap-1.5">
            {options.map((option, i) => (
              <button
                key={option.id}
                type="button"
                onClick={() => pick(option.label, { id: option.id })}
                className="group flex min-h-12 items-center gap-3 rounded-xl bg-black/20 px-3 py-2 text-left outline-none transition-[background-color,color,scale] duration-150 hover:bg-white hover:text-neutral-950 active:scale-[0.99] focus-visible:bg-white focus-visible:text-neutral-950 motion-reduce:active:scale-100"
              >
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-md bg-black/20 font-mono text-xs group-hover:bg-neutral-950/10 group-focus-visible:bg-neutral-950/10">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{option.label}</span>
                  {option.hint ? <span className="block text-[13px]">{option.hint}</span> : null}
                </span>
              </button>
            ))}
            {otherPlaceholder ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (other.trim()) pick(other.trim(), { text: other.trim() })
                }}
                className="flex min-h-12 items-center rounded-xl bg-black/20 pl-3 pr-1.5 focus-within:ring-2 focus-within:ring-white"
              >
                <input
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  aria-label={otherPlaceholder}
                  placeholder={otherPlaceholder}
                  className="h-12 min-w-0 flex-1 bg-transparent text-base caret-white outline-none placeholder:text-white sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Send answer"
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg bg-white text-neutral-950 outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-white pointer-coarse:size-11",
                    !other.trim() && "invisible opacity-0",
                  )}
                >
                  <ArrowUp aria-hidden="true" className="size-4" />
                </button>
              </form>
            ) : null}
          </div>
        </div>
      ) : (
        <p id={id} role="status" className="agent-rise flex min-h-12 items-center gap-3 px-4 py-2">
          <StatusMark status="done" label="" />
          <span className="min-w-0">
            <span className="text-muted-foreground">{title} </span>
            <span className="font-medium [overflow-wrap:anywhere]">{answer}</span>
          </span>
        </p>
      )}
    </div>
  )
}
