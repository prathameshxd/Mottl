import * as React from "react"
import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"
import { alias } from "./about"
import { ComponentCode } from "./component-code"
import { By } from "./contributors"
import { root, to, toItem } from "./go"
import { packages, type Item, type Package } from "./packages"
import { agentPrompt, install, needs, packagesFor } from "./prompt"
import { CopyButton, count, SmallButton } from "./site"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring"

/** One component on its own. People land here from a search or from their agent. */
export function ComponentPage({ pack, item }: { pack: Package; item: Item }) {
  const [open, setOpen] = React.useState(false)
  const plain = alias(item.id, item.name)
  const files = [`components/ui/${item.id}.tsx`, ...needs(pack, item.src).map((f) => f.path), "lib/utils.ts", "mottl.css"]
  return (
    <>
      <div className="mx-auto max-w-[84rem] px-4 pt-6 sm:px-6 lg:pt-12">
        <a href={to(pack.id)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-muted-foreground transition-colors hover:text-foreground", ring)}><ArrowLeft aria-hidden="true" className="size-4" />{pack.name}</a>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-8 pt-3 lg:pb-10">
          <div>
            <h1 className="max-w-[14ch] text-[3rem] font-semibold leading-[0.96] tracking-[-0.045em] sm:text-7xl xl:text-[5.5rem]">{item.name}</h1>
            <p className="mt-5 max-w-[48ch] text-pretty text-lg leading-snug text-muted-foreground sm:text-xl">{plain ? <span className="text-foreground">{plain} for React and Tailwind. </span> : null}{item.text}</p>
            <By item={item} className="mt-3 text-lg" />
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton solid text={agentPrompt(pack, item)} counts={{ what: "Copy prompt", component: item.name }} className="h-12 min-w-[8.5rem] rounded-full px-6 text-base">Copy prompt</CopyButton>
            <SmallButton className="h-12 rounded-full px-6 text-base" onClick={() => { setOpen(true); count("Get code", item.name) }}>Get code</SmallButton>
          </div>
        </div>
        <div className="flex min-h-[28rem] flex-col"><item.Demo /></div>
      </div>

      <section className="mx-auto grid max-w-[84rem] gap-8 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16 lg:py-28">
        <div>
          <h2 className="text-4xl font-semibold leading-none tracking-[-0.045em] sm:text-5xl">Add it to your app</h2>
          <p className="mt-4 max-w-[42ch] text-pretty text-muted-foreground">Copy the prompt and paste it into Claude Code, Cursor or any other coding agent. It works in any React 19 project with Tailwind CSS 4, and the code is free under the MIT licence.{packagesFor(item.src).dependencies.includes("gsap") ? " It installs GSAP, which is free too, under a licence of its own." : ""}</p>
          <p className="mt-8 font-medium">Or use the shadcn command</p>
          <div className="mt-3 flex max-w-[42ch] items-center gap-3 rounded-2xl bg-muted py-3 pl-4 pr-3">
            <code className="min-w-0 flex-1 font-mono text-[13px] leading-relaxed [overflow-wrap:anywhere]">{install(item.id)}</code>
            <CopyButton text={install(item.id)} counts={{ what: "Copy command", component: item.name }} aria-label={`Copy the command for ${item.name}`} className="shrink-0">Copy</CopyButton>
          </div>
        </div>
        <div>
          <h3 className="text-lg font-medium">What your agent gets</h3>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {files.map((f) => <li key={f} className="py-3 font-mono text-[15px] [overflow-wrap:anywhere]">{f}</li>)}
          </ul>
          <a href={`${root}${pack.id}/${item.id}.md`} className={cn("mt-3 inline-flex min-h-11 items-center rounded-lg font-medium underline underline-offset-4", ring)}>Open it as plain text</a>
        </div>
      </section>

      <nav aria-labelledby={pack.items.length > 1 ? "more" : undefined} aria-label="Other components" className="mx-auto max-w-[84rem] px-4 pb-20 sm:px-6 lg:pb-28">
        {pack.items.length > 1 ? <><h2 id="more" className="text-4xl font-semibold leading-none tracking-[-0.045em] sm:text-5xl">More in {pack.name}</h2>
        <ul className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {pack.items.filter((i) => i !== item).map((i) => (
            <li key={i.id} className="border-t border-border">
              <a href={toItem(pack, i)} className={cn("group block h-full py-4", ring)}>
                <span className="block text-lg font-medium underline-offset-4 group-hover:underline">{i.name}</span>
                <span className="block text-muted-foreground">{alias(i.id, i.name) ?? pack.name}{i.by ? `, by ${i.by.name}` : ""}</span>
              </a>
            </li>
          ))}
        </ul></> : null}
        <p className="mt-10 text-muted-foreground">Other packages: {packages.filter((p) => p !== pack).map((p, i, all) => <React.Fragment key={p.id}><a href={to(p.id)} className={cn("rounded font-medium text-foreground underline underline-offset-4", ring)}>{p.name}</a>{i < all.length - 1 ? ", " : ""}</React.Fragment>)}</p>
      </nav>

      <ComponentCode pack={pack} item={item} open={open} onOpenChange={setOpen} />
    </>
  )
}
