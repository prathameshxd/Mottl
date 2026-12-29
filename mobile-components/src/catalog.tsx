import type { ComponentType } from "react"

import miniPlayerSrc from "@/registry/mobile/ui/mini-player.tsx?raw"
import wheelPickerSrc from "@/registry/mobile/ui/wheel-picker.tsx?raw"
import pressMenuSrc from "@/registry/mobile/ui/press-menu.tsx?raw"
import levelSliderSrc from "@/registry/mobile/ui/level-slider.tsx?raw"
import bottomSheetSrc from "@/registry/mobile/ui/bottom-sheet.tsx?raw"
import amountPadSrc from "@/registry/mobile/ui/amount-pad.tsx?raw"
import photoViewerSrc from "@/registry/mobile/ui/photo-viewer.tsx?raw"
import dayPickerSrc from "@/registry/mobile/ui/day-picker.tsx?raw"
import swipeRowSrc from "@/registry/mobile/ui/swipe-row.tsx?raw"
import stretchHeaderSrc from "@/registry/mobile/ui/stretch-header.tsx?raw"
import pullRefreshSrc from "@/registry/mobile/ui/pull-refresh.tsx?raw"
import paidDotsSrc from "@/registry/mobile/ui/paid-dots.tsx?raw"
import paidReceiptSrc from "@/registry/mobile/ui/paid-receipt.tsx?raw"
import paidCoinSrc from "@/registry/mobile/ui/paid-coin.tsx?raw"
import tabBarSrc from "@/registry/mobile/ui/tab-bar.tsx?raw"
import notchBarSrc from "@/registry/mobile/ui/notch-bar.tsx?raw"
import splitBarSrc from "@/registry/mobile/ui/split-bar.tsx?raw"
import spotlightBarSrc from "@/registry/mobile/ui/spotlight-bar.tsx?raw"
import turnBarSrc from "@/registry/mobile/ui/turn-bar.tsx?raw"
import createBarSrc from "@/registry/mobile/ui/create-bar.tsx?raw"
import * as Demo from "./demos"
import * as Paid from "./payments"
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
  { id: "mini-player", name: "Mini player", text: "A small player you pull up into a full one. The cover travels under your thumb.", src: installed(miniPlayerSrc), span: half, Demo: Demo.MiniPlayerDemo },
  { id: "wheel-picker", name: "Wheel picker", text: "A drum for times and dates. It spins with real weight and ticks past each choice.", src: installed(wheelPickerSrc), span: half, Demo: Demo.WheelPickerDemo },
  { id: "press-menu", name: "Press menu", text: "Hold anything to lift it off the page, with reactions above and actions below.", src: installed(pressMenuSrc), span: half, Demo: Demo.PressMenuDemo },
  { id: "level-slider", name: "Level slider", text: "A slider big enough to use without looking. It stretches when you push past the end.", src: installed(levelSliderSrc), span: half, Demo: Demo.LevelSliderDemo },
  { id: "bottom-sheet", name: "Bottom sheet", text: "A sheet with stops. It lands where you throw it, and its list scrolls at the top.", src: installed(bottomSheetSrc), span: half, Demo: Demo.BottomSheetDemo },
  { id: "amount-pad", name: "Amount pad", text: "A keypad for money. Digits drop in, shrink to fit, and shake when it’s too much.", src: installed(amountPadSrc), span: half, Demo: Demo.AmountPadDemo },
  { id: "photo-viewer", name: "Photo viewer", text: "Photos grow out of their thumbnail, zoom under two fingers, and drop back into place.", src: installed(photoViewerSrc), span: half, Demo: Demo.PhotoViewerDemo },
  { id: "day-picker", name: "Day picker", text: "One week that opens into the month. Swipe through time, or pull the handle down.", src: installed(dayPickerSrc), span: half, Demo: Demo.DayPickerDemo },
  { id: "swipe-row", name: "Swipe row", text: "Actions behind a list row. Swipe a little to see them, or all the way to finish.", src: installed(swipeRowSrc), span: half, Demo: Demo.SwipeRowDemo },
  { id: "stretch-header", name: "Stretch header", text: "A big photo that stretches when pulled and folds into a slim bar as you scroll.", src: installed(stretchHeaderSrc), span: half, Demo: Demo.StretchHeaderDemo },
  { id: "pull-refresh", name: "Pull refresh", text: "A string of dots sags as you pull, snaps tight, then ripples until the news is in.", src: installed(pullRefreshSrc), span: half, Demo: Demo.PullRefreshDemo },
]
