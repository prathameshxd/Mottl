import type { ComponentType } from "react"

import cardSrc from "@/registry/empty/ui/card-drawer.tsx?raw"
import pageSrc from "@/registry/empty/ui/loose-page.tsx?raw"
import postSrc from "@/registry/empty/ui/pigeonholes.tsx?raw"
import wordSrc from "@/registry/empty/ui/falling-word.tsx?raw"
import lightCartSrc from "@/registry/empty/ui/light-cart.tsx?raw"
import almostTypingSrc from "@/registry/empty/ui/almost-typing.tsx?raw"
import dominoBarsSrc from "@/registry/empty/ui/domino-bars.tsx?raw"
import openHoursSrc from "@/registry/empty/ui/open-hours.tsx?raw"
import photoCornersSrc from "@/registry/empty/ui/photo-corners.tsx?raw"
import compassEdgeSrc from "@/registry/empty/ui/compass-edge.tsx?raw"
import looseSignalSrc from "@/registry/empty/ui/loose-signal.tsx?raw"
import * as Demo from "./demos"

export interface CatalogItem {
  id: string
  name: string
  text: string
  /** The source, with the paths people will have after installing. */
  src: string
  /** Suggested width in a 12 column grid. */
  span: string
  Demo: ComponentType
}

const installed = (src: string) => src.replace(/@\/registry\/[\w-]+\/ui\//g, "@/components/ui/").replace(/@\/registry\/[\w-]+\/hooks\//g, "@/hooks/")

export const items: CatalogItem[] = [
  { id: "falling-word", name: "Falling word", text: "For no results. The word you searched for falls through the list. Every row opens, holds it where a result would be, and lets it go, until it lands in the sentence.", src: installed(wordSrc), span: "lg:col-span-6", Demo: Demo.FallingWordDemo },
  { id: "loose-signal", name: "Loose signal", text: "For no connection. The switch goes off, and the arcs of the signal lose their hold: they swing round to the bottom, and the dot rolls in them. Reconnect, and they jump back up.", src: installed(looseSignalSrc), span: "lg:col-span-6", Demo: Demo.LooseSignalDemo },
  { id: "light-cart", name: "Light cart", text: "For an empty cart. The cart hangs by its handle, and each thing that goes makes it lighter, so it jumps, until the total is nothing. Press it to fill it again.", src: installed(lightCartSrc), span: "lg:col-span-6", Demo: Demo.LightCartDemo },
  { id: "almost-typing", name: "Almost typing", text: "For no messages. Somebody seems to type, and then the three dots fall out of the bubble. Roll them along with a finger.", src: installed(almostTypingSrc), span: "lg:col-span-6", Demo: Demo.AlmostTypingDemo },
  { id: "domino-bars", name: "Domino bars", text: "For no data yet. The first bar tips over and takes the rest of the chart with it, while the number runs down to nothing.", src: installed(dominoBarsSrc), span: "lg:col-span-6", Demo: Demo.DominoBarsDemo },
  { id: "open-hours", name: "Open hours", text: "For nothing planned. The hours of an empty day are strings. The line of now plucks them as it goes by, and so does your finger.", src: installed(openHoursSrc), span: "lg:col-span-6", Demo: Demo.OpenHoursDemo },
  { id: "photo-corners", name: "Photo corners", text: "For no photos. Every picture turns over, and only the corners that held it are left. They lean towards your finger.", src: installed(photoCornersSrc), span: "lg:col-span-6", Demo: Demo.PhotoCornersDemo },
  { id: "compass-edge", name: "Compass edge", text: "For no files. The dashes around the drop area are needles: they point to your finger, make way for it, and fall back into line.", src: installed(compassEdgeSrc), span: "lg:col-span-6", Demo: Demo.CompassEdgeDemo },
  { id: "loose-page", name: "Loose page", text: "For a page that isn’t there. One pin gives, the page swings on the other one, and then it falls out of its window. Press to pin up another.", src: installed(pageSrc), span: "lg:col-span-6", Demo: Demo.LoosePageDemo },
  { id: "pigeonholes", name: "Pigeonholes", text: "For no messages. The post is sorted into everybody’s hole but yours. Press it, and a letter nearly is for you.", src: installed(postSrc), span: "lg:col-span-6", Demo: Demo.PigeonholesDemo },
  { id: "card-drawer", name: "Card drawer", text: "For a record that isn’t there. The drawer of an old catalogue is leafed through to your word, and behind it there is a gap. Move across it to leaf yourself.", src: installed(cardSrc), span: "lg:col-span-6", Demo: Demo.CardDrawerDemo },
]
