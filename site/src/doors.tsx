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
import { ColorPicker } from "@/registry/inputs/ui/color-picker"
import { MoodSlider } from "@/registry/inputs/ui/mood-slider"
import { Select } from "@/registry/inputs/ui/select"
import { Switch } from "@/registry/inputs/ui/switch"
import { LevelSliderPhone, MiniPlayerPhone, WheelPickerPhone } from "../../mobile-components/src/demos"
import { DayClockDemo, LineChartDemo, LiveLineDemo } from "../../charts-data/src/demos"
import { SentenceHeroDemo } from "../../landing-sections/src/demos"
import { DockDemo, FolderTabsDemo } from "../../menus-popups/src/demos"
import { packages } from "./packages"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
const surface = "flex min-w-0 flex-1 overflow-hidden rounded-[2rem] bg-muted dark:bg-card"

/** Every package, shown by a few of its own components. With names, each component is one tap away. */
export function Doors({ names }: { names?: boolean }) {
  return (
    <ul className="grid gap-x-4 gap-y-12 lg:grid-cols-12 lg:gap-y-16">
      <Door id="mobile" names={names} className="lg:col-span-12"><Thumbs /></Door>
      <Door id="buttons" names={names} className="lg:col-span-5"><ButtonPile /></Door>
      <Door id="cards" names={names} className="lg:col-span-7"><CardFan /></Door>
      <Door id="charts" names={names} className="lg:col-span-12"><Dials /></Door>
      <Door id="sections" names={names} className="lg:col-span-12"><SentenceHeroDemo /></Door>
      <Door id="inputs" names={names} className="lg:col-span-12"><Desk /></Door>
      <Door id="menus" names={names} className="lg:col-span-12"><Around /></Door>
      <Door id="agentic" names={names} className="lg:col-span-12"><Team /></Door>
    </ul>
  )
}

/** Three phones standing on the edge of the tile, each one live. */
function Thumbs() {
  return (
    <div className="flex justify-center gap-4 overflow-hidden rounded-[2rem] bg-muted px-4 pt-10 sm:gap-8 lg:gap-12 lg:pt-16 dark:bg-card">
      <div className="-mb-36 hidden min-w-0 shrink-0 basis-[21.5rem] translate-y-14 lg:block"><WheelPickerPhone start="17" /></div>
      <div className="-mb-36 min-w-0 basis-[21.5rem]"><MiniPlayerPhone start /></div>
      <div className="-mb-36 hidden min-w-0 basis-[21.5rem] md:block lg:translate-y-14"><LevelSliderPhone /></div>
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

function Door({ id, names, className, children }: { id: string; names?: boolean; className: string; children: React.ReactNode }) {
  const pack = packages.find((p) => p.id === id)!
  return (
    <li className={cn("flex min-w-0 flex-col", className)}>
      {children}
      <a href={`#${id}`} className={cn("group mt-3 flex items-center gap-4 rounded-2xl p-2", ring)}>
        <span className="min-w-0 flex-1">
          <span className="block text-[1.7rem] font-semibold leading-tight tracking-[-0.035em]">{pack.name}</span>
          <span className="mt-0.5 block text-[17px] text-muted-foreground">{pack.items.length} components</span>
        </span>
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 ease-spring group-hover:translate-x-1 group-active:scale-90 motion-reduce:transition-none"><ArrowRight className="size-5" /></span>
      </a>
      {names ? (
        <ul aria-label={`${pack.name} list`} className="flex flex-wrap gap-x-5 px-2">
          {pack.items.map((i) => <li key={i.id}><a href={`#${id}-${i.id}`} className={cn("inline-flex min-h-11 items-center rounded-lg text-[17px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline lg:min-h-9", ring)}>{i.name}</a></li>)}
        </ul>
      ) : null}
    </li>
  )
}

/** A few inputs side by side, all of them live. */
function Desk() {
  const [colour, setColour] = React.useState("#2b50d8")
  const [mood, setMood] = React.useState(86)
  const [brew, setBrew] = React.useState("Filter")
  const [night, setNight] = React.useState(true)
  return (
    <div className="grid gap-10 rounded-[2rem] bg-muted px-5 py-10 sm:p-10 md:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr] lg:items-center lg:gap-14 lg:p-14 dark:bg-card">
      <ColorPicker label="Colour" value={colour} onValueChange={setColour} className="max-md:hidden" />
      <MoodSlider label="How are you?" value={mood} onValueChange={setMood} />
      <div className="grid justify-items-center gap-12 md:max-lg:col-span-2 md:max-lg:grid-cols-2 md:max-lg:items-center">
        <Switch look="sky" aria-label="Night" checked={night} onCheckedChange={setNight} className="my-6 scale-[1.9]" />
        <Select label="Coffee" value={brew} onValueChange={setBrew} options={["Espresso", "Moka pot", "Filter", "French press"].map((l) => ({ value: l, label: l }))} />
      </div>
    </div>
  )
}
/** Folders to pull out, and a dock to run a pointer over. */
const Around = () => (
  <div className="grid gap-4 lg:grid-cols-12">
    <div className="hidden min-w-0 lg:col-span-7 lg:flex"><FolderTabsDemo /></div>
    <div className="flex min-w-0 lg:col-span-5"><DockDemo /></div>
  </div>
)

function ButtonPile() {
  const [liked, setLiked] = React.useState(true)
  const [follow, setFollow] = React.useState(false)
  const [bag, setBag] = React.useState(2)
  const [saved, setSaved] = React.useState(false)
  return (
    <div className={cn(surface, "min-h-[24rem] flex-wrap content-center items-center justify-center gap-x-3 gap-y-4 p-6")}>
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
    <div className={cn(surface, "group/fan min-h-[24rem] items-center justify-center")}>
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
const Team = () => <div className={cn(surface, "p-4 sm:p-10 lg:p-14")}><Crew members={team} className="w-full" /></div>
