import * as React from "react"

import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { BalloonText } from "@/registry/lab/ui/balloon-text"
import { Basket, type BasketItem } from "@/registry/lab/ui/basket"
import { CrystalDial } from "@/registry/lab/ui/crystal-dial"
import { GlassButton } from "@/registry/lab/ui/glass-button"
import { GlassSlider } from "@/registry/lab/ui/glass-slider"
import { GlassSwitch } from "@/registry/lab/ui/glass-switch"
import { GlassTabs } from "@/registry/lab/ui/glass-tabs"
import { MercuryButton } from "@/registry/lab/ui/mercury-button"
import { TakeApart } from "@/registry/lab/ui/take-apart"
import { lensParts } from "./lens"
import stairs from "../../cards-carousels/src/photos/blue-stairs.webp"
import spiral from "../../cards-carousels/src/photos/warm-spiral.webp"
import * as things from "./things"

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

export function GlassButtonDemo() {
  const photo = React.useRef<HTMLImageElement>(null)
  const [saved, setSaved] = React.useState(false)
  return (
    <div className={stage} style={{ minHeight: "27rem" }}>
      <img ref={photo} src={stairs} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-7">
        <GlassButton behind={photo} className="h-20 px-12 text-2xl text-white">Book a table</GlassButton>
        <GlassButton behind={photo} tint="#ffb13d" aria-pressed={saved} onClick={() => setSaved(!saved)} className="h-20 px-10 text-2xl text-[#2a1600]">{saved ? "Saved" : "Save"}</GlassButton>
      </div>
    </div>
  )
}

export function MercuryButtonDemo() {
  return (
    <div className={stage} style={{ background: "#ff3d2e", color: "#fff" }}>
      <MercuryButton onConfirm={() => {}}>Delete project</MercuryButton>
    </div>
  )
}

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

export function CrystalDialDemo() {
  const [value, setValue] = React.useState(64)
  return (
    <div className={stage} style={{ background: "#121114", color: "#f6f1e8" }}>
      <CrystalDial label="Lamp" value={value} onValueChange={setValue} format={(v) => `${v}%`} />
    </div>
  )
}
