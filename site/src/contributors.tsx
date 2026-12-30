import * as React from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { community, contributors, handleOf } from "./community"
import { Face, useLooks } from "./face"
import { to, toItem } from "./go"
import type { Item } from "./packages"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/** Who sent a component in. Nothing on the ones that are Mottl's own. */
export function By({ item, className }: { item: Item; className?: string }) {
  if (!item.by) return null
  return (
    <a href={item.by.link} target="_blank" rel="noopener" className={cn("group/by inline-flex min-h-11 items-center gap-2.5 rounded-lg font-medium", ring, className)}>
      <Face handle={handleOf(item.by.link)} className="w-7 shrink-0" />
      <span className="underline-offset-4 group-hover/by:underline">by {item.by.name}</span>
      <span className="sr-only">, opens their profile</span>
    </a>
  )
}

/** Everyone who has a component here, and a seat where you can see your own face first. */
export function Contributors({ id, headClass, submit = true }: { id: string; headClass: string; submit?: boolean }) {
  const box = useLooks()
  const [name, setName] = React.useState("")
  const some = contributors.length > 0
  return (
    <section id={id} aria-labelledby={`${id}-head`} ref={box} className="mx-auto max-w-[84rem] scroll-mt-20 px-4 sm:px-6">
      {some ? (
        <>
          <h2 id={`${id}-head`} className={headClass}>Contributors</h2>
          <p className="mt-5 max-w-[58ch] text-pretty text-lg leading-snug text-muted-foreground sm:text-xl sm:leading-snug">Everyone with a component on Mottl. Each face is drawn from their name.</p>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {contributors.map((c) => (
              <li key={c.link} className="min-w-0">
                <a href={c.link} target="_blank" rel="noopener" className={cn("group block rounded-[1.75rem]", ring)}>
                  <span data-face="" className="block transition-[translate,rotate] duration-500 ease-bounce group-hover:-translate-y-2 group-hover:-rotate-2 motion-reduce:transition-none"><Face handle={c.handle} /></span>
                  <span className="mt-3 block text-lg font-semibold leading-tight tracking-[-0.015em] underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{c.name}</span>
                  <span className="sr-only">, opens their profile</span>
                </a>
                <ul className="mt-0.5">
                  {c.items.map((i) => <li key={i.id}><a href={toItem(community, i)} className={cn("inline-flex min-h-8 items-center rounded-md text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11", ring)}>{i.name}</a></li>)}
                </ul>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <div className={cn("grid items-center gap-10 overflow-hidden rounded-[2rem] bg-[#d9ccff] px-6 py-10 text-[#21124f] sm:rounded-[2.5rem] sm:px-12 sm:py-14 md:grid-cols-12 lg:rounded-[4rem] lg:px-20 lg:py-20", some && "mt-16 lg:mt-24")}>
        <div className="min-w-0 md:col-span-7">
          {some
            ? <h3 className={cn(headClass, "max-w-[12ch]")}>There’s a seat for you</h3>
            : <h2 id={`${id}-head`} className={cn(headClass, "max-w-[12ch]")}>The first seat is empty</h2>}
          <p className="mt-5 max-w-[40ch] text-pretty text-lg leading-snug sm:text-xl sm:leading-snug">{some ? "Send a component, and your name goes on it and your face goes up here." : "Nobody has sent a component yet. Send one, and your name goes on it and your face goes up here, as contributor number one."}</p>
          <label className="mt-9 block max-w-[26rem]">
            <span className="block font-medium">Your GitHub or X name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.replace(/\s/g, ""))}
              maxLength={39}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Type it to see your face"
              className="mt-1 h-14 w-full rounded-none border-b-[3px] border-[#21124f]/40 bg-transparent text-2xl font-semibold tracking-[-0.02em] outline-none max-sm:text-xl placeholder:font-medium placeholder:text-[#21124f]/70 focus:border-[#21124f] sm:text-3xl"
            />
          </label>
          {submit ? (
            <a href={to("community-submit")} className="group mt-9 inline-flex min-h-14 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#21124f] px-7 text-[17px] font-semibold text-white outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-[#21124f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#d9ccff] motion-reduce:transition-none">
              Submit a component
              <ArrowRight aria-hidden="true" className="size-[18px] transition-transform duration-500 ease-spring group-hover:translate-x-1 motion-reduce:transition-none" />
            </a>
          ) : null}
        </div>
        <div className="mx-auto w-full max-w-[13rem] sm:max-w-[17rem] md:col-span-5 lg:max-w-[23rem]">
          <span data-face="" style={{ "--face-empty": "rgb(33 18 79 / 0.1)" } as React.CSSProperties} className="block"><Face handle={name} /></span>
        </div>
      </div>
    </section>
  )
}

/** The same button wherever the site asks for components. */
export function SubmitLink({ className }: { className?: string }) {
  return (
    <a href={to("community-submit")} className={cn("group inline-flex min-h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-6 font-semibold text-primary-foreground transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 motion-reduce:transition-none", ring, className)}>
      Submit a component
      <ArrowUpRight aria-hidden="true" className="size-[18px] transition-[translate] duration-500 ease-spring group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </a>
  )
}
