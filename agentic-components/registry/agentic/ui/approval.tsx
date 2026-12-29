"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { DotField } from "@/registry/agentic/ui/dot-field"
import { StatusMark } from "@/registry/agentic/ui/status-mark"

export type ApprovalDecision = "approved" | "denied"

export interface ApprovalProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The action as a question: "Send this invite?" */
  title: string
  description?: React.ReactNode
  /** The facts the person needs to decide. Keep it to three or four. */
  details?: { label: string; value: React.ReactNode }[]
  /** Use for anything that can't be undone. */
  destructive?: boolean
  confirmLabel?: string
  denyLabel?: string
  /** The one line left behind after a decision. */
  approvedLabel?: string
  deniedLabel?: string
  /** Set this to control the decision from outside. */
  decision?: ApprovalDecision | null
  onDecide?: (decision: ApprovalDecision) => void
}

const HOLD_MS = 900
const button =
  "relative inline-flex min-h-9 select-none items-center justify-center rounded-lg px-3.5 text-sm font-medium outline-none transition-[background-color,color,scale] duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:active:scale-100 pointer-coarse:min-h-11"

export function Approval({
  title,
  description,
  details,
  destructive = false,
  confirmLabel = "Approve",
  denyLabel = "Not now",
  approvedLabel = "Approved",
  deniedLabel = "Declined",
  decision: controlled,
  onDecide,
  className,
  ...props
}: ApprovalProps) {
  const [inner, setInner] = React.useState<ApprovalDecision | null>(null)
  const decision = controlled === undefined ? inner : controlled
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const hadFocus = React.useRef(false)

  function decide(next: ApprovalDecision) {
    hadFocus.current = !!root.current?.contains(document.activeElement)
    if (controlled === undefined) setInner(next)
    onDecide?.(next)
  }

  // The buttons are gone after a decision, so keep keyboard users in place.
  React.useEffect(() => {
    if (decision && hadFocus.current) root.current?.focus()
    hadFocus.current = false
  }, [decision])

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="group"
      data-slot="approval"
      data-decision={decision ?? "pending"}
      aria-labelledby={id}
      className={cn(
        "@container relative isolate overflow-hidden rounded-2xl border text-sm outline-none transition-[background-color,border-color,box-shadow] duration-500 ease-agent focus-visible:ring-2 focus-visible:ring-ring",
        decision
          ? "border-border bg-card text-foreground"
          : destructive
            ? "border-transparent bg-destructive-solid text-destructive-foreground shadow-[0_24px_48px_-24px_var(--destructive-solid)]"
            : "border-transparent bg-signal-solid text-signal-foreground shadow-[0_24px_48px_-24px_var(--signal-solid)]",
        className,
      )}
      {...props}
    >
      {decision ? (
        <p id={id} role="status" className="agent-rise flex min-h-12 items-center gap-3 px-4">
          <StatusMark status={decision === "approved" ? "done" : "failed"} label="" className={decision === "denied" ? "text-muted-foreground" : undefined} />
          <span className="min-w-0">{decision === "approved" ? approvedLabel : deniedLabel}</span>
        </p>
      ) : (
        <div className="p-4 @sm:p-5">
          <DotField
            mode="waiting"
            origin={[1, 0]}
            className="absolute inset-0 -z-10 opacity-35 [mask-image:radial-gradient(ellipse_42%_60%_at_100%_0,#000_10%,transparent_75%)]"
          />
          <div className="flex gap-3">
            <StatusMark status="waiting" className="mt-0.5 text-current" />
            <div className="min-w-0 flex-1">
              <p id={id} className="text-base font-semibold leading-snug">{title}</p>
              {description ? <p className="mt-1 max-w-[60ch] text-pretty">{description}</p> : null}
              {details?.length ? (
                <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
                  {details.map((d) => (
                    <React.Fragment key={d.label}>
                      <dt>{d.label}</dt>
                      <dd className="min-w-0 font-medium [overflow-wrap:anywhere]">{d.value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              ) : null}
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 @sm:flex @sm:pl-[1.875rem]">
            {destructive ? (
              <HoldButton label={confirmLabel} onConfirm={() => decide("approved")} />
            ) : (
              <button
                type="button"
                onClick={() => decide("approved")}
                className={cn(button, "bg-white text-signal-solid hover:bg-white/90")}
              >
                {confirmLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => decide("denied")}
              className={cn(button, "bg-black/20 hover:bg-black/30")}
            >
              {denyLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Fires after a full hold, or after a second press. The second press is for
 * anyone who can't hold, including screen reader and switch users.
 */
function HoldButton({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [holding, setHolding] = React.useState(false)
  const [armed, setArmed] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const fired = React.useRef(false)

  React.useEffect(() => () => clearTimeout(timer.current), [])
  React.useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])

  function confirm() {
    if (fired.current) return
    fired.current = true
    clearTimeout(timer.current)
    onConfirm()
  }
  function start() {
    clearTimeout(timer.current)
    setHolding(true)
    timer.current = setTimeout(confirm, HOLD_MS)
  }
  function stop() {
    clearTimeout(timer.current)
    setHolding(false)
  }

  return (
    <button
      type="button"
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return
        // A held Enter repeats its click, which would skip the hold.
        if (e.repeat) e.preventDefault()
        else start()
      }}
      onKeyUp={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => (armed ? confirm() : setArmed(true))}
      className={cn(button, "touch-manipulation overflow-hidden bg-white text-destructive-solid [-webkit-touch-callout:none]")}
    >
      <HoldText armed={armed} label={label} />
      <span
        aria-hidden="true"
        style={{ transitionDuration: holding ? `${HOLD_MS}ms` : "200ms" }}
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-neutral-950 px-3.5 text-white transition-[clip-path] ease-linear",
          holding ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(0_100%_0_0)]",
        )}
      >
        <HoldText armed={armed} label={label} />
      </span>
    </button>
  )
}

function HoldText({ armed, label }: { armed: boolean; label: string }) {
  // Both labels take up space, so the button never changes width.
  return (
    <span className="grid text-center">
      <span className={cn("[grid-area:1/1]", armed && "invisible")}>{label}</span>
      <span className={cn("[grid-area:1/1]", !armed && "invisible")}>Press again</span>
    </span>
  )
}
