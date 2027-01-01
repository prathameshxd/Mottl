import * as React from "react"
import { ArrowRight, Bell, Check, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Crew, type CrewMember } from "@/registry/agentic/ui/crew"
import { DoodleAvatar } from "@/registry/avatars/ui/doodle-avatar"
import { EngravedAvatar } from "@/registry/avatars/ui/engraved-avatar"
import { NoodleAvatar } from "@/registry/avatars/ui/noodle-avatar"
import { SlotAvatar } from "@/registry/avatars/ui/slot-avatar"
import { DominoBars } from "@/registry/empty/ui/domino-bars"
import { LightCart } from "@/registry/empty/ui/light-cart"
import { LoosePage } from "@/registry/empty/ui/loose-page"
import { DustButton } from "@/registry/buttons/ui/dust-button"
import { FlipButton } from "@/registry/buttons/ui/flip-button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { MagneticButton } from "@/registry/buttons/ui/magnetic-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { RollButton } from "@/registry/buttons/ui/roll-button"
import { Signature } from "@/registry/inputs/ui/signature"
import { Slider } from "@/registry/inputs/ui/slider"
import { StarRating } from "@/registry/inputs/ui/star-rating"
import { PaidDots } from "@/registry/mobile/ui/paid-dots"
import { PaidReceipt } from "@/registry/mobile/ui/paid-receipt"
import { Phone } from "../../mobile-components/src/phone"
import { JuggleDemo } from "../../cards-carousels/src/demos"
import { HonestTypingDemo, QueuePollDemo, SqueezeNoteDemo } from "../../chat/src/demos"
import { DayClockDemo, LineChartDemo, LiveLineDemo } from "../../charts-data/src/demos"
import { DustMothDemo, StepwellDemo } from "../../illustrations/src/demos"
import { UncurlDemo, WordGhostsDemo } from "../../loaders/src/demos"
import { DockDemo, FolderTabsDemo } from "../../menus-popups/src/demos"
import { community, contributors } from "./community"
import { Face, useLooks } from "./face"
import { to } from "./go"
import { packages } from "./packages"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
const surface = "flex min-w-0 flex-1 overflow-hidden rounded-[2rem] bg-muted dark:bg-card"

/** Every package has a door: a few of its parts to play with, and one way in. */
const covers: { id: string; className: string; Cover: React.ComponentType }[] = [
  { id: "mobile", className: "lg:col-span-7", Cover: Thumbs },
  { id: "buttons", className: "lg:col-span-5", Cover: ButtonPile },
  { id: "inputs", className: "lg:col-span-5", Cover: Desk },
  { id: "cards", className: "lg:col-span-7", Cover: Prints },
  { id: "charts", className: "lg:col-span-12", Cover: Dials },
  { id: "loaders", className: "lg:col-span-12", Cover: Waits },
  { id: "menus", className: "lg:col-span-12", Cover: Around },
  { id: "avatars", className: "lg:col-span-12", Cover: Crowd },
  { id: "empty", className: "lg:col-span-12", Cover: Nothing },
  { id: "illustrations", className: "lg:col-span-12", Cover: Scenes },
  { id: "chat", className: "lg:col-span-12", Cover: Talk },
  { id: "agentic", className: "lg:col-span-12", Cover: Team },
]

export function Doors() {
  return (
    <ul className="grid gap-x-4 gap-y-14 lg:grid-cols-12 lg:gap-y-20">
      {covers.map(({ id, className, Cover }) => <Door key={id} id={id} className={className}><Cover /></Door>)}
      <CommunityDoor />
    </ul>
  )
}

function Door({ id, className, children }: { id: string; className: string; children: React.ReactNode }) {
  const pack = packages.find((p) => p.id === id)!
  return (
    <li className={cn("flex min-w-0 flex-col", className)}>
      {children}
      <a href={to(id)} className={cn("group mt-4 flex items-end gap-x-6 gap-y-4 rounded-2xl p-2 max-sm:flex-col max-sm:items-stretch", ring)}>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[2rem] font-semibold leading-none tracking-[-0.035em] lg:text-[2.5rem]">{pack.name}</span>
          <span className="mt-2.5 block max-w-[46ch] text-pretty text-[17px] leading-snug text-muted-foreground">{pack.text}</span>
        </span>
        <span className="inline-flex h-13 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-foreground transition-[scale] duration-500 ease-bounce group-hover:scale-[1.04] group-active:scale-95 motion-reduce:transition-none">
          {pack.items.length === 2 ? "Open both" : `Open all ${pack.items.length}`}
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

/** A card for a guest book: rate it, turn it up, sign it. */
function Desk() {
  const [stars, setStars] = React.useState(4)
  const [heat, setHeat] = React.useState(64)
  return (
    <div style={{ background: "#cfe8f8", color: "#0b2540", "--background": "#cfe8f8", "--foreground": "#0b2540", "--muted-foreground": "#0b2540" } as React.CSSProperties} className="flex min-h-[30rem] flex-1 flex-col items-center justify-between gap-6 rounded-[2rem] px-6 pb-8 pt-12 sm:px-12">
      <StarRating label="Rate the view" value={stars} onValueChange={setStars} words={["Clouds", "More clouds", "Some sky", "Lovely", "Cancel everything"]} />
      <Slider label="Blinds" value={heat} onValueChange={setHeat} ticks={45} format={(v) => `${v}%`} className="max-w-md" />
      <Signature label="Sign the guest book" ink="#1b2a9b" className="w-full max-w-md" />
    </div>
  )
}
/** A ring that opens into a bar, and a note whose words slide into place. */
function Waits() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="flex min-w-0 lg:col-span-5"><UncurlDemo /></div>
      <div className="hidden min-w-0 lg:col-span-7 lg:flex"><WordGhostsDemo /></div>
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

function Prints() {
  return <div className="flex min-w-0 flex-1"><JuggleDemo /></div>
}

/** Three of each set, all alive. They look at the pointer. */
const crowd = [DoodleAvatar, SlotAvatar, EngravedAvatar, NoodleAvatar, SlotAvatar, NoodleAvatar, DoodleAvatar, EngravedAvatar, EngravedAvatar, DoodleAvatar, NoodleAvatar, SlotAvatar]
const names = ["Ines", "Lucia", "Zoe", "Kofi", "Goran", "Priya", "Aarav", "Omar", "Ivo", "Yuki", "Jaya", "Tom"]
function Crowd() {
  return (
    <div aria-hidden="true" className={cn(surface, "grid grid-cols-3 gap-x-5 gap-y-9 px-5 pb-8 pt-14 sm:grid-cols-4 sm:gap-x-8 sm:gap-y-14 sm:px-10 sm:pb-12 sm:pt-20 lg:grid-cols-6 lg:px-14 lg:pb-16")}>
      {crowd.map((Avatar, i) => <Avatar key={i} name={names[i]} label="" className="block aspect-square size-auto w-full" />)}
    </div>
  )
}

/** Three of the plain ones. Phones get the first two. */
function Nothing() {
  return (
    <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <LightCart currency="₹" />
      <DominoBars />
      <LoosePage path="/not-here" className="max-lg:hidden" />
    </div>
  )
}

/** Both pictures. Phones get the first. */
function Scenes() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex min-w-0"><StepwellDemo /></div>
      <div className="flex min-w-0 max-lg:hidden"><DustMothDemo /></div>
    </div>
  )
}

/** Three you can use where they stand. Phones get the first. */
function Talk() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="flex min-w-0"><HonestTypingDemo /></div>
      <div className="flex min-w-0 max-sm:hidden"><QueuePollDemo /></div>
      <div className="flex min-w-0 max-lg:hidden"><SqueezeNoteDemo /></div>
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

/** The people who sent something in, and seats for the next ones. An empty seat shows a passing face under a pointer. */
function CommunityDoor() {
  const box = useLooks()
  const [passing, setPassing] = React.useState<Record<number, string>>({})
  const seats = Math.max(6, Math.min(12, Math.ceil((contributors.length + 1) / 6) * 6))
  return (
    <li className="flex min-w-0 flex-col lg:col-span-12">
      <div ref={box} aria-hidden="true" style={{ "--face-empty": "rgb(33 18 79 / 0.1)" } as React.CSSProperties} className="grid grid-cols-3 gap-3 rounded-[2rem] bg-[#d9ccff] p-5 text-[#21124f] sm:grid-cols-6 sm:gap-4 sm:p-8 lg:gap-6 lg:p-14">
        {Array.from({ length: seats }, (_, i) => (
          <span
            key={i}
            data-face=""
            onPointerEnter={() => contributors[i] || setPassing((p) => ({ ...p, [i]: `${i}-${Math.random()}` }))}
            onPointerLeave={() => setPassing((p) => ({ ...p, [i]: "" }))}
            className="block"
          >
            <Face handle={contributors[i]?.handle ?? passing[i] ?? ""} />
          </span>
        ))}
      </div>
      <a href={to(community.id)} className={cn("group mt-4 flex items-end gap-x-6 gap-y-4 rounded-2xl p-2 max-sm:flex-col max-sm:items-stretch", ring)}>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[2rem] font-semibold leading-none tracking-[-0.035em] lg:text-[2.5rem]">{community.name}</span>
          <span className="mt-2.5 block max-w-[46ch] text-pretty text-[17px] leading-snug text-muted-foreground">{community.items.length ? community.text : "Components made by people who use Mottl. Nobody has sent one yet, so the first seat is yours to take."}</span>
        </span>
        <span className="inline-flex h-13 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-foreground transition-[scale] duration-500 ease-bounce group-hover:scale-[1.04] group-active:scale-95 motion-reduce:transition-none">
          {community.items.length ? `Open ${community.items.length === 1 ? "it" : `all ${community.items.length}`}` : "Submit a component"}
          <ArrowRight aria-hidden="true" className="size-[18px] transition-transform duration-500 ease-spring group-hover:translate-x-1 motion-reduce:transition-none" />
        </span>
      </a>
    </li>
  )
}
