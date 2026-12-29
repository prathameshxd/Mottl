import type { ComponentType } from "react"

import walletSrc from "@/registry/cards/ui/wallet.tsx?raw"
import tiltcardSrc from "@/registry/cards/ui/tilt-card.tsx?raw"
import bankcardSrc from "@/registry/cards/ui/bank-card.tsx?raw"
import cardSrc from "@/registry/cards/ui/card.tsx?raw"
import expandcardSrc from "@/registry/cards/ui/expand-card.tsx?raw"
import swipedeckSrc from "@/registry/cards/ui/swipe-deck.tsx?raw"
import spreadSrc from "@/registry/cards/ui/spread.tsx?raw"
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

const installed = (src: string) => src.replaceAll("@/registry/cards/ui/", "@/components/ui/").replaceAll("@/registry/cards/hooks/", "@/hooks/")

export const items: CatalogItem[] = [
  { id: "wallet", name: "Wallet", text: "A pile of bank cards. Tap one and it jumps out while the others duck down.", src: installed(walletSrc), span: "lg:col-span-7", Demo: Demo.WalletDemo },
  { id: "tilt-card", name: "Tilt card", text: "Leans towards your pointer or finger while a foil of dots catches the light.", src: installed(tiltcardSrc), span: "lg:col-span-5", Demo: Demo.TiltCardDemo },
  { id: "bank-card", name: "Bank card", text: "Titanium, matte, gloss or foil, with a chip, raised digits and a back. Sized like the real thing.", src: installed(bankcardSrc), span: "lg:col-span-12", Demo: Demo.BankCardDemo },
  { id: "card", name: "Card", text: "The base for everything else. The whole surface presses, and buttons inside still work on their own.", src: installed(cardSrc), span: "lg:col-span-12", Demo: Demo.CardDemo },
  { id: "expand-card", name: "Expand card", text: "Tap one and it grows out of its own place into a full view. Closing sends it back.", src: installed(expandcardSrc), span: "lg:col-span-12", Demo: Demo.ExpandCardDemo },
  { id: "swipe-deck", name: "Swipe deck", text: "Throw a card left or right, or use the buttons. Undo brings it flying back.", src: installed(swipedeckSrc), span: "lg:col-span-12", Demo: Demo.SwipeDeckDemo },
  { id: "spread", name: "Spread", text: "One long print, folded like a paper concertina. Tap a picture and it unfolds, or pull the paper along.", src: installed(spreadSrc), span: "lg:col-span-12", Demo: Demo.SpreadDemo },
]
