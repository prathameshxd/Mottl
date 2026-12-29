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
  { id: "black-hole", name: "Black hole", text: "A bin for files. Bring one close and it bends, let go and it is pulled in like a noodle. You can still get it back.", uses: ["Three.js"], Demo: Demo.BlackHoleDemo },
  { id: "fur-button", name: "Fur button", text: "Stroke it and the fur lies down along your finger, with the word dyed into it. Press it and somebody looks out.", uses: ["Three.js"], Demo: Demo.FurButtonDemo },
  { id: "plug", name: "Plug", text: "Connect two things for real. Pull the plug into the socket and light runs through the cable, pull it out and it swings loose.", uses: ["Three.js"], Demo: Demo.PlugDemo },
  { id: "combination-lock", name: "Combination lock", text: "A code field with rings you turn, or just type. Get it right and the lock jumps open.", uses: ["Three.js"], Demo: Demo.CombinationLockDemo },
  { id: "ferro-slider", name: "Ferrofluid slider", text: "Black magnetic liquid. The further you pull it, the taller its spikes.", uses: ["Three.js"], Demo: Demo.FerroSliderDemo },
  { id: "glass-tabs", name: "Glass tabs", text: "One piece of glass slides over the words. Pull it slowly and watch them bend.", uses: ["Three.js"], Demo: Demo.GlassTabsDemo },
  { id: "glass-switch", name: "Glass switch", text: "A glass pebble in a groove. Turn it on and it lights up from inside.", uses: ["Three.js"], half: true, Demo: Demo.GlassSwitchDemo },
  { id: "glass-slider", name: "Glass slider", text: "A loupe on a printed scale. It shows the exact number, and stretches when you throw it.", uses: ["Three.js"], half: true, Demo: Demo.GlassSliderDemo },
  { id: "take-apart", name: "Take apart", text: "A product you can turn around and pull into its parts. Tap a part and it steps out and tells you what it does.", uses: ["Three.js"], Demo: Demo.TakeApartDemo },
  { id: "basket", name: "Basket", text: "Add something and it falls in and piles up. Take it out with your hand, or with the minus.", uses: ["Three.js", "Rapier"], Demo: Demo.BasketDemo },
  { id: "balloon-text", name: "Balloon text", text: "Any words, blown up in foil. Push them around, or tap one to let its air out.", uses: ["Three.js", "Rapier"], Demo: Demo.BalloonTextDemo },
]
