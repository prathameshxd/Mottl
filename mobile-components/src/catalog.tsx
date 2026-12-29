import type { ComponentType } from "react"

import miniPlayerSrc from "@/registry/mobile/ui/mini-player.tsx?raw"
import wheelPickerSrc from "@/registry/mobile/ui/wheel-picker.tsx?raw"
import pressMenuSrc from "@/registry/mobile/ui/press-menu.tsx?raw"
import levelSliderSrc from "@/registry/mobile/ui/level-slider.tsx?raw"
import bottomSheetSrc from "@/registry/mobile/ui/bottom-sheet.tsx?raw"
import amountPadSrc from "@/registry/mobile/ui/amount-pad.tsx?raw"
import photoViewerSrc from "@/registry/mobile/ui/photo-viewer.tsx?raw"
import dayPickerSrc from "@/registry/mobile/ui/day-picker.tsx?raw"
import tabBarSrc from "@/registry/mobile/ui/tab-bar.tsx?raw"
import swipeRowSrc from "@/registry/mobile/ui/swipe-row.tsx?raw"
import stretchHeaderSrc from "@/registry/mobile/ui/stretch-header.tsx?raw"
import pullRefreshSrc from "@/registry/mobile/ui/pull-refresh.tsx?raw"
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
const half = "lg:col-span-6"

export const items: CatalogItem[] = [
  { id: "mini-player", name: "Mini player", text: "A small player you pull up into a full one. The cover travels under your thumb.", src: installed(miniPlayerSrc), span: half, Demo: Demo.MiniPlayerDemo },
  { id: "wheel-picker", name: "Wheel picker", text: "A drum for times and dates. It spins with real weight and ticks past each choice.", src: installed(wheelPickerSrc), span: half, Demo: Demo.WheelPickerDemo },
  { id: "press-menu", name: "Press menu", text: "Hold anything to lift it off the page, with reactions above and actions below.", src: installed(pressMenuSrc), span: half, Demo: Demo.PressMenuDemo },
  { id: "level-slider", name: "Level slider", text: "A slider big enough to use without looking. It stretches when you push past the end.", src: installed(levelSliderSrc), span: half, Demo: Demo.LevelSliderDemo },
  { id: "bottom-sheet", name: "Bottom sheet", text: "A sheet with stops. It lands where you throw it, and its list scrolls at the top.", src: installed(bottomSheetSrc), span: half, Demo: Demo.BottomSheetDemo },
  { id: "amount-pad", name: "Amount pad", text: "A keypad for money. Digits drop in, shrink to fit, and shake when it’s too much.", src: installed(amountPadSrc), span: half, Demo: Demo.AmountPadDemo },
  { id: "photo-viewer", name: "Photo viewer", text: "Photos grow out of their thumbnail, zoom under two fingers, and drop back into place.", src: installed(photoViewerSrc), span: half, Demo: Demo.PhotoViewerDemo },
  { id: "day-picker", name: "Day picker", text: "One week that opens into the month. Swipe through time, or pull the handle down.", src: installed(dayPickerSrc), span: half, Demo: Demo.DayPickerDemo },
  { id: "tab-bar", name: "Tab bar", text: "The current tab opens to show its name, and the bar folds away while people read.", src: installed(tabBarSrc), span: half, Demo: Demo.TabBarDemo },
  { id: "swipe-row", name: "Swipe row", text: "Actions behind a list row. Swipe a little to see them, or all the way to finish.", src: installed(swipeRowSrc), span: half, Demo: Demo.SwipeRowDemo },
  { id: "stretch-header", name: "Stretch header", text: "A big photo that stretches when pulled and folds into a slim bar as you scroll.", src: installed(stretchHeaderSrc), span: half, Demo: Demo.StretchHeaderDemo },
  { id: "pull-refresh", name: "Pull refresh", text: "A string of dots sags as you pull, snaps tight, then ripples until the news is in.", src: installed(pullRefreshSrc), span: half, Demo: Demo.PullRefreshDemo },
]
