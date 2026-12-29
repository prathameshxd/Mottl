import * as React from "react"

import { JellyButton } from "@/registry/buttons/ui/jelly-button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { Switch } from "@/registry/inputs/ui/switch"
import { total } from "./packages"

/** What Mottl is, said with its own parts. The ones in the sentence all work. */
export function About() {
  const [night, setNight] = React.useState(false)
  const [liked, setLiked] = React.useState(false)
  const inline = "relative -top-[0.05em] mx-[0.12em] inline-flex align-middle"
  return (
    <section aria-labelledby="about" className="mx-auto max-w-[84rem] px-4 pt-28 sm:px-6 lg:pt-48">
      <h2 id="about" className="sr-only">About Mottl</h2>
      <div className="max-w-[25ch] font-display text-[2.15rem] font-semibold leading-[1.28] tracking-[-0.03em] sm:text-[3.25rem] sm:leading-[1.24] lg:text-[4.5rem] lg:leading-[1.2]">
        Your agent can already make a button. Mottl gives it one that{" "}
        <span className={inline}><JellyButton className="h-[1.15em] px-[0.6em] font-display text-[0.8em] tracking-[-0.03em]">wobbles</JellyButton></span>
        , a switch with{" "}
        <span className={inline}><span className="grid h-[0.95em] w-[1.95em] place-items-center"><Switch look="sky" aria-label="Night" checked={night} onCheckedChange={setNight} className="scale-[0.95] sm:scale-[1.3] lg:scale-[1.8]" /></span></span>{" "}
        weather in it, and a like{" "}
        <span className={inline}><LikeButton liked={liked} onLikedChange={setLiked} count={128 + Number(liked)} className="origin-center sm:mx-2 sm:scale-125 lg:mx-5 lg:scale-150" /></span>{" "}
        that means it.
      </div>
      <div className="mt-12 grid gap-x-4 gap-y-6 text-pretty text-lg leading-snug text-muted-foreground sm:text-xl sm:leading-snug md:grid-cols-2 lg:mt-16 lg:grid-cols-12">
        <p className="max-w-[44ch] lg:col-span-5">Mottl is a library of {total} React components for people who build with a coding agent. Ask for one in plain words, and your agent adds it with every spring and colour in place.</p>
        <p className="max-w-[46ch] lg:col-span-5">Many of them start from a real thing and how it feels in your hand: a cord you pull, a record you scratch, a ticket that gets stamped. Then they have to do the job as well as any plain one.</p>
      </div>
    </section>
  )
}
