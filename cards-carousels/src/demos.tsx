import * as React from "react"
import { ArrowRight, RotateCw } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonLook } from "@/registry/buttons/ui/button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { BankCard, BankChip, BankContactless, BankMark, type BankCardMaterial } from "@/registry/cards/ui/bank-card"
import { Card, CardBody, CardButton, CardFooter, CardMedia, CardText, CardTitle } from "@/registry/cards/ui/card"
import { ExpandCard } from "@/registry/cards/ui/expand-card"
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
