import * as React from "react"
import { CalendarDays, Camera, FileText, Globe, Image, MapPin, PenLine, ShoppingBag, TrainFront } from "lucide-react"

import { useMicLevel } from "@/registry/agentic/hooks/use-mic-level"
import { cn } from "@/lib/utils"
import { DotField, type DotFieldMode } from "@/registry/agentic/ui/dot-field"
import { ContextMeter } from "@/registry/agentic/ui/context-meter"
import { Crew, type CrewMember } from "@/registry/agentic/ui/crew"
import { DotText } from "@/registry/agentic/ui/dot-text"
import { ImageReveal } from "@/registry/agentic/ui/image-reveal"
import { Question } from "@/registry/agentic/ui/question"
import { Rewind, type RewindMoment } from "@/registry/agentic/ui/rewind"
import { SlideToApprove } from "@/registry/agentic/ui/slide-to-approve"
import { AgentIsland } from "@/registry/agentic/ui/agent-island"
import { EffortSwitch } from "@/registry/agentic/ui/effort-switch"
import { Morph } from "@/registry/agentic/ui/morph"
import { PlusMenu } from "@/registry/agentic/ui/plus-menu"
import { UpdateStack, type AgentUpdate } from "@/registry/agentic/ui/update-stack"
import { VoicePill, type VoicePillState } from "@/registry/agentic/ui/voice-pill"
import { AgentSheet } from "@/registry/agentic/ui/agent-sheet"
import { Approval } from "@/registry/agentic/ui/approval"
import { Plan, type PlanStep } from "@/registry/agentic/ui/plan"
import { PromptBox, type PromptFile } from "@/registry/agentic/ui/prompt-box"
import { StatusMark, type AgentStatus } from "@/registry/agentic/ui/status-mark"
import { StreamingReply } from "@/registry/agentic/ui/streaming-reply"
import { Thinking } from "@/registry/agentic/ui/thinking"
import { ToolCall, ToolCallList } from "@/registry/agentic/ui/tool-call"
import { VoiceButton, type VoiceState } from "@/registry/agentic/ui/voice-button"
import { paintCoast } from "./art"
import { useStream } from "./run"
import { Choice, SmallButton } from "./site"

function Stage({ children, controls, wide, className, back }: { children: React.ReactNode; controls?: React.ReactNode; wide?: boolean; className?: string; back?: React.ReactNode }) {
  return (
    <div className={cn("relative isolate flex min-h-[23rem] min-w-0 flex-1 flex-col overflow-hidden rounded-3xl bg-muted p-4 text-foreground sm:p-8 dark:bg-card", className)}>
      {back}
      <div className={cn("m-auto w-full min-w-0", !wide && "max-w-lg")}>{children}</div>
      {controls ? <div className="mt-6 flex min-w-0 flex-wrap items-center justify-center gap-2">{controls}</div> : null}
    </div>
  )
}

/** Loudness that rises and falls like speech, for places with no microphone. */
export function usePretendVoice(active: boolean) {
  const [level, setLevel] = React.useState(0)
  React.useEffect(() => {
    if (!active) return setLevel(0)
    const t = setInterval(() => {
      const s = performance.now() / 1000
      setLevel(Math.max(0.05, (Math.sin(s * 9) * 0.3 + 0.5) * (Math.sin(s * 2.1) * 0.4 + 0.6)))
    }, 80)
    return () => clearInterval(t)
  }, [active])
  return level
}

export function PromptBoxDemo() {
  const [state, setState] = React.useState<"Ready" | "Running" | "Disabled">("Ready")
  const [files, setFiles] = React.useState<PromptFile[]>([{ id: "a", name: "onboarding-notes.md" }])
  const [text, setText] = React.useState("Turn these notes into three user stories")
  const [voice, setVoice] = React.useState(false)
  const level = usePretendVoice(voice)
  return (
    <Stage controls={<Choice label="Prompt box state" options={["Ready", "Running", "Disabled"]} value={state} onChange={setState} />}>
      <PromptBox
        value={text}
        onValueChange={setText}
        files={files}
        onAddFiles={(f) => setFiles((old) => [...old, ...f.map((x) => ({ id: crypto.randomUUID(), name: x.name }))])}
        onRemoveFile={(id) => setFiles((old) => old.filter((f) => f.id !== id))}
        running={state === "Running"}
        disabled={state === "Disabled"}
        onStop={() => setState("Ready")}
        onSubmit={() => {
          setFiles([])
          setState("Running")
        }}
        actions={
          <VoiceButton
            state={voice ? "listening" : "idle"}
            level={level}
            disabled={state === "Disabled"}
            onClick={() => setVoice(!voice)}
          />
        }
      />
    </Stage>
  )
}

export function VoiceButtonDemo() {
  const [state, setState] = React.useState<VoiceState>("listening")
  const [failed, setFailed] = React.useState(false)
  const mic = useMicLevel()
  const pretend = usePretendVoice(state === "listening" && !mic.listening)
  React.useEffect(() => {
    if (state !== "processing") return
    const t = setTimeout(() => setState("idle"), 1800)
    return () => clearTimeout(t)
  }, [state])
  React.useEffect(() => setFailed(!!mic.error), [mic.error])
  return (
    <Stage
      className={cn("text-white transition-colors duration-700", state === "listening" ? "bg-signal-solid dark:bg-signal-solid" : "bg-neutral-950 dark:bg-neutral-950")}
      back={<DotField mode={state === "listening" ? "listening" : state === "processing" ? "thinking" : "idle"} level={mic.listening ? mic.level : pretend} className="absolute inset-0 -z-10 opacity-45" />}
      controls={
        <SmallButton
          className="border-transparent bg-black/25 hover:bg-black/35"
          onClick={() => {
            if (mic.listening) return mic.stop()
            setFailed(false)
            setState("listening")
            void mic.start()
          }}
        >
          {mic.listening ? "Stop my microphone" : "Use my microphone"}
        </SmallButton>
      }
    >
      <div className="flex flex-col items-center gap-6 py-6">
        <VoiceButton
          size="lg"
          className="bg-white text-neutral-950 hover:bg-white focus-visible:ring-white focus-visible:ring-offset-transparent"
          state={state}
          level={mic.listening ? mic.level : pretend}
          onClick={() => {
            mic.stop()
            setState(state === "listening" ? "processing" : "listening")
          }}
        />
        <p role="status" className={cn("rounded-full px-3 py-1 text-center text-sm font-medium transition-colors duration-700", state === "listening" ? "bg-signal-solid" : "bg-neutral-950")}>
          {failed
            ? "The microphone isn’t available here. It works once the component is in your own app."
            : { idle: "Tap to talk", listening: mic.listening ? "Listening to you" : "Listening, with a sample voice", processing: "Working out what you said" }[state]}
        </p>
      </div>
    </Stage>
  )
}

export function ThinkingDemo() {
  const [state, setState] = React.useState<"Thinking" | "Finished">("Thinking")
  return (
    <Stage controls={<Choice label="Thinking state" options={["Thinking", "Finished"]} value={state} onChange={setState} />}>
      <Thinking active={state === "Thinking"} seconds={12} defaultOpen className="min-h-36">
        <p>The brief asks for a calmer checkout, but the notes mostly describe speed. Those can pull against each other.</p>
        <p>I’ll look at where people drop off first, because that shows which one matters more.</p>
      </Thinking>
    </Stage>
  )
}

export function ToolCallDemo() {
  const [last, setLast] = React.useState<AgentStatus>("running")
  return (
    <Stage
      controls={
        <Choice
          label="Last tool call state"
          options={["queued", "running", "waiting", "done", "failed"] as AgentStatus[]}
          value={last}
          onChange={setLast}
        />
      }
    >
      <ToolCallList>
        <ToolCall status="done" title="Search files" target="checkout" meta="12 matches">
          <ul className="space-y-1 font-mono text-xs">
            <li className="truncate">app/checkout/page.tsx</li>
            <li className="truncate">app/checkout/summary.tsx</li>
            <li className="truncate">lib/pricing.ts</li>
          </ul>
        </ToolCall>
        <ToolCall status="done" title="Edit file" target="summary.tsx" meta="+18 −7" />
        <ToolCall
          status={last}
          title="Run tests"
          target="checkout"
          meta={{ queued: "Next", running: "8 of 24", waiting: "Needs access", done: "24 passed", failed: "2 failed" }[last]}
        />
      </ToolCallList>
    </Stage>
  )
}

const planSteps = ["Read the current checkout", "Find where people drop off", "Draft a shorter flow", "Build it behind a flag", "Write up what changed"]
export function PlanDemo() {
  const [done, setDone] = React.useState(2)
  const steps: PlanStep[] = planSteps.map((title, i) => ({
    id: String(i),
    title,
    status: i < done ? "done" : i === done ? "running" : "queued",
    note: i === 1 && done > 1 ? "Most people leave at the address form" : undefined,
  }))
  return (
    <Stage
      controls={
        <SmallButton onClick={() => setDone(done >= planSteps.length ? 0 : done + 1)}>
          {done >= planSteps.length ? "Start over" : "Finish this step"}
        </SmallButton>
      }
    >
      <Plan title="Shorten the checkout" steps={steps} />
    </Stage>
  )
}

export function ApprovalDemo() {
  const [round, setRound] = React.useState(0)
  return (
    <Stage wide controls={<SmallButton onClick={() => setRound(round + 1)}>Ask again</SmallButton>}>
      <div key={round} className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <Approval
          title="Post the update to #design?"
          description="Forty-two people will be notified."
          details={[{ label: "Message", value: "The new checkout is ready to try." }]}
          confirmLabel="Post"
          approvedLabel="Posted to #design"
          deniedLabel="Not posted"
        />
        <Approval
          destructive
          title="Delete 14 unused screens?"
          description="They will be gone for good. Hold the button, or press it twice."
          details={[{ label: "Folder", value: "Checkout / Old" }]}
          confirmLabel="Delete screens"
          denyLabel="Keep them"
          approvedLabel="Deleted 14 screens"
          deniedLabel="Kept all 14 screens"
        />
      </div>
    </Stage>
  )
}

const REPLY =
  "The address form is where most people leave, so I made it **one field with suggestions** instead of six.\n\n- Checkout is now two steps instead of four\n- Saved cards come first\n- Errors appear beside the field, not at the top\n\nIt sits behind the `short-checkout` flag, so nothing changes for customers yet."
export function StreamingReplyDemo() {
  const [round, setRound] = React.useState(0)
  const [streaming, setStreaming] = React.useState(false)
  const text = useStream(REPLY, streaming, () => setStreaming(false))
  const again = () => {
    setRound(round + 1)
    setStreaming(true)
  }
  return (
    <Stage controls={<SmallButton onClick={() => (streaming ? setStreaming(false) : again())}>{streaming ? "Skip to the end" : "Stream it again"}</SmallButton>}>
      <StreamingReply key={round} className="min-h-80" text={streaming ? text : REPLY} streaming={streaming} onRetry={again} />
    </Stage>
  )
}

export function AgentSheetDemo() {
  const [open, setOpen] = React.useState(false)
  return (
    <Stage back={<DotField mode="idle" className="absolute inset-0 -z-10 text-input [mask-image:radial-gradient(circle_at_center,transparent_35%,#000_80%)]" />}>
      <div className="flex flex-col items-center gap-4 text-center">
        <SmallButton solid onClick={() => setOpen(true)}>Open the sheet</SmallButton>
        <p className="max-w-xs text-pretty text-sm text-muted-foreground">It rises from the bottom on a phone, where you can drag it away, and slides in from the side on a PC.</p>
      </div>
      <AgentSheet
        open={open}
        onOpenChange={setOpen}
        title="What it can do"
        description="You can change these at any time."
        footer={<SmallButton solid className="flex-1" onClick={() => setOpen(false)}>Done</SmallButton>}
      >
        <Permissions />
      </AgentSheet>
    </Stage>
  )
}

function Permissions() {
  const [on, setOn] = React.useState([true, true, false])
  return (
    <ul className="divide-y divide-border">
      {[
        ["Read your files", "Only in the folders you share"],
        ["Edit your files", "You see every change first"],
        ["Post messages", "Asks each time while this is off"],
      ].map(([name, note], i) => (
        <li key={name}>
          <label className="flex min-h-16 cursor-pointer items-center gap-4 py-3">
            <span className="flex-1">
              <span className="block font-medium">{name}</span>
              <span className="text-muted-foreground">{note}</span>
            </span>
            <input
              type="checkbox"
              checked={on[i]}
              onChange={() => setOn(on.map((v, j) => (i === j ? !v : v)))}
              role="switch"
              className="relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-input outline-none transition-colors duration-200 before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-white before:shadow-sm before:transition-transform before:duration-300 before:ease-agent checked:bg-foreground checked:before:translate-x-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover dark:checked:before:bg-background"
            />
          </label>
        </li>
      ))}
    </ul>
  )
}

export function StatusMarkDemo() {
  const all: AgentStatus[] = ["queued", "running", "waiting", "done", "failed"]
  const [i, setI] = React.useState(1)
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setTimeout(() => setI((i + 1) % all.length), 2600)
    return () => clearTimeout(t)
  }, [i, all.length])
  return (
    <Stage className="dark bg-neutral-950 dark:bg-neutral-950" controls={<Choice label="Status" options={all} value={all[i]} onChange={(s) => setI(all.indexOf(s))} />}>
      <StatusMark status={all[i]} className="mx-auto flex size-44" />
    </Stage>
  )
}

export function DotFieldDemo() {
  const [mode, setMode] = React.useState<DotFieldMode>("thinking")
  const level = usePretendVoice(mode === "listening")
  const yours = mode === "waiting" || mode === "listening"
  return (
    <div className={cn("dark relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-3xl p-4 text-white transition-colors duration-700 sm:min-h-[32rem] sm:p-8", yours ? "bg-signal-solid" : "bg-neutral-950")}>
      <DotField mode={mode} level={level} gap={14} className="absolute inset-0 -z-10 opacity-90" />
      <div className="mx-auto rounded-2xl bg-neutral-950 p-1.5">
        <Choice label="Dot field mode" options={["idle", "thinking", "listening", "waiting", "done"] as DotFieldMode[]} value={mode} onChange={setMode} />
      </div>
    </div>
  )
}

export function SlideToApproveDemo() {
  const [round, setRound] = React.useState(0)
  return (
    <Stage controls={<SmallButton onClick={() => setRound(round + 1)}>Reset both</SmallButton>}>
      <div key={round} className="grid gap-4">
        <SlideToApprove label="Slide to pay ₹2,400" approvedLabel="Paid ₹2,400" />
        <SlideToApprove destructive label="Slide to close account" approvedLabel="Account closed" />
      </div>
    </Stage>
  )
}

export function QuestionDemo() {
  const [round, setRound] = React.useState(0)
  return (
    <Stage controls={<SmallButton onClick={() => setRound(round + 1)}>Ask again</SmallButton>}>
      <Question
        key={round}
        title="Who is this landing page for?"
        options={[
          { id: "new", label: "People new to the product", hint: "I’ll open with what it does" },
          { id: "switch", label: "People switching over", hint: "I’ll open with how moving works" },
          { id: "team", label: "Teams already using it", hint: "I’ll open with what’s new" },
        ]}
        otherPlaceholder="Someone else"
      />
    </Stage>
  )
}

const crewStart: CrewMember[] = [
  { id: "1", name: "Scout", task: "Reading 24 customer interviews", status: "running" },
  { id: "2", name: "Mason", task: "Building the pricing page", status: "running" },
  { id: "3", name: "Quill", task: "Which headline should I use?", status: "waiting" },
  { id: "4", name: "Pixel", task: "Checks every screen once Mason is done", status: "queued" },
]
export function CrewDemo() {
  const [members, setMembers] = React.useState(crewStart)
  const [open, setOpen] = React.useState(false)
  const [note, setNote] = React.useState("Quill needs an answer. Press its card.")
  function answer(headline: string) {
    setOpen(false)
    setNote(`Quill is using “${headline}”.`)
    setMembers((all) => all.map((m) => (m.name === "Quill" ? { ...m, status: "running", task: "Writing the rest of the page" } : m)))
  }
  return (
    <Stage wide controls={
      <SmallButton onClick={() => { setMembers(crewStart); setNote("Quill needs an answer. Press its card.") }}>Start over</SmallButton>
    }>
      <Crew
        members={members}
        onOpen={(id) => {
          const m = members.find((x) => x.id === id)
          if (m?.status === "waiting") setOpen(true)
          else if (m) setNote(`${m.name}: ${m.task}.`)
        }}
      />
      <p role="status" className="mt-5 text-center text-sm text-muted-foreground">{note}</p>
      <AgentSheet open={open} onOpenChange={setOpen} title="Which headline should I use?" description="Quill is waiting for you.">
        <div className="grid gap-2">
          {["Pay for what you use", "One price, no surprises"].map((h) => (
            <SmallButton key={h} className="min-h-14 justify-start text-base" onClick={() => answer(h)}>{h}</SmallButton>
          ))}
        </div>
      </AgentSheet>
    </Stage>
  )
}

export function ContextMeterDemo() {
  const [chat, setChat] = React.useState(74000)
  return (
    <Stage
      controls={
        <label className="flex w-full max-w-xs items-center gap-3 text-sm text-muted-foreground">
          <span className="shrink-0">Longer chat</span>
          <input type="range" min={10000} max={142000} step={2000} value={chat} onChange={(e) => setChat(Number(e.target.value))} className="h-11 min-w-0 flex-1 rounded-md accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
      }
    >
      <ContextMeter
        className="mx-auto max-w-sm"
        limit={200000}
        parts={[{ label: "Conversation", tokens: chat }, { label: "Files", tokens: 38000 }, { label: "Instructions", tokens: 12000 }]}
        action={<SmallButton className="w-full border-transparent bg-white text-neutral-950 hover:bg-white/90" onClick={() => setChat(24000)}>Summarise the chat to make room</SmallButton>}
      />
    </Stage>
  )
}

const did = ["Read the brief", "Looked at the old page", "Sketched three layouts", "Picked the second layout", "Built the header", "Built the price table", "Wrote the headline", "Checked it on a phone", "Fixed the table on phones", "Added dark mode", "Rewrote the headline", "Tested the buttons", "Tidied the spacing", "Compressed the images", "Checked the contrast", "Wrote the summary"]
const run: RewindMoment[] = Array.from({ length: 32 }, (_, i) => ({
  id: String(i),
  label: did[Math.floor(i / 2)],
  time: `11:${String(4 + i).padStart(2, "0")}`,
  weight: 0.18 + 0.8 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37 + 0.6)),
}))
export function RewindDemo() {
  const [length, setLength] = React.useState(run.length)
  return (
    <Stage controls={length < run.length ? <SmallButton onClick={() => setLength(run.length)}>Bring it all back</SmallButton> : <p className="flex min-h-9 items-center text-sm text-muted-foreground pointer-coarse:min-h-11">Drag across the dots</p>}>
      <Rewind moments={run.slice(0, length)} onRewind={(id) => setLength(Number(id) + 1)} />
    </Stage>
  )
}

export function ImageRevealDemo() {
  const [src] = React.useState(paintCoast)
  const [progress, setProgress] = React.useState(0)
  const [round, setRound] = React.useState(0)
  const box = React.useRef<HTMLDivElement>(null)
  // Starts when it comes into view, so nobody misses it.
  React.useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined
    setProgress(0)
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || t) return
      t = setInterval(() => setProgress((p) => Math.min(1, p + 0.012)), 60)
    }, { threshold: 0.35 })
    if (box.current) seen.observe(box.current)
    return () => {
      seen.disconnect()
      clearInterval(t)
    }
  }, [round])
  const done = progress >= 1
  return (
    <div ref={box} className="relative">
      <ImageReveal src={src} alt="A blue sun setting behind hills by the sea" progress={progress} className="aspect-[4/5] rounded-3xl sm:aspect-[2/1]" />
      <div className="absolute inset-x-4 bottom-4 flex items-center gap-4 rounded-2xl bg-neutral-950 p-3 pl-5 text-white sm:inset-x-auto sm:bottom-8 sm:left-8 sm:w-96">
        <DotText text={done ? "READY" : `${Math.floor(progress * 100)}%`} width={29} className="w-28 shrink-0" />
        <SmallButton className="ml-auto border-transparent bg-white text-neutral-950 hover:bg-white/90" onClick={() => setRound(round + 1)}>{done ? "Make it again" : "Start over"}</SmallButton>
      </div>
    </div>
  )
}

export function DotTextDemo() {
  const [text, setText] = React.useState("HELLO")
  return (
    <div className="dark flex min-h-[23rem] flex-col justify-between gap-10 rounded-3xl bg-neutral-950 p-4 text-foreground sm:p-8">
      <div className="my-auto"><DotText text={text || " "} width={65} align="center" /></div>
      <label className="mx-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-muted pl-4 text-sm focus-within:ring-2 focus-within:ring-ring">
        <span className="shrink-0 text-muted-foreground">Write something</span>
        <input id="dot-text-input" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} className="h-12 min-w-0 flex-1 bg-transparent pr-4 text-base outline-none" />
      </label>
    </div>
  )
}

const SPOKEN = "Find me a quiet place for dinner near the station on Friday, somewhere with good dal"
export function VoicePillDemo() {
  const [state, setState] = React.useState<VoicePillState>("closed")
  const [words, setWords] = React.useState(0)
  const [heard, setHeard] = React.useState("")
  const level = usePretendVoice(state === "listening")
  const all = SPOKEN.split(" ")
  React.useEffect(() => {
    if (state === "listening") {
      setWords(0)
      const t = setInterval(() => setWords((w) => Math.min(all.length, w + 1)), 330)
      return () => clearInterval(t)
    }
    if (state === "working") {
      const t = setTimeout(() => {
        setHeard(all.slice(0, words).join(" "))
        setState("closed")
      }, 1500)
      return () => clearTimeout(t)
    }
  }, [state])
  return (
    <Stage wide className="min-h-[27rem]">
      <div className="flex min-h-72 flex-col items-center justify-center gap-6">
        <VoicePill
          state={state}
          level={level}
          transcript={all.slice(0, words).join(" ")}
          onOpen={() => {
            setHeard("")
            setState("listening")
          }}
          onCancel={() => setState("closed")}
          onDone={() => setState("working")}
        />
        {state === "closed" ? (
          <p role="status" key={heard} className="agent-rise max-w-sm text-balance text-center text-muted-foreground">
            {heard ? `You said: “${heard}”` : "Tap it. The voice is a sample."}
          </p>
        ) : null}
      </div>
    </Stage>
  )
}

const trip = ["Find trains on Friday", "Hold a window seat", "Pay with your saved card", "Add it to your calendar"]
export function AgentIslandDemo() {
  const [done, setDone] = React.useState(1)
  const finished = done >= trip.length
  React.useEffect(() => {
    if (finished) return
    const t = setTimeout(() => setDone(done + 1), 3600)
    return () => clearTimeout(t)
  }, [done, finished])
  return (
    <Stage wide className="min-h-[27rem]" controls={<SmallButton onClick={() => setDone(0)}>Book another</SmallButton>}>
      <div className="flex min-h-72 items-center">
        <AgentIsland
          defaultOpen
          status={finished ? "done" : "running"}
          title={finished ? "Your train is booked" : trip[done]}
          meta={finished ? undefined : `${done + 1} of ${trip.length}`}
        >
          <ol className="grid gap-2.5">
            {trip.map((step, i) => (
              <li key={step} className="flex items-center gap-3">
                <StatusMark status={i < done ? "done" : i === done ? "running" : "queued"} className="text-current" />
                <span className={i === done ? "font-medium" : "opacity-75"}>{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-current/10 p-3.5">
            <TrainFront aria-hidden="true" className="size-5 shrink-0" />
            <p>Mumbai to Pune, Friday at 17:10</p>
          </div>
        </AgentIsland>
      </div>
    </Stage>
  )
}

export function PlusMenuDemo() {
  const [last, setLast] = React.useState("")
  const items = [
    { id: "Photo", label: "Photo", icon: <Image /> },
    { id: "Camera", label: "Camera", icon: <Camera /> },
    { id: "File", label: "File", icon: <FileText /> },
    { id: "Web search", label: "Web", icon: <Globe /> },
    { id: "Place", label: "Place", icon: <MapPin /> },
    { id: "Sketch", label: "Sketch", icon: <PenLine /> },
  ]
  return (
    <Stage>
      <div className="flex min-h-72 items-end gap-2 pb-2">
        <PlusMenu items={items} onPick={setLast} />
        <p role="status" className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-card px-5 text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] dark:bg-muted">
          <span key={last} className="agent-rise truncate">{last ? `${last} added` : "Press the plus"}</span>
        </p>
      </div>
    </Stage>
  )
}

export function EffortSwitchDemo() {
  const [value, setValue] = React.useState("balanced")
  return (
    <Stage>
      <EffortSwitch
        value={value}
        onValueChange={setValue}
        options={[
          { id: "quick", label: "Quick", hint: "A fast answer for simple things" },
          { id: "balanced", label: "Balanced", hint: "Thinks first, then replies" },
          { id: "deep", label: "Deep", hint: "Takes its time and checks its work" },
        ]}
      />
    </Stage>
  )
}

const news: AgentUpdate[] = [
  { id: "train", title: "Train booked", text: "Window seat, Friday at 17:10", time: "now", icon: <TrainFront /> },
  { id: "cal", title: "Calendar changed", text: "Design review moved to Tuesday", time: "4m", icon: <CalendarDays /> },
  { id: "doc", title: "Summary ready", text: "Six interviews on one page", time: "18m", icon: <FileText /> },
  { id: "shop", title: "Order on its way", text: "Two notebooks, arriving Thursday", time: "1h", icon: <ShoppingBag /> },
]
export function UpdateStackDemo() {
  const [updates, setUpdates] = React.useState(news)
  return (
    <Stage className="min-h-[31rem]" controls={<SmallButton onClick={() => setUpdates(news)}>Bring them back</SmallButton>}>
      <div className="min-h-96">
        <UpdateStack updates={updates} onDismiss={(id) => setUpdates((all) => all.filter((u) => u.id !== id))} />
      </div>
    </Stage>
  )
}

export function MorphDemo() {
  const [open, setOpen] = React.useState(false)
  const button = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
  return (
    <Stage className="min-h-[31rem]">
      <Morph
        open={open}
        openWidth={300}
        className="bg-card text-card-foreground dark:bg-muted"
        closed={<button type="button" onClick={() => setOpen(true)} className={cn("h-14 rounded-[1.75rem] px-7 font-medium", button)}>Open me</button>}
      >
        <button type="button" onClick={() => setOpen(false)} className={cn("block w-full rounded-[1.75rem] p-6 text-left", button)}>
          <StatusMark status="done" label="" className="size-16" />
          <span className="mt-6 block text-xl font-semibold">Same shape, more room</span>
          <span className="mt-1 block text-muted-foreground">Put anything on either side. Tap to fold it away.</span>
        </button>
      </Morph>
    </Stage>
  )
}
