import type { ComponentType } from "react"

import liquidSheetSrc from "@/registry/mobile/ui/liquid-sheet.tsx?raw"
import dripTabsSrc from "@/registry/mobile/ui/drip-tabs.tsx?raw"
import slingshotRefreshSrc from "@/registry/mobile/ui/slingshot-refresh.tsx?raw"
import tearTicketSrc from "@/registry/mobile/ui/tear-ticket.tsx?raw"
import rotaryDialSrc from "@/registry/mobile/ui/rotary-dial.tsx?raw"
import marblesSrc from "@/registry/mobile/ui/marbles.tsx?raw"
import peelSrc from "@/registry/mobile/ui/peel.tsx?raw"
import tapeMeasureSrc from "@/registry/mobile/ui/tape-measure.tsx?raw"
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

const installed = (src: string) => src.replaceAll("@/registry/mobile/ui/", "@/components/ui/").replaceAll("@/registry/mobile/hooks/", "@/hooks/")

export const items: CatalogItem[] = [
  { id: "liquid-sheet", name: "Liquid sheet", text: "A sheet with a runny edge. It gives under your thumb and slops back when you let go.", src: installed(liquidSheetSrc), span: "lg:col-span-4", Demo: Demo.LiquidSheetDemo },
  { id: "drip-tabs", name: "Drip tabs", text: "A drop of ink marks the tab. It stretches, thins and snaps as it moves, or follows your thumb.", src: installed(dripTabsSrc), span: "lg:col-span-4", Demo: Demo.DripTabsDemo },
  { id: "slingshot-refresh", name: "Slingshot refresh", text: "Pull the list to load a slingshot. The ball flies off, then bounces until the news is in.", src: installed(slingshotRefreshSrc), span: "lg:col-span-4", Demo: Demo.SlingshotRefreshDemo },
  { id: "tear-ticket", name: "Tear ticket", text: "Pull the stub and the perforation gives, tooth by tooth. What is torn stays torn.", src: installed(tearTicketSrc), span: "lg:col-span-6", Demo: Demo.TearTicketDemo },
  { id: "rotary-dial", name: "Rotary dial", text: "A passcode you dial. Take a hole round to the stop and let it whirr home.", src: installed(rotaryDialSrc), span: "lg:col-span-6", Demo: Demo.RotaryDialDemo },
  { id: "marbles", name: "Marbles", text: "Choices with weight. Tap one and it swells, throw it, or tilt your phone and they all roll.", src: installed(marblesSrc), span: "lg:col-span-7", Demo: Demo.MarblesDemo },
  { id: "peel", name: "Peel", text: "Take the corner and peel. It folds where paper would, right off the page.", src: installed(peelSrc), span: "lg:col-span-5", Demo: Demo.PeelDemo },
  { id: "tape-measure", name: "Tape measure", text: "Pull steel tape to pick a number. Press the case and it whips back in.", src: installed(tapeMeasureSrc), span: "lg:col-span-12", Demo: Demo.TapeMeasureDemo },
]
