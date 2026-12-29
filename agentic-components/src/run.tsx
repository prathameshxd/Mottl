import * as React from "react"

import { Approval, type ApprovalDecision } from "@/registry/agentic/ui/approval"
import { PromptBox } from "@/registry/agentic/ui/prompt-box"
import type { AgentStatus } from "@/registry/agentic/ui/status-mark"
import { StreamingReply } from "@/registry/agentic/ui/streaming-reply"
import { Thinking } from "@/registry/agentic/ui/thinking"
import { ToolCall, ToolCallList } from "@/registry/agentic/ui/tool-call"

/** Adds a few characters at a time, the way a model's reply arrives. */
export function useStream(text: string, active: boolean, onDone?: () => void) {
  const [n, setN] = React.useState(0)
  const done = React.useRef(onDone)
  done.current = onDone
  React.useEffect(() => {
    if (!active) return
    let i = 0
    setN(0)
    const t = setInterval(() => {
      i = Math.min(text.length, i + 3)
      setN(i)
      if (i === text.length) {
        clearInterval(t)
        done.current?.()
      }
    }, 28)
    return () => clearInterval(t)
  }, [text, active])
  return text.slice(0, n)
}

const REQUEST = "Move Thursday’s design review to next week and let everyone know."
const YES =
  "Done. The design review is now **Tuesday at 15:00**, and all six guests have the new invite.\n\nMaya had a clash at the usual time, so I picked the first hour that works for everybody."
const NO = "No problem. The review stays on **Thursday at 14:00**, and I haven’t told anyone anything."

type Phase = "thinking" | "reading" | "checking" | "asking" | "acting" | "replying" | "finished" | "stopped"
const order: Phase[] = ["thinking", "reading", "checking", "asking", "acting", "replying", "finished"]
const waits: Partial<Record<Phase, [number, Phase]>> = {
  thinking: [1700, "reading"],
  reading: [1100, "checking"],
  checking: [1500, "asking"],
  acting: [1200, "replying"],
}

export type RunMood = "working" | "yours" | "finished"

export function AgentRun({ onMood }: { onMood?: (mood: RunMood) => void }) {
  // Opens on the moment that matters: the agent is waiting for a decision.
  const [phase, setPhase] = React.useState<Phase>("asking")
  const [stoppedAt, setStoppedAt] = React.useState<Phase>("thinking")
  const [request, setRequest] = React.useState(REQUEST)
  const [run, setRun] = React.useState(0)
  const [decision, setDecision] = React.useState<ApprovalDecision | null>(null)
  const effective = phase === "stopped" ? stoppedAt : phase
  const at = order.indexOf(effective)
  const reached = (p: Phase) => at >= order.indexOf(p)
  const running = phase !== "asking" && phase !== "finished" && phase !== "stopped"
  const mood: RunMood = phase === "asking" ? "yours" : running ? "working" : "finished"
  React.useEffect(() => onMood?.(mood), [mood, onMood])
  const status = (p: Phase): AgentStatus =>
    effective === p ? (phase === "stopped" ? "failed" : "running") : reached(p) ? "done" : "queued"

  React.useEffect(() => {
    const next = waits[phase]
    if (!next) return
    const t = setTimeout(() => setPhase(next[1]), next[0])
    return () => clearTimeout(t)
  }, [phase])

  const answer = decision === "denied" ? NO : YES
  const reply = useStream(answer, phase === "replying", () => setPhase("finished"))

  function start(text: string) {
    setRequest(text)
    setRun(run + 1)
    setDecision(null)
    setPhase("thinking")
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3">
        <p className="agent-rise ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-[15px] text-background [overflow-wrap:anywhere]" key={request}>
          {request}
        </p>
        <Thinking active={phase === "thinking"} seconds={4}>
          <p>The review has six guests, so I need an hour that suits all of them. I’ll read the event first, then compare calendars for next week.</p>
          <p>Moving it sends new invites, so I should ask before I do that.</p>
        </Thinking>
        {reached("reading") ? (
          <ToolCallList className="agent-rise">
            <ToolCall status={status("reading")} title="Read event" target="Design review" meta={reached("checking") ? "6 guests" : undefined} />
            {reached("checking") ? (
              <ToolCall status={status("checking")} title="Compare calendars" target="Next week" meta={reached("asking") ? "2 free hours" : undefined}>
                <ul className="space-y-1">
                  <li>Tuesday at 15:00 works for everybody</li>
                  <li>Friday at 11:00 works for everybody</li>
                  <li>Thursday at 14:00 clashes for Maya</li>
                </ul>
              </ToolCall>
            ) : null}
            {reached("acting") && decision === "approved" ? (
              <ToolCall status={status("acting")} title="Update event" target="Design review" meta={reached("replying") ? "Invites sent" : undefined} />
            ) : null}
          </ToolCallList>
        ) : null}
        {reached("asking") ? (
          <Approval
            key={run}
            className="agent-rise"
            title="Move the review and send new invites?"
            details={[
              { label: "New time", value: "Tuesday, 15:00 to 16:00" },
              { label: "Guests", value: "Maya, Jonas, Priya and 3 others" },
            ]}
            confirmLabel="Move and send"
            denyLabel="Leave it"
            approvedLabel="You approved the move"
            deniedLabel="You left it on Thursday"
            decision={decision}
            onDecide={(d) => {
              setDecision(d)
              setPhase(d === "approved" ? "acting" : "replying")
            }}
          />
        ) : null}
        {reached("replying") ? (
          <StreamingReply
            className="pt-1"
            text={phase === "finished" ? answer : reply}
            streaming={phase === "replying"}
            onRetry={() => start(request)}
          />
        ) : null}
        {phase === "stopped" ? <p className="text-sm text-muted-foreground">Stopped. Nothing else will happen.</p> : null}
      </div>
      <PromptBox
        className="mt-6"
        placeholder={phase === "asking" ? "Or tell it what to change" : "Ask for anything"}
        running={running}
        onStop={() => {
          setStoppedAt(phase)
          setPhase("stopped")
        }}
        onSubmit={start}
      />
    </div>
  )
}
