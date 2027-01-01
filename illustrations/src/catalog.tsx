import type { ComponentType } from "react"

import stepwellSrc from "@/registry/illustrations/ui/stepwell.tsx?raw"
import dustMothSrc from "@/registry/illustrations/ui/dust-moth.tsx?raw"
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
  { id: "stepwell", name: "Stepwell", text: "An old stepwell printed in one grainy ink. Drag the sun across the day and the shadows go with it. At night the lamps are lit, and a tap sends up the birds.", src: installed(stepwellSrc), span: "lg:col-span-6", Demo: Demo.StepwellDemo },
  { id: "dust-moth", name: "Dust moth", text: "A moth made of 96,000 specks of dust. Brush it off the wings, and it drifts about and settles again. Tap, and the dust comes back as another moth.", src: installed(dustMothSrc), span: "lg:col-span-6", Demo: Demo.DustMothDemo },
]
