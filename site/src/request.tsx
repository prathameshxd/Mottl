import * as React from "react"
import { ArrowUpRight } from "lucide-react"

import { to } from "./go"
import { packages, type Package } from "./packages"

const ideas = [
  ["seat picker", "shows the view from each seat"],
  ["countdown", "melts as the time runs out"],
  ["mood tracker", "grows into a garden"],
  ["boarding pass", "tears when you check in"],
]

function Blank({ label, value, hint, onChange }: { label: string; value: string; hint: string; onChange: (v: string) => void }) {
  // The words behind the field set its width, so the sentence always closes up around it.
  return (
    <span className="relative inline-grid max-w-full align-baseline">
      <span aria-hidden="true" className="invisible min-w-[3ch] whitespace-pre-wrap break-words border-b-[3px] pr-1 [grid-area:1/1]">{value || hint}</span>
      <textarea
        rows={1}
        cols={1}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        aria-label={label}
        value={value}
        placeholder={hint}
        maxLength={80}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
        className="size-full min-w-0 resize-none overflow-hidden rounded-none border-b-[3px] p-0 border-white/50 bg-transparent caret-white outline-none [grid-area:1/1] placeholder:text-white/70 focus:border-white"
      />
    </span>
  )
}

/** Tell the library what is missing. It opens a filled-in request on GitHub, where the maker sees it. */
export function Request({ pack }: { pack: Package }) {
  const [what, setWhat] = React.useState("")
  const [does, setDoes] = React.useState("")
  const [idea, setIdea] = React.useState(0)
  React.useEffect(() => {
    if (what || does || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setIdea((i) => (i + 1) % ideas.length), 3200)
    return () => clearInterval(t)
  }, [what, does])
  const n = packages.indexOf(pack)
  const [thing, trick] = ideas[(idea + n) % ideas.length]
  const ready = what.trim() !== ""
  const body = `I want a ${what.trim()}${does.trim() ? ` that ${does.trim()}` : ""}.\n\nPackage: ${pack.name}\n\nWhere I would use it, or a link to something like it:\n`
  const link = `https://github.com/prathameshxd/Mottl/issues/new?title=${encodeURIComponent(`Component idea: ${what.trim()}`)}&body=${encodeURIComponent(body)}`
  return (
    <section id={`${pack.id}-request`} aria-labelledby="request" className="mx-auto max-w-[84rem] scroll-mt-20 px-4 pb-16 sm:px-6 lg:pb-24">
      <div className="rounded-[2rem] bg-[#c2185b] px-6 py-12 text-white sm:px-12 sm:py-16 lg:rounded-[2.5rem] lg:px-16 lg:py-20">
        <h2 id="request" className="text-xl font-medium">Not here yet? Ask for it and I’ll try to build it.</h2>
        <p className="mt-6 max-w-[24ch] text-[2rem] font-semibold leading-[1.35] tracking-[-0.035em] sm:text-5xl sm:leading-[1.3] lg:text-[4.25rem] lg:leading-[1.25]">
          I want a <Blank label="What you want" value={what} hint={thing} onChange={setWhat} /> that <Blank label="What it does" value={does} hint={trick} onChange={setDoes} />
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <a
            href={ready ? link : undefined}
            aria-disabled={!ready}
            role="link"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-14 items-center gap-2.5 rounded-full bg-white px-7 text-[17px] font-semibold text-neutral-950 outline-none transition-[scale,opacity] duration-500 ease-bounce active:scale-95 active:duration-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#c2185b] motion-reduce:transition-none"
          >
            Send the idea<ArrowUpRight aria-hidden="true" className="size-[18px]" />
          </a>
          <p className="max-w-[36ch] text-[15px]">{ready ? "It opens on GitHub with your words filled in. You need a free account there." : "Fill in the first blank to send it."}</p>
          <a href={to("community-submit")} className="inline-flex min-h-11 items-center rounded-lg text-[15px] font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-white">Made it yourself? Submit it</a>
        </div>
      </div>
    </section>
  )
}
