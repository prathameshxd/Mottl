import * as React from "react"
import { ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonLook } from "@/registry/buttons/ui/button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { ProfileCard } from "@/registry/cards/ui/profile-card"
import { PricingCard } from "@/registry/cards/ui/pricing-card"
import { EventCard } from "@/registry/cards/ui/event-card"
import { BeforeAfter } from "@/registry/cards/ui/before-after"
import { FolderCard } from "@/registry/cards/ui/folder-card"
import { Badge } from "@/registry/cards/ui/badge"
import { BankCard } from "@/registry/cards/ui/bank-card"
import { Billboard } from "@/registry/cards/ui/billboard"
import { Card, CardBody, CardButton, CardFooter, CardMedia, CardText, CardTitle } from "@/registry/cards/ui/card"
import { Coaster } from "@/registry/cards/ui/coaster"
import { Darkroom } from "@/registry/cards/ui/darkroom"
import { ExpandCard } from "@/registry/cards/ui/expand-card"
import { Halftone } from "@/registry/cards/ui/halftone"
import { Helix } from "@/registry/cards/ui/helix"
import { Juggle } from "@/registry/cards/ui/juggle"
import { Letter } from "@/registry/cards/ui/letter"
import { Magazine } from "@/registry/cards/ui/magazine"
import { PopUp } from "@/registry/cards/ui/pop-up"
import type { ReelProps } from "@/registry/cards/ui/reel-frame"
import { Slinky } from "@/registry/cards/ui/slinky"
import { Spread } from "@/registry/cards/ui/spread"
import { Wallet } from "@/registry/cards/ui/wallet"
import { photo, photos, type PhotoId } from "./photos"
import { Choice } from "./site"

// These paint their own light and water, so the website loads them only on a page that shows them.
const FoilPack = React.lazy(() => import("@/registry/cards/ui/foil-pack").then((m) => ({ default: m.FoilPack })))
const StormCard = React.lazy(() => import("@/registry/cards/ui/storm-card").then((m) => ({ default: m.StormCard })))
const BurningOffer = React.lazy(() => import("@/registry/cards/ui/burning-offer").then((m) => ({ default: m.BurningOffer })))
const LooseThread = React.lazy(() => import("@/registry/cards/ui/loose-thread").then((m) => ({ default: m.LooseThread })))
const FoldingParcel = React.lazy(() => import("@/registry/cards/ui/folding-parcel").then((m) => ({ default: m.FoldingParcel })))
const Geode = React.lazy(() => import("@/registry/cards/ui/geode").then((m) => ({ default: m.Geode })))
const ScissorStrip = React.lazy(() => import("@/registry/cards/ui/scissor-strip").then((m) => ({ default: m.ScissorStrip })))
const DiscPlayer = React.lazy(() => import("@/registry/cards/ui/disc-player").then((m) => ({ default: m.DiscPlayer })))

const rupees = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const
const Photo = ({ id }: { id: PhotoId }) => <img src={photo(id).src} alt="" draggable={false} style={{ objectPosition: photo(id).focus }} />

function Stage({ children, note, className }: { children: React.ReactNode; note?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate flex min-h-72 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-muted p-4 sm:p-8 dark:bg-card", className)}>
      {children}
      {note ? <div className="mt-6 text-center text-[15px] text-muted-foreground" role="status">{note}</div> : null}
    </div>
  )
}

const invites = ["ASHA-7Q2K", "ASHA-M4XD", "ASHA-91TR", "ASHA-K8VN", "ASHA-3WPE"]
export function FoilPackDemo() {
  const [left, setLeft] = React.useState(invites.length)
  return (
    <Stage className="min-h-[38rem]">
      <React.Suspense>
        <FoilPack name="Invites" codes={invites} left={left} onLeftChange={setLeft} />
        <button type="button" onClick={() => setLeft(invites.length)} className={cn("mt-1 min-h-11 rounded-lg px-3 text-[15px] text-muted-foreground outline-none transition-opacity hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", left === invites.length && "invisible")}>New pack</button>
      </React.Suspense>
    </Stage>
  )
}

/** A made up day in the rains. */
const julyDay = ([
  [5, 25, "Clear", 0.12, 0], [6, 25, "Sunrise", 0.3, 0], [8, 27, "Sunny", 0.3, 0], [10, 29, "Sunny", 0.34, 0], [12, 31, "Some cloud", 0.55, 0], [13, 31, "Cloudy", 0.85, 0.06],
  [14, 29, "Light rain", 0.95, 0.35], [15, 27, "Heavy rain", 1, 0.8], [16, 25, "Thunderstorm", 1, 1, 1], [17, 25, "Thunderstorm", 1, 0.9, 0.8], [18, 26, "Showers", 0.72, 0.3], [19, 26, "Sunset", 0.5, 0.05], [21, 25, "Clear night", 0.24, 0], [23, 24, "Clear night", 0.1, 0],
] as const).map(([at, degrees, sky, cloud, rain, thunder = 0]) => ({ label: `${at % 12 || 12} ${at < 12 ? "am" : "pm"}`, degrees, sky, cloud, rain, thunder, clock: at === 19 ? 18.5 : at === 18 ? 17.6 : at }))
export function StormCardDemo() {
  const [hour, setHour] = React.useState(7)
  return (
    <Stage className="min-h-[38rem]">
      <React.Suspense><StormCard place="Kalyan" hours={julyDay} value={hour} onValueChange={setHour} /></React.Suspense>
    </Stage>
  )
}

export function BurningOfferDemo() {
  const [lit, setLit] = React.useState<number | null>(null)
  const [state, setState] = React.useState<"burning" | "kept" | "gone">("burning")
  const place = React.useRef<HTMLDivElement>(null)
  // It is lit when you get to it, a few seconds into its minute, so nobody finds only the ash.
  React.useEffect(() => {
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setLit(Date.now() - 5000)
      watch.disconnect()
    }, { threshold: 0.35 })
    watch.observe(place.current!)
    return () => watch.disconnect()
  }, [])
  return (
    <Stage className="min-h-[38rem]">
      <div ref={place} className="w-full max-w-[25rem] rounded-[2.25rem] bg-[#161413]" style={{ aspectRatio: "4 / 5" }}>
        {lit && (
          <React.Suspense>
            <BurningOffer
              key={lit}
              name="Three nights by the sea"
              price="₹8,900"
              was="₹14,500"
              image={photo("one-swimmer").src}
              startsAt={lit}
              endsAt={lit + 60000}
              kept={state === "kept"}
              onKeep={() => setState("kept")}
              onEnd={() => setState("gone")}
            />
          </React.Suspense>
        )}
      </div>
      <button
        type="button"
        onClick={() => { setLit(Date.now() - 3000); setState("burning") }}
        className={cn(buttonLook({ variant: "soft" }), "mt-5 transition-opacity", state === "burning" && "invisible opacity-0")}
      >
        Light it again
      </button>
    </Stage>
  )
}

/** The button that starts a demo again. It keeps its place, so nothing moves when it comes. */
function Again({ show, onClick, children }: { show: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn(buttonLook({ variant: "soft" }), "relative z-10 mt-5 transition-opacity", !show && "invisible opacity-0")}>
      {children}
    </button>
  )
}

export function LooseThreadDemo() {
  const [round, setRound] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  const [claimed, setClaimed] = React.useState(false)
  return (
    <Stage className="min-h-[40rem]">
      <div className="w-full max-w-[22rem]" style={{ aspectRatio: "380 / 470" }}>
        <React.Suspense>
          <LooseThread key={round} onOpen={() => setOpen(true)}>
            <div className="flex size-full flex-col justify-between bg-[#1f3fd6] p-7 text-white">
              <p className="text-lg font-semibold">For your first order</p>
              <div>
                <p className="text-[4.5rem] font-semibold leading-none tracking-tighter">₹500</p>
                <p className="mt-1 text-2xl font-semibold">off, just for you</p>
                <button type="button" onClick={() => setClaimed(true)} className="mt-6 min-h-12 w-full rounded-full bg-white font-semibold text-[#1733b8] outline-none transition-[scale] duration-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1f3fd6] active:scale-[0.97] motion-reduce:transition-none">
                  {claimed ? "Added to your basket" : "Use it now"}
                </button>
              </div>
            </div>
          </LooseThread>
        </React.Suspense>
      </div>
      <Again show={open} onClick={() => { setRound(round + 1); setOpen(false); setClaimed(false) }}>Knit it again</Again>
    </Stage>
  )
}

export function FoldingParcelDemo() {
  const [placed, setPlaced] = React.useState(false)
  return (
    <Stage className="min-h-[36rem]">
      <div className="w-full max-w-[25rem]" style={{ aspectRatio: "400 / 426" }}>
        <React.Suspense>
          <FoldingParcel total="₹3,480" name="Asha Rao" address={["14 Lake View Road", "Kalyan 421301"]} code="MTL 2048 7716" placed={placed} onPlace={() => setPlaced(true)} />
        </React.Suspense>
      </div>
      <Again show={placed} onClick={() => setPlaced(false)}>Unfold it</Again>
    </Stage>
  )
}

export function GeodeDemo() {
  const [round, setRound] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  return (
    <Stage className="min-h-[36rem]">
      <div className="w-full max-w-[25rem]" style={{ aspectRatio: "400 / 440" }}>
        <React.Suspense>
          <Geode key={round} onOpen={() => setOpen(true)}>
            <p className="text-[3.25rem] font-semibold leading-none tracking-tighter [text-shadow:0_2px_16px_rgb(0_20_16/0.9),0_0_3px_rgb(0_20_16/0.6)]">365 days</p>
            <p className="mt-2 text-lg font-semibold [text-shadow:0_1px_10px_rgb(0_20_16/1),0_0_3px_rgb(0_20_16/0.8)]">You never missed one</p>
          </Geode>
        </React.Suspense>
      </div>
      <Again show={open} onClick={() => { setRound(round + 1); setOpen(false) }}>Another rock</Again>
    </Stage>
  )
}

const monthly = [
  { id: "film", name: "Film club", price: 649, note: "Renews 4 Jan" },
  { id: "gym", name: "Gym", price: 1499, note: "Renews 9 Jan" },
  { id: "cloud", name: "Cloud box", price: 130, note: "Renews 12 Jan" },
  { id: "music", name: "Music", price: 119, note: "Renews 15 Jan" },
  { id: "news", name: "Daily news", price: 299, note: "Renews 21 Jan" },
]
const inRupees = (amount: number) => amount.toLocaleString("en-IN", rupees)
export function ScissorStripDemo() {
  const [cut, setCut] = React.useState<string[]>([])
  return (
    <Stage className="min-h-[36rem]">
      <div className="w-full max-w-[25rem] rounded-[2.25rem] bg-[#23477f]" style={{ aspectRatio: "4 / 5" }}>
        <React.Suspense>
          <ScissorStrip items={monthly} cut={cut} onCutChange={setCut} format={inRupees} />
        </React.Suspense>
      </div>
    </Stage>
  )
}

const songs = [
  { title: "Long Way Down", artist: "Marigold Hours", seconds: 214, print: { ink: "#1f2fe0", text: "Long Way Down", pattern: "sun" } },
  { title: "Paper Umbrella", artist: "Nila Dey", seconds: 187, print: { ink: "#ff4b2b", text: "Paper Umbrella", pattern: "petals" } },
  { title: "Second Platform", artist: "The Late Locals", seconds: 246, print: { ink: "#111318", text: "Second Platform", pattern: "stripes" } },
] as const
export function DiscPlayerDemo() {
  return (
    <Stage className="min-h-[38rem]">
      <React.Suspense><DiscPlayer tracks={songs.map((s) => ({ ...s }))} /></React.Suspense>
    </Stage>
  )
}

const cards = {
  titanium: { bank: "Halden", holder: "Asha Rao", number: "5310 4427 0918 6620", expires: "09/31", kind: "debit" },
  matte: { bank: "Noctua", holder: "Asha Rao", number: "4026 7718 3305 9142", expires: "02/30", kind: "credit" },
  gloss: { bank: "Ember", holder: "Asha Rao", number: "6218 0043 9571 2286", expires: "11/29", kind: "debit" },
  foil: { bank: "Opaline", holder: "Asha Rao", number: "3790 5562 1084 7731", expires: "06/32", kind: "travel" },
} as const

/** Sample prices. These photos are not for sale. */
const price = (id: PhotoId) => ({ "shadow-play": 2400, "noon-stairs": 1800, "red-wall": 2100, "small-in-the-frame": 1800, "dark-oranges": 2400 } as Partial<Record<PhotoId, number>>)[id] ?? 1800

export function WalletDemo() {
  const [value, setValue] = React.useState<string | null>(null)
  return (
    <Stage note={value ? "Tap it again to put it back." : "Tap a card."}>
      <Wallet
        className="max-w-[21rem]"
        value={value}
        onValueChange={setValue}
        items={(["foil", "gloss", "titanium", "matte"] as const).map((m) => ({ id: m, label: `${cards[m].bank} ${cards[m].kind} card`, content: <BankCard material={m} {...cards[m]} /> }))}
      />
    </Stage>
  )
}

function PrintCard({ id }: { id: PhotoId }) {
  const p = photo(id)
  const [liked, setLiked] = React.useState(false)
  return (
    <Card>
      <CardMedia><Photo id={id} /></CardMedia>
      <CardBody>
        <CardTitle><CardButton onClick={() => {}}>{p.title}</CardButton></CardTitle>
        <CardText>{p.text}</CardText>
      </CardBody>
      <CardFooter>
        <span className="pl-2 text-lg font-semibold">₹{price(id).toLocaleString("en-IN")}</span>
        <LikeButton liked={liked} onLikedChange={setLiked} label={`Save ${p.title}`} className="size-12" />
      </CardFooter>
    </Card>
  )
}

export function CardDemo() {
  return (
    <Stage className="py-10">
      <div className="grid w-full max-w-4xl gap-5 *:last:hidden sm:grid-cols-2 sm:*:last:flex lg:grid-cols-3">
        {photos.card.map((id) => <PrintCard key={id} id={id} />)}
        <Card className="bg-primary p-7 text-primary-foreground max-lg:hidden!">
          <h3 className="text-3xl font-semibold leading-[1.1] tracking-[-0.03em]">Free framing on three or more</h3>
          <p className="mt-3 text-pretty">Oak, black or white. We choose the glass.</p>
          <a href="#cards-expand-card" className={buttonLook({ variant: "outline", size: "lg" }, "mt-auto self-start")}>Pick a frame<ArrowRight aria-hidden="true" /></a>
        </Card>
      </div>
    </Stage>
  )
}

function PrintDetail({ id }: { id: PhotoId }) {
  const p = photo(id)
  const [size, setSize] = React.useState<"A4" | "A3" | "A2">("A4")
  const [n, setN] = React.useState(0)
  const each = price(id) + { A4: 0, A3: 900, A2: 2200 }[size]
  return (
    <div className="flex flex-col gap-5">
      <p className="text-pretty text-[17px] leading-relaxed">{p.long}</p>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted p-2 pl-4">
        <span className="font-medium">Size</span>
        <Choice label="Size" options={["A4", "A3", "A2"]} value={size} onChange={setSize} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <RollingNumber value={each * Math.max(1, n)} format={rupees} locale="en-IN" className="text-3xl font-semibold tracking-[-0.02em]" />
        <QuantityButton value={n} onValueChange={setN} label="Add to bag" itemName={p.title} />
      </div>
    </div>
  )
}

export function ExpandCardDemo() {
  return (
    <Stage className="p-4 sm:p-6">
      <div className="grid w-full grid-cols-2 gap-3 max-lg:*:last:hidden sm:gap-4 lg:grid-cols-3">
        {photos.expand.map((id) => (
          <ExpandCard key={id} title={photo(id).title} subtitle={`₹${price(id).toLocaleString("en-IN")}`} media={<Photo id={id} />}>
            <PrintDetail id={id} />
          </ExpandCard>
        ))}
      </div>
    </Stage>
  )
}

export function SpreadDemo() {
  const [value, setValue] = React.useState<string>(photos.spread[2])
  return (
    <Spread
      label="Stories"
      value={value}
      onValueChange={setValue}
      items={photos.spread.map((id) => ({ id, title: photo(id).title, text: photo(id).text, media: <Photo id={id} /> }))}
    />
  )
}

const withMedia = (ids: readonly PhotoId[]) => ids.map((id) => ({ id, title: photo(id).title, media: <Photo id={id} /> }))

export function CoasterDemo() {
  const [value, setValue] = React.useState<string>(photos.coaster[0])
  return <Coaster label="Prints" value={value} onValueChange={setValue} items={withMedia(photos.coaster)} />
}

export function SlinkyDemo() {
  const [value, setValue] = React.useState<string>(photos.slinky[0])
  return <Slinky label="Prints" value={value} onValueChange={setValue} items={withMedia(photos.slinky)} />
}

export function JuggleDemo() {
  const [value, setValue] = React.useState<string>(photos.juggle[0])
  return <Juggle label="Prints" value={value} onValueChange={setValue} items={withMedia(photos.juggle)} />
}

export function BillboardDemo() {
  const [value, setValue] = React.useState<string>(photos.billboard[0])
  return (
    <Stage className="justify-end pb-0! pt-14">
      <Billboard
        className="max-w-[56rem]"
        label="Posters"
        value={value}
        onValueChange={setValue}
        items={photos.billboard.map((id) => ({ id, title: photo(id).title, src: photo(id).src, focus: photo(id).focus }))}
      />
    </Stage>
  )
}

export function DarkroomDemo() {
  const [value, setValue] = React.useState<string>(photos.darkroom[0])
  return <Darkroom label="Prints" value={value} onValueChange={setValue} items={withMedia(photos.darkroom)} />
}

export function HalftoneDemo() {
  const [value, setValue] = React.useState<string>(photos.halftone[0])
  const focus: Partial<Record<PhotoId, [number, number]>> = { "red-wall": [0.5, 0.2], "yellow-knit": [0.5, 0.3], "green-satin": [0.5, 0.3] }
  return <Halftone className="lg:aspect-auto lg:min-h-[26rem] lg:flex-1" label="Portraits" value={value} onValueChange={setValue} items={photos.halftone.map((id) => ({ id, title: photo(id).title, src: photo(id).src, focus: focus[id] }))} />
}

export function HelixDemo() {
  const [value, setValue] = React.useState<string>(photos.helix[0])
  return <Helix className="bg-muted dark:bg-card" label="Prints" value={value} onValueChange={setValue} items={withMedia(photos.helix)} />
}

// The three with real 3D scenes. The website loads them only on a page that shows them.
const CubeWall = React.lazy(() => import("@/registry/cards/ui/cube-wall").then((m) => ({ default: m.CubeWall })))
const Pillows = React.lazy(() => import("@/registry/cards/ui/pillows").then((m) => ({ default: m.Pillows })))
const Ribbon = React.lazy(() => import("@/registry/cards/ui/ribbon").then((m) => ({ default: m.Ribbon })))
function ReelDemo({ of: Carousel, ids }: { of: React.ComponentType<ReelProps>; ids: readonly PhotoId[] }) {
  const [value, setValue] = React.useState<string>(ids[0])
  return (
    <React.Suspense fallback={<div className="h-[30rem] rounded-[2rem] bg-muted sm:h-[38rem] dark:bg-card" />}>
      <Carousel label="Prints" value={value} onValueChange={setValue} items={ids.map((id) => ({ id, title: photo(id).title, src: photo(id).src, focus: photo(id).focus }))} />
    </React.Suspense>
  )
}
export const CubeWallDemo = () => <ReelDemo of={CubeWall} ids={photos.cubes} />
export const PillowsDemo = () => <ReelDemo of={Pillows} ids={photos.pillows} />
export const RibbonDemo = () => <ReelDemo of={Ribbon} ids={photos.ribbon} />

const Full = ({ id }: { id: PhotoId }) => <span className="absolute inset-0 [&>img]:size-full [&>img]:object-cover"><Photo id={id} /></span>
/** The pages of a made up magazine. Sizes follow the page's width. */
const issue = [
  {
    id: "cover",
    title: "Front cover",
    content: (
      <span className="absolute inset-0 text-[#fff6ea]">
        <Full id="red-wall" />
        <span className="absolute inset-x-[6cqw] top-[2cqw] text-center text-[33cqw] font-semibold leading-none tracking-[-0.07em]">plain</span>
        <span className="absolute bottom-[6cqw] left-[7cqw] text-[5cqw] font-medium leading-[1.2]">Issue 12<br />One colour at a time</span>
      </span>
    ),
  },
  { id: "one", title: "Wide stripes, a photograph", content: <Full id="wide-stripes" /> },
  {
    id: "two",
    title: "The loud issue, an essay",
    content: (
      <span className="absolute inset-0 flex flex-col bg-[#f7f4ee] p-[9cqw] text-[#1b1a18]">
        <span className="text-[19cqw] font-semibold leading-[0.86] tracking-[-0.06em]">Wear it louder</span>
        <span className="mt-auto columns-2 gap-[6cqw] text-[3.7cqw] leading-[1.5]">Stripes were for sailors, then for prisoners, then for bankers. Now they are for anyone who has somewhere to be. We asked six people to wear only one pattern for a week. Nobody blended in. Two of them bought more.</span>
      </span>
    ),
  },
  {
    id: "three",
    title: "Tomatoes, a recipe",
    content: (
      <span className="absolute inset-0 bg-[#d8391f] text-[#fff3e6]">
        <span className="absolute inset-x-[9cqw] top-[9cqw] aspect-square overflow-hidden rounded-full [&>img]:size-full [&>img]:object-cover"><Photo id="tomatoes-uncut" /></span>
        <span className="absolute inset-x-[9cqw] bottom-[8cqw] text-[6cqw] font-medium leading-[1.2]">Salt them early. Wait ten minutes. That is the recipe.</span>
      </span>
    ),
  },
  { id: "four", title: "Shadow play, a photograph", content: <Full id="shadow-play" /> },
  {
    id: "five",
    title: "Four in the afternoon, an essay",
    content: (
      <span className="absolute inset-0 flex flex-col justify-between bg-[#efc39c] p-[9cqw] text-[#2a1408]">
        <span className="text-[4cqw] leading-[1.5]">At four the sun is low enough to draw with. Put a hand up. That is your sundial, your hat and your portrait.</span>
        <span className="text-[24cqw] font-semibold leading-[0.84] tracking-[-0.07em]">4 in the after noon</span>
      </span>
    ),
  },
  { id: "six", title: "Yellow knit, a photograph", content: <Full id="yellow-knit" /> },
  {
    id: "back",
    title: "Back cover",
    content: (
      <span className="absolute inset-0 bg-[#c02a12] text-[#fff6ea]">
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[13cqw] font-semibold leading-[0.95] tracking-[-0.05em]">See you<br />next month</span>
      </span>
    ),
  },
]

export function MagazineDemo() {
  const [value, setValue] = React.useState(0)
  return (
    <Stage className="overflow-hidden px-3 py-16 sm:py-24">
      <Magazine className="max-w-[46rem]" label="Plain, issue 12" pages={issue} value={value} onValueChange={setValue} />
    </Stage>
  )
}

const Paper = ({ d, fill, box = "0 0 400 200" }: { d: string; fill: string; box?: string }) => <svg viewBox={box}><path d={d} fill={fill} /></svg>
const pine = (x: number, y: number, k: number) => `M${x} ${y - 78 * k}L${x + 15 * k} ${y - 50 * k}H${x + 8 * k}L${x + 22 * k} ${y - 26 * k}H${x + 11 * k}L${x + 28 * k} ${y}H${x - 28 * k}L${x - 11 * k} ${y - 26 * k}H${x - 22 * k}L${x - 8 * k} ${y - 50 * k}H${x - 15 * k}Z`

export function PopUpDemo() {
  const [open, setOpen] = React.useState(false)
  return (
    <Stage className="py-8" note={open ? "Tap to fold it away." : "Tap the card."}>
      <PopUp
        className="max-w-[30rem]"
        label="A card with a cabin in it"
        open={open}
        onOpenChange={setOpen}
        cover={
          <span className="absolute inset-0 bg-[#e4472b] text-[#fff1dc]">
            <svg viewBox="0 0 400 295" className="absolute inset-0 size-full"><circle cx="300" cy="92" r="46" fill="#ffd9a0" /><path d={`${pine(70, 300, 1.5)}${pine(136, 306, 1.05)}`} fill="#8f1f12" /></svg>
            <span className="absolute left-[6cqw] top-[6cqw] text-left text-[9.5cqw] font-semibold leading-[0.95] tracking-[-0.05em]">Wish you<br />were here</span>
          </span>
        }
        back={
          <svg viewBox="0 0 400 295" preserveAspectRatio="none" className="size-full">
            <rect width="400" height="295" fill="#f9c9a4" />
            <circle cx="262" cy="118" r="62" fill="#fff0d2" /><circle cx="262" cy="118" r="92" fill="#fff0d2" opacity="0.3" />
            <path d="M70 70q9 -11 17 0q8 -11 17 0q-9 -5 -17 4q-8 -9 -17 -4ZM118 96q7 -8 13 0q6 -8 13 0q-7 -4 -13 3q-6 -7 -13 -3Z" fill="#7c3b52" />
          </svg>
        }
        floor={
          <svg viewBox="0 0 400 295" preserveAspectRatio="none" className="size-full">
            <rect width="400" height="295" fill="#fdf3e3" />
            <path d="M0 40C90 90 110 150 190 170S330 230 400 210V130C320 150 270 110 210 90S70 20 0 0Z" fill="#a9d3dd" />
            <path d="M0 62C90 108 120 164 196 184S330 244 400 226" fill="none" stroke="#fff" strokeWidth="4" opacity="0.8" />
          </svg>
        }
        layers={[
          { id: "far", depth: 0.1, content: <Paper fill="#e58c7c" d="M0 200V96L58 44L104 88L168 18L232 92L282 58L340 104L400 62V200Z" /> },
          { id: "snow", depth: 0.11, content: <Paper fill="#fff1e2" d="M58 44L82 67L68 64L58 74L46 62L36 64ZM168 18L200 55L182 50L168 66L152 50L138 51ZM282 58L304 74L290 73L280 82L262 71Z" /> },
          { id: "mid", depth: 0.25, content: <Paper fill="#b4576a" d="M0 200V126C46 96 92 100 134 122S230 150 276 122S360 92 400 112V200Z" /> },
          { id: "trees", depth: 0.38, content: <Paper fill="#4b2f55" d={`${pine(42, 200, 1.35)}${pine(92, 200, 1.05)}${pine(318, 200, 1.2)}${pine(366, 200, 1.5)}M0 200V178H400V200Z`} /> },
          {
            id: "cabin",
            depth: 0.54,
            content: (
              <svg viewBox="0 0 400 200">
                <path d="M150 110H252V200H150Z" fill="#fff4e2" /><path d="M134 118L201 62L268 118Z" fill="#e4472b" /><path d="M228 66H244V98L228 86Z" fill="#c23620" />
                <path d="M164 128H190V152H164Z" fill="#ffc45e" /><path d="M176 128H178V152H176ZM164 139H190V141H164Z" fill="#fff4e2" /><path d="M208 134H236V200H208Z" fill="#4b2f55" /><circle cx="229" cy="168" r="2.4" fill="#ffc45e" />
              </svg>
            ),
          },
          { id: "front", depth: 0.74, content: <Paper fill="#2c1f3d" d={`${pine(24, 200, 0.95)}${pine(66, 200, 0.6)}${pine(338, 200, 0.62)}${pine(378, 200, 1.05)}M0 200V190C120 180 280 180 400 190V200Z`} /> },
        ]}
      />
    </Stage>
  )
}

export function LetterDemo() {
  const [open, setOpen] = React.useState(false)
  return (
    <Stage className="py-8" note={open ? "Tap it to seal it again." : "Break the seal."}>
      <Letter className="max-w-[25rem]" from="Asha" seal="A" open={open} onOpenChange={setOpen} lining={<Photo id="dune-line" />}>
        <p className="text-[8.4cqw] font-semibold leading-[1.02] tracking-[-0.045em]">Dinner at ours, Saturday at eight</p>
        <p className="mt-[4cqw] text-[4.2cqw] leading-[1.45]">Ravi is cooking, so eat something first. Bring nothing but a story. The gate sticks, push it hard.</p>
        <p className="mt-[4cqw] text-[4.2cqw] font-medium">Asha</p>
      </Letter>
    </Stage>
  )
}

export function BadgeDemo() {
  return (
    <Stage className="p-0! sm:p-0!">
      <Badge
        label="Dev Mehta's pass"
        strap="Field Day 2027    Field Day 2027    Field Day 2027"
        front={
          <span className="absolute inset-0 text-[#fff6ea] [&>img]:size-full [&>img]:object-cover">
            <Photo id="red-wall" />
            <span className="absolute inset-0 bg-linear-to-t from-[#5a0f04] via-[#5a0f04]/30 via-35% to-transparent to-60%" />
            <span className="absolute bottom-5 left-5 right-5"><span className="block text-[2.6rem] font-semibold leading-[0.88] tracking-[-0.05em]">Dev Mehta</span><span className="mt-2.5 block text-[15px]">Speaker, colour and type</span></span>
          </span>
        }
        back={
          <span className="absolute inset-0 flex flex-col bg-[#e8391d] p-5 pt-12 text-[#fff6ea]">
            <span className="text-[2.6rem] font-semibold leading-[0.88] tracking-[-0.05em]">Field Day</span>
            <span className="mt-auto text-[15px] leading-snug">Hall 2, Friday at 11:30<br />If found, hand it to anyone in a red cap.</span>
            <svg viewBox="0 0 120 26" aria-hidden="true" className="mt-4 h-11 w-full" preserveAspectRatio="none">{Array.from({ length: 44 }, (_, i) => <rect key={i} x={(i * 120) / 44} width={[0.9, 1.8, 1.2, 2.2][(i * i + i * 3) % 4]} height="26" fill="#fff6ea" />)}</svg>
          </span>
        }
      />
    </Stage>
  )
}

export function ProfileCardDemo() {
  const [following, setFollowing] = React.useState(false)
  return (
    <Stage>
      <ProfileCard className="max-w-[22rem]" name="Ira Sen" role="Set designer, Mumbai" portrait={<Photo id="shadow-play" />} face={[0.47, 0.45]} cover={<Photo id="blue-stairs" />} facts={[{ label: "Sets", value: "48" }, { label: "Films", value: "12" }, { label: "Followers", value: "9.4k" }]} following={following} onFollowingChange={setFollowing} />
    </Stage>
  )
}

export function PricingCardDemo() {
  return (
    <Stage className="overflow-hidden pt-6! sm:pt-8!">
      <PricingCard className="max-w-[22rem]" name="Studio" text="For teams who ship every week" price={12} features={["Every component", "Shared libraries", "Help from a person"]} action="Start with Studio" onChoose={() => {}} />
    </Stage>
  )
}

export function EventCardDemo() {
  const [going, setGoing] = React.useState(false)
  return (
    <Stage>
      <EventCard className="max-w-[22rem]" title="Records on the roof" day="14" month="February" time="Sunday, 6 pm until late" place="Terrace, 5 Hill Road" guests={[<Photo key="a" id="long-coat" />, <Photo key="b" id="yellow-knit" />, <Photo key="c" id="green-satin" />]} you={<Photo id="red-wall" />} count={38} going={going} onGoingChange={setGoing} />
    </Stage>
  )
}

export function BeforeAfterDemo() {
  return (
    <BeforeAfter
      className="aspect-[4/5] rounded-[2rem] sm:aspect-[2/1]"
      label="Compare the photo before and after the edit"
      before={<img src={photo("warm-spiral").src} alt="" draggable={false} className="brightness-[1.15] contrast-[0.72] saturate-[0.15]" />}
      after={<img src={photo("warm-spiral").src} alt="" draggable={false} className="contrast-[1.08] saturate-[1.25]" />}
    />
  )
}

export function FolderCardDemo() {
  const [open, setOpen] = React.useState(false)
  const inside: PhotoId[] = ["blue-stairs", "flamingo", "wide-stripes"]
  return <Stage><FolderCard className="max-w-[20rem]" name="Summer shoot" text="3 pictures, 2 of them good" papers={inside.map((id) => ({ id, title: photo(id).title, media: <Photo id={id} /> }))} open={open} onOpenChange={setOpen} /></Stage>
}
