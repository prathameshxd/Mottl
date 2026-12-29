import type { ComponentType } from "react"

import pressMenuSrc from "@/registry/mobile/ui/press-menu.tsx?raw"
import amountPadSrc from "@/registry/mobile/ui/amount-pad.tsx?raw"
import paidDotsSrc from "@/registry/mobile/ui/paid-dots.tsx?raw"
import paidReceiptSrc from "@/registry/mobile/ui/paid-receipt.tsx?raw"
import paidCoinSrc from "@/registry/mobile/ui/paid-coin.tsx?raw"
import tabBarSrc from "@/registry/mobile/ui/tab-bar.tsx?raw"
import notchBarSrc from "@/registry/mobile/ui/notch-bar.tsx?raw"
import splitBarSrc from "@/registry/mobile/ui/split-bar.tsx?raw"
import spotlightBarSrc from "@/registry/mobile/ui/spotlight-bar.tsx?raw"
import turnBarSrc from "@/registry/mobile/ui/turn-bar.tsx?raw"
import createBarSrc from "@/registry/mobile/ui/create-bar.tsx?raw"
import pullRefreshSrc from "@/registry/mobile/ui/pull-refresh.tsx?raw"
import pullDropSrc from "@/registry/mobile/ui/pull-drop.tsx?raw"
import pullEyesSrc from "@/registry/mobile/ui/pull-eyes.tsx?raw"
import pullWaveSrc from "@/registry/mobile/ui/pull-wave.tsx?raw"
import pullBlindSrc from "@/registry/mobile/ui/pull-blind.tsx?raw"
import pullClockSrc from "@/registry/mobile/ui/pull-clock.tsx?raw"
import * as Demo from "./demos"
import * as Paid from "./payments"
import * as Pull from "./pulls"
import * as Tabs from "./tab-bars"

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
const half = "lg:col-span-6"

export const items: CatalogItem[] = [
  { id: "paid-dots", name: "Paid dots", text: "A payment goes through in dots. They burst out of one, settle, and swell into a tick.", src: installed(paidDotsSrc), span: "lg:col-span-4", Demo: Paid.PaidDotsDemo },
  { id: "paid-receipt", name: "Paid receipt", text: "The receipt prints line by line and gets stamped. Pull it down and it tears off.", src: installed(paidReceiptSrc), span: "lg:col-span-4", Demo: Paid.PaidReceiptDemo },
  { id: "paid-coin", name: "Paid coin", text: "A gold coin is tossed, spins and lands on its tick. Flick it to spin it again.", src: installed(paidCoinSrc), span: "lg:col-span-4", Demo: Paid.PaidCoinDemo },
  { id: "tab-bar", name: "Tab bar", text: "The current tab opens to show its name, and the bar folds away while people read.", src: installed(tabBarSrc), span: half, Demo: Tabs.TabBarDemo },
  { id: "notch-bar", name: "Notch bar", text: "The current tab floats in a notch, ducks under the bar, and comes up somewhere else.", src: installed(notchBarSrc), span: half, Demo: Tabs.NotchBarDemo },
  { id: "split-bar", name: "Split bar", text: "One solid bar. The current tab breaks off, and the pieces around it round over.", src: installed(splitBarSrc), span: half, Demo: Tabs.SplitBarDemo },
  { id: "spotlight-bar", name: "Spotlight bar", text: "One lamp slides along the top, flickers on, and lights the icon under it.", src: installed(spotlightBarSrc), span: half, Demo: Tabs.SpotlightBarDemo },
  { id: "turn-bar", name: "Turn bar", text: "A row of blocks. Tap one and it rolls over to show its name in its own colour.", src: installed(turnBarSrc), span: half, Demo: Tabs.TurnBarDemo },
  { id: "create-bar", name: "Create bar", text: "Tabs around one big button. Press it and the bar swells to hold what you can make.", src: installed(createBarSrc), span: half, Demo: Tabs.CreateBarDemo },
  { id: "pull-refresh", name: "Pull refresh", text: "A string of dots sags as you pull, snaps tight, then ripples until the news is in.", src: installed(pullRefreshSrc), span: half, Demo: Pull.PullRefreshDemo },
  { id: "pull-drop", name: "Pull drop", text: "A drop stretches off the top edge, lets go, and hops on the page while it waits.", src: installed(pullDropSrc), span: half, Demo: Pull.PullDropDemo },
  { id: "pull-eyes", name: "Pull eyes", text: "Somebody peeks over the page, watches your thumb, and looks around for news.", src: installed(pullEyesSrc), span: half, Demo: Pull.PullEyesDemo },
  { id: "pull-wave", name: "Pull wave", text: "Soft layers bend under your thumb, wobble when you let go, and roll until it’s done.", src: installed(pullWaveSrc), span: half, Demo: Pull.PullWaveDemo },
  { id: "pull-blind", name: "Pull blind", text: "A window blind opens as you pull. The slats ripple and the sun comes up.", src: installed(pullBlindSrc), span: half, Demo: Pull.PullBlindDemo },
  { id: "pull-clock", name: "Pull clock", text: "Pulling winds the clock back. Let go and it races forward to this minute.", src: installed(pullClockSrc), span: half, Demo: Pull.PullClockDemo },
  { id: "press-menu", name: "Press menu", text: "Hold anything to lift it off the page, with reactions above and actions below.", src: installed(pressMenuSrc), span: half, Demo: Demo.PressMenuDemo },
  { id: "amount-pad", name: "Amount pad", text: "A keypad for money. Digits drop in, shrink to fit, and shake when it’s too much.", src: installed(amountPadSrc), span: half, Demo: Demo.AmountPadDemo },
]
