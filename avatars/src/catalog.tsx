import type { ComponentType } from "react"

import doodleSrc from "@/registry/avatars/ui/doodle-avatar.tsx?raw"
import slotSrc from "@/registry/avatars/ui/slot-avatar.tsx?raw"
import engravedSrc from "@/registry/avatars/ui/engraved-avatar.tsx?raw"
import noodleSrc from "@/registry/avatars/ui/noodle-avatar.tsx?raw"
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
  { id: "doodle-avatar", name: "Doodle avatar", text: "A person drawn with a pen, with something going on above their head: a sea in their hair, a cat asleep, a volcano. Come near and it goes wild.", src: installed(doodleSrc), span: "lg:col-span-6", Demo: Demo.DoodleAvatarDemo },
  { id: "slot-avatar", name: "Slot avatar", text: "Hair, eyes and mouth on three drums. They roll like a slot machine and always stop at the same person.", src: installed(slotSrc), span: "lg:col-span-6", Demo: Demo.SlotAvatarDemo },
  { id: "engraved-avatar", name: "Engraved avatar", text: "A portrait made of nothing but flowing lines, like on a banknote. The face in them turns to look at you. Press it and it sinks.", src: installed(engravedSrc), span: "lg:col-span-6", Demo: Demo.EngravedAvatarDemo },
  { id: "noodle-avatar", name: "Noodle avatar", text: "A creature with a very long body. It slithers through its own knot, over and under itself, and swallows when you press it.", src: installed(noodleSrc), span: "lg:col-span-6", Demo: Demo.NoodleAvatarDemo },
]
