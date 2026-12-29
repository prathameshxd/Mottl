import * as React from "react"
import { ArrowRight, Bell, Check, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Crew, type CrewMember } from "@/registry/agentic/ui/crew"
import { DustButton } from "@/registry/buttons/ui/dust-button"
import { FlipButton } from "@/registry/buttons/ui/flip-button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { MagneticButton } from "@/registry/buttons/ui/magnetic-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { RollButton } from "@/registry/buttons/ui/roll-button"
import { BankCard } from "@/registry/cards/ui/bank-card"
import { Slider } from "@/registry/inputs/ui/slider"
import { StarRating } from "@/registry/inputs/ui/star-rating"
import { Switch } from "@/registry/inputs/ui/switch"
import { PaidDots } from "@/registry/mobile/ui/paid-dots"
import { PaidReceipt } from "@/registry/mobile/ui/paid-receipt"
import { Phone } from "../../mobile-components/src/phone"
import { DayClockDemo, LineChartDemo, LiveLineDemo } from "../../charts-data/src/demos"
import { DockDemo, FolderTabsDemo } from "../../menus-popups/src/demos"
import { packages } from "./packages"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
const surface = "flex min-w-0 flex-1 overflow-hidden rounded-[2rem] bg-muted dark:bg-card"

/** Every package has a door: a few of its parts to play with, and one way in. */
const covers: { id: string; className: string; Cover: React.ComponentType }[] = [
  { id: "mobile", className: "lg:col-span-7", Cover: Thumbs },
  { id: "buttons", className: "lg:col-span-5", Cover: ButtonPile },
  { id: "inputs", className: "lg:col-span-5", Cover: Desk },
  { id: "cards", className: "lg:col-span-7", Cover: CardFan },
  { id: "charts", className: "lg:col-span-12", Cover: Dials },
  { id: "menus", className: "lg:col-span-12", Cover: Around },
  { id: "agentic", className: "lg:col-span-12", Cover: Team },
]

export function Doors() {
  return (
    <ul className="grid gap-x-4 gap-y-14 lg:grid-cols-12 lg:gap-y-20">
      {covers.map(({ id, className, Cover }) => <Door key={id} id={id} className={className}><Cover /></Door>)}
    </ul>
  )
}

function Door({ id, className, children }: { id: string; className: string; children: React.ReactNode }) {
  const pack = packages.find((p) => p.id === id)!
  return (
    <li className={cn("flex min-w-0 flex-col", className)}>
      {children}
      <a href={`#${id}`} className={cn("group mt-4 flex items-end gap-x-6 gap-y-4 rounded-2xl p-2 max-sm:flex-col max-sm:items-stretch", ring)}>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[2rem] font-semibold leading-none tracking-[-0.035em] lg:text-[2.5rem]">{pack.name}</span>
          <span className="mt-2.5 block max-w-[46ch] text-pretty text-[17px] leading-snug text-muted-foreground">{pack.text}</span>
        </span>
        <span className="inline-flex h-13 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-foreground transition-[scale] duration-500 ease-bounce group-hover:scale-[1.04] group-active:scale-95 motion-reduce:transition-none">
          Open all {pack.items.length}
          <ArrowRight aria-hidden="true" className="size-[18px] transition-transform duration-500 ease-spring group-hover:translate-x-1 motion-reduce:transition-none" />
        </span>
      </a>
    </li>
  )
}

/** Two phones standing on the edge of the tile, both live. */
function Thumbs() {
  return (
    <div className="flex h-[30rem] justify-center gap-4 overflow-hidden rounded-[2rem] bg-[#ffc22e] px-4 pt-10 sm:gap-8 lg:pt-14">
      <div className="min-w-0 basis-[21.5rem]"><Phone label="A receipt for lunch" metal="gold" bar="dark" className="bg-[#f7b8d0]"><PaidReceipt amount="₹640" to="Corner Dosa" detail="Bandra, table 4" lines={[{ label: "Masala dosa, two", value: "₹480" }, { label: "Filter coffee, two", value: "₹160" }]} className="bg-[#f7b8d0] text-[#47091f]" /></Phone></div>
      <div className="hidden min-w-0 basis-[21.5rem] translate-y-14 sm:block"><Phone label="A payment that went through" metal="silver" bar="light" className="bg-[#1b3df5]"><PaidDots amount="₹1,250" to="Kabir Sethi" className="bg-[#1b3df5] text-white" /></Phone></div>
    </div>
  )
}

/** Three charts side by side. Phones get the first one. */
function Dials() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
      <div className="flex min-w-0 lg:col-span-5"><LineChartDemo /></div>
      <div className="flex min-w-0 max-md:hidden lg:col-span-4"><DayClockDemo /></div>
      <div className="flex min-w-0 max-lg:hidden lg:col-span-3"><LiveLineDemo /></div>
    </div>
  )
}

/** A switch that changes the time of day for everything around it. */
function Desk() {
  const [night, setNight] = React.useState(false)
  const [stars, setStars] = React.useState(4)
  const [heat, setHeat] = React.useState(64)
  const [paper, ink] = night ? ["#141a3c", "#eef1ff"] : ["#cfe8f8", "#0b2540"]
  return (
    <div style={{ background: paper, color: ink, "--background": paper, "--foreground": ink, "--muted-foreground": ink } as React.CSSProperties} className="flex min-h-[30rem] flex-col items-center justify-between gap-8 rounded-[2rem] px-6 py-12 transition-colors duration-700 sm:px-12 sm:py-14">
      <Switch look="sky" aria-label="Night" checked={night} onCheckedChange={setNight} className="my-6 scale-[1.9]" />
      <StarRating label="Rate the view" value={stars} onValueChange={setStars} words={["Clouds", "More clouds", "Some sky", "Lovely", "Cancel everything"]} />
      <Slider label="Blinds" value={heat} onValueChange={setHeat} ticks={45} format={(v) => `${v}%`} className="max-w-md" />
    </div>
  )
}
/** Folders to pull out, and a dock to run a pointer over. */
function Around() {
  return (
  <div className="grid gap-4 lg:grid-cols-12">
    <div className="hidden min-w-0 lg:col-span-7 lg:flex"><FolderTabsDemo /></div>
    <div className="flex min-w-0 lg:col-span-5"><DockDemo /></div>
  </div>
  )
}

function ButtonPile() {
  const [liked, setLiked] = React.useState(true)
  const [follow, setFollow] = React.useState(false)
  const [bag, setBag] = React.useState(2)
  const [saved, setSaved] = React.useState(false)
  return (
    <div className={cn(surface, "min-h-[30rem] flex-wrap content-center items-center justify-center gap-x-3 gap-y-4 p-6")}>
      <LikeButton liked={liked} onLikedChange={setLiked} count={128 + Number(liked)} />
      <FlipButton on={follow} onChange={setFollow} offLabel={<><Bell aria-hidden="true" />Follow</>} onLabel={<><Check aria-hidden="true" />Following</>} />
      <RollButton label="Start a project" hoverLabel="Let’s make it" icon={<ArrowRight aria-hidden="true" />} />
      <QuantityButton value={bag} onValueChange={setBag} label="Add to bag" itemName="prints" max={12} />
      <div className="-my-4"><DustButton label={saved ? "Saved" : "Save"} onClick={() => setSaved(!saved)} /></div>
      <div className="-my-4"><MagneticButton><Plus aria-hidden="true" />Come closer</MagneticButton></div>
    </div>
  )
}

const fan = [
  { material: "titanium", bank: "Halden", number: "5310 4427 0918 6620", expires: "09/31", kind: "debit", at: "-translate-x-[36%] translate-y-[12%] -rotate-[14deg] group-hover/fan:-translate-x-[52%] group-hover/fan:-rotate-[18deg]" },
  { material: "foil", bank: "Opaline", number: "3790 5562 1084 7731", expires: "06/32", kind: "travel", at: "-translate-y-[4%] -rotate-[2deg] group-hover/fan:-translate-y-[14%]" },
  { material: "gloss", bank: "Ember", number: "6218 0043 9571 2286", expires: "11/29", kind: "debit", at: "translate-x-[36%] translate-y-[12%] rotate-[11deg] group-hover/fan:translate-x-[52%] group-hover/fan:rotate-[15deg]" },
] as const

function CardFan() {
  return (
    <div className={cn(surface, "group/fan min-h-[30rem] items-center justify-center")}>
      <div className="-mt-[4%] grid w-[52%] max-w-[23rem] place-items-center sm:w-[58%]">
        {fan.map(({ at, ...card }) => (
          <div key={card.bank} className={cn("w-full transition-transform duration-[900ms] ease-spring [grid-area:1/1] motion-reduce:transition-none", at)}><BankCard {...card} holder="Asha Rao" /></div>
        ))}
      </div>
    </div>
  )
}

const team: CrewMember[] = [
  { id: "1", name: "Scout", task: "Reading 24 customer interviews", status: "running" },
  { id: "2", name: "Mason", task: "Building the pricing page", status: "running" },
  { id: "3", name: "Quill", task: "Which headline should I use?", status: "waiting" },
  { id: "4", name: "Pixel", task: "Checks every screen once Mason is done", status: "queued" },
]
function Team() {
  return <div className={cn(surface, "p-4 sm:p-10 lg:p-14")}><Crew members={team} className="w-full" /></div>
}
