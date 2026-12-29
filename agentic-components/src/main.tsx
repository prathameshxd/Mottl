import * as React from "react"
import { createRoot } from "react-dom/client"
import { Moon, Sun } from "lucide-react"

import { AgentSheet } from "@/registry/agentic/ui/agent-sheet"
import sheetSrc from "@/registry/agentic/ui/agent-sheet.tsx?raw"
import approvalSrc from "@/registry/agentic/ui/approval.tsx?raw"
import planSrc from "@/registry/agentic/ui/plan.tsx?raw"
import promptSrc from "@/registry/agentic/ui/prompt-box.tsx?raw"
import dotSrc from "@/registry/agentic/ui/dot-field.tsx?raw"
import markSrc from "@/registry/agentic/ui/status-mark.tsx?raw"
import replySrc from "@/registry/agentic/ui/streaming-reply.tsx?raw"
import thinkingSrc from "@/registry/agentic/ui/thinking.tsx?raw"
import toolSrc from "@/registry/agentic/ui/tool-call.tsx?raw"
import voiceSrc from "@/registry/agentic/ui/voice-button.tsx?raw"
import micSrc from "@/registry/agentic/hooks/use-mic-level.ts?raw"
import contextmeterSrc from "@/registry/agentic/ui/context-meter.tsx?raw"
import crewSrc from "@/registry/agentic/ui/crew.tsx?raw"
import dottextSrc from "@/registry/agentic/ui/dot-text.tsx?raw"
import imagerevealSrc from "@/registry/agentic/ui/image-reveal.tsx?raw"
import questionSrc from "@/registry/agentic/ui/question.tsx?raw"
import rewindSrc from "@/registry/agentic/ui/rewind.tsx?raw"
import slidetoapproveSrc from "@/registry/agentic/ui/slide-to-approve.tsx?raw"
import voicepillSrc from "@/registry/agentic/ui/voice-pill.tsx?raw"
import agentislandSrc from "@/registry/agentic/ui/agent-island.tsx?raw"
import plusmenuSrc from "@/registry/agentic/ui/plus-menu.tsx?raw"
import effortswitchSrc from "@/registry/agentic/ui/effort-switch.tsx?raw"
import updatestackSrc from "@/registry/agentic/ui/update-stack.tsx?raw"
import morphSrc from "@/registry/agentic/ui/morph.tsx?raw"
import utilsSrc from "@/lib/utils.ts?raw"
import * as Demo from "./demos"
import "./index.css"
import { cn } from "@/lib/utils"
import { DotField } from "@/registry/agentic/ui/dot-field"
import { DotText } from "@/registry/agentic/ui/dot-text"
import { AgentRun, type RunMood } from "./run"
import { Choice, CopyButton, SmallButton } from "./site"
import tokensSrc from "./tokens.css?raw"

const sets = [
  { id: "voice-pill", name: "Voice pill", text: "Tap to open it. The shape springs wide, your words appear as you speak, and the sound travels out from the middle.", Demo: Demo.VoicePillDemo, src: voicepillSrc, span: "lg:col-span-7" },
  { id: "agent-island", name: "Agent island", text: "Keeps work in sight anywhere in your app. Tap to see every step, tap away to fold it back.", Demo: Demo.AgentIslandDemo, src: agentislandSrc, span: "lg:col-span-5" },
  { id: "plus-menu", name: "Plus menu", text: "A round button that grows into its own menu. Each action pops in just after the last.", Demo: Demo.PlusMenuDemo, src: plusmenuSrc, span: "lg:col-span-6" },
  { id: "effort-switch", name: "Effort switch", text: "Tap or drag to choose how hard the agent thinks. The thumb stretches as it travels.", Demo: Demo.EffortSwitchDemo, src: effortswitchSrc, span: "lg:col-span-6" },
  { id: "update-stack", name: "Update stack", text: "Updates pile up neatly. Tap to fan them out, swipe one to clear it.", Demo: Demo.UpdateStackDemo, src: updatestackSrc, span: "lg:col-span-7" },
  { id: "morph", name: "Morph", text: "The spring behind the pill, the island and the menu, ready for shapes of your own.", Demo: Demo.MorphDemo, src: morphSrc, span: "lg:col-span-5" },
  { id: "dot-field", name: "Dot field", text: "The agent’s presence, at any size. It swirls while thinking, follows a voice, ripples when it needs you, and leans towards your pointer.", Demo: Demo.DotFieldDemo, src: dotSrc, span: "lg:col-span-12" },
  { id: "approval", name: "Approval", text: "The whole card lights up until you decide, then folds into a one-line record. Anything permanent needs a hold or a second press.", Demo: Demo.ApprovalDemo, src: approvalSrc, span: "lg:col-span-12" },
  { id: "crew", name: "Crew", text: "Several agents at once, each with a dot face drawn from its name. The one that needs you is the only one in colour.", Demo: Demo.CrewDemo, src: crewSrc, span: "lg:col-span-12" },
  { id: "slide-to-approve", name: "Slide to approve", text: "For payments and other big steps. Tapping does nothing: the handle has to travel, and dots fill in behind it.", Demo: Demo.SlideToApproveDemo, src: slidetoapproveSrc, span: "lg:col-span-5" },
  { id: "question", name: "Question", text: "The agent asks, you tap, or press a number key. There’s room for an answer of your own.", Demo: Demo.QuestionDemo, src: questionSrc, span: "lg:col-span-7" },
  { id: "image-reveal", name: "Image reveal", text: "Pictures arrive as coarse dots, sharpen, then become themselves. Waiting becomes the best part.", Demo: Demo.ImageRevealDemo, src: imagerevealSrc, span: "lg:col-span-12" },
  { id: "voice-button", name: "Voice button", text: "The dots rise with the speaker’s voice, so people can see that they are being heard.", Demo: Demo.VoiceButtonDemo, src: voiceSrc, span: "lg:col-span-5" },
  { id: "prompt-box", name: "Prompt box", text: "Grows with the message, takes files by button, paste or drop, and turns send into stop while the agent works.", Demo: Demo.PromptBoxDemo, src: promptSrc, span: "lg:col-span-7" },
  { id: "tool-call", name: "Tool call", text: "A row for each action. Dots run from what it’s doing to where the result will land.", Demo: Demo.ToolCallDemo, src: toolSrc, span: "lg:col-span-7" },
  { id: "status-mark", name: "Status mark", text: "A display of 25 dots with five pictures. The dots never move, they light up.", Demo: Demo.StatusMarkDemo, src: markSrc, span: "lg:col-span-5" },
  { id: "rewind", name: "Rewind", text: "Drag back through a run, see what happened at each moment, and return to any of them.", Demo: Demo.RewindDemo, src: rewindSrc, span: "lg:col-span-7" },
  { id: "context-meter", name: "Context meter", text: "How full the agent’s memory is, and with what. It turns blue when it’s time to make room.", Demo: Demo.ContextMeterDemo, src: contextmeterSrc, span: "lg:col-span-5" },
  { id: "plan", name: "Plan", text: "The steps ahead and the one happening now. The dot track fills one stretch per step.", Demo: Demo.PlanDemo, src: planSrc, span: "lg:col-span-6" },
  { id: "streaming-reply", name: "Streaming reply", text: "Words settle in as they arrive. Copy and retry appear once the reply is complete.", Demo: Demo.StreamingReplyDemo, src: replySrc, span: "lg:col-span-6" },
  { id: "dot-text", name: "Dot text", text: "A display for words, times and numbers. Long messages scroll by.", Demo: Demo.DotTextDemo, src: dottextSrc, span: "lg:col-span-12" },
  { id: "thinking", name: "Thinking", text: "One quiet line while the agent reasons. Open it to read how it got there.", Demo: Demo.ThinkingDemo, src: thinkingSrc, span: "lg:col-span-7" },
  { id: "agent-sheet", name: "Agent sheet", text: "Room for detail without leaving the conversation. It suits a thumb on phones and a pointer on PC.", Demo: Demo.AgentSheetDemo, src: sheetSrc, span: "lg:col-span-5" },
].map((s) => ({ ...s, src: s.src.replaceAll("@/registry/agentic/ui/", "@/components/ui/") }))

/** Follows the page's own setting first, then the device. */
function useTheme() {
  const read = () => {
    const set = document.documentElement.dataset.theme
    return set ? set === "dark" : matchMedia("(prefers-color-scheme: dark)").matches
  }
  const [dark, setDark] = React.useState(read)
  React.useEffect(() => {
    const update = () => setDark(read())
    const seen = new MutationObserver(update)
    seen.observe(document.documentElement, { attributeFilter: ["data-theme"] })
    const media = matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", update)
    return () => {
      seen.disconnect()
      media.removeEventListener("change", update)
    }
  }, [])
  React.useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  return [dark, setDark] as const
}

function App() {
  const [dark, setDark] = useTheme()
  const [width, setWidth] = React.useState<"PC" | "Phone">("PC")
  const [mood, setMood] = React.useState<RunMood>("yours")
  const [code, setCode] = React.useState<(typeof sets)[number] | null>(null)
  const [codeOpen, setCodeOpen] = React.useState(false)

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-[77.5rem] items-center gap-6 px-4 sm:px-6">
          <a href="#top" className="shrink-0 rounded-md font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">Agentic components</a>
          <nav aria-label="Page" className="ml-auto hidden gap-5 text-sm text-muted-foreground sm:flex">
            {[["#components", "Components"], ["#use", "Use it"]].map(([href, label]) => (
              <a key={href} href={href} className="rounded-md outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{label}</a>
            ))}
          </nav>
          <button
            type="button"
            aria-label={dark ? "Use light colours" : "Use dark colours"}
            onClick={() => setDark(!dark)}
            className="-mr-2 grid size-11 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring max-sm:ml-auto"
          >
            {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>
        </div>
      </header>

      <main id="top">
        {/* The page follows the rule too: blue while the agent waits for you. */}
        <section className={cn("relative isolate overflow-hidden text-white transition-colors duration-700 ease-agent", mood === "yours" ? "bg-signal-solid" : "bg-neutral-950")}>
          <DotField
            mode={mood === "yours" ? "waiting" : mood === "working" ? "thinking" : "done"}
            gap={16}
            origin={[0.72, 0.5]}
            className="absolute inset-0 -z-10 opacity-45 [mask-image:linear-gradient(to_bottom,transparent_22rem,#000_34rem)] lg:[mask-image:linear-gradient(100deg,transparent_38%,#000_62%)]"
          />
          <div className="mx-auto grid max-w-[77.5rem] gap-10 px-4 py-12 sm:px-6 lg:min-h-[46rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:py-16">
            <div>
              <h1 className="text-[2.75rem] font-semibold leading-none tracking-[-0.035em] sm:text-6xl xl:text-7xl">Interfaces for agents that ask first</h1>
              <p className="mt-6 max-w-[42ch] text-pretty text-lg leading-relaxed">
                Twenty-three React components for showing what an AI agent is doing, and for stepping in. When it’s your turn, they turn blue. So does this page.
              </p>
              <a href="#components" className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-medium text-neutral-950 outline-none transition-[background-color,scale] hover:bg-white/90 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent">See the components</a>
              <DotText text={mood === "yours" ? "YOUR TURN" : mood === "working" ? "WORKING" : "ALL DONE"} width={53} className="mt-12 max-w-[34rem]" />
            </div>
            <div className="min-w-0">
              <div className={cn("mx-auto w-full rounded-[1.75rem] bg-background p-4 text-foreground shadow-[0_40px_80px_-32px_rgb(0_0_0/0.55)] transition-[max-width] duration-500 ease-agent motion-reduce:transition-none sm:p-5", width === "Phone" ? "max-w-[24rem]" : "max-w-[42rem]")}>
                <div className="min-h-[34rem] *:min-h-[34rem]"><AgentRun onMood={setMood} /></div>
              </div>
              <div className={cn("mx-auto mt-4 flex w-fit flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-2xl px-3 py-1 transition-colors duration-700 ease-agent", mood === "yours" ? "bg-signal-solid" : "bg-neutral-950")}>
                <div className="hidden text-white md:block [&_label]:text-white [&_label:has(:checked)]:bg-white! [&_label:has(:checked)]:text-neutral-950!"><Choice label="Preview width" options={["PC", "Phone"]} value={width} onChange={setWidth} /></div>
                <p className="text-[13px]">A scripted sample. Approve it, decline it or send a message.</p>
              </div>
            </div>
          </div>
        </section>

        <nav aria-label="Components" className="mx-auto max-w-[77.5rem] px-4 pt-10 sm:px-6">
          <ul className="flex flex-wrap gap-x-1 gap-y-0">
            {sets.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-[15px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{s.name}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div id="components" className="mx-auto grid max-w-[77.5rem] gap-x-5 gap-y-14 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-y-20 lg:py-24">
          {sets.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-name`} className={cn("flex min-w-0 flex-col", s.span)}>
              <s.Demo />
              <div className="mt-5 flex items-start gap-6">
                <div className="min-w-0 flex-1">
                  <h2 id={`${s.id}-name`} className="text-xl font-semibold tracking-[-0.015em]">{s.name}</h2>
                  <p className="mt-1 max-w-[56ch] text-pretty text-muted-foreground lg:min-h-12">{s.text}</p>
                </div>
                <SmallButton aria-label={`View ${s.name} code`} className="shrink-0" onClick={() => { setCode(s); setCodeOpen(true) }}>View code</SmallButton>
              </div>
            </section>
          ))}
        </div>

        <section id="use" className="border-t border-border"><div className="mx-auto grid max-w-[77.5rem] gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-12 lg:py-24">
          <div>
            <h2 className="text-3xl font-semibold tracking-[-0.02em]">Use it</h2>
            <p className="mt-3 max-w-[46ch] text-pretty text-muted-foreground">For any React 19 project with Tailwind 4. The components use shadcn colour names, so they take on a theme you already have.</p>
          </div>
          <ol className="divide-y divide-border border-y border-border">
            <Step title="Install the helpers" text="Icons, plus two small tools for class names." copy="npm install lucide-react clsx tailwind-merge" label="Copy command" />
            <Step title="Add the class name helper" text="Save it as lib/utils.ts. Skip this if you already use shadcn." copy={utilsSrc} label="Copy helper" />
            <Step title="Add the colours and motion" text="Paste this into your main CSS file, after the Tailwind import." copy={tokensSrc} label="Copy CSS" />
            <Step title="Add a component" text="View its code above and save the file in components/ui. If its first lines import another component, such as Status mark or Dot field, add that one too." />
            <Step title="Connect a microphone" text="Only for Voice button and Voice pill. Save it as hooks/use-mic-level.ts and pass its level along." copy={micSrc} label="Copy hook" />
          </ol>
        </div></section>
      </main>

      <AgentSheet
        open={codeOpen}
        onOpenChange={setCodeOpen}
        title={code?.name ?? "Code"}
        description={code ? `components/ui/${code.id}.tsx` : undefined}
        className="sm:w-[44rem]"
        footer={code ? <CopyButton key={code.id} solid text={code.src} className="flex-1">Copy code</CopyButton> : null}
      >
        <pre tabIndex={0} className="overflow-x-auto rounded-xl bg-muted p-4 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"><code>{code?.src}</code></pre>
      </AgentSheet>
    </>
  )
}

function Step({ title, text, copy, label }: { title: string; text: string; copy?: string; label?: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
      <div className="min-w-0 flex-[1_1_18rem]">
        <h3 className="font-medium">{title}</h3>
        <p className="text-muted-foreground">{text}</p>
      </div>
      {copy ? <CopyButton text={copy}>{label}</CopyButton> : null}
    </li>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
