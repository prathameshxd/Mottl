import type { ComponentType } from "react"

import * as Demo from "./demos"

export interface CatalogItem {
  id: string
  name: string
  text: string
  /** The animation libraries it needs. */
  uses: string[]
  /** Takes half the row on a wide screen. */
  half?: boolean
  Demo: ComponentType
}

export const items: CatalogItem[] = [
  { id: "glass-button", name: "Glass button", text: "The words are cast inside a thick piece of glass, which bends the photo under it. It leans after your pointer, and a press lights it from within.", uses: ["Three.js"], Demo: Demo.GlassButtonDemo },
  { id: "mercury-button", name: "Mercury button", text: "Liquid metal for things you can't undo. Press it and it pulls apart into two answers.", uses: ["Three.js"], half: true, Demo: Demo.MercuryButtonDemo },
  { id: "crystal-dial", name: "Crystal dial", text: "A knob cut from one stone. Turn it up and the stone burns brighter.", uses: ["Three.js"], half: true, Demo: Demo.CrystalDialDemo },
  { id: "glass-tabs", name: "Glass tabs", text: "One piece of glass slides over the words. Pull it slowly and watch them bend.", uses: ["Three.js"], Demo: Demo.GlassTabsDemo },
  { id: "glass-switch", name: "Glass switch", text: "A glass pebble in a groove. Turn it on and it lights up from inside.", uses: ["Three.js"], half: true, Demo: Demo.GlassSwitchDemo },
  { id: "glass-slider", name: "Glass slider", text: "A loupe on a printed scale. It shows the exact number, and stretches when you throw it.", uses: ["Three.js"], half: true, Demo: Demo.GlassSliderDemo },
  { id: "take-apart", name: "Take apart", text: "A product you can turn around and pull into its parts. Tap a part and it steps out and tells you what it does.", uses: ["Three.js"], Demo: Demo.TakeApartDemo },
  { id: "basket", name: "Basket", text: "Add something and it falls in and piles up. Take it out with your hand, or with the minus.", uses: ["Three.js", "Rapier"], Demo: Demo.BasketDemo },
  { id: "balloon-text", name: "Balloon text", text: "Any words, blown up in foil. Push them around, or tap one to let its air out.", uses: ["Three.js", "Rapier"], Demo: Demo.BalloonTextDemo },
]
