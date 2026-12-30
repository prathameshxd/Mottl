import * as React from "react"
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react"

import { cn } from "@/lib/utils"
import { community, FORK, GUIDE, submitPrompt } from "./community"
import { ComponentCode } from "./component-code"
import { Contributors, SubmitLink } from "./contributors"
import { to } from "./go"
import { Shelf, Step } from "./package-page"
import type { Item } from "./packages"
import { Choice, SmallButton } from "./site"
import { idOf, starter, zip } from "./starter"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring"
const head = "font-display text-[2.25rem] font-semibold leading-[1.04] tracking-[-0.03em] sm:text-5xl lg:text-[3.75rem]"

const ways = ["With an agent", "By hand"] as const

/** The components people sent in, the people, and how to send one. It is here before the first one arrives. */
export function CommunityPage() {
  const [code, setCode] = React.useState<Item | null>(null)
  const [open, setOpen] = React.useState(false)
  const [way, setWay] = React.useState<(typeof ways)[number]>("With an agent")
  return (
    <>
      <div className="mx-auto max-w-[84rem] px-4 pt-6 sm:px-6 lg:pt-12">
        <a href={to("components")} className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-muted-foreground transition-colors hover:text-foreground", ring)}><ArrowLeft aria-hidden="true" className="size-4" />All packages</a>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-10 pt-3 lg:pb-14">
          <h1 className="text-[3rem] font-semibold leading-[0.96] tracking-[-0.045em] sm:text-7xl xl:text-[5.5rem]">{community.name}</h1>
          <div className="max-w-[38ch]">
            <p className="text-pretty text-lg leading-snug text-muted-foreground sm:text-xl">{community.items.length ? community.text : "Components made by people who use Mottl. Each one is tried and read before it goes in."}</p>
            <SubmitLink className="mt-5" />
          </div>
        </div>
      </div>

      {community.items.length ? (
        <div className="mx-auto grid max-w-[84rem] gap-x-5 gap-y-14 px-4 pb-24 sm:px-6 lg:grid-cols-12 lg:gap-y-20 lg:pb-32">
          <Shelf pack={community} onCode={(item) => { setCode(item); setOpen(true) }} />
        </div>
      ) : null}

      <Contributors id="community-contributors" headClass={head} submit={false} />

      <section id="community-submit" aria-labelledby="submit" className="mx-auto grid max-w-[84rem] scroll-mt-14 gap-8 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16 lg:py-32">
        <div>
          <h2 id="submit" className="text-4xl font-semibold leading-none tracking-[-0.045em] sm:text-5xl">Submit a component</h2>
          <p className="mt-4 max-w-[42ch] text-pretty text-muted-foreground">It arrives as a pull request on GitHub, so you need a free account there. Your agent can do the rest, or you can upload it yourself.</p>
          <a href={GUIDE} target="_blank" rel="noopener" className={cn("mt-3 inline-flex min-h-11 items-center rounded-lg font-medium underline underline-offset-4", ring)}>Read the full guide</a>
        </div>
        <div className="min-w-0">
        <div className="mb-6 w-fit rounded-xl bg-muted p-1"><Choice label="How to send it" options={ways} value={way} onChange={setWay} /></div>
        <ol className="divide-y divide-border border-y border-border">
          <Step title="Pick your best one" text="Your own work, in one file of React and Tailwind, that does a real job in a way nothing here does yet." />
          {way === "With an agent"
            ? <Step title="Give this to your coding agent" text="It says where the files go, what to check and how to open the pull request. Nothing is sent until you say yes." copy={submitPrompt} label="Copy prompt" solid />
            : <ByHand />}
          <Step title="It gets tried and read" text="Checks run by themselves. Then I use it and read the code. You get a yes, or a no with the reason." />
          <Step title="It goes live under your name" text="Your name and link sit on the component, and your face joins the contributors." />
        </ol>
        </div>
      </section>

      <ComponentCode pack={community} item={code} open={open} onOpenChange={setOpen} />
    </>
  )
}

const action = "h-12 rounded-full px-6 text-base"

/** For people who don't work with an agent: a folder to fill in, then GitHub's own pages. No terminal needed. */
function ByHand() {
  const [name, setName] = React.useState("")
  const { id, files } = starter(name)
  function download() {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(zip(files))
    link.download = `${id}.zip`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  }
  return (
    <>
      <Step title="Download the starter" text="It is a zip. Unpack it, and you have a folder with three small files, named after your component.">
        <form onSubmit={(e) => { e.preventDefault(); download() }} className="flex w-full flex-wrap items-end gap-3">
          <label className="min-w-0 flex-[1_1_14rem]">
            <span className="block text-[15px] font-medium">Name of your component</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={28} autoComplete="off" placeholder="Folding map" className={cn("mt-1.5 h-12 w-full rounded-xl border border-input bg-card px-4 text-base placeholder:text-muted-foreground", ring)} />
          </label>
          <SmallButton type="submit" solid disabled={!idOf(name)} className={cn(action, "disabled:opacity-50 max-sm:w-full")}><Download aria-hidden="true" />Download</SmallButton>
        </form>
      </Step>
      <Step title="Put your component in it" text={`Your code goes in ${id}.tsx, an example of it at work in demo.tsx, and your name and link in about.json.`} />
      <Step title="Upload the folder on GitHub" text="Make your own copy of Mottl with Create fork. In that copy, open the community folder, choose Add file, then Upload files, drag your folder in and press Commit changes.">
        <a href={FORK} target="_blank" rel="noopener" className={cn("inline-flex items-center justify-center gap-2 border border-input bg-card font-medium transition-colors hover:bg-accent", action, ring)}>Open GitHub<ArrowUpRight aria-hidden="true" className="size-4" /></a>
      </Step>
      <Step title="Send it" text="On the front page of your copy, press Contribute, then Open pull request, and fill in what it asks." />
    </>
  )
}
