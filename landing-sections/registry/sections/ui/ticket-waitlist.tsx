"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface TicketWaitlistProps {
  title: React.ReactNode
  /** Two or three short facts, printed along the ticket. */
  facts: { label: string; value: string }[]
  /** Saves the address. Return what to print on the stub, such as their place in line. */
  onJoin: (email: string) => Promise<string> | string
  action?: string
  /** What the ticket says once they are in. */
  thanks?: React.ReactNode
  /** Drawn behind the title. */
  media?: React.ReactNode
  as?: "h1" | "h2" | "h3"
  className?: string
}

/** Bars drawn from the address, so everybody's stub looks different. */
const bars = (text: string) => {
  let n = 7
  return Array.from({ length: 34 }, (_, i) => {
    n = (n * 31 + (text.charCodeAt(i % Math.max(1, text.length)) || 3) + i) % 9973
    return 1 + (n % 4)
  })
}

/**
 * The form is printed on the ticket. Write your address on the line and join:
 * the stub tears off along the holes with your number on it.
 */
export function TicketWaitlist({ title, facts, onJoin, action = "Join", thanks = "You’re on the list", media, as: Title = "h2", className }: TicketWaitlistProps) {
  const [email, setEmail] = React.useState("")
  const [state, setState] = React.useState<"" | "busy" | "in">("")
  const [error, setError] = React.useState("")
  const [stub, setStub] = React.useState("")
  const ticket = React.useRef<HTMLDivElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const id = React.useId()

  async function join(e: React.FormEvent) {
    e.preventDefault()
    if (!field.current!.validity.valid) {
      setError(email ? "That address looks unfinished." : "Write your email on the line first.")
      field.current!.focus()
      return
    }
    setError("")
    setState("busy")
    try {
      setStub(await onJoin(email))
      setState("in")
    } catch {
      setState("")
      setError("That didn’t go through. Please try again.")
    }
  }
  const lean = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const b = e.currentTarget.getBoundingClientRect()
    ticket.current!.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 9}deg`)
    ticket.current!.style.setProperty("--rx", `${((e.clientY - b.top) / b.height - 0.5) * -9}deg`)
  }
  const level = () => {
    ticket.current!.style.removeProperty("--ry")
    ticket.current!.style.removeProperty("--rx")
  }
  const done = state === "in"

  return (
    <section onPointerMove={lean} onPointerLeave={level} className={cn("@container overflow-clip bg-background text-foreground", className)}>
      <div className="grid min-h-[inherit] place-items-center px-4 py-16 [perspective:1400px] @3xl:px-12 @3xl:py-28">
        <div ref={ticket} className="flex w-full max-w-[64rem] flex-col [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] transition-transform duration-500 ease-agent motion-reduce:transition-none @3xl:flex-row">
          {/* Two notches are cut where the ticket folds. */}
          <div className="relative min-w-0 flex-1 rounded-[1.75rem] bg-card text-card-foreground [mask:radial-gradient(circle_14px_at_0_100%,transparent_98%,#000)_0_0/51%_100%_no-repeat,radial-gradient(circle_14px_at_100%_100%,transparent_98%,#000)_100%_0/51%_100%_no-repeat] @3xl:[mask:radial-gradient(circle_16px_at_100%_0,transparent_98%,#000)_0_0/100%_51%_no-repeat,radial-gradient(circle_16px_at_100%_100%,transparent_98%,#000)_0_100%/100%_51%_no-repeat]">
            {media ? <div aria-hidden="true" className="absolute inset-0 overflow-clip rounded-[inherit]">{media}</div> : null}
            <form noValidate onSubmit={join} className="relative flex h-full flex-col p-6 @3xl:min-h-[27rem] @3xl:p-10">
              <Title className="max-w-[10ch] text-[clamp(3.5rem,11cqw,7.5rem)] leading-[0.9] tracking-[-0.02em] font-(family-name:--font-heading)">{title}</Title>
              <div className="mt-auto pt-10">
                {done ? (
                  <p role="status" className="ui-rise text-2xl font-semibold leading-tight tracking-[-0.02em]">{thanks}<span className="block break-all text-lg font-medium tracking-normal">{email}</span></p>
                ) : (
                  <>
                    <label htmlFor={`${id}-email`} className="sr-only">Your email</label>
                    <input
                      ref={field}
                      id={`${id}-email`}
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="Your email"
                      value={email}
                      readOnly={state === "busy"}
                      aria-invalid={!!error}
                      aria-describedby={`${id}-error`}
                      onChange={(e) => { setEmail(e.target.value); setError("") }}
                      className="h-14 w-full rounded-none border-b-[3px] border-current bg-transparent text-2xl font-medium outline-none placeholder:text-current placeholder:opacity-65 focus-visible:border-dashed"
                    />
                    <p id={`${id}-error`} role="alert" className="min-h-7 pt-1.5 font-medium">{error}</p>
                    <button type="submit" disabled={state === "busy"} className="mt-2 h-14 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground outline-none transition-[scale] duration-300 ease-spring active:scale-[0.97] disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none @lg:w-auto @lg:px-10">{action}</button>
                  </>
                )}
              </div>
            </form>
          </div>

          <div
            className={cn(
              "relative rounded-[1.75rem] bg-card text-card-foreground transition-[translate,rotate] duration-[900ms] ease-spring motion-reduce:transition-none @3xl:w-64",
              "[mask:radial-gradient(circle_14px_at_0_0,transparent_98%,#000)_0_0/51%_100%_no-repeat,radial-gradient(circle_14px_at_100%_0,transparent_98%,#000)_100%_0/51%_100%_no-repeat] @3xl:[mask:radial-gradient(circle_16px_at_0_0,transparent_98%,#000)_0_0/100%_51%_no-repeat,radial-gradient(circle_16px_at_0_100%,transparent_98%,#000)_0_100%/100%_51%_no-repeat]",
              done && "translate-y-5 rotate-2 @3xl:translate-x-4 @3xl:translate-y-3 @3xl:rotate-6",
            )}
          >
            <span aria-hidden="true" className="absolute inset-x-6 top-0 border-t-[3px] border-dashed border-current opacity-50 @3xl:inset-x-auto @3xl:inset-y-6 @3xl:left-0 @3xl:border-l-[3px] @3xl:border-t-0" />
            <div className="flex h-full flex-col gap-6 p-6 @3xl:p-8">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 @3xl:grid-cols-1">
                {facts.map((f) => <div key={f.label}><dt className="text-[15px]">{f.label}</dt><dd className="text-xl font-semibold leading-tight tracking-[-0.02em]">{f.value}</dd></div>)}
              </dl>
              <div className="mt-auto">
                <p className={cn("text-[2.75rem] leading-none font-(family-name:--font-heading)", done ? "[animation:ui-stub-print_520ms_var(--ease-spring)_260ms_both] motion-reduce:[animation:none]" : "invisible")}>{stub || "0"}</p>
                <div aria-hidden="true" className="mt-3 flex h-12 justify-between">
                  {bars(done ? stub + email : "").map((w, i) => <span key={i} style={{ width: w }} className={cn("bg-current transition-opacity duration-500", !done && "opacity-25")} />)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
