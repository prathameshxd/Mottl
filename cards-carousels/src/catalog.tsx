import type { ComponentType } from "react"

import walletSrc from "@/registry/cards/ui/wallet.tsx?raw"
import tiltcardSrc from "@/registry/cards/ui/tilt-card.tsx?raw"
import cardSrc from "@/registry/cards/ui/card.tsx?raw"
import expandcardSrc from "@/registry/cards/ui/expand-card.tsx?raw"
import coasterSrc from "@/registry/cards/ui/coaster.tsx?raw"
import slinkySrc from "@/registry/cards/ui/slinky.tsx?raw"
import juggleSrc from "@/registry/cards/ui/juggle.tsx?raw"
import spreadSrc from "@/registry/cards/ui/spread.tsx?raw"
import projectorSrc from "@/registry/cards/ui/projector.tsx?raw"
import magazineSrc from "@/registry/cards/ui/magazine.tsx?raw"
import darkroomSrc from "@/registry/cards/ui/darkroom.tsx?raw"
import halftoneSrc from "@/registry/cards/ui/halftone.tsx?raw"
import helixSrc from "@/registry/cards/ui/helix.tsx?raw"
import billboardSrc from "@/registry/cards/ui/billboard.tsx?raw"
import popupSrc from "@/registry/cards/ui/pop-up.tsx?raw"
import letterSrc from "@/registry/cards/ui/letter.tsx?raw"
import foggedglassSrc from "@/registry/cards/ui/fogged-glass.tsx?raw"
import badgeSrc from "@/registry/cards/ui/badge.tsx?raw"
import profilecardSrc from "@/registry/cards/ui/profile-card.tsx?raw"
import pricingcardSrc from "@/registry/cards/ui/pricing-card.tsx?raw"
import eventcardSrc from "@/registry/cards/ui/event-card.tsx?raw"
import beforeafterSrc from "@/registry/cards/ui/before-after.tsx?raw"
import statcardSrc from "@/registry/cards/ui/stat-card.tsx?raw"
import foldercardSrc from "@/registry/cards/ui/folder-card.tsx?raw"
import cubewallSrc from "@/registry/cards/ui/cube-wall.tsx?raw"
import pillowsSrc from "@/registry/cards/ui/pillows.tsx?raw"
import ribbonSrc from "@/registry/cards/ui/ribbon.tsx?raw"
import shatterSrc from "@/registry/cards/ui/shatter.tsx?raw"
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
  { id: "coaster", name: "Coaster", text: "Big cards on a roller coaster. Change the picture and the whole train rides the loop.", src: installed(coasterSrc), span: "lg:col-span-12", Demo: Demo.CoasterDemo },
  { id: "slinky", name: "Slinky", text: "A spring with a picture on each end. It walks end over end and lands on the next one.", src: installed(slinkySrc), span: "lg:col-span-12", Demo: Demo.SlinkyDemo },
  { id: "juggle", name: "Juggle", text: "One card in hand and the rest in the air. Throw it, or point at a flying one and time slows down.", src: installed(juggleSrc), span: "lg:col-span-12", Demo: Demo.JuggleDemo },
  { id: "profile-card", name: "Profile card", text: "Tap the round picture and it grows until the whole card is the portrait.", src: installed(profilecardSrc), span: "lg:col-span-4", Demo: Demo.ProfileCardDemo },
  { id: "pricing-card", name: "Pricing card", text: "A price tag on a string. Slide the seats and the digits roll.", src: installed(pricingcardSrc), span: "lg:col-span-4", Demo: Demo.PricingCardDemo },
  { id: "event-card", name: "Event card", text: "A ticket. Say you are going and it gets stamped, hard.", src: installed(eventcardSrc), span: "lg:col-span-4", Demo: Demo.EventCardDemo },
  { id: "cube-wall", name: "Cube wall", text: "150 cubes with a different picture on every side. They turn in a wave that starts at your finger.", src: installed(cubewallSrc), span: "lg:col-span-12", Demo: Demo.CubeWallDemo },
  { id: "before-after", name: "Before and after", text: "Two versions of one picture. The edge leans and swings as you pull it.", src: installed(beforeafterSrc), span: "lg:col-span-12", Demo: Demo.BeforeAfterDemo },
  { id: "stat-card", name: "Stat card", text: "One number and how it got there. Run a finger along the line to go back in time.", src: installed(statcardSrc), span: "lg:col-span-6", Demo: Demo.StatCardDemo },
  { id: "folder-card", name: "Folder card", text: "A folder with something in it. Point and it peeks. Tap, and the papers fan out.", src: installed(foldercardSrc), span: "lg:col-span-6", Demo: Demo.FolderCardDemo },
  { id: "projector", name: "Projector", text: "A slide projector. Turn the tray and the next slide drops into the light, then the lens finds its focus.", src: installed(projectorSrc), span: "lg:col-span-12", Demo: Demo.ProjectorDemo },
  { id: "pillows", name: "Pillows", text: "Pictures on fat cushions. Push the row and they squash into each other. Poke the one in front.", src: installed(pillowsSrc), span: "lg:col-span-12", Demo: Demo.PillowsDemo },
  { id: "pop-up", name: "Pop-up", text: "A greeting card with a paper scene folded inside. Tap it and every layer stands up.", src: installed(popupSrc), span: "lg:col-span-6", Demo: Demo.PopUpDemo },
  { id: "letter", name: "Letter", text: "A sealed envelope. Break the wax, the flap folds back and the letter comes up to be read.", src: installed(letterSrc), span: "lg:col-span-6", Demo: Demo.LetterDemo },
  { id: "magazine", name: "Magazine", text: "Pages that bend like paper. Pull one over by hand, or tap a side to turn it.", src: installed(magazineSrc), span: "lg:col-span-12", Demo: Demo.MagazineDemo },
  { id: "ribbon", name: "Ribbon", text: "All the pictures are printed on one ribbon that winds through the room. Pull it and it runs.", src: installed(ribbonSrc), span: "lg:col-span-12", Demo: Demo.RibbonDemo },
  { id: "darkroom", name: "Darkroom", text: "Wet prints on a line under a red light. Pull the line, and the one in the middle is seen in daylight.", src: installed(darkroomSrc), span: "lg:col-span-12", Demo: Demo.DarkroomDemo },
  { id: "fogged-glass", name: "Fogged glass", text: "A cold window. Wipe it clear, watch the drops run, and it mists over again.", src: installed(foggedglassSrc), span: "lg:col-span-6", Demo: Demo.FoggedGlassDemo },
  { id: "badge", name: "Badge", text: "A pass on a strap that really swings. Drag it, throw it, or tap to turn it over.", src: installed(badgeSrc), span: "lg:col-span-6", Demo: Demo.BadgeDemo },
  { id: "helix", name: "Helix", text: "Curved prints on a spiral that never ends. Spin it and it climbs.", src: installed(helixSrc), span: "lg:col-span-12", Demo: Demo.HelixDemo },
  { id: "shatter", name: "Shatter", text: "The picture bursts from where you touch it, and the next one puts itself together. Pull slowly to hold the pieces in the air.", src: installed(shatterSrc), span: "lg:col-span-12", Demo: Demo.ShatterDemo },
  { id: "halftone", name: "Halftone", text: "A picture made of dots. Tap anywhere and a wave closes them on one photo and opens them on the next.", src: installed(halftoneSrc), span: "lg:col-span-12", Demo: Demo.HalftoneDemo },
  { id: "billboard", name: "Billboard", text: "A roadside sign that turns. Each slat has three sides, and they flip in a wave from your finger.", src: installed(billboardSrc), span: "lg:col-span-12", Demo: Demo.BillboardDemo },
  { id: "spread", name: "Spread", text: "One long print, folded like a paper concertina. Tap a picture and it unfolds, or pull the paper along.", src: installed(spreadSrc), span: "lg:col-span-12", Demo: Demo.SpreadDemo },
  { id: "wallet", name: "Wallet", text: "A pile of bank cards. Tap one and it jumps out while the others duck down.", src: installed(walletSrc), span: "lg:col-span-7", Demo: Demo.WalletDemo },
  { id: "tilt-card", name: "Tilt card", text: "Leans towards your pointer or finger while a foil of dots catches the light.", src: installed(tiltcardSrc), span: "lg:col-span-5", Demo: Demo.TiltCardDemo },
  { id: "card", name: "Card", text: "The base for everything else. The whole surface presses, and buttons inside still work on their own.", src: installed(cardSrc), span: "lg:col-span-12", Demo: Demo.CardDemo },
  { id: "expand-card", name: "Expand card", text: "Tap one and it grows out of its own place into a full view. Closing sends it back.", src: installed(expandcardSrc), span: "lg:col-span-12", Demo: Demo.ExpandCardDemo },
]
