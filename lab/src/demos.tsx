import * as React from "react"

import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { BalloonText } from "@/registry/lab/ui/balloon-text"
import { Basket, type BasketItem } from "@/registry/lab/ui/basket"
import { GlassSlider } from "@/registry/lab/ui/glass-slider"
import { GlassSwitch } from "@/registry/lab/ui/glass-switch"
import { GlassTabs } from "@/registry/lab/ui/glass-tabs"
import type { Slide } from "@/registry/lab/hooks/use-carousel"
import { CubeCarousel } from "@/registry/lab/ui/cube-carousel"
import { DominoLoader } from "@/registry/lab/ui/domino-loader"
import { FillLoader } from "@/registry/lab/ui/fill-loader"
import { JellyLoader } from "@/registry/lab/ui/jelly-loader"
import { MercuryLoader } from "@/registry/lab/ui/mercury-loader"
import { StairsLoader } from "@/registry/lab/ui/stairs-loader"
import { TwistLoader } from "@/registry/lab/ui/twist-loader"
import { PillowCarousel } from "@/registry/lab/ui/pillow-carousel"
import { RibbonCarousel } from "@/registry/lab/ui/ribbon-carousel"
import { ShatterCarousel } from "@/registry/lab/ui/shatter-carousel"
import { TakeApart } from "@/registry/lab/ui/take-apart"
import { lensParts } from "./lens"
import flamingo from "../../cards-carousels/src/photos/flamingo.webp"
import satin from "../../cards-carousels/src/photos/green-satin.webp"
import grapes from "../../cards-carousels/src/photos/late-grapes.webp"
import swimmer from "../../cards-carousels/src/photos/one-swimmer.webp"
import lake from "../../cards-carousels/src/photos/still-lake.webp"
import step from "../../cards-carousels/src/photos/blurred-step.webp"
import brown from "../../cards-carousels/src/photos/brown-wall.webp"
import oranges from "../../cards-carousels/src/photos/dark-oranges.webp"
import coat from "../../cards-carousels/src/photos/long-coat.webp"
import fortress from "../../cards-carousels/src/photos/red-fortress.webp"
import red from "../../cards-carousels/src/photos/red-wall.webp"
import play from "../../cards-carousels/src/photos/shadow-play.webp"
import frame from "../../cards-carousels/src/photos/small-in-the-frame.webp"
import tomatoes from "../../cards-carousels/src/photos/tomatoes-uncut.webp"
import circle from "../../cards-carousels/src/photos/white-circle.webp"
import stripes from "../../cards-carousels/src/photos/wide-stripes.webp"
import knit from "../../cards-carousels/src/photos/yellow-knit.webp"
import tulip from "../../cards-carousels/src/photos/black-tulip.webp"
import stairs from "../../cards-carousels/src/photos/blue-stairs.webp"
import spiral from "../../cards-carousels/src/photos/warm-spiral.webp"
import * as things from "./things"
import { headphones } from "./headphones"
import { octopus } from "./octopus"
import { ClothTicket } from "@/registry/lab/ui/cloth-ticket"
import { CrumbleText } from "@/registry/lab/ui/crumble-text"
import { HoloCard } from "@/registry/lab/ui/holo-card"
import { LiquidText } from "@/registry/lab/ui/liquid-text"
import { UnboxCard } from "@/registry/lab/ui/unbox-card"

const prices: Record<string, number> = { milk: 62, orange: 24, tin: 95, bread: 140, jam: 210, cheese: 320 }
const rupees = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const
const price = (id: string) => new Intl.NumberFormat("en-IN", rupees).format(prices[id])

const items: BasketItem[] = [
  { id: "milk", name: "Milk", price: price("milk"), shape: { type: "box", size: [0.7, 1.24, 0.7] }, object: things.milk },
  { id: "orange", name: "Orange", price: price("orange"), shape: { type: "ball", radius: 0.41 }, object: things.orange },
  { id: "tin", name: "Tomatoes", price: price("tin"), shape: { type: "can", radius: 0.4, height: 1 }, object: things.tin },
  { id: "bread", name: "Baguette", price: price("bread"), shape: { type: "stick", radius: 0.23, length: 2.2 }, object: things.baguette },
  { id: "jam", name: "Plum jam", price: price("jam"), shape: { type: "can", radius: 0.36, height: 0.74 }, object: things.jam },
  { id: "cheese", name: "Cheese", price: price("cheese"), shape: { type: "box", size: [1.1, 0.46, 0.5] }, object: things.cheese },
]

export function BasketDemo() {
  const [value, setValue] = React.useState<Record<string, number>>({ milk: 1, orange: 3, tin: 1, bread: 1, jam: 1 })
  const total = Object.entries(value).reduce((n, [id, count]) => n + prices[id] * count, 0)
  return (
    <Basket items={items} value={value} onValueChange={setValue}>
      <p className="text-[15px] font-medium">Your basket</p>
      <RollingNumber value={total} format={rupees} locale="en-IN" className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl" />
    </Basket>
  )
}

export function TakeApartDemo() {
  return (
    <TakeApart label="Norr 35 mm lens" parts={lensParts}>
      <p className="text-[15px] font-medium">Norr 35 mm f/1.4</p>
      <p className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">₹84,900</p>
    </TakeApart>
  )
}

const foils = { Pink: ["#ff2d6f"], Silver: ["#ffffff"], Gold: ["#ffb52e"], Party: ["#ff2d6f", "#ffb52e", "#2f6bff", "#12b76a", "#ff6a1f"] }
export function BalloonTextDemo() {
  const [text, setText] = React.useState("We are open")
  const [foil, setFoil] = React.useState<keyof typeof foils>("Pink")
  return (
    <div className="overflow-hidden rounded-[2rem] bg-[#c3b4ff] p-3 pt-0 sm:p-6 sm:pt-0">
      <BalloonText weight={900} text={text || "?"} colors={foils[foil]} className="h-[25rem] rounded-none sm:h-[31rem]" />
      <div className="flex flex-wrap items-center gap-2">
        <input value={text} maxLength={24} onChange={(e) => setText(e.target.value)} aria-label="Words to blow up" className="h-12 min-w-0 flex-1 basis-52 rounded-2xl bg-white/85 px-4 text-base text-[#1b1530] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <fieldset className="flex rounded-2xl bg-white/85 p-1 text-[#1b1530]">
          <legend className="sr-only">Foil</legend>
          {(Object.keys(foils) as (keyof typeof foils)[]).map((f) => (
            <label key={f} className="flex h-10 cursor-pointer items-center rounded-xl px-3 text-[15px] font-medium has-checked:bg-[#1b1530] has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-ring">
              <input type="radio" name="foil" className="sr-only" checked={foil === f} onChange={() => setFoil(f)} />
              {f}
            </label>
          ))}
        </fieldset>
      </div>
    </div>
  )
}

const stage = "relative isolate grid min-h-80 place-items-center overflow-hidden rounded-[2rem] p-6 sm:p-10"

export function GlassSwitchDemo() {
  const [on, setOn] = React.useState({ wifi: true, night: false })
  return (
    <div className={stage} style={{ background: "#16161a", color: "#f4f1ea" }}>
      <div className="grid w-full max-w-72 gap-8">
        <div className="flex items-center justify-between text-lg font-semibold">Wi-Fi<GlassSwitch label="Wi-Fi" checked={on.wifi} onCheckedChange={(wifi) => setOn({ ...on, wifi })} /></div>
        <div className="flex items-center justify-between text-lg font-semibold">Night light<GlassSwitch label="Night light" colors={["#34353b", "#4d6bff"]} checked={on.night} onCheckedChange={(night) => setOn({ ...on, night })} /></div>
      </div>
    </div>
  )
}

export function GlassSliderDemo() {
  const [value, setValue] = React.useState(62)
  return (
    <div className={stage} style={{ background: "#ffc93d", color: "#2a1d00" }}>
      <div className="w-full max-w-[34rem]">
        <p className="px-10 text-lg font-semibold">Brightness</p>
        <GlassSlider label="Brightness" value={value} onValueChange={setValue} format={(v) => `${v} per cent`} />
      </div>
    </div>
  )
}

const views = [{ id: "day", name: "Day" }, { id: "week", name: "Week" }, { id: "month", name: "Month" }, { id: "year", name: "Year" }] as const
export function GlassTabsDemo() {
  const photo = React.useRef<HTMLImageElement>(null)
  const [value, setValue] = React.useState<(typeof views)[number]["id"]>("week")
  return (
    <div className={stage} style={{ minHeight: "22rem" }}>
      <img ref={photo} src={spiral} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="rounded-full bg-black/35 text-white">
        <GlassTabs label="Show" options={views} value={value} onValueChange={setValue} behind={photo} />
      </div>
    </div>
  )
}

const wide: Slide[] = [
  { src: flamingo, name: "Flamingo", alt: "A pink flamingo on dark green water" },
  { src: spiral, name: "Warm spiral", alt: "A round wooden staircase in a wide hall" },
  { src: step, name: "Blurred step", alt: "A dancer in black and white" },
  { src: swimmer, name: "One swimmer", alt: "One person in a wide blue sea" },
  { src: grapes, name: "Late grapes", alt: "Yellow grapes on a red vase" },
  { src: lake, name: "Still lake", alt: "Mountains mirrored in a lake" },
]
const tall: Slide[] = [
  { src: stripes, name: "Wide stripes", alt: "A woman in striped trousers in front of a green wall" },
  { src: red, name: "Red wall", alt: "A man in a black jacket in front of a red wall" },
  { src: fortress, name: "Red fortress", alt: "A red building by the sea" },
  { src: knit, name: "Yellow knit", alt: "A man in a yellow sweater, from behind" },
  { src: stairs, name: "Blue stairs", alt: "Blue stairs seen from above" },
  { src: play, name: "Shadow play", alt: "A woman holding her arms above her head in the sun" },
  { src: oranges, name: "Dark oranges", alt: "Oranges in a dark bowl" },
]
const glass: Slide[] = [
  { src: satin, name: "Green satin", alt: "A woman in a green satin dress" },
  { src: tomatoes, name: "Tomatoes", alt: "Tomatoes on a plate" },
  { src: brown, name: "Brown wall", alt: "A woman in white in front of a brown wall" },
  { src: spiral, name: "Warm spiral", alt: "A round wooden staircase in a wide hall" },
  { src: tulip, name: "Tulip", alt: "A red tulip on black" },
]
const cubes: Slide[] = [
  { src: play, name: "Shadow play", alt: "A woman holding her arms above her head in the sun" },
  { src: circle, name: "White circle", alt: "A woman standing in a white round window" },
  { src: flamingo, name: "Flamingo", alt: "A pink flamingo on dark green water" },
  { src: red, name: "Red wall", alt: "A man in a black jacket in front of a red wall" },
  { src: frame, name: "Small in the frame", alt: "A small person between tall white walls" },
  { src: coat, name: "Long coat", alt: "A woman in a long sand coloured coat" },
]
export const RibbonCarouselDemo = () => <RibbonCarousel label="Photos on a ribbon" slides={wide} />
export const PillowCarouselDemo = () => <PillowCarousel label="Photos on cushions" slides={tall} />
export const ShatterCarouselDemo = () => <ShatterCarousel label="Photos on glass" slides={glass} />
export const CubeCarouselDemo = () => <CubeCarousel label="Photos on cubes" slides={cubes} />

const room = (background: string, loader: React.ReactNode) => <div className={stage} style={{ background }}>{loader}</div>
export const DominoLoaderDemo = () => room("#ffe3d1", <DominoLoader className="size-80" />)
export const TwistLoaderDemo = () => room("#a78bff", <TwistLoader className="size-80" />)
export const StairsLoaderDemo = () => room("#cfe6ff", <StairsLoader className="size-80" />)
export const MercuryLoaderDemo = () => room("#101116", <MercuryLoader className="size-80" />)
export const JellyLoaderDemo = () => room("#ffd23f", <JellyLoader className="size-80" />)
export function FillLoaderDemo() {
  const [value, setValue] = React.useState(8)
  React.useEffect(() => {
    // An upload comes in jumps, not evenly.
    const t = setInterval(() => setValue((v) => (v >= 100 ? 0 : Math.min(100, v + 4 + Math.round(Math.random() * 15)))), 1100)
    return () => clearInterval(t)
  }, [])
  return (
    <div className={stage} style={{ background: "#c9f0dd" }}>
      <div className="relative grid place-items-center">
        <FillLoader label="Uploading" value={value} className="size-64" />
        <p aria-hidden="true" className="absolute text-5xl font-semibold tabular-nums tracking-[-0.04em] text-white [text-shadow:0_1px_14px_rgb(60_0_0/.45)]">{value}</p>
      </div>
    </div>
  )
}

export const HoloCardDemo = () => <HoloCard name="Octavia" kind="Deep water, level 8" number="07/40" note="Hugs for 80" object={octopus} />

const facts = [{ big: "₹9,990", small: "with free delivery" }, { big: "40 h", small: "on one charge" }, { big: "180 g", small: "light as an apple" }, { big: "3 min", small: "charge plays all evening" }]
export const UnboxCardDemo = () => <UnboxCard name="Hum" facts={facts} object={headphones} />

export const ClothTicketDemo = () => (
  <ClothTicket image={step} title="Night Shift" lines={["Friday 8 January, 9 pm", "Old Print Hall, Pune"]} stub="Row C 14" note="Tear here" />
)
export const LiquidTextDemo = () => <LiquidText as="h3" text="Stay liquid" weight={900} />
export const CrumbleTextDemo = () => <CrumbleText as="h3" text="Fragile" weight={900} />
