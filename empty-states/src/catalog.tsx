import type { ComponentType } from "react"

import cartSrc from "@/registry/empty/ui/stray-cart.tsx?raw"
import fetchSrc from "@/registry/empty/ui/wrong-fetch.tsx?raw"
import floorSrc from "@/registry/empty/ui/wrong-floor.tsx?raw"
import postSrc from "@/registry/empty/ui/idle-post.tsx?raw"
import semaphoreSrc from "@/registry/empty/ui/semaphore.tsx?raw"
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
  { id: "wrong-fetch", name: "Wrong fetch", text: "For no results. A very long dog runs off to look, and comes back proud with something else that is wrong. Each new search sends it off again.", src: installed(fetchSrc), span: "lg:col-span-6", Demo: Demo.WrongFetchDemo },
  { id: "stray-cart", name: "Stray cart", text: "For an empty cart. It has been left alone for so long that it eats grass now, price tag in its ear and all. Press it and it bolts.", src: installed(cartSrc), span: "lg:col-span-6", Demo: Demo.StrayCartDemo },
  { id: "semaphore", name: "Semaphore", text: "For no connection. A sailor on a whale signals your words, letter by letter, in the real flag alphabet. When the connection is back, there is a party.", src: installed(semaphoreSrc), span: "lg:col-span-6", Demo: Demo.SemaphoreDemo },
  { id: "idle-post", name: "Idle post", text: "For no messages. The pigeons of the post have the day off: one reads, one sleeps, one checks an empty bag. Press them and they stand to attention.", src: installed(postSrc), span: "lg:col-span-6", Demo: Demo.IdlePostDemo },
  { id: "wrong-floor", name: "Wrong floor", text: "For a page that isn't there. The lift stops at floor 404 and opens on somebody's bathroom, the bottom of the sea, or worse. Press it to try another floor.", src: installed(floorSrc), span: "lg:col-span-12", Demo: Demo.WrongFloorDemo },
]
