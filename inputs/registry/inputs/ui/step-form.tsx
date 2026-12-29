"use client"

import * as React from "react"
import { ArrowRight, Pencil } from "lucide-react"

import { cn } from "@/lib/utils"

export interface FormStep<T = Record<string, string>> {
  id: keyof T & string
  question: string
  /** The field. Call next when a tap is already the whole answer. */
  field: (props: { value: string; set: (value: string) => void; next: (value?: string) => void }) => React.ReactNode
  /** Return a message to stop, or nothing to go on. */
  check?: (value: string) => string | undefined
  /** How the answer reads once it's folded. */
  show?: (value: string) => React.ReactNode
  /** Leaves out the button, for steps that go on by themselves. */
  auto?: boolean
}

export interface StepFormProps {
  steps: FormStep[]
  onDone: (values: Record<string, string>) => void
  nextLabel?: string
  doneLabel?: string
  /** Takes the place of the last question once everything is answered. */
  children?: React.ReactNode
  className?: string
}

/** One question at a time. Each answer folds into a single line, which opens again when you tap it. */
export function StepForm({ steps, onDone, nextLabel = "Next", doneLabel = "Finish", children, className }: StepFormProps) {
  const root = React.useRef<HTMLFormElement>(null)
  const [values, setValues] = React.useState<Record<string, string>>({})
  const [at, setAt] = React.useState(0)
  const [far, setFar] = React.useState(0)
  const [error, setError] = React.useState<string>()
  const moved = React.useRef(false)
  const done = at >= steps.length

  React.useEffect(() => {
    if (!moved.current) return
    // Focus goes to the new question once it has room.
    const el = root.current?.querySelector<HTMLElement>(`[data-step="${at}"] fieldset :is(input, textarea, select, button):not([type=hidden])`) ?? root.current?.querySelector<HTMLElement>("[data-end]")
    el?.focus({ preventScroll: true })
  }, [at])

  function next(answer?: string) {
    const step = steps[at]
    if (!step) return
    const all = answer === undefined ? values : { ...values, [step.id]: answer }
    const wrong = step.check?.(all[step.id] ?? "")
    setValues(all)
    setError(wrong)
    if (wrong) return
    moved.current = true
    // After a change, go back to the first question that is still open.
    const to = Math.max(at + 1, far)
    setAt(to)
    setFar(to)
    if (to >= steps.length) onDone(all)
  }
  return (
    <form ref={root} data-slot="step-form" noValidate onSubmit={(e) => { e.preventDefault(); next() }} className={cn("w-full text-left", className)}>
      <ol>
        {steps.map((s, i) => {
          const open = i === at
          const past = i < far && !open
          const value = values[s.id] ?? ""
          return (
            <li key={s.id} data-step={i} aria-current={open ? "step" : undefined} className={cn("grid transition-[grid-template-rows,opacity] duration-[650ms] motion-reduce:transition-none", open || past ? "grid-rows-[1fr] opacity-100 ease-spring" : "grid-rows-[0fr] opacity-0 ease-agent")}>
              <div className="min-h-0 overflow-hidden" inert={!open && !past}>
                {/* Folded: a line you can press. */}
                <div className={cn("grid transition-[grid-template-rows] duration-[650ms] ease-spring motion-reduce:transition-none", past ? "grid-rows-[1fr]" : "grid-rows-[0fr]")} inert={!past}>
                  <div className="min-h-0 overflow-hidden">
                    <button type="button" onClick={() => { moved.current = true; setError(undefined); setAt(i) }} className="group flex min-h-14 w-full items-center gap-4 border-b border-current/15 px-1 text-left outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                      <span className="min-w-0 flex-1 truncate opacity-75">{s.question}</span>
                      <span className="max-w-[55%] truncate text-lg font-semibold tracking-[-0.02em]">{value ? (s.show?.(value) ?? value) : "Skipped"}</span>
                      <Pencil aria-label="Change" className="size-4 shrink-0 opacity-60 transition-[rotate,opacity] duration-500 ease-bounce group-hover:-rotate-12 group-hover:opacity-100 motion-reduce:transition-none" />
                    </button>
                  </div>
                </div>
                <div className={cn("grid transition-[grid-template-rows,opacity] duration-[650ms] ease-spring motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} inert={!open}>
                  <div className="-mx-1.5 min-h-0 overflow-hidden px-1.5">
                    <fieldset className="min-w-0 pb-1.5 pt-6">
                      <legend className="float-left mb-5 w-full text-balance text-[1.9rem] font-semibold leading-[1.05] tracking-[-0.035em]">{s.question}</legend>
                      <div className="clear-both">{s.field({ value, set: (v) => { setError(undefined); setValues((all) => ({ ...all, [s.id]: v })) }, next })}</div>
                      <div className="mt-4 flex min-h-12 items-center justify-between gap-4">
                        <p role="alert" className="text-[15px] font-medium">{open ? error : null}</p>
                        {s.auto ? null : <button type="submit" className="group flex h-12 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 font-semibold text-background outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none">{i === steps.length - 1 ? doneLabel : nextLabel}<ArrowRight aria-hidden="true" className="size-4 transition-transform duration-500 ease-spring group-hover:translate-x-1 motion-reduce:transition-none" /></button>}
                      </div>
                    </fieldset>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {done ? <div data-end="" tabIndex={-1} className="pt-6 outline-none ui-rise">{children}</div> : (
        <p className="mt-4 flex items-center gap-1.5">
          <span className="sr-only">Question {at + 1} of {steps.length}</span>
          {steps.map((s, i) => <span key={s.id} aria-hidden="true" className={cn("h-2 rounded-full bg-current transition-[width,opacity] duration-500 ease-spring motion-reduce:transition-none", i === at ? "w-7" : "w-2", i > far && "opacity-30")} />)}
        </p>
      )}
    </form>
  )
}
