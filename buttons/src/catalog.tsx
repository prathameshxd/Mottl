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
  { id: "jelly-button", name: "Jelly button", text: "A soft skin that bulges towards your pointer and wobbles when you poke it.", src: installed(jellybuttonSrc), span: "lg:col-span-7", Demo: Demo.JellyButtonDemo },
  { id: "shred-button", name: "Shred button", text: "Delete that feels like deleting. The button goes through a shredder.", src: installed(shredbuttonSrc), span: "lg:col-span-5", Demo: Demo.ShredButtonDemo },
  { id: "flap-button", name: "Flap button", text: "An old departure board you can press. Letters rattle past until the right one lands.", src: installed(flapbuttonSrc), span: "lg:col-span-7", Demo: Demo.FlapButtonDemo },
  { id: "dust-button", name: "Dust button", text: "Blows apart into grains, then gathers into its next state.", src: installed(dustbuttonSrc), span: "lg:col-span-5", Demo: Demo.DustButtonDemo },
  { id: "ripple-button", name: "Ripple button", text: "The surface is a sheet of dots. Each press sends a wave out from your finger.", src: installed(ripplebuttonSrc), span: "lg:col-span-12", Demo: Demo.RippleButtonDemo },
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
