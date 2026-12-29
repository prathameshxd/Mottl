import * as React from "react"
import { RotateCcw, Send, Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { StreamingReply } from "@/registry/agentic/ui/streaming-reply"
import { ToolCall, ToolCallList } from "@/registry/agentic/ui/tool-call"
import { ActionButton } from "@/registry/buttons/ui/action-button"
import { FlapButton } from "@/registry/buttons/ui/flap-button"
import { HoldButton } from "@/registry/buttons/ui/hold-button"
import { useStream } from "../../agentic-components/src/run"
import { packages } from "./packages"
import { needs } from "./prompt"

const plain = "min-h-10 rounded-md border border-input bg-background px-4 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
const cities = ["MUMBAI", "TOKYO", "LISBON", "OSLO"]

function Flight({ ours }: { ours: boolean }) {
  const [i, set] = React.useState(0)
  const city = cities[i % cities.length]
  const next = () => set(i + 1)
  return ours ? <FlapButton text={city} length={6} aria-label={`Next flight, ${city}`} onClick={next} /> : <button type="button" className={plain} onClick={next}>{city[0] + city.slice(1).toLowerCase()}</button>
}

interface Scene {
  id: string
  tab: string
  ask: string
  title: string
  text: string
  before: React.ReactNode
  after: React.ReactNode
  reply: string
}
const scenes: Scene[] = [
  {
    id: "hold-button",
    tab: "Delete",
    ask: "Use the Hold button from Mottl for deleting a workspace.",
    title: "Delete this workspace",
    text: "Every project and file in it goes too.",
    before: <button type="button" className={plain}>Delete</button>,
    after: <HoldButton destructive label="Hold to delete" confirmedLabel="Deleted" icon={<Trash2 aria-hidden="true" />} />,
    reply: "Done. Deleting a workspace now needs a **press and hold**. A quick tap only shows people what to do.",
  },
  {
    id: "action-button",
    tab: "Invite",
    ask: "Use the Action button from Mottl for sending invites.",
    title: "Invite Mira to the team",
    text: "She will get an email with a link.",
    before: <button type="button" className={plain}>Send</button>,
    after: <ActionButton icon={<Send aria-hidden="true" />} doneLabel="Invite sent" onAction={() => new Promise((r) => setTimeout(r, 1700))}>Send invite</ActionButton>,
    reply: "Done. The invite button now **shows that it’s sending**, then that it worked. If sending fails, it says so and people can try again.",
  },
  {
    id: "flap-button",
    tab: "Flights",
    ask: "Use the Flap button from Mottl for the next flight.",
    title: "Next flight",
    text: "Press it to see the one after.",
    before: <Flight ours={false} />,
    after: <Flight ours />,
    reply: "Done. The next flight is now a **departure board**. Press it and the letters rattle round to the new city.",
  },
]
const buttons = packages.find((p) => p.id === "buttons")!

/** An example of what an agent does with a prompt. The run is staged, the files and the result are real. */
export function ExampleRun() {
  const [scene, setScene] = React.useState(scenes[0])
  const [round, setRound] = React.useState(0)
  return (
    <div>
      <fieldset className="mb-4 flex gap-0.5 sm:gap-1">
        <legend className="sr-only">Example</legend>
        {scenes.map((s) => (
          <label key={s.id} className="flex min-h-11 cursor-pointer items-center rounded-full px-3.5 font-medium sm:px-5 text-muted-foreground transition-colors hover:text-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background">
            <input type="radio" name="scene" className="sr-only" checked={s === scene} onChange={() => setScene(s)} />
            {s.tab}
          </label>
        ))}
        <button type="button" onClick={() => setRound(round + 1)} aria-label="Play again" className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 sm:px-4 font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <RotateCcw aria-hidden="true" className="size-4" /><span className="max-sm:hidden">Play again</span>
        </button>
      </fieldset>
      <Run key={`${scene.id}-${round}`} scene={scene} />
    </div>
  )
}

function Run({ scene }: { scene: Scene }) {
  const item = buttons.items.find((i) => i.id === scene.id)!
  const jobs = [
    ...[`${item.id}.tsx`, ...needs(buttons, item.src).map((f) => f.path.split("/").pop()!), "mottl.css"].map((target) => ({ title: "Add", target, meta: "Added" })),
    { title: "Use it on the page", target: "", meta: "Replaced" },
    { title: "Type check", target: "", meta: "Passed" },
  ]
  const placed = jobs.length - 2
  const box = React.useRef<HTMLDivElement>(null)
  // -1 is waiting to be seen. jobs.length is the reply, and one more is the end.
  const [at, setAt] = React.useState(-1)
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setAt(jobs.length + 1)
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      setAt(0)
    }, { threshold: 0.45 })
    seen.observe(box.current!)
    return () => seen.disconnect()
  }, [])
  React.useEffect(() => {
    if (at < 0 || at >= jobs.length) return
    const t = setTimeout(() => setAt(at + 1), at === placed ? 1300 : 850)
    return () => clearTimeout(t)
  }, [at])
  const text = useStream(scene.reply, at === jobs.length, () => setAt(jobs.length + 1))
  const ours = at > placed
  return (
    <div ref={box} className="grid gap-4 lg:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-5 rounded-[2rem] bg-muted p-4 dark:bg-card sm:p-7 lg:col-span-5 lg:min-h-[33rem]">
        <p className="ml-auto max-w-[30ch] rounded-3xl rounded-br-lg bg-primary px-5 py-3 text-pretty text-primary-foreground">{scene.ask}</p>
        <ToolCallList>
          {jobs.map((j, i) => <ToolCall key={j.title + j.target} status={i < at ? "done" : i === at ? "running" : "queued"} title={j.title} target={j.target} meta={i < at ? j.meta : undefined} />)}
        </ToolCallList>
        <div className="min-h-32 px-1">{at >= jobs.length ? <StreamingReply text={at > jobs.length ? scene.reply : text} streaming={at === jobs.length} /> : null}</div>
      </div>
      <div className="relative grid min-h-[24rem] min-w-0 place-items-center overflow-hidden rounded-[2rem] bg-muted p-4 dark:bg-card sm:p-8 lg:col-span-7">
        <div aria-hidden="true" className="absolute inset-0 text-foreground/15 [background-image:radial-gradient(circle,currentColor_1px,transparent_1.5px)] [background-position:center] [background-size:16px_16px] [mask-image:radial-gradient(closest-side,transparent_55%,#000)]" />
        <div className="relative w-full max-w-lg rounded-[1.75rem] border border-border bg-background p-6 shadow-[0_30px_60px_-40px_rgb(0_0_0/0.5)] max-lg:mb-10 sm:p-9">
          <h3 className="font-display text-2xl font-semibold tracking-[-0.025em] sm:text-[1.75rem]">{scene.title}</h3>
          <p className="mt-1.5 text-[17px] text-muted-foreground">{scene.text}</p>
          <div className="mt-8 grid min-h-28 place-items-center">
            <div key={String(ours)} className={cn(ours && "ui-pop lg:scale-110")}>{ours ? scene.after : scene.before}</div>
          </div>
        </div>
        <p className="absolute bottom-6 text-[15px] text-muted-foreground">{ours ? "After. Try it." : "Before"}</p>
      </div>
    </div>
  )
}
