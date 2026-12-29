import * as React from "react"
import { ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { DotField } from "@/registry/agentic/ui/dot-field"
import { VoicePill, type VoicePillState } from "@/registry/agentic/ui/voice-pill"
import { usePretendVoice } from "../../agentic-components/src/demos"
import { About } from "./about"
import { ExampleRun } from "./example-run"
import { packages, total, type Item, type Package } from "./packages"
import { agentPrompt } from "./prompt"
import { CopyButton } from "./site"
import { WholeApp } from "./whole-app"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

interface Entry {
  pack: Package
  item: Item
}
const all: Entry[] = packages.flatMap((pack) => pack.items.map((item) => ({ pack, item })))
const find = (id: string) => all.find((e) => e.item.id === id)!

/** The components on the first screen, and how wide each one sits on a PC. */
const shown: (Entry & { span: string })[] = [
  { ...find("spread"), span: "sm:max-lg:col-span-2 lg:col-span-8" },
  { ...find("voice-button"), span: "lg:col-span-4" },
  { pack: find("voice-pill").pack, item: { ...find("voice-pill").item, Demo: VoicePillLoop }, span: "lg:col-span-5" },
  { ...find("jelly-button"), span: "lg:col-span-3" },
  { ...find("wallet"), span: "max-sm:order-first lg:col-span-4" },
]

export function Home() {
  // The prompt at the top is always for the component you last pointed at.
  const [picked, setPicked] = React.useState<Entry>(find("wallet"))
  return (
    <>
      <section className="relative isolate px-4 pt-14 text-center sm:px-6 sm:pt-16 lg:pt-[clamp(2.5rem,7svh,5rem)]">
        <div aria-hidden="true" className="absolute inset-0 -z-10 text-foreground/20 max-sm:hidden [background-image:radial-gradient(circle,currentColor_1px,transparent_1.5px)] [background-position:center_top] [background-size:16px_16px] [mask-image:radial-gradient(60%_75%_at_50%_45%,transparent_45%,#000_75%,transparent)]" />
        <h1 className="mx-auto max-w-[21ch] font-display text-[clamp(1.8rem,8.7vw,2.6rem)] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[3.5rem] lg:text-[4.75rem]">React components for your coding agent</h1>
        <p className="mx-auto mt-5 max-w-[44ch] text-balance text-lg leading-snug text-muted-foreground sm:text-xl sm:leading-snug">Copy a prompt, paste it into your agent, and it adds the component to your project. The code is yours.</p>
        <PromptBar {...picked} />
        <a href="#components" className={cn("group mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium", ring)}>
          Browse all {total} components
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 ease-agent group-hover:translate-x-1 motion-reduce:transition-none" />
        </a>
      </section>
      <section aria-label="Components to try" className="mx-auto max-w-[84rem] px-4 pt-10 sm:px-6 lg:pt-9">
        <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-12">
          {shown.map(({ span, ...entry }) => <Tile key={entry.item.id} {...entry} className={span} onPick={() => setPicked(entry)} />)}
        </ul>
      </section>
      <About />
      <section aria-labelledby="run" className={section}>
        <h2 id="run" className={cn(head, "max-w-[16ch]")}>One prompt, and it’s in your app</h2>
        <p className={cn(lead, "mb-8 lg:mb-12")}>The prompt carries every file, the colours and the steps, so your agent has nothing to look up. This is an example of what it does with one.</p>
        <ExampleRun />
      </section>
      <section aria-labelledby="whole" className={section}>
        <h2 id="whole" className={cn(head, "max-w-[15ch]")}>This whole app is Mottl</h2>
        <p className={cn(lead, "mb-6")}>The listening bar is made up, but every piece in it works. Use it, then take it apart and open any one of them.</p>
        <WholeApp />
      </section>
      <Included />
      <YourTurn />
    </>
  )
}

const section = "mx-auto max-w-[84rem] px-4 pt-24 sm:px-6 lg:pt-40"
const head = "font-display text-[2.25rem] font-semibold leading-[1.04] tracking-[-0.03em] sm:text-5xl lg:text-[3.75rem]"
const lead = "mt-5 max-w-[58ch] text-pretty text-lg leading-snug text-muted-foreground sm:text-xl sm:leading-snug"

/** The voice pill, talking to itself until someone taps it. */
const SAID = "Find me a quiet place for dinner near the station, somewhere with good dal".split(" ")
function VoicePillLoop() {
  const box = React.useRef<HTMLDivElement>(null)
  const [state, setState] = React.useState<VoicePillState>("closed")
  const [words, setWords] = React.useState(0)
  const [seen, setSeen] = React.useState(false)
  const [mine, setMine] = React.useState(false)
  // The pill moves focus when it opens. Nobody asked for that while it plays alone.
  const [shy, setShy] = React.useState(false)
  const level = usePretendVoice(state === "listening" && seen)
  React.useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.5 })
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])
  React.useEffect(() => {
    if (!shy) return
    const t = setTimeout(() => setShy(false), 60)
    return () => clearTimeout(t)
  }, [shy])
  React.useEffect(() => {
    if (!seen) return
    const alone = !mine && !matchMedia("(prefers-reduced-motion: reduce)").matches
    const step = (next: () => void, after: number) => {
      const t = setTimeout(next, after)
      return () => clearTimeout(t)
    }
    const move = (to: VoicePillState) => {
      if (alone) {
        if (box.current?.contains(document.activeElement)) return setMine(true)
        setShy(true)
      }
      setState(to)
    }
    if (state === "listening") return words < SAID.length ? step(() => setWords(words + 1), 300) : alone ? step(() => move("working"), 700) : undefined
    if (state === "working") return step(() => move("closed"), 1500)
    if (alone) return step(() => { setWords(0); move("listening") }, words ? 3600 : 900)
  }, [state, words, seen, mine])
  return (
    <div ref={box} onPointerDown={() => setMine(true)} onKeyDown={() => setMine(true)} className="flex min-h-[28rem] flex-1 flex-col items-center justify-center gap-6 rounded-3xl bg-muted p-4 dark:bg-card">
      <div inert={shy} className="flex w-full justify-center">
        <VoicePill state={state} level={level} transcript={SAID.slice(0, words).join(" ")} onOpen={() => { setWords(0); setState("listening") }} onCancel={() => { setWords(0); setState("closed") }} onDone={() => setState("working")} />
      </div>
      {state === "closed" ? <p className="ui-rise min-h-14 max-w-xs text-balance text-center text-[15px] text-muted-foreground">{words ? `“${SAID.slice(0, words).join(" ")}”` : "Tap it. The voice is a sample."}</p> : null}
    </div>
  )
}

/* What is true of every component. */

const facts = [
  ["The whole source", "It becomes a file in your project. Change anything you like, and use it in paid work too. The licence is MIT."],
  ["No animation library", "The springs are plain CSS and a little React. The only extras are Lucide icons and two small tools for class names."],
  ["Works from the keyboard", "Everything can be reached, pressed and closed without a mouse, and shows a clear focus ring."],
  ["Knows when to be still", "For people who turn animations off, everything still works, without the movement."],
  ["Light and dark", "Colours use the same names as shadcn, so components take on the theme you already have."],
]

function Included() {
  return (
    <section aria-labelledby="included" className={cn(section, "grid gap-10 lg:grid-cols-12 lg:gap-4")}>
      <div className="lg:col-span-5">
        <h2 id="included" className={cn(head, "max-w-[11ch] lg:sticky lg:top-24")}>In every component</h2>
      </div>
      <dl className="divide-y divide-border border-y border-border lg:col-span-7">
        {facts.map(([name, text]) => (
          <div key={name} className="grid gap-x-6 gap-y-1 py-6 sm:grid-cols-[14rem_minmax(0,1fr)] lg:py-7">
            <dt className="text-xl font-semibold tracking-[-0.02em]">{name}</dt>
            <dd className="text-pretty text-lg leading-snug text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/* Mottl turns blue when it needs you. So does the end of the page. */

function YourTurn() {
  return (
    <section aria-labelledby="turn" className="mx-auto max-w-[84rem] px-4 pb-16 pt-24 sm:px-6 lg:pb-24 lg:pt-40">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-signal-solid px-6 py-20 text-center text-white sm:py-28 lg:py-36">
        <DotField mode="waiting" gap={16} className="absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(60%_70%_at_50%_50%,transparent_35%,#000)]" />
        <h2 id="turn" className="font-display text-6xl font-semibold leading-none tracking-[-0.035em] sm:text-7xl lg:text-[6rem]">Your turn</h2>
        <p className="mx-auto mt-5 max-w-[34ch] text-balance text-lg leading-snug sm:text-xl">Find a component you like and give its prompt to your agent.</p>
        <a href="#components" className="group mt-8 inline-flex min-h-13 items-center gap-2 rounded-full bg-white px-7 text-[17px] font-semibold text-neutral-950 outline-none transition-[scale] duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-signal-solid motion-reduce:transition-none">
          Browse all {total} components
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 ease-agent group-hover:translate-x-1 motion-reduce:transition-none" />
        </a>
      </div>
    </section>
  )
}

/** The sentence you give your agent. Copying it brings every file along. */
function PromptBar({ pack, item }: Entry) {
  return (
    <div className="mx-auto mt-8 flex max-w-[40rem] flex-col gap-3 rounded-[1.75rem] border border-input bg-card p-2 text-left sm:flex-row sm:items-center sm:rounded-full sm:pl-6">
      <p className="min-w-0 flex-1 px-3 pt-2 text-[17px] text-muted-foreground sm:p-0">
        Add the <span key={item.id} className="ui-rise inline-block font-semibold text-foreground">{item.name}</span> from Mottl to this project.
      </p>
      <CopyButton solid text={agentPrompt(pack, item)} className="h-12 min-w-[8.5rem] rounded-full px-5 text-base">Copy prompt</CopyButton>
    </div>
  )
}

/** One working component, with its prompt underneath. */
function Tile({ pack, item, className, onPick }: Entry & { className?: string; onPick: () => void }) {
  return (
    <li className={cn("flex min-w-0 flex-col", className)} onPointerEnter={(e) => e.pointerType === "mouse" && onPick()} onFocus={onPick}>
      <div className="flex min-h-[28rem] flex-1 flex-col"><item.Demo /></div>
      <div className="mt-2 flex items-center justify-between gap-3 pl-2">
        <a href={`#${pack.id}-${item.id}`} className={cn("inline-flex min-h-11 items-center rounded-lg text-[17px] font-semibold tracking-[-0.015em] underline-offset-4 hover:underline", ring)}>{item.name}</a>
        <CopyButton text={agentPrompt(pack, item)} aria-label={`Copy the prompt for ${item.name}`} className="min-w-[7.25rem] rounded-full bg-transparent">Copy prompt</CopyButton>
      </div>
    </li>
  )
}
