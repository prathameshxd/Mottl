import type { ComponentType } from "react"

import sentenceheroSrc from "@/registry/sections/ui/sentence-hero.tsx?raw"
import openingheroSrc from "@/registry/sections/ui/opening-hero.tsx?raw"
import siteheaderSrc from "@/registry/sections/ui/site-header.tsx?raw"
import logostorySrc from "@/registry/sections/ui/logo-story.tsx?raw"
import featureboardSrc from "@/registry/sections/ui/feature-board.tsx?raw"
import stepspathSrc from "@/registry/sections/ui/steps-path.tsx?raw"
import crossedoutSrc from "@/registry/sections/ui/crossed-out.tsx?raw"
import pricingscaleSrc from "@/registry/sections/ui/pricing-scale.tsx?raw"
import voicesSrc from "@/registry/sections/ui/voices.tsx?raw"
import asklistSrc from "@/registry/sections/ui/ask-list.tsx?raw"
import ticketwaitlistSrc from "@/registry/sections/ui/ticket-waitlist.tsx?raw"
import gathercallSrc from "@/registry/sections/ui/gather-call.tsx?raw"
import tallfooterSrc from "@/registry/sections/ui/tall-footer.tsx?raw"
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

const installed = (src: string) => src.replaceAll("@/registry/sections/ui/", "@/components/ui/").replaceAll("@/registry/sections/hooks/", "@/hooks/")

export const items: CatalogItem[] = [
  { id: "sentence-hero", name: "Sentence hero", text: "The headline is the form. Tap an underlined word to change it, and the button keeps up.", src: installed(sentenceheroSrc), span: "lg:col-span-12", Demo: Demo.SentenceHeroDemo },
  { id: "opening-hero", name: "Opening hero", text: "A small window sits in the headline. Scroll, and it opens until the picture fills the screen.", src: installed(openingheroSrc), span: "lg:col-span-12", Demo: Demo.OpeningHeroDemo },
  { id: "site-header", name: "Site header", text: "A full bar that gathers into a pill as you scroll, and tells you which part you are in.", src: installed(siteheaderSrc), span: "lg:col-span-12", Demo: Demo.SiteHeaderDemo },
  { id: "logo-story", name: "Logo story", text: "Logos with something to say. Point at one and the sentence above tells you what they do with it.", src: installed(logostorySrc), span: "lg:col-span-12", Demo: Demo.LogoStoryDemo },
  { id: "feature-board", name: "Feature board", text: "Live tiles instead of icons. Tap a small one and it swaps places with the big one, ready to play with.", src: installed(featureboardSrc), span: "lg:col-span-12", Demo: Demo.FeatureBoardDemo },
  { id: "steps-path", name: "Steps path", text: "One thick line, drawn by your scrolling. Each step wakes up as the line reaches it.", src: installed(stepspathSrc), span: "lg:col-span-12", Demo: Demo.StepsPathDemo },
  { id: "crossed-out", name: "Crossed out", text: "Before and after, in words. A thick pen crosses out the old way as you scroll and writes the new one beside it.", src: installed(crossedoutSrc), span: "lg:col-span-12", Demo: Demo.CrossedOutDemo },
  { id: "pricing-scale", name: "Pricing scale", text: "Drag the scale to the size of your team. The plan that fits steps forward with the real price.", src: installed(pricingscaleSrc), span: "lg:col-span-12", Demo: Demo.PricingScaleDemo },
  { id: "voices", name: "Voices", text: "One quote at a time, set large. The words ink themselves in at the speed you read.", src: installed(voicesSrc), span: "lg:col-span-12", Demo: Demo.VoicesDemo },
  { id: "ask-list", name: "Ask list", text: "Type a question and the ones that fit rise to the top, with your words marked.", src: installed(asklistSrc), span: "lg:col-span-12", Demo: Demo.AskListDemo },
  { id: "ticket-waitlist", name: "Ticket waitlist", text: "The form is printed on a ticket. Join, and the stub tears off with your number on it.", src: installed(ticketwaitlistSrc), span: "lg:col-span-12", Demo: Demo.TicketWaitlistDemo },
  { id: "gather-call", name: "Gather call", text: "Pictures float around the edges. Point at the button and they all come and stand behind it.", src: installed(gathercallSrc), span: "lg:col-span-12", Demo: Demo.GatherCallDemo },
  { id: "tall-footer", name: "Tall footer", text: "Your name, as wide as the page. The letters stretch up towards your pointer or finger.", src: installed(tallfooterSrc), span: "lg:col-span-12", Demo: Demo.TallFooterDemo },
]
