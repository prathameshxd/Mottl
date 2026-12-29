import * as React from "react"

import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { BalloonText } from "@/registry/lab/ui/balloon-text"
import { Basket, type BasketItem } from "@/registry/lab/ui/basket"
import { MarblePoll, type MarblePollOption } from "@/registry/lab/ui/marble-poll"
import { QuickChange } from "@/registry/lab/ui/quick-change"
import { TakeApart } from "@/registry/lab/ui/take-apart"
import { armchair, chairSolid, dressChair, fabrics } from "./chair"
import { lensParts } from "./lens"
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

export function QuickChangeDemo() {
  const [value, setValue] = React.useState("boucle")
  return (
    <QuickChange label="Armchair" options={fabrics} value={value} onValueChange={setValue} object={armchair} dress={dressChair} solid={chairSolid}>
      <p className="text-[15px] font-medium">Lump armchair</p>
      <p className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">₹42,500</p>
    </QuickChange>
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

const answers: MarblePollOption[] = [
  { id: "dark", name: "Dark mode", votes: 641, color: "#6a5cff" },
  { id: "light", name: "Light mode", votes: 287, color: "#ffc531" },
  { id: "system", name: "Whatever the system says", votes: 214, color: "#19c37d" },
  { id: "blinds", name: "I close the blinds", votes: 98, color: "#ff5a4d" },
]
export function MarblePollDemo() {
  const [value, setValue] = React.useState<string | null>(null)
  return <MarblePoll question="How do you work at night?" options={answers} value={value} onValueChange={setValue} />
}
