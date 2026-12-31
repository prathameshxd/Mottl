import type { ComponentType } from "react"

import cardSrc from "@/registry/empty/ui/card-drawer.tsx?raw"
import cradleSrc from "@/registry/empty/ui/cradle.tsx?raw"
import dishSrc from "@/registry/empty/ui/steel-dish.tsx?raw"
import pageSrc from "@/registry/empty/ui/loose-page.tsx?raw"
import postSrc from "@/registry/empty/ui/pigeonholes.tsx?raw"
import wordSrc from "@/registry/empty/ui/falling-word.tsx?raw"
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
  { id: "cradle", name: "Cradle", text: "For no connection. A Newton’s cradle with its middle ball gone: each swing reaches into the gap and gets nowhere. Reconnect, and it goes through.", src: installed(cradleSrc), span: "lg:col-span-6", Demo: Demo.CradleDemo },
  { id: "steel-dish", name: "Steel dish", text: "For an empty cart, or anything with nothing in it. A steel ball goes round and comes to rest. The dish tips to your finger, and your words are cut into its rim.", src: installed(dishSrc), span: "lg:col-span-6", Demo: Demo.SteelDishDemo },
  { id: "pigeonholes", name: "Pigeonholes", text: "For no messages. The post is sorted into everybody’s hole but yours. Press it, and a letter nearly is for you.", src: installed(postSrc), span: "lg:col-span-6", Demo: Demo.PigeonholesDemo },
  { id: "loose-page", name: "Loose page", text: "For a page that isn’t there. One pin gives, the page swings on the other one, and then it falls out of its window. Press to pin up another.", src: installed(pageSrc), span: "lg:col-span-6", Demo: Demo.LoosePageDemo },
  { id: "card-drawer", name: "Card drawer", text: "For a record that isn’t there. The drawer of an old catalogue is leafed through to your word, and behind it there is a gap. Move across it to leaf yourself.", src: installed(cardSrc), span: "lg:col-span-6", Demo: Demo.CardDrawerDemo },
]
