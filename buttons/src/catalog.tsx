import type { ComponentType } from "react"

import jellybuttonSrc from "@/registry/buttons/ui/jelly-button.tsx?raw"
import flapbuttonSrc from "@/registry/buttons/ui/flap-button.tsx?raw"
import shredbuttonSrc from "@/registry/buttons/ui/shred-button.tsx?raw"
import dustbuttonSrc from "@/registry/buttons/ui/dust-button.tsx?raw"
import ripplebuttonSrc from "@/registry/buttons/ui/ripple-button.tsx?raw"
import magneticbuttonSrc from "@/registry/buttons/ui/magnetic-button.tsx?raw"
import flipbuttonSrc from "@/registry/buttons/ui/flip-button.tsx?raw"
import rollbuttonSrc from "@/registry/buttons/ui/roll-button.tsx?raw"
import splitbuttonSrc from "@/registry/buttons/ui/split-button.tsx?raw"
import likebuttonSrc from "@/registry/buttons/ui/like-button.tsx?raw"
import actionbuttonSrc from "@/registry/buttons/ui/action-button.tsx?raw"
import quantitybuttonSrc from "@/registry/buttons/ui/quantity-button.tsx?raw"
import holdbuttonSrc from "@/registry/buttons/ui/hold-button.tsx?raw"
import rollingnumberSrc from "@/registry/buttons/ui/rolling-number.tsx?raw"
import buttonSrc from "@/registry/buttons/ui/button.tsx?raw"
import planebuttonSrc from "@/registry/buttons/ui/plane-button.tsx?raw"
import fingerprintbuttonSrc from "@/registry/buttons/ui/fingerprint-button.tsx?raw"
import receiptbuttonSrc from "@/registry/buttons/ui/receipt-button.tsx?raw"
import glassbuttonSrc from "@/registry/buttons/ui/glass-button.tsx?raw"
import pourbuttonSrc from "@/registry/buttons/ui/pour-button.tsx?raw"
import zipbuttonSrc from "@/registry/buttons/ui/zip-button.tsx?raw"
import heatbuttonSrc from "@/registry/buttons/ui/heat-button.tsx?raw"
import vinylbuttonSrc from "@/registry/buttons/ui/vinyl-button.tsx?raw"
import fusebuttonSrc from "@/registry/buttons/ui/fuse-button.tsx?raw"
import guardbuttonSrc from "@/registry/buttons/ui/guard-button.tsx?raw"
import peelbuttonSrc from "@/registry/buttons/ui/peel-button.tsx?raw"
import shutterbuttonSrc from "@/registry/buttons/ui/shutter-button.tsx?raw"
import coinbuttonSrc from "@/registry/buttons/ui/coin-button.tsx?raw"
import scratchbuttonSrc from "@/registry/buttons/ui/scratch-button.tsx?raw"
import snapbuttonSrc from "@/registry/buttons/ui/snap-button.tsx?raw"
import flamebuttonSrc from "@/registry/buttons/ui/flame-button.tsx?raw"
import studbuttonSrc from "@/registry/buttons/ui/stud-button.tsx?raw"
import plugbuttonSrc from "@/registry/buttons/ui/plug-button.tsx?raw"
import bowbuttonSrc from "@/registry/buttons/ui/bow-button.tsx?raw"
import ringpullbuttonSrc from "@/registry/buttons/ui/ring-pull-button.tsx?raw"
import freezebuttonSrc from "@/registry/buttons/ui/freeze-button.tsx?raw"
import bellbuttonSrc from "@/registry/buttons/ui/bell-button.tsx?raw"
import teabuttonSrc from "@/registry/buttons/ui/tea-button.tsx?raw"
import wishbonebuttonSrc from "@/registry/buttons/ui/wishbone-button.tsx?raw"
import sandbuttonSrc from "@/registry/buttons/ui/sand-button.tsx?raw"
import crushbuttonSrc from "@/registry/buttons/ui/crush-button.tsx?raw"
import blisterpackSrc from "@/registry/buttons/ui/blister-pack.tsx?raw"
import bubblewrapSrc from "@/registry/buttons/ui/bubble-wrap.tsx?raw"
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

const installed = (src: string) => src.replaceAll("@/registry/buttons/ui/", "@/components/ui/").replaceAll("@/registry/buttons/hooks/", "@/hooks/")

export const items: CatalogItem[] = [
  { id: "snap-button", name: "Snap button", text: "Split the bill. Say how many people, press, and the bar bends and snaps into that many shares.", src: installed(snapbuttonSrc), span: "lg:col-span-7", Demo: Demo.SnapButtonDemo },
  { id: "flame-button", name: "Flame button", text: "Refer a friend. Your match lights theirs, yours keeps burning, and one button becomes two.", src: installed(flamebuttonSrc), span: "lg:col-span-5", Demo: Demo.FlameButtonDemo },
  { id: "stud-button", name: "Stud button", text: "Follow with a press stud. Press to click it shut, pull the straps apart to undo it.", src: installed(studbuttonSrc), span: "lg:col-span-5", Demo: Demo.StudButtonDemo },
  { id: "plug-button", name: "Plug button", text: "Connect an account. Push the plug in and the button powers up. Pull it out and the cable whips back.", src: installed(plugbuttonSrc), span: "lg:col-span-7", Demo: Demo.PlugButtonDemo },
  { id: "bow-button", name: "Bow button", text: "A present to press. Tug the ribbon, the bow comes undone and the wrapping opens. Press again to wrap it up.", src: installed(bowbuttonSrc), span: "lg:col-span-7", Demo: Demo.BowButtonDemo },
  { id: "ring-pull-button", name: "Ring pull button", text: "Claim a reward. Pull the ring and the lid rolls back like a tin. The code is inside, and a press copies it.", src: installed(ringpullbuttonSrc), span: "lg:col-span-5", Demo: Demo.RingPullButtonDemo },
  { id: "freeze-button", name: "Freeze button", text: "Lock a card. Frost grows over it from where you press. Rub the ice off with a finger to use it again.", src: installed(freezebuttonSrc), span: "lg:col-span-7", Demo: Demo.FreezeButtonDemo },
  { id: "bell-button", name: "Bell button", text: "Ask to be told. Ring the brass bell and the sound runs through the button. Press again and a hand mutes it.", src: installed(bellbuttonSrc), span: "lg:col-span-5", Demo: Demo.BellButtonDemo },
  { id: "tea-button", name: "Tea button", text: "Take a break. Dunk the bag and the tea swirls through the water. Press again for a fresh glass.", src: installed(teabuttonSrc), span: "lg:col-span-5", Demo: Demo.TeaButtonDemo },
  { id: "wishbone-button", name: "Wishbone button", text: "A lucky dip. Pull both ends until the wishbone cracks, and the longer piece is yours.", src: installed(wishbonebuttonSrc), span: "lg:col-span-7", Demo: Demo.WishboneButtonDemo },
  { id: "sand-button", name: "Sand button", text: "Remind me later. The glass turns over and real grains run until the time is up.", src: installed(sandbuttonSrc), span: "lg:col-span-7", Demo: Demo.SandButtonDemo },
  { id: "crush-button", name: "Crush button", text: "Compress a file. A hydraulic press folds the block to its new size, and the meter counts down with it.", src: installed(crushbuttonSrc), span: "lg:col-span-5", Demo: Demo.CrushButtonDemo },
  { id: "blister-pack", name: "Blister pack", text: "For the few you have left. Push one through the foil, and it drops out of the back and stays gone.", src: installed(blisterpackSrc), span: "lg:col-span-7", Demo: Demo.BlisterPackDemo },
  { id: "bubble-wrap", name: "Bubble wrap", text: "Clear your notifications. Pop them one by one, or run a finger over the lot.", src: installed(bubblewrapSrc), span: "lg:col-span-5", Demo: Demo.BubbleWrapDemo },
  { id: "jelly-button", name: "Jelly button", text: "A soft skin that bulges towards your pointer and wobbles when you poke it.", src: installed(jellybuttonSrc), span: "lg:col-span-7", Demo: Demo.JellyButtonDemo },
  { id: "shred-button", name: "Shred button", text: "Delete that feels like deleting. The button goes through a shredder.", src: installed(shredbuttonSrc), span: "lg:col-span-5", Demo: Demo.ShredButtonDemo },
  { id: "flap-button", name: "Flap button", text: "An old departure board you can press. Letters rattle past until the right one lands.", src: installed(flapbuttonSrc), span: "lg:col-span-7", Demo: Demo.FlapButtonDemo },
  { id: "dust-button", name: "Dust button", text: "Blows apart into grains, then gathers into its next state.", src: installed(dustbuttonSrc), span: "lg:col-span-5", Demo: Demo.DustButtonDemo },
  { id: "ripple-button", name: "Ripple button", text: "The surface is a sheet of dots. Each press sends a wave out from your finger.", src: installed(ripplebuttonSrc), span: "lg:col-span-12", Demo: Demo.RippleButtonDemo },
  { id: "plane-button", name: "Plane button", text: "Folds itself into a paper plane and flies off with your message.", src: installed(planebuttonSrc), span: "lg:col-span-7", Demo: Demo.PlaneButtonDemo },
  { id: "fingerprint-button", name: "Fingerprint button", text: "Hold your finger on it. The ridges light up one by one until it knows you.", src: installed(fingerprintbuttonSrc), span: "lg:col-span-5", Demo: Demo.FingerprintButtonDemo },
  { id: "receipt-button", name: "Receipt button", text: "Pays, then prints the receipt from its own bottom edge. Press again to tear it off.", src: installed(receiptbuttonSrc), span: "lg:col-span-5", Demo: Demo.ReceiptButtonDemo },
  { id: "glass-button", name: "Glass button", text: "Real glass. It cracks where you hit it, and the third hit brings it down.", src: installed(glassbuttonSrc), span: "lg:col-span-7", Demo: Demo.GlassButtonDemo },
  { id: "pour-button", name: "Pour button", text: "Fills with water as the download runs. Run a finger over it and the surface sloshes.", src: installed(pourbuttonSrc), span: "lg:col-span-7", Demo: Demo.PourButtonDemo },
  { id: "zip-button", name: "Zip button", text: "Cloth with a working zip. Press it, or drag the puller across.", src: installed(zipbuttonSrc), span: "lg:col-span-5", Demo: Demo.ZipButtonDemo },
  { id: "heat-button", name: "Heat button", text: "Remembers your touch. Every finger leaves a warm trail that slowly cools.", src: installed(heatbuttonSrc), span: "lg:col-span-5", Demo: Demo.HeatButtonDemo },
  { id: "vinyl-button", name: "Vinyl button", text: "Play slides the record out of its sleeve and brings it up to speed.", src: installed(vinylbuttonSrc), span: "lg:col-span-7", Demo: Demo.VinylButtonDemo },
  { id: "fuse-button", name: "Fuse button", text: "Delete with time to think. Call it off before the fuse burns all the way round.", src: installed(fusebuttonSrc), span: "lg:col-span-6", Demo: Demo.FuseButtonDemo },
  { id: "guard-button", name: "Guard button", text: "A red button under a clear cover. Lift the cover first, then press.", src: installed(guardbuttonSrc), span: "lg:col-span-6", Demo: Demo.GuardButtonDemo },
  { id: "peel-button", name: "Peel button", text: "A sticker. The corner lifts as you come near, and a press peels it off.", src: installed(peelbuttonSrc), span: "lg:col-span-5", Demo: Demo.PeelButtonDemo },
  { id: "shutter-button", name: "Shutter button", text: "Steel blades close like a camera shutter and open on the other state.", src: installed(shutterbuttonSrc), span: "lg:col-span-7", Demo: Demo.ShutterButtonDemo },
  { id: "coin-button", name: "Coin button", text: "Every press flips a coin into the slot. Tap fast and they pile up in the air.", src: installed(coinbuttonSrc), span: "lg:col-span-7", Demo: Demo.CoinButtonDemo },
  { id: "scratch-button", name: "Scratch button", text: "Silver foil over a secret. Scratch it off with a finger, or press once.", src: installed(scratchbuttonSrc), span: "lg:col-span-5", Demo: Demo.ScratchButtonDemo },
  { id: "magnetic-button", name: "Magnetic button", text: "Leaves its place to meet your pointer, then snaps home.", src: installed(magneticbuttonSrc), span: "lg:col-span-4", Demo: Demo.MagneticButtonDemo },
  { id: "flip-button", name: "Flip button", text: "A solid block with an answer on each side. Press to roll it over.", src: installed(flipbuttonSrc), span: "lg:col-span-4", Demo: Demo.FlipButtonDemo },
  { id: "roll-button", name: "Roll button", text: "Letters roll over one after another, like a barrel lock.", src: installed(rollbuttonSrc), span: "lg:col-span-4", Demo: Demo.RollButtonDemo },
  { id: "split-button", name: "Split button", text: "One pill that breaks into round actions, then joins up again.", src: installed(splitbuttonSrc), span: "lg:col-span-7", Demo: Demo.SplitButtonDemo },
  { id: "like-button", name: "Like button", text: "The heart bounces, dots fly out and the count rolls over.", src: installed(likebuttonSrc), span: "lg:col-span-5", Demo: Demo.LikeButtonDemo },
  { id: "action-button", name: "Action button", text: "Shrinks to a ring of dots while it works, then opens again with the result.", src: installed(actionbuttonSrc), span: "lg:col-span-5", Demo: Demo.ActionButtonDemo },
  { id: "quantity-button", name: "Quantity button", text: "Opens into a counter on the first tap, and folds up again at zero.", src: installed(quantitybuttonSrc), span: "lg:col-span-7", Demo: Demo.QuantityButtonDemo },
  { id: "hold-button", name: "Hold button", text: "For things that are hard to take back. A quick tap only reminds you to hold.", src: installed(holdbuttonSrc), span: "lg:col-span-7", Demo: Demo.HoldButtonDemo },
  { id: "rolling-number", name: "Rolling number", text: "The digits behind the like and quantity buttons, for any number you have.", src: installed(rollingnumberSrc), span: "lg:col-span-5", Demo: Demo.RollingNumberDemo },
  { id: "button", name: "Button", text: "The everyday one. Five looks, four sizes, a springy press and dots on hover.", src: installed(buttonSrc), span: "lg:col-span-12", Demo: Demo.ButtonDemo },
]
