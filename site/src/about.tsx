import * as React from "react"

import { FlapButton } from "@/registry/buttons/ui/flap-button"
import { JellyButton } from "@/registry/buttons/ui/jelly-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { cn } from "@/lib/utils"
import { total } from "./packages"

const cities = ["LISBON", "MUMBAI", "TOKYO", "OSLO"]

/** What Mottl is, said with its own parts. The ones in the sentence all work. */
export function About() {
  const [city, setCity] = React.useState(0)
  const [n, setN] = React.useState(3)
  const inline = "relative -top-[0.05em] inline-flex align-middle"
  return (
    <section aria-labelledby="about" className="mx-auto max-w-[84rem] px-4 pt-28 sm:px-6 lg:pt-48">
      <h2 id="about" className="sr-only">About Mottl</h2>
      <div className="font-display text-[2.15rem] font-semibold leading-[1.42] tracking-[-0.03em] sm:text-[min(5.6vw,4.5rem)] sm:leading-[1.36] lg:leading-[1.3]">
        <div>Ask for a button and it <span className={inline}><JellyButton className="h-[1.15em] px-[0.6em] font-display text-[0.8em] tracking-[-0.03em]">wobbles</JellyButton></span></div>
        <div>Ask for a city and it lands in <span className={cn(inline, "tracking-normal max-lg:[zoom:0.72] max-sm:[zoom:0.62]")}><FlapButton text={cities[city]} length={6} aria-label={`Next city, now ${cities[city]}`} onClick={() => setCity((city + 1) % cities.length)} /></span></div>
        <div>Ask for a number and it <span className="whitespace-nowrap">rolls <span className={cn(inline, "font-sans tracking-normal max-lg:[zoom:0.85] max-sm:[zoom:0.68] lg:[zoom:1.25]")}><QuantityButton value={n} onValueChange={(v) => setN(Math.max(1, v))} label="Add" itemName="things" /></span></span></div>
      </div>
      <div className="mt-12 grid gap-x-4 gap-y-6 text-pretty text-lg leading-snug text-muted-foreground sm:text-xl sm:leading-snug md:grid-cols-2 lg:mt-16 lg:grid-cols-12">
        <p className="max-w-[44ch] lg:col-span-5">Mottl is a library of {total} React components for people who build with a coding agent. Ask for one in plain words, and your agent adds it with every spring and colour in place.</p>
        <p className="max-w-[46ch] lg:col-span-5">Many of them start from a real thing and how it feels in your hand: a zip you pull, a letter with a wax seal, a ticket that gets stamped. Then they have to do the job as well as any plain one.</p>
      </div>
    </section>
  )
}
