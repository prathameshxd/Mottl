import * as React from "react"
import { Bike, Bookmark, Compass, House, Music2, Plane, User } from "lucide-react"

import { cn } from "@/lib/utils"
import { DripTabs } from "@/registry/mobile/ui/drip-tabs"
import { LiquidSheet } from "@/registry/mobile/ui/liquid-sheet"
import { Marbles } from "@/registry/mobile/ui/marbles"
import { Peel } from "@/registry/mobile/ui/peel"
import { RotaryDial } from "@/registry/mobile/ui/rotary-dial"
import { SlingshotRefresh } from "@/registry/mobile/ui/slingshot-refresh"
import { TapeMeasure } from "@/registry/mobile/ui/tape-measure"
import { TearTicket } from "@/registry/mobile/ui/tear-ticket"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"
import { SmallButton } from "./site"

function Stage({ children, note, className }: { children: React.ReactNode; note?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate flex min-h-[34rem] min-w-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-muted p-4 sm:p-8 dark:bg-card", className)}>
      {children}
      {note ? <div role="status" className="mt-6 text-balance text-center text-[15px] text-muted-foreground">{note}</div> : null}
    </div>
  )
}

/** A phone to try things in. The components work the same without it. */
export function Phone({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="w-full max-w-[19.5rem] rounded-[3rem] bg-neutral-950 p-2 shadow-[0_40px_70px_-40px_rgb(0_0_0/0.8)] ring-1 ring-white/15">
      <div className={cn("relative isolate h-[36rem] overflow-hidden rounded-[2.5rem] bg-background text-foreground", className)}>{children}</div>
    </div>
  )
}

export function LiquidSheetDemo() {
  const [open, setOpen] = React.useState(true)
  const [ride, setRide] = React.useState("Bike")
  return (
    <Stage>
      <Phone className="bg-[#0b5cff]">
        <div aria-hidden="true" className="absolute inset-0 text-white/35 [background-image:radial-gradient(circle,currentColor_1.4px,transparent_1.9px)] [background-size:14px_14px] [mask-image:linear-gradient(#000,transparent_80%)]" />
        <div className="relative px-6 pt-14 text-white">
          <p className="text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.04em]">Where to, Asha?</p>
          <button type="button" onClick={() => setOpen(true)} className="mt-6 min-h-12 rounded-full bg-white px-6 font-semibold text-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b5cff]">Pick a ride</button>
        </div>
        <LiquidSheet open={open} onOpenChange={setOpen} title="Pick a ride">
          <div className="grid gap-2">
            {[["Bike", "4 min away", <Bike key="b" />], ["Plane", "Gate 12, at noon", <Plane key="p" />]].map(([name, text, icon]) => (
              <button key={String(name)} type="button" aria-pressed={ride === name} onClick={() => setRide(String(name))} className="flex min-h-16 items-center gap-4 rounded-2xl bg-muted px-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-primary aria-pressed:text-primary-foreground [&_svg]:size-6">
                {icon}<span><span className="block font-semibold">{name}</span><span className="block text-sm opacity-75">{text}</span></span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-muted-foreground">Drag the edge down slowly</p>
        </LiquidSheet>
      </Phone>
    </Stage>
  )
}

const tabs = [
  { id: "home", label: "Home", icon: <House /> },
  { id: "explore", label: "Explore", icon: <Compass /> },
  { id: "music", label: "Music", icon: <Music2 /> },
  { id: "saved", label: "Saved", icon: <Bookmark /> },
  { id: "you", label: "You", icon: <User /> },
]
const scenes: Record<string, PhotoId> = { home: "noon-stairs", explore: "small-in-the-frame", music: "blurred-step", saved: "dark-oranges", you: "yellow-knit" }
export function DripTabsDemo() {
  const [tab, setTab] = React.useState("home")
  return (
    <Stage>
      <Phone>
        <img key={tab} src={photo(scenes[tab]).src} alt="" draggable={false} style={{ objectPosition: photo(scenes[tab]).focus }} className="absolute inset-0 size-full object-cover [animation:ui-fade_400ms_both]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(0_0_0/.55),transparent_35%)]" />
        <p className="absolute left-6 top-12 text-4xl font-semibold tracking-[-0.04em] text-white">{tabs.find((t) => t.id === tab)!.label}</p>
        <DripTabs tabs={tabs} value={tab} onValueChange={setTab} aria-label="Sections" className="absolute inset-x-3 bottom-3 w-auto" />
      </Phone>
    </Stage>
  )
}

const songs: [string, string, PhotoId][] = [
  ["Slow lights", "The Halden Set", "blurred-step"], ["Orange hour", "Mira Fold", "dark-oranges"], ["Stairs", "Noon Club", "noon-stairs"], ["Red room", "Suit and Wall", "red-wall"],
  ["Long coat", "Winter Post", "long-coat"], ["Satin", "Green Apple", "green-satin"], ["Late grapes", "Still Life", "late-grapes"],
]
export function SlingshotRefreshDemo() {
  const [first, setFirst] = React.useState(0)
  const list = songs.map((_, i) => songs[(i + first) % songs.length])
  return (
    <Stage>
      <Phone>
        <SlingshotRefresh className="h-full cursor-grab active:cursor-grabbing" onRefresh={() => new Promise<void>((r) => setTimeout(() => { setFirst((n) => n + 2); r() }, 2600))}>
          <div className="min-h-full bg-background px-4 pb-6 pt-10">
            <p className="px-2 text-3xl font-semibold tracking-[-0.035em]">New today</p>
            <p className="px-2 text-muted-foreground">Pull down hard, then let go</p>
            <ul className="mt-4">
              {list.map(([name, by, id]) => (
                <li key={name} className="flex items-center gap-4 rounded-2xl p-2">
                  <img src={photo(id).src} alt="" draggable={false} style={{ objectPosition: photo(id).focus }} className="size-14 rounded-xl object-cover" />
                  <span className="min-w-0"><span className="block truncate font-semibold">{name}</span><span className="block truncate text-sm text-muted-foreground">{by}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </SlingshotRefresh>
      </Phone>
    </Stage>
  )
}

export function PeelDemo() {
  const [peeled, setPeeled] = React.useState(false)
  const top = photo("green-satin")
  return (
    <Stage note={peeled ? <SmallButton className="min-h-11 rounded-full px-5" onClick={() => setPeeled(false)}>Stick it back</SmallButton> : <span className="flex min-h-11 items-center">Take the corner and peel</span>}>
      <Peel
        peeled={peeled}
        onPeeledChange={setPeeled}
        label="Peel off the photo"
        className="aspect-[4/5] w-full max-w-[21rem]"
        under={
          <div className="flex size-full flex-col justify-between bg-[#ff5a1f] p-7 text-neutral-950">
            <span className="text-lg font-semibold">Under the photo</span>
            <span className="text-[3.4rem] font-semibold leading-[0.95] tracking-[-0.05em]">You found the good bit.</span>
          </div>
        }
      >
        <img src={top.src} alt="A woman lit in green and orange" draggable={false} style={{ objectPosition: top.focus }} className="size-full object-cover" />
      </Peel>
    </Stage>
  )
}

export function Ticket() {
  const [torn, setTorn] = React.useState(false)
  return (
    <div className="flex w-full max-w-[20rem] flex-col items-center">
      <TearTicket
        torn={torn}
        onTornChange={setTorn}
        label="Tear off the stub"
        paper="bg-[#ffd21f] text-neutral-950"
        stub={
          <div className="flex items-center justify-between px-6 pb-6 pt-5">
            <span><span className="block text-sm opacity-75">Seat</span><span className="block text-3xl font-semibold leading-none tracking-[-0.04em]">14C</span></span>
            <span aria-hidden="true" className="h-12 w-32 [background:repeating-linear-gradient(90deg,currentColor_0_2px,transparent_2px_5px,currentColor_5px_9px,transparent_9px_11px,currentColor_11px_12px,transparent_12px_16px)]" />
          </div>
        }
      >
        <div className="px-6 pb-8 pt-7">
          <p className="font-medium">Night train</p>
          <p className="mt-10 text-[3.4rem] font-semibold leading-[0.9] tracking-[-0.055em]">Mumbai<br />to Goa</p>
          <div className="mt-8 flex justify-between"><span><span className="block text-sm opacity-75">Leaves</span><span className="font-semibold">Friday, 22:05</span></span><span className="text-right"><span className="block text-sm opacity-75">Platform</span><span className="font-semibold">7</span></span></div>
        </div>
      </TearTicket>
      <div role="status" className="mt-6 text-[15px] text-muted-foreground">{torn ? <SmallButton className="min-h-11 rounded-full px-5" onClick={() => setTorn(false)}>Print another</SmallButton> : <span className="flex min-h-11 items-center">Pull the stub off</span>}</div>
    </div>
  )
}
export const TearTicketDemo = () => <Stage><Ticket /></Stage>

export function Dial() {
  const [code, setCode] = React.useState("")
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => {
    if (!open) return
    const t = setTimeout(() => { setOpen(false); setCode("") }, 2200)
    return () => clearTimeout(t)
  }, [open])
  return (
    <div className="flex w-full max-w-[19rem] flex-col items-center">
      <RotaryDial value={code} onValueChange={setCode} onComplete={() => setOpen(true)} />
      <p role="status" className="mt-6 text-center text-[15px] text-muted-foreground">{open ? "Unlocked. Any four digits work here." : "Drag a hole round to the red stop"}</p>
    </div>
  )
}
export const RotaryDialDemo = () => <Stage><Dial /></Stage>

const likes = [
  { id: "film", label: "Film", colour: "#ff7a45" }, { id: "coffee", label: "Coffee", colour: "#ffd21f" }, { id: "running", label: "Running", colour: "#7ee08a" }, { id: "jazz", label: "Jazz", colour: "#7db4ff" },
  { id: "chess", label: "Chess", colour: "#f2a6ff" }, { id: "design", label: "Design", colour: "#ff8fa8" }, { id: "food", label: "Food", colour: "#ffb224" }, { id: "surfing", label: "Surfing", colour: "#5fd8d3" }, { id: "books", label: "Books", colour: "#c4b5fd" },
  { id: "tea", label: "Tea", colour: "#b8e04a" }, { id: "maps", label: "Maps", colour: "#ff9d7a" },
]
export function Likes({ className }: { className?: string }) {
  const [value, setValue] = React.useState(["coffee", "jazz", "surfing"])
  return <Marbles items={likes} value={value} onValueChange={setValue} label="What do you like?" className={className} />
}
export function MarblesDemo() {
  return (
    <Stage className="p-0 sm:p-0">
      <p className="absolute inset-x-8 top-8 text-[2rem] font-semibold leading-tight tracking-[-0.035em]">What do you like?</p>
      <Likes className="absolute inset-0 h-full" />
    </Stage>
  )
}

export function TapeMeasureDemo() {
  const [value, setValue] = React.useState(8)
  return (
    <Stage className="min-h-[24rem]" note={value ? "Press the case to let it whip back" : "Pull the steel hook"}>
      <TapeMeasure value={value} onValueChange={setValue} className="max-w-[44rem]" />
    </Stage>
  )
}
