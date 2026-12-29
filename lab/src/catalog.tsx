import type { ComponentType } from "react"

import * as Demo from "./demos"

export interface CatalogItem {
  id: string
  name: string
  text: string
  /** The animation libraries it needs. */
  uses: string[]
  Demo: ComponentType
}

export const items: CatalogItem[] = [
  { id: "quick-change", name: "Quick change", text: "Pick a fabric and a cloth of it drops over the armchair. It is whisked away, and the chair wears it. Grab the cloth to pull it off yourself.", uses: ["Three.js"], Demo: Demo.QuickChangeDemo },
  { id: "take-apart", name: "Take apart", text: "A product you can turn around and pull into its parts. Tap a part and it steps out and tells you what it does.", uses: ["Three.js"], Demo: Demo.TakeApartDemo },
  { id: "basket", name: "Basket", text: "Add something and it falls in and piles up. Take it out with your hand, or with the minus.", uses: ["Three.js", "Rapier"], Demo: Demo.BasketDemo },
  { id: "balloon-text", name: "Balloon text", text: "Any words, blown up in foil. Push them around, or tap one to let its air out.", uses: ["Three.js", "Rapier"], Demo: Demo.BalloonTextDemo },
  { id: "marble-poll", name: "Marble poll", text: "Answer with a marble. Yours drops in first, then everybody else's pour in after it, one for each per cent.", uses: ["Three.js", "Rapier"], Demo: Demo.MarblePollDemo },
]
