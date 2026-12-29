import * as React from "react"
import { ArrowRight, RotateCw } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonLook } from "@/registry/buttons/ui/button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { ProductCard } from "@/registry/cards/ui/product-card"
import { ProfileCard } from "@/registry/cards/ui/profile-card"
import { ArticleCard } from "@/registry/cards/ui/article-card"
import { PricingCard } from "@/registry/cards/ui/pricing-card"
import { QuoteCard } from "@/registry/cards/ui/quote-card"
import { EventCard } from "@/registry/cards/ui/event-card"
import { PlaceCard } from "@/registry/cards/ui/place-card"
import { OrderCard } from "@/registry/cards/ui/order-card"
import { BeforeAfter } from "@/registry/cards/ui/before-after"
import { StatCard } from "@/registry/cards/ui/stat-card"
import { RecipeCard } from "@/registry/cards/ui/recipe-card"
import { FolderCard } from "@/registry/cards/ui/folder-card"
import { Badge } from "@/registry/cards/ui/badge"
import { BankCard, BankChip, BankContactless, BankMark, type BankCardMaterial } from "@/registry/cards/ui/bank-card"
import { Billboard } from "@/registry/cards/ui/billboard"
import { Card, CardBody, CardButton, CardFooter, CardMedia, CardText, CardTitle } from "@/registry/cards/ui/card"
import { Darkroom } from "@/registry/cards/ui/darkroom"
import { Daylight } from "@/registry/cards/ui/daylight"
import { ExpandCard } from "@/registry/cards/ui/expand-card"
import { FoggedGlass } from "@/registry/cards/ui/fogged-glass"
import { Halftone } from "@/registry/cards/ui/halftone"
import { Helix } from "@/registry/cards/ui/helix"
import { InstantPhoto } from "@/registry/cards/ui/instant-photo"
import { Letter } from "@/registry/cards/ui/letter"
import { Magazine } from "@/registry/cards/ui/magazine"
import { PopUp } from "@/registry/cards/ui/pop-up"
import { Projector } from "@/registry/cards/ui/projector"
import { RecordCard } from "@/registry/cards/ui/record"
import { Spread } from "@/registry/cards/ui/spread"
import { SwipeDeck } from "@/registry/cards/ui/swipe-deck"
import { TiltCard, TiltLayer } from "@/registry/cards/ui/tilt-card"
import { Wallet } from "@/registry/cards/ui/wallet"
import { photo, photos, type PhotoId } from "./photos"
import { Choice, SmallButton } from "./site"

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

export function TiltCardDemo() {
  const c = cards.matte
  return (
    <Stage className="py-10">
      {/* Sizes below follow the card's width. */}
      <div className="w-full max-w-[25rem] [container-type:inline-size]">
        <TiltCard className="h-[63.08cqw] rounded-[3.7cqw]" backdrop={<div className="size-full bg-[linear-gradient(140deg,#2c2c2e,#151516_55%,#1f1f21)]" />}>
          <div className="relative h-full text-[#fffaf0] [text-shadow:0_0_6px_#000,0_1px_2px_#000] [transform-style:preserve-3d]">
            <TiltLayer height={44} className="absolute left-[6.2cqw] top-[5.6cqw] text-[5.6cqw] font-semibold leading-none tracking-[-0.03em]">{c.bank}</TiltLayer>
            <TiltLayer height={28} className="absolute right-[6.2cqw] top-[6cqw] text-[3.6cqw] leading-none">{c.kind}</TiltLayer>
            <TiltLayer height={34} className="absolute left-[7.6cqw] top-[20.6cqw] flex items-center gap-[2.4cqw]"><BankChip className="w-[13.4cqw]" /><BankContactless className="h-[7.4cqw]" /></TiltLayer>
            <TiltLayer height={52} className="absolute left-[7.4cqw] top-[36.6cqw] whitespace-nowrap font-mono text-[6.15cqw] leading-none tracking-[0.02em]">{c.number}</TiltLayer>
            <TiltLayer height={28} className="absolute bottom-[6cqw] left-[7.4cqw] flex gap-[7cqw] font-mono text-[3.7cqw] leading-none"><span className="uppercase">{c.holder}</span><span>{c.expires}</span></TiltLayer>
            <TiltLayer height={40} className="absolute bottom-[5.4cqw] right-[6.2cqw]"><BankMark className="h-[8.4cqw]" /></TiltLayer>
          </div>
        </TiltCard>
      </div>
    </Stage>
  )
}

export function BankCardDemo() {
  const [material, setMaterial] = React.useState<BankCardMaterial>("gloss")
  const [flipped, setFlipped] = React.useState(false)
  return (
    <Stage className="gap-7">
      <BankCard className="max-w-[25rem]" material={material} flipped={flipped} {...cards[material]} />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Choice label="Material" options={["titanium", "matte", "gloss", "foil"]} value={material} onChange={setMaterial} />
        <SmallButton className="rounded-full" onClick={() => setFlipped(!flipped)}><RotateCw aria-hidden="true" />Turn over</SmallButton>
      </div>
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

export function SwipeDeckDemo() {
  const [kept, setKept] = React.useState(0)
  return (
    <Stage className="py-10">
      <div className="w-full max-w-[17rem]">
        <SwipeDeck
          onDecide={(_, side) => setKept((k) => k + Number(side === "right"))}
          onUndo={(_, side) => setKept((k) => k - Number(side === "right"))}
          empty={<p className="text-lg"><span className="block text-3xl font-semibold tracking-[-0.02em]">You kept {kept}</span>Undo brings the last one back.</p>}
          items={photos.deck.map((id) => ({
            id,
            label: photo(id).title,
            content: (
              <span className="absolute inset-0 [&>img]:size-full [&>img]:object-cover">
                <Photo id={id} />
                <span className="absolute bottom-4 left-4 rounded-full bg-neutral-950 px-4 py-2 font-medium text-white">{photo(id).title}</span>
              </span>
            ),
          }))}
        />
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

export function ProjectorDemo() {
  const [value, setValue] = React.useState<string>(photos.projector[0])
  return <Projector label="Slides" value={value} onValueChange={setValue} items={withMedia(photos.projector)} />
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

export function FoggedGlassDemo() {
  return (
    <Stage className="py-10" note="Wipe it with your finger.">
      <FoggedGlass
        className="max-w-[23rem]"
        src={photo("still-lake").src}
        alt="A mountain lake at sunrise, with mist on the water"
        drawing={[[[0.36, 0.42], [0.361, 0.47]], [[0.62, 0.42], [0.621, 0.47]], [[0.28, 0.56], [0.33, 0.63], [0.41, 0.675], [0.5, 0.69], [0.59, 0.675], [0.67, 0.63], [0.72, 0.56]]]}
      />
    </Stage>
  )
}

export function RecordDemo() {
  const [playing, setPlaying] = React.useState(false)
  return (
    <Stage className="py-10">
      <RecordCard className="max-w-[31rem]" title="Night Garden" artist="The Low Tides" art={<Photo id="black-tulip" />} playing={playing} onPlayingChange={setPlaying} />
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

export function InstantPhotoDemo() {
  return (
    <Stage className="py-10">
      <InstantPhoto className="max-w-[22rem]" items={withMedia(["red-fortress", "yellow-knit", "flamingo", "small-in-the-frame"])} />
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

export function DaylightDemo() {
  const [value, setValue] = React.useState(1080)
  const word = value < 330 || value >= 1180 ? "The house is asleep" : value < 440 ? "First light" : value < 690 ? "Morning" : value < 840 ? "Noon, short shadows" : value < 1010 ? "Afternoon" : value < 1110 ? "Golden hour" : "Lights on"
  return (
    <Stage className="py-10">
      <Daylight className="max-w-[23rem]" label="Time of day" locale="en-IN" value={value} onValueChange={setValue}>{word}</Daylight>
    </Stage>
  )
}

/** A small lamp, in any colour. */
function Lamp({ shade, dark, glow }: { shade: string; dark: string; glow: string }) {
  return (
    <svg viewBox="0 0 300 300">
      <ellipse cx="150" cy="272" rx="92" ry="11" fill="#000" opacity="0.16" />
      <path d="M96 132H204L250 268H50Z" fill={glow} opacity="0.3" />
      <path d="M134 128H166L172 244H128Z" fill={shade} /><path d="M154 128H166L172 244H156Z" fill={dark} opacity="0.55" />
      <path d="M96 262C96 246 118 238 150 238S204 246 204 262C204 270 196 272 150 272S96 270 96 262Z" fill={shade} /><path d="M160 238.500C186 240 204 248 204 262C204 270 196 272 160 272Z" fill={dark} opacity="0.5" />
      <ellipse cx="150" cy="134" rx="84" ry="13" fill={glow} />
      <path d="M46 130C46 70 92 28 150 28S254 70 254 130C254 140 210 136 150 136S46 140 46 130Z" fill={shade} />
      <path d="M176 31C222 42 254 80 254 130C254 138 226 137 186 136C206 100 202 62 176 31Z" fill={dark} opacity="0.5" />
      <path d="M72 96C80 72 98 56 118 50" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}
const lamps = [
  { id: "tangerine", name: "Tangerine", colour: "#ffb27a", ink: "#431400", media: <Lamp shade="#f2541b" dark="#a92c05" glow="#fff0c2" /> },
  { id: "cobalt", name: "Cobalt", colour: "#a9c1ff", ink: "#0a1650", media: <Lamp shade="#2747d9" dark="#101f86" glow="#fff3cf" /> },
  { id: "moss", name: "Moss", colour: "#c9d9a0", ink: "#1b2c0a", media: <Lamp shade="#4f7a24" dark="#28450b" glow="#fff6c9" /> },
  { id: "plum", name: "Plum", colour: "#f0b6d6", ink: "#430a2b", media: <Lamp shade="#a31f66" dark="#5f0b38" glow="#fff0d8" /> },
]

export function ProductCardDemo() {
  const [value, setValue] = React.useState("tangerine")
  return <Stage><ProductCard className="max-w-[22rem]" name="Button lamp" text="Warm, small, dims by touch" price="₹3,900" options={lamps} value={value} onValueChange={setValue} onAdd={() => {}} /></Stage>
}

export function ProfileCardDemo() {
  const [following, setFollowing] = React.useState(false)
  return (
    <Stage>
      <ProfileCard className="max-w-[22rem]" name="Ira Sen" role="Set designer, Mumbai" portrait={<Photo id="shadow-play" />} face={[0.47, 0.45]} cover={<Photo id="blue-stairs" />} facts={[{ label: "Sets", value: "48" }, { label: "Films", value: "12" }, { label: "Followers", value: "9.4k" }]} following={following} onFollowingChange={setFollowing} />
    </Stage>
  )
}

export function ArticleCardDemo() {
  return (
    <Stage>
      <ArticleCard className="max-w-[22rem]" title="The orange that sat for a portrait" meta="Neel Rao, 6 minutes" href="#cards-article-card" media={<Photo id="dark-oranges" />} opening="For three days it sat by the north window and did nothing. On the fourth the light finally came round the curtain, thin as a knife, and there it was." />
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

export function QuoteCardDemo() {
  const [value, setValue] = React.useState("asha")
  return (
    <QuoteCard
      className="flex-1"
      label="People"
      value={value}
      onValueChange={setValue}
      items={[
        { id: "asha", quote: "I showed it to my team on a Tuesday. By Friday nobody remembered how we worked before.", name: "Asha Rao", role: "Runs a print shop", media: <Photo id="long-coat" /> },
        { id: "dev", quote: "It does the boring half of my job, and it does it better than I did.", name: "Dev Mehta", role: "Tailor", media: <Photo id="red-wall" /> },
        { id: "mina", quote: "My mother uses it. She has never once called me for help. That is my whole review.", name: "Mina Das", role: "Photographer", media: <Photo id="green-satin" /> },
      ]}
    />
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

export function PlaceCardDemo() {
  const [saved, setSaved] = React.useState(false)
  const seen: PhotoId[] = ["red-fortress", "noon-stairs", "blue-stairs", "one-swimmer"]
  return (
    <Stage>
      <PlaceCard className="max-w-[20rem]" name="The red house" text="Two rooms over the sea" price="₹8,400 a night" href="#cards-place-card" photos={seen.map((id) => ({ id, alt: photo(id).title, media: <Photo id={id} /> }))} saved={saved} onSavedChange={setSaved} />
    </Stage>
  )
}

const stops = [
  { id: "packed", name: "Packed", text: "Waiting for the van" },
  { id: "road", name: "On the road", text: "With you by 4:20" },
  { id: "near", name: "Two streets away", text: "Put the kettle on" },
  { id: "home", name: "It’s here", text: "Left by the blue door" },
]
export function OrderCardDemo() {
  const [at, setAt] = React.useState(1)
  return (
    <Stage className="gap-5">
      <OrderCard className="max-w-[22rem]" title="Button lamp, order 2048" steps={stops} value={stops[at].id} />
      <SmallButton className="rounded-full" onClick={() => setAt((at + 1) % stops.length)}>{at === stops.length - 1 ? "Send it again" : "Next stop"}</SmallButton>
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

const visits = [3100, 3420, 3180, 3900, 4480, 4210, 4120, 4950, 5660, 5380, 6240, 7020, 6710, 8240].map((value, i) => ({ label: `${i + 1} March`, value }))
export function StatCardDemo() {
  return <Stage><StatCard className="max-w-[22rem]" title="Visitors" points={visits} /></Stage>
}

export function RecipeCardDemo() {
  return (
    <Stage>
      <RecipeCard className="max-w-[22rem]" title="Tomatoes on toast" time="10 minutes" media={<Photo id="tomatoes-uncut" />} serves={2} ingredients={[{ id: "t", name: "Ripe tomatoes", amount: 300, unit: "g" }, { id: "b", name: "Sourdough", amount: 2, unit: "slices" }, { id: "g", name: "Garlic", amount: 1, unit: "clove" }, { id: "o", name: "Olive oil", amount: 1.5, unit: "tbsp" }, { id: "s", name: "Flaky salt" }]} />
    </Stage>
  )
}

export function FolderCardDemo() {
  const [open, setOpen] = React.useState(false)
  const inside: PhotoId[] = ["blue-stairs", "flamingo", "wide-stripes"]
  return <Stage><FolderCard className="max-w-[20rem]" name="Summer shoot" text="3 pictures, 2 of them good" papers={inside.map((id) => ({ id, title: photo(id).title, media: <Photo id={id} /> }))} open={open} onOpenChange={setOpen} /></Stage>
}
