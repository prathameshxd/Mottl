import type { ComponentType } from "react"

import wordGhostsSrc from "@/registry/loaders/ui/word-ghosts.tsx?raw"
import flatButtonSrc from "@/registry/loaders/ui/flat-button.tsx?raw"
import letterSwapSrc from "@/registry/loaders/ui/letter-swap.tsx?raw"
import uncurlSrc from "@/registry/loaders/ui/uncurl.tsx?raw"
import patientSwitchSrc from "@/registry/loaders/ui/patient-switch.tsx?raw"
import mosaicSrc from "@/registry/loaders/ui/mosaic.tsx?raw"
import rugCardSrc from "@/registry/loaders/ui/rug-card.tsx?raw"
import caretFieldSrc from "@/registry/loaders/ui/caret-field.tsx?raw"
import leapfrogSrc from "@/registry/loaders/ui/leapfrog.tsx?raw"
import stepWheelSrc from "@/registry/loaders/ui/step-wheel.tsx?raw"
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
import mercurySrc from "@/registry/loaders/ui/mercury.tsx?raw"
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
  { id: "word-ghosts", name: "Word ghosts", text: "A placeholder with the exact shape of your content, word for word. When it comes, every bar slides to its own word and opens.", src: installed(wordGhostsSrc), span: "lg:col-span-7", Demo: Demo.WordGhostsDemo },
  { id: "flat-button", name: "Flat button", text: "Press it and the word is squashed flat. As the work goes on, the letters of the next word get up one by one.", src: installed(flatButtonSrc), span: "lg:col-span-5", Demo: Demo.FlatButtonDemo },
  { id: "letter-swap", name: "Letter swap", text: "Says what is happening now. Letters the next word can use move over, and the rest drop into the dots and come out again.", src: installed(letterSwapSrc), span: "lg:col-span-7", Demo: Demo.LetterSwapDemo },
  { id: "uncurl", name: "Uncurl", text: "A spinner until it knows how far it is. Then the ring snaps open into a progress bar, and curls up again around a tick.", src: installed(uncurlSrc), span: "lg:col-span-5", Demo: Demo.UncurlDemo },
  { id: "patient-switch", name: "Patient switch", text: "A switch that waits for the server. The handle reaches for the other side and pulls, but lands only once it’s saved.", src: installed(patientSwitchSrc), span: "lg:col-span-5", Demo: Demo.PatientSwitchDemo },
  { id: "mosaic", name: "Mosaic", text: "For pictures. One tile falls apart into four, and those into four, busiest parts first, until it’s a photo.", src: installed(mosaicSrc), span: "lg:col-span-7", Demo: Demo.MosaicDemo },
  { id: "rug-card", name: "Rug card", text: "Something runs round under the edge of the card while it works, and leaves a line where it has been.", src: installed(rugCardSrc), span: "lg:col-span-7", Demo: Demo.RugCardDemo },
  { id: "caret-field", name: "Caret field", text: "Stop typing and the caret steps out, reads what you wrote letter by letter, and comes back as a tick or with what’s wrong.", src: installed(caretFieldSrc), span: "lg:col-span-5", Demo: Demo.CaretFieldDemo },
  { id: "leapfrog", name: "Leapfrog", text: "Three dots that jump over each other. When it’s done they become the three corners of a tick.", src: installed(leapfrogSrc), span: "lg:col-span-5", Demo: Demo.LeapfrogDemo },
  { id: "step-wheel", name: "Step wheel", text: "Steps on a heavy wheel. Each finished one rolls away with a tick, and the wheel strains against the next.", src: installed(stepWheelSrc), span: "lg:col-span-7", Demo: Demo.StepWheelDemo },
  { id: "slit-film", name: "Slit film", text: "Five drawings cut into strips and mixed up. Only when a striped film slides over them does the greyhound start to run.", src: installed(slitFilmSrc), span: "lg:col-span-7", Demo: Demo.SlitFilmDemo },
  { id: "pin-art", name: "Pin art", text: "A field of steel pins that the number pushes out from behind. Press your finger into it.", src: installed(pinArtSrc), span: "lg:col-span-5", Demo: Demo.PinArtDemo },
  { id: "kolam", name: "Kolam", text: "One line of rice powder finds its way round every dot and closes. At the size of a word it is a plain line.", src: installed(kolamSrc), span: "lg:col-span-5", Demo: Demo.KolamDemo },
  { id: "birds", name: "Birds on wires", text: "Birds come to sit on five wires, like notes on a page. When it’s ready they all take off at once.", src: installed(birdsSrc), span: "lg:col-span-7", Demo: Demo.BirdsDemo },
  { id: "viewpoint", name: "Viewpoint", text: "Loose sticks hanging in space. From one single spot they turn out to be a word, and loading walks you there.", src: installed(viewpointSrc), span: "lg:col-span-7", Demo: Demo.ViewpointDemo },
  { id: "marbling", name: "Marbling", text: "Ink dropped on water. Each drop pushes the others aside, and a comb turns them into marbled paper. Pull a finger through it.", src: installed(marblingSrc), span: "lg:col-span-5", Demo: Demo.MarblingDemo },
  { id: "singing-sand", name: "Singing sand", text: "Sand on a plate that hums. Every note throws it into another pattern, the way Chladni found in 1787. Tap for a new note.", src: installed(singingSandSrc), span: "lg:col-span-5", Demo: Demo.SingingSandDemo },
  { id: "fireflies", name: "Fireflies", text: "Each blinks in its own time. Near the end they fall into step, the way real ones do, until one flash fills the view.", src: installed(firefliesSrc), span: "lg:col-span-7", Demo: Demo.FirefliesDemo },
  { id: "mercury", name: "Mercury", text: "Drops of liquid metal. They run together, and at the end they pour into a tick.", src: installed(mercurySrc), span: "lg:col-span-4", Demo: Demo.MercuryDemo },
  { id: "soap-bubble", name: "Soap bubble", text: "The real colours of a thin film. It goes clear just before it bursts. Poke it.", src: installed(soapBubbleSrc), span: "lg:col-span-4", Demo: Demo.SoapBubbleDemo },
  { id: "snowflake", name: "Snowflake", text: "It grows by the rules of real ice, so no two waits get the same one.", src: installed(snowflakeSrc), span: "lg:col-span-4", Demo: Demo.SnowflakeDemo },
  { id: "sundial", name: "Sundial", text: "The word stands in the sun, and its shadow tells how far the day is. It fits in a line of text or fills a screen.", src: installed(sundialSrc), span: "lg:col-span-12", Demo: Demo.SundialDemo },
]
