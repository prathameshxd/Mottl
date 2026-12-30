import type { ComponentType } from "react"

import kintsugiSrc from "@/registry/loaders/ui/kintsugi.tsx?raw"
import dandelionSrc from "@/registry/loaders/ui/dandelion.tsx?raw"
import loomSrc from "@/registry/loaders/ui/loom.tsx?raw"
import tightropeSrc from "@/registry/loaders/ui/tightrope.tsx?raw"
import slitFilmSrc from "@/registry/loaders/ui/slit-film.tsx?raw"
import pinArtSrc from "@/registry/loaders/ui/pin-art.tsx?raw"
import kolamSrc from "@/registry/loaders/ui/kolam.tsx?raw"
import birdsSrc from "@/registry/loaders/ui/birds.tsx?raw"
import viewpointSrc from "@/registry/loaders/ui/viewpoint.tsx?raw"
import marblingSrc from "@/registry/loaders/ui/marbling.tsx?raw"
import singingSandSrc from "@/registry/loaders/ui/singing-sand.tsx?raw"
import firefliesSrc from "@/registry/loaders/ui/fireflies.tsx?raw"
import soapBubbleSrc from "@/registry/loaders/ui/soap-bubble.tsx?raw"
import snowflakeSrc from "@/registry/loaders/ui/snowflake.tsx?raw"
import sundialSrc from "@/registry/loaders/ui/sundial.tsx?raw"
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
  { id: "kintsugi", name: "Golden repair", text: "A broken bowl comes back together piece by piece, and gold runs into the cracks. For restoring, repairing and trying again.", src: installed(kintsugiSrc), span: "lg:col-span-7", Demo: Demo.KintsugiDemo },
  { id: "dandelion", name: "Dandelion", text: "A hundred seeds, one for every percent. They sail off one by one, and at the end it blooms again.", src: installed(dandelionSrc), span: "lg:col-span-5", Demo: Demo.DandelionDemo },
  { id: "loom", name: "Loom", text: "A cloth woven row by row. The shuttle carries the thread, the comb beats it down, and the finished piece comes off the loom.", src: installed(loomSrc), span: "lg:col-span-5", Demo: Demo.LoomDemo },
  { id: "tightrope", name: "Tightrope", text: "Someone small walks the rope from 0 to 100. When loading gets stuck they stop and wobble.", src: installed(tightropeSrc), span: "lg:col-span-7", Demo: Demo.TightropeDemo },
  { id: "slit-film", name: "Slit film", text: "Five drawings cut into strips and mixed up. Only when a striped film slides over them does the greyhound start to run.", src: installed(slitFilmSrc), span: "lg:col-span-7", Demo: Demo.SlitFilmDemo },
  { id: "pin-art", name: "Pin art", text: "A field of steel pins that the number pushes out from behind. Press your finger into it.", src: installed(pinArtSrc), span: "lg:col-span-5", Demo: Demo.PinArtDemo },
  { id: "kolam", name: "Kolam", text: "One line of rice powder finds its way round every dot and closes. At the size of a word it is a plain line.", src: installed(kolamSrc), span: "lg:col-span-5", Demo: Demo.KolamDemo },
  { id: "birds", name: "Birds on wires", text: "Birds come to sit on five wires, like notes on a page. When it’s ready they all take off at once.", src: installed(birdsSrc), span: "lg:col-span-7", Demo: Demo.BirdsDemo },
  { id: "viewpoint", name: "Viewpoint", text: "Loose sticks hanging in space. From one single spot they turn out to be a word, and loading walks you there.", src: installed(viewpointSrc), span: "lg:col-span-7", Demo: Demo.ViewpointDemo },
  { id: "marbling", name: "Marbling", text: "Ink dropped on water. Each drop pushes the others aside, and a comb turns them into marbled paper. Pull a finger through it.", src: installed(marblingSrc), span: "lg:col-span-5", Demo: Demo.MarblingDemo },
  { id: "singing-sand", name: "Singing sand", text: "Sand on a plate that hums. Every note throws it into another pattern, the way Chladni found in 1787. Tap for a new note.", src: installed(singingSandSrc), span: "lg:col-span-5", Demo: Demo.SingingSandDemo },
  { id: "fireflies", name: "Fireflies", text: "Each blinks in its own time. Near the end they fall into step, the way real ones do, until one flash fills the view.", src: installed(firefliesSrc), span: "lg:col-span-7", Demo: Demo.FirefliesDemo },
  { id: "soap-bubble", name: "Soap bubble", text: "The real colours of a thin film. It goes clear just before it bursts. Poke it.", src: installed(soapBubbleSrc), span: "lg:col-span-6", Demo: Demo.SoapBubbleDemo },
  { id: "snowflake", name: "Snowflake", text: "It grows by the rules of real ice, so no two waits get the same one.", src: installed(snowflakeSrc), span: "lg:col-span-6", Demo: Demo.SnowflakeDemo },
  { id: "sundial", name: "Sundial", text: "The word stands in the sun, and its shadow tells how far the day is. It fits in a line of text or fills a screen.", src: installed(sundialSrc), span: "lg:col-span-12", Demo: Demo.SundialDemo },
]
