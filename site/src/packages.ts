import type * as React from "react"

import { items as agentic } from "../../agentic-components/src/catalog"
import agenticCss from "../../agentic-components/src/tokens.css?raw"
import { items as avatars } from "../../avatars/src/catalog"
import avatarsCss from "../../avatars/src/tokens.css?raw"
import { items as buttons } from "../../buttons/src/catalog"
import buttonsCss from "../../buttons/src/tokens.css?raw"
import { items as cards } from "../../cards-carousels/src/catalog"
import cardsCss from "../../cards-carousels/src/tokens.css?raw"
import { items as charts } from "../../charts-data/src/catalog"
import chartsCss from "../../charts-data/src/tokens.css?raw"
import { items as empty } from "../../empty-states/src/catalog"
import emptyCss from "../../empty-states/src/tokens.css?raw"
import { items as chat } from "../../chat/src/catalog"
import chatCss from "../../chat/src/tokens.css?raw"
import { items as illustrations } from "../../illustrations/src/catalog"
import illustrationsCss from "../../illustrations/src/tokens.css?raw"
import { items as inputs } from "../../inputs/src/catalog"
import inputsCss from "../../inputs/src/tokens.css?raw"
import { items as loaders } from "../../loaders/src/catalog"
import loadersCss from "../../loaders/src/tokens.css?raw"
import { items as menus } from "../../menus-popups/src/catalog"
import menusCss from "../../menus-popups/src/tokens.css?raw"
import { items as mobile } from "../../mobile-components/src/catalog"
import mobileCss from "../../mobile-components/src/tokens.css?raw"
import { community } from "./community"

export interface Item {
  id: string
  name: string
  text: string
  src: string
  span: string
  Demo: React.ComponentType
  /** Only on components from the community: who made it, its plain name, and extra search words. */
  by?: { name: string; link: string }
  called?: string
  uses?: string
}
export interface Package {
  /** Used in the address: /buttons/, /buttons/hold-button/. */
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

/** People keep the files in components/ui and hooks, so the imports point there. */
export const portable = (code: string) => code.replace(/@\/registry\/[\w-]+\/ui\//g, "@/components/ui/").replace(/@\/registry\/[\w-]+\/hooks\//g, "@/hooks/")
const raw = (files: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(files).map(([path, code]) => [path.split("/").pop()!.replace(/\.tsx?$/, ""), portable(String(code))]))
const own = (items: Item[]) => items.map((i) => ({ ...i, src: portable(i.src) }))

// Shader and use-glass are the same files in three packages, so only the copies in Inputs are read. See needs() in prompt.ts.

/** To add a package: one entry here, one alias in vite.config.ts and tsconfig.json, three lines in index.css. */
export const packages: Package[] = [
  {
    id: "mobile",
    name: "Mobile",
    short: "Mobile",
    text: "The parts every phone app needs, made to feel good under a thumb. Tap them, pull them, flick them.",
    cover: "tab-bar",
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
    cover: "switch",
    items: own(inputs),
    css: inputsCss,
    hooks: raw(import.meta.glob("../../inputs/registry/inputs/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "cards",
    name: "Cards and carousels",
    short: "Cards",
    text: "Cards that ride a roller coaster, paper that bends, prints that swing. Every one behaves like the real thing.",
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
    id: "loaders",
    name: "Loaders",
    short: "Loaders",
    text: "Nine that work inside your buttons, cards and fields, and seven to look at. Each has a proper ending.",
    cover: "uncurl",
    items: own(loaders),
    css: loadersCss,
    hooks: raw(import.meta.glob(["../../loaders/registry/loaders/hooks/*", "!**/shader.ts"], { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "menus",
    name: "Menus and pop-ups",
    short: "Menus",
    text: "Ways to get around, and to ask, tell and show. Each one sits in a small app, so you can use it for real.",
    cover: "dock",
    items: own(menus),
    css: menusCss,
    hooks: raw(import.meta.glob(["../../menus-popups/registry/menus/hooks/*", "!**/{shader,use-glass}.ts"], { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "avatars",
    name: "Avatars",
    short: "Avatars",
    text: "Profile pictures that are alive. Give them a name and it always gets the same face. Four sets, from pen doodles to portraits made of lines.",
    cover: "doodle-avatar",
    items: own(avatars),
    css: avatarsCss,
    hooks: raw(import.meta.glob("../../avatars/registry/avatars/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "empty",
    name: "Empty states",
    short: "Empty states",
    text: "Nine pictures for when there is nothing to show: no results, no connection, no data, an empty cart, a free day, no such page. All are plain interface that comes apart, and they answer to a finger.",
    cover: "falling-word",
    items: own(empty),
    css: emptyCss,
    hooks: raw(import.meta.glob("../../empty-states/registry/empty/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "illustrations",
    name: "Illustrations",
    short: "Illustrations",
    text: "Pictures with something going on in them. Move the sun, blow the dust away. For the top of a page, or any quiet corner of it.",
    cover: "stepwell",
    items: own(illustrations),
    css: illustrationsCss,
    hooks: raw(import.meta.glob("../../illustrations/registry/illustrations/hooks/*", { query: "?raw", import: "default", eager: true })),
  },
  {
    id: "chat",
    name: "Chat",
    short: "Chat",
    text: "Ten parts for people who talk to people: typing, undo send, replies, edits, voice notes, reactions, unread, failed, scheduled and polls. Hold them, pull them, squeeze them.",
    cover: "honest-typing",
    items: own(chat),
    css: chatCss,
    hooks: raw(import.meta.glob("../../chat/registry/chat/hooks/*", { query: "?raw", import: "default", eager: true })),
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

// A shelf with nothing on it isn't a package yet. Its page is there all the same, to say how to fill it.
community.items = own(community.items)
if (community.items.length) packages.push(community)

/** Every page of this kind, with or without components on it. */
export const places = packages.includes(community) ? packages : [...packages, community]

export const countOf = (pack: Package) => `${pack.items.length} ${pack.items.length === 1 ? "component" : "components"}`

/** Said as "140+". It counts itself, and moves up at each ten. */
export const total = `${Math.floor(packages.reduce((n, p) => n + p.items.length, 0) / 10) * 10}+`
