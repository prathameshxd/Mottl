import * as React from "react"
import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"
import utilsSrc from "@/lib/utils.ts?raw"
import { ComponentCode } from "./component-code"
import { By } from "./contributors"
import { to, toItem } from "./go"
import { countOf, packages, type Item, type Package } from "./packages"
import { agentPrompt, needs, packagesFor } from "./prompt"
import { Request } from "./request"
import { CopyButton, count, SmallButton } from "./site"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function PackagePage({ pack }: { pack: Package }) {
  const [code, setCode] = React.useState<Item | null>(null)
  const [open, setOpen] = React.useState(false)
  const [here, setHere] = React.useState(pack.items[0].id)
  /** The ones that need one more package: Three.js for real 3D scenes, GSAP for fourteen of the buttons. */
  const extra = (npm: string) => pack.items.filter((i) => [i.src, ...needs(pack, i.src).map((f) => f.code)].some((code) => packagesFor(code).dependencies.includes(npm)))
  const more = [["three", "three and @types/three"], ["gsap", "gsap"]].flatMap(([npm, say]) => {
    const names = extra(npm).map((i) => i.name)
    return names.length ? [` ${names.join(", ").replace(/, ([^,]*)$/, " and $1")} also need ${say}.`] : []
  }).join("")

  React.useEffect(() => {
    const seen = new IntersectionObserver(
      // Two can share a row. The first one counts.
      (all) => all.reverse().forEach((e) => e.isIntersecting && setHere((e.target as HTMLElement).dataset.item!)),
      { rootMargin: "-25% 0px -65% 0px" },
    )
    document.querySelectorAll("[data-item]").forEach((e) => seen.observe(e))
    const top = () => scrollY < 160 && setHere(pack.items[0].id)
    addEventListener("scroll", top, { passive: true })
    return () => {
      seen.disconnect()
      removeEventListener("scroll", top)
    }
  }, [pack])

  // On phones the names sit in a row, which keeps up with the page.
  const row = React.useRef<HTMLUListElement>(null)
  React.useEffect(() => {
    const at = row.current?.querySelector<HTMLElement>("[aria-current]")
    if (at && row.current) row.current.scrollTo({ left: at.offsetLeft - row.current.clientWidth / 2 + at.clientWidth / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }, [here])

  return (
    <>
      <section>
        <div className="mx-auto max-w-[84rem] px-4 pt-6 sm:px-6 lg:pt-12"><a href={to("components")} className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-muted-foreground transition-colors hover:text-foreground", ring)}><ArrowLeft aria-hidden="true" className="size-4" />All packages</a></div>
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-end justify-between gap-x-12 gap-y-4 px-4 pb-6 pt-3 sm:px-6 lg:pb-6">
          <h1 className="max-w-[11ch] text-[3rem] font-semibold leading-[0.96] tracking-[-0.045em] sm:text-7xl xl:text-[5.5rem]">{pack.name}</h1>
          <p className="max-w-[38ch] text-pretty text-lg leading-snug text-muted-foreground sm:text-xl">{pack.text}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[84rem] px-4 sm:px-6 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label={`${pack.name} list`} className="sticky top-14 z-30 -mx-4 bg-background px-4 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:px-0">
          <ul ref={row} className="relative flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] lg:sticky lg:top-14 lg:max-h-[calc(100svh-3.5rem)] lg:flex-col lg:gap-0 lg:overflow-y-auto lg:py-12">
            {pack.items.map((i) => (
              <li key={i.id} className="shrink-0">
                <a
                  href={to(`${pack.id}-${i.id}`)}
                  aria-current={here === i.id || undefined}
                  className={cn("flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] transition-colors lg:min-h-9 lg:rounded-lg lg:px-0", ring, here === i.id ? "bg-muted font-semibold lg:bg-transparent" : "text-muted-foreground hover:text-foreground")}
                >
                  <span aria-hidden="true" className={cn("hidden size-2 rounded-full bg-current transition-[scale,margin] duration-500 ease-spring motion-reduce:transition-none lg:block", here === i.id ? "scale-100" : "-mr-4 scale-0")} />
                  {i.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-x-5 gap-y-14 py-8 lg:grid-cols-12 lg:gap-y-20 lg:py-12">
          <Shelf pack={pack} onCode={(item) => { setCode(item); setOpen(true) }} />
        </div>
      </div>

      <section className="border-t border-border">
        <div className="mx-auto grid max-w-[84rem] gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16 lg:py-24">
          <div>
            <h2 className="text-4xl font-semibold leading-none tracking-[-0.045em] sm:text-5xl">Set up once</h2>
            <p className="mt-4 max-w-[42ch] text-pretty text-muted-foreground">For any React 19 project with Tailwind 4. The components use shadcn colour names, so they take on a theme you already have.</p>
          </div>
          <ol className="divide-y divide-border border-y border-border">
            <Step title="Install the helpers" text={`Icons, plus two small tools for class names.${more}`} copy="npm install lucide-react clsx tailwind-merge" label="Copy command" />
            <Step title="Add the class name helper" text="Save it as lib/utils.ts. Skip this if you already use shadcn." copy={utilsSrc} label="Copy helper" />
            <Step title="Add the colours and motion" text="Paste this into your main CSS file, after the Tailwind import." copy={pack.css} label="Copy CSS" />
            <Step title="Add a component" text="Press Get code on any of them. It lists every other file that component needs." />
          </ol>
        </div>
      </section>

      <Request pack={pack} />

      <nav aria-label="Other packages" className="mx-auto grid max-w-[84rem] gap-4 px-4 pb-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:pb-24">
        {packages.filter((p) => p !== pack).map((p) => (
          <a key={p.id} href={to(p.id)} className="group rounded-[2rem] bg-muted px-6 py-10 outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-card lg:px-8 lg:py-12">
            <span className="block max-w-[12ch] text-3xl font-semibold leading-[1.02] tracking-[-0.04em] transition-transform duration-500 ease-spring group-hover:translate-x-2 motion-reduce:transition-none">{p.name}</span>
            <span className="mt-3 block text-lg text-muted-foreground">{countOf(p)}</span>
          </a>
        ))}
      </nav>

      <ComponentCode pack={pack} item={code} open={open} onOpenChange={setOpen} />
    </>
  )
}

/** Every component of a package, live, with its two buttons. */
export function Shelf({ pack, onCode }: { pack: Package; onCode: (item: Item) => void }) {
  return (
    <>
      {pack.items.map((s) => (
        <section key={s.id} id={`${pack.id}-${s.id}`} data-item={s.id} aria-labelledby={`${s.id}-name`} className={cn("flex min-w-0 scroll-mt-32 flex-col lg:scroll-mt-24", s.span)}>
          <s.Demo />
          <div className="mt-5 flex flex-wrap items-start gap-x-6 gap-y-3">
            <div className="min-w-[14rem] flex-1">
              <h2 id={`${s.id}-name`} className="text-2xl font-semibold tracking-[-0.025em]"><a href={toItem(pack, s)} className={cn("rounded-lg underline-offset-4 hover:underline", ring)}>{s.name}</a></h2>
              <p className="mt-1 max-w-[56ch] text-pretty text-muted-foreground lg:min-h-12">{s.text}</p>
              <By item={s} className="mt-1" />
            </div>
            <div className="flex shrink-0 gap-2">
              <CopyButton solid text={agentPrompt(pack, s)} counts={{ what: "Copy prompt", component: s.name }} aria-label={`Copy a prompt for ${s.name}`} className="rounded-full">Copy prompt</CopyButton>
              <SmallButton aria-label={`Get the ${s.name} code`} className="shrink-0 rounded-full" onClick={() => { onCode(s); count("Get code", s.name) }}>Get code</SmallButton>
            </div>
          </div>
        </section>
      ))}
    </>
  )
}

export function Step({ title, text, copy, label, solid, children }: { title: string; text: string; copy?: string; label?: string; solid?: boolean; /** Anything else that belongs to the step, at the end of its row. */ children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
      <div className="min-w-0 flex-[1_1_18rem]">
        <h3 className="font-medium">{title}</h3>
        <p className="text-muted-foreground">{text}</p>
      </div>
      {copy ? <CopyButton text={copy} solid={solid} className={solid ? "h-12 min-w-[8.5rem] rounded-full px-6 text-base" : undefined}>{label}</CopyButton> : null}
      {children}
    </li>
  )
}
