import type * as React from "react"

import { items as agentic } from "../../agentic-components/src/catalog"
import agenticCss from "../../agentic-components/src/tokens.css?raw"
import { items as buttons } from "../../buttons/src/catalog"
import buttonsCss from "../../buttons/src/tokens.css?raw"
import { items as cards } from "../../cards-carousels/src/catalog"
import cardsCss from "../../cards-carousels/src/tokens.css?raw"
import { items as charts } from "../../charts-data/src/catalog"
import chartsCss from "../../charts-data/src/tokens.css?raw"
import { items as sections } from "../../landing-sections/src/catalog"
import sectionsCss from "../../landing-sections/src/tokens.css?raw"
import { items as inputs } from "../../inputs/src/catalog"
import inputsCss from "../../inputs/src/tokens.css?raw"
import { items as menus } from "../../menus-popups/src/catalog"
import menusCss from "../../menus-popups/src/tokens.css?raw"
import { items as mobile } from "../../mobile-components/src/catalog"
import mobileCss from "../../mobile-components/src/tokens.css?raw"

export interface Item {
  id: string
  name: string
  text: string
  src: string
  span: string
  Demo: React.ComponentType
}
export interface Package {
  /** Used in the address: #buttons, #buttons-hold-button. */
  id: string
  name: string
  short: string
  text: string
  /** The component shown on its cover on the Components page. */
  cover: string
  items: Item[]
  css: string
  hooks: Record<string, string>
}

const raw = (files: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(files).map(([path, code]) => [path.split("/").pop()!.replace(/\.tsx?$/, ""), String(code)]))
const own = (items: Item[]) =>
  items.map((i) => ({ ...i, src: i.src.replace(/@\/registry\/[\w-]+\/ui\//g, "@/components/ui/").replace(/@\/registry\/[\w-]+\/hooks\//g, "@/hooks/") }))

/** To add a package: one entry here, one alias in vite.config.ts and tsconfig.json, three lines in index.css. */
export const packages: Package[] = [
  {
    id: "mobile",
    name: "Mobile",
    short: "Mobile",
    text: "The parts every phone app needs, made to feel good under a thumb. Tap them, pull them, flick them.",
    cover: "mini-player",
    items: own(mobile),
    css: mobileCss,
    hooks: raw(import.meta.glob("../../mobile-components/registry/mobile/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "buttons",
    name: "Buttons",
    short: "Buttons",
    text: "Every press gets an answer straight away. Poke them, break them, unzip them.",
    cover: "jelly-button",
    items: own(buttons),
    css: buttonsCss,
    hooks: raw(import.meta.glob("../../buttons/registry/buttons/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "inputs",
    name: "Inputs",
    short: "Inputs",
    text: "Everything people type, pick, slide, drop or sign. Fill them in and see what they do.",
    cover: "mood-slider",
    items: own(inputs),
    css: inputsCss,
    hooks: raw(import.meta.glob("../../inputs/registry/inputs/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "cards",
    name: "Cards and carousels",
    short: "Cards",
    text: "Paper that bends, prints that swing, a day you can drag. Every one behaves like the real thing.",
    cover: "wallet",
    items: own(cards),
    css: cardsCss,
    hooks: raw(import.meta.glob("../../cards-carousels/registry/cards/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "charts",
    name: "Charts and data",
    short: "Charts",
    text: "Numbers you can touch. Slide along them, open them up, throw them around.",
    cover: "line-chart",
    items: own(charts),
    css: chartsCss,
    hooks: raw(import.meta.glob("../../charts-data/registry/charts/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "sections",
    name: "Landing sections",
    short: "Sections",
    text: "A whole web page, top to bottom, in pieces that each do something. Bring your own colours and type.",
    cover: "sentence-hero",
    items: own(sections),
    css: sectionsCss,
    hooks: raw(import.meta.glob("../../landing-sections/registry/sections/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "menus",
    name: "Menus and pop-ups",
    short: "Menus",
    text: "Ways to get around, and to ask, tell and show. Each one sits in a small app, so you can use it for real.",
    cover: "dock",
    items: own(menus),
    css: menusCss,
    hooks: raw(import.meta.glob("../../menus-popups/registry/menus/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "agentic",
    name: "Agentic components",
    short: "Agentic",
    text: "Show what an AI agent is doing, and let people step in. When it’s their turn, things turn blue.",
    cover: "agent-island",
    items: own(agentic),
    css: agenticCss,
    hooks: raw(import.meta.glob("../../agentic-components/registry/agentic/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
]

export const total = packages.reduce((n, p) => n + p.items.length, 0)
