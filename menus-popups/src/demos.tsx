import * as React from "react"
import {
  Archive, Bell, BookOpen, Calendar, Contrast, Copy, CreditCard, Crop, Download, Eye, FlipVertical2, Globe, Image, Languages, Leaf, Link2, Lock, Mail, Moon, Move, Package, Palette, PenLine, RotateCw, Search, Send, Settings2, Share2, Sprout, Sun, Trash2, Truck, Undo2, UserPlus, Users, ZoomIn,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { CommandSearch, type CommandGroup } from "@/registry/menus/ui/command-search"
import { ContentsRail } from "@/registry/menus/ui/contents-rail"
import { CookieNotice } from "@/registry/menus/ui/cookie-notice"
import { Dialog } from "@/registry/menus/ui/dialog"
import { Dock, type DockItem } from "@/registry/menus/ui/dock"
import { Dropdown, type DropdownItem } from "@/registry/menus/ui/dropdown"
import { FolderTabs, type Folder } from "@/registry/menus/ui/folder-tabs"
import { HangTag } from "@/registry/menus/ui/hang-tag"
import { PeekMenu } from "@/registry/menus/ui/peek-menu"
import { RingMenu } from "@/registry/menus/ui/ring-menu"
import { Sidebar } from "@/registry/menus/ui/sidebar"
import { SiteMenu } from "@/registry/menus/ui/site-menu"
import { toast, Toasts } from "@/registry/menus/ui/toast"
import { Tour } from "@/registry/menus/ui/tour"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"

/** Each demo is a small app with colours of its own. The components only read the shared names. */
function world({ paper, ink, pop = "#ffffff", key = ink, onKey = "#ffffff" }: { paper: string; ink: string; pop?: string; key?: string; onKey?: string }) {
  const mix = (n: number) => `color-mix(in oklab, ${ink} ${n}%, ${pop})`
  return {
    "--background": paper, "--foreground": ink, "--card": pop, "--card-foreground": ink, "--popover": pop, "--popover-foreground": ink,
    "--muted": mix(6), "--muted-foreground": mix(68), "--accent": mix(9), "--accent-foreground": ink, "--border": mix(13), "--input": mix(24),
    "--primary": key, "--primary-foreground": onKey, "--ring": ink, "--destructive": "#c22a1c", "--destructive-solid": "#d23a28", "--destructive-foreground": "#ffffff",
    color: ink, backgroundColor: paper,
  } as React.CSSProperties
}
function Stage({ colors, className, children }: { colors: Parameters<typeof world>[0]; className?: string; children: React.ReactNode }) {
  return <div style={world(colors)} className={cn("@container relative isolate flex min-h-[37rem] min-w-0 flex-1 flex-col overflow-hidden rounded-[2rem]", className)}>{children}</div>
}
const Img = ({ id, className, style }: { id: PhotoId; className?: string; style?: React.CSSProperties }) => (
  <img src={photo(id).src} alt="" draggable={false} style={{ objectPosition: photo(id).focus, ...style }} className={cn("object-cover", className)} />
)
const pill = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none [&_svg]:size-[18px]"
const solid = cn(pill, "bg-primary text-primary-foreground")
const soft = cn(pill, "bg-accent text-foreground")

/* Command search: a desk with a view */

const views: { id: PhotoId; label: string }[] = [
  { id: "small-in-the-frame", label: "Pale courtyard" }, { id: "noon-stairs", label: "Noon stairs" }, { id: "warm-spiral", label: "Warm spiral" }, { id: "late-grapes", label: "Late grapes" }, { id: "dark-oranges", label: "Dark oranges" },
]
export function CommandSearchDemo() {
  const [open, setOpen] = React.useState(true)
  const [view, setView] = React.useState<PhotoId>("small-in-the-frame")
  const [said, setSaid] = React.useState("")
  const say = (text: string) => () => setSaid(text)
  const groups: CommandGroup[] = [
    { title: "Often used", items: [
      { id: "write", label: "Write a note", icon: <PenLine />, keys: ["N"], words: "new create document", onSelect: say("A blank note is open") },
      { id: "view", label: "Change the wallpaper", icon: <Image />, words: "background theme picture", items: views.map((v) => ({ id: v.id, label: v.label, icon: <Img id={v.id} className="size-8 rounded-[10px]" />, onSelect: () => { setView(v.id); setSaid(`Wallpaper: ${v.label}`) } })) },
      { id: "invoice", label: "Send an invoice", icon: <Send />, keys: ["I"], words: "bill pay money", onSelect: say("Invoice sent to Mira") },
    ] },
    { title: "Everything else", items: [
      { id: "quiet", label: "Turn on quiet mode", icon: <Moon />, words: "do not disturb sleep night", onSelect: say("Quiet until 8 tomorrow") },
      { id: "invite", label: "Invite someone", icon: <UserPlus />, words: "add member team people", onSelect: say("Invite link copied") },
      { id: "calendar", label: "Open the calendar", icon: <Calendar />, words: "date schedule events", onSelect: say("Nothing planned today") },
      { id: "settings", label: "Settings", icon: <Settings2 />, keys: ["⌘", ","], words: "preferences options account", onSelect: say("Settings") },
    ] },
  ]
  return (
    <Stage colors={{ paper: "#e9e4da", ink: "#1b1c22", key: "#1b1c22" }} className="min-h-[38rem]">
      {views.map((v) => <Img key={v.id} id={v.id} className={cn("absolute inset-0 size-full transition-opacity duration-1000", view !== v.id && "opacity-0")} />)}
      <div className="relative mx-auto mt-[7%] w-full max-w-[34rem] px-4">
        <button type="button" onClick={() => setOpen(true)} className={cn("flex h-[4.5rem] w-full items-center gap-3.5 rounded-[1.6rem] bg-popover/85 px-6 text-[1.4rem] font-medium tracking-[-0.025em] text-muted-foreground shadow-[0_24px_50px_-24px_rgb(0_0_0/0.5)] outline-none backdrop-blur-xl focus-visible:ring-2 focus-visible:ring-ring transition-opacity duration-200", open && "opacity-0")}>
          <Search aria-hidden="true" className="size-[22px]" />What do you need?
        </button>
        <p role="status" className="mt-4 text-center font-medium">{said ? <span key={said} className="inline-block rounded-full bg-popover px-4 py-2 ui-pop">{said}</span> : null}</p>
      </div>
      <CommandSearch open={open} onOpenChange={setOpen} groups={groups} />
    </Stage>
  )
}

/* Dropdown: sharing a zine */

const people = ["Only me", "My team", "Anyone with the link"]
const tongues = ["English", "हिन्दी", "Español", "日本語"]
export function DropdownDemo() {
  const [who, setWho] = React.useState(people[1])
  const [tongue, setTongue] = React.useState(tongues[0])
  const [notes, setNotes] = React.useState(true)
  const [said, setSaid] = React.useState("")
  const one = (all: string[], now: string, set: (v: string) => void): DropdownItem[] => all.map((p) => ({ id: p, label: p, checked: p === now, stay: true, onSelect: () => set(p) }))
  return (
    <Stage colors={{ paper: "#ffd84d", ink: "#26190a", pop: "#fffaf0", key: "#26190a", onKey: "#ffe58a" }} className="min-h-[38rem] items-start p-6 sm:p-8">
      <Dropdown
        defaultOpen
        label="Share"
        width={286}
        className="h-14 px-6 text-lg"
        items={[
          { id: "copy", label: "Copy link", icon: <Link2 />, onSelect: () => setSaid("Link copied") },
          { id: "download", label: "Download", icon: <Download />, items: [
            { id: "pdf", label: "PDF", hint: "2.4 MB", onSelect: () => setSaid("Saving the PDF") },
            { id: "png", label: "Images", hint: "11 MB", onSelect: () => setSaid("Saving 12 images") },
          ] },
          { id: "who", label: "Who can see it", icon: who === people[0] ? <Lock /> : who === people[1] ? <Users /> : <Globe />, line: true, items: one(people, who, setWho) },
          { id: "tongue", label: "Language", icon: <Languages />, hint: tongue, items: one(tongues, tongue, setTongue) },
          { id: "notes", label: "Tell me about replies", icon: <Bell />, checked: notes, stay: true, onSelect: () => setNotes(!notes) },
          { id: "delete", label: "Delete", icon: <Trash2 />, danger: true, line: true, onSelect: () => setSaid("Moved to the bin") },
        ]}
      >
        <Share2 aria-hidden="true" className="size-5" />Share
      </Dropdown>
      <div className="mt-auto w-full">
        <p className="text-[clamp(3rem,14cqw,4.4rem)] font-semibold leading-[0.88] tracking-[-0.06em]">Slow<br />Sundays</p>
        <p role="status" className="mt-4 text-[17px] font-medium">{said || `Issue 4. Open to: ${who.toLowerCase()}`}</p>
      </div>
    </Stage>
  )
}

/* Site menu: a clothes shop */

const Tile = ({ id, title, text, className }: { id: PhotoId; title: string; text: string; className?: string }) => (
  <a href="#menus-site-menu" onClick={(e) => e.preventDefault()} className={cn("group/tile block w-44 rounded-[1.1rem] outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>
    <span className="block overflow-hidden rounded-[1.1rem]"><Img id={id} className="aspect-[4/5] w-full transition-transform duration-700 ease-agent group-hover/tile:scale-106 motion-reduce:transition-none" /></span>
    <span className="mt-2.5 block font-semibold leading-tight">{title}</span>
    <span className="block text-[15px] text-muted-foreground">{text}</span>
  </a>
)
const Lines = ({ of, big }: { of: string[]; big?: boolean }) => (
  <ul>{of.map((l) => <li key={l}><a href="#menus-site-menu" onClick={(e) => e.preventDefault()} className={cn("block rounded-lg outline-none transition-[translate] duration-500 ease-bounce hover:translate-x-1.5 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none", big ? "py-1 text-[1.7rem] font-semibold leading-tight tracking-[-0.035em]" : "py-1.5 text-[17px] text-muted-foreground hover:text-foreground")}>{l}</a></li>)}</ul>
)
export function SiteMenuDemo() {
  return (
    <Stage colors={{ paper: "#3c2415", ink: "#24160d", pop: "#fdf8f1", key: "#24160d" }} className="min-h-[40rem]">
      <Img id="brown-wall" className="absolute inset-0 size-full" style={{ objectPosition: "40% 40%" }} />
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgb(40_20_8/0.45),transparent_35%,transparent_55%,rgb(30_14_4/0.6))]" />
      <div className="relative flex items-center justify-between gap-4 p-3 text-white sm:p-6">
        <span className="hidden text-2xl font-semibold tracking-[-0.05em] sm:block sm:w-40">maren</span>
        <SiteMenu
          defaultOpen="new"
          className="mx-auto sm:mx-0"
          items={[
            { id: "new", label: "New", panel: (
              <div className="flex gap-3 p-4 sm:gap-4 sm:p-5"><Tile id="long-coat" title="The long coat" text="Wool, camel" className="w-36 sm:w-44" /><Tile id="yellow-knit" title="Heavy knit" text="Lambswool, corn" className="w-36 sm:w-44" /><Tile id="wide-stripes" title="Wide stripes" text="Cotton, black" className="hidden md:block" /></div>
            ) },
            { id: "shop", label: "Shop", panel: (
              <div className="flex gap-10 p-6 sm:gap-14 sm:p-8"><Lines big of={["Coats", "Knitwear", "Trousers", "Shirts"]} /><Lines of={["Under ₹5,000", "Last sizes", "Gift cards", "Size guide"]} /></div>
            ) },
            { id: "about", label: "Story", panel: (
              <div className="relative h-60 w-[min(27rem,calc(100vw-4rem))] overflow-hidden text-white"><Img id="shadow-play" className="absolute inset-0 size-full" /><span className="absolute inset-0 bg-[linear-gradient(transparent_35%,rgb(20_8_0/0.75))]" /><p className="absolute inset-x-6 bottom-5 text-balance text-2xl font-semibold leading-[1.05] tracking-[-0.035em]">Eleven people, one workshop, no sales.</p></div>
            ) },
            { id: "visit", label: "Visit" },
          ]}
        />
        <a href="#menus-site-menu" onClick={(e) => e.preventDefault()} className="hidden h-11 w-40 items-center justify-end rounded-full px-4 font-medium outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex">Bag, 2</a>
      </div>
      <p className="relative mt-auto max-w-[12ch] p-6 text-5xl font-semibold leading-[0.92] tracking-[-0.055em] text-white sm:p-8 sm:text-7xl">Linen before the heat.</p>
    </Stage>
  )
}

/* Ring menu: cut paper on a board */

interface Bit { id: number; kind: number; x: number; y: number; size: number; turn: number; color: number }
const papers = ["#ff5a36", "#1f4bd8", "#f7b500", "#0d8a5f", "#ff9fc0"]
const cuts = [
  <circle key="0" cx="50" cy="50" r="48" />,
  <path key="1" d="M50 0C56 34 66 44 100 50C66 56 56 66 50 100C44 66 34 56 0 50C34 44 44 34 50 0Z" />,
  <path key="2" d="M2 75A48 48 0 0 1 98 75Z" />,
  <path key="3" d="M30 6C62 -6 96 16 94 46C92 74 74 74 76 90C60 106 14 100 6 70C-2 42 8 14 30 6Z" />,
]
const startBits: Bit[] = [
  { id: 1, kind: 3, x: 26, y: 26, size: 172, turn: 0, color: 1 }, { id: 2, kind: 0, x: 74, y: 19, size: 112, turn: 0, color: 2 },
  { id: 3, kind: 2, x: 69, y: 68, size: 190, turn: -18, color: 0 }, { id: 4, kind: 1, x: 27, y: 77, size: 134, turn: 12, color: 3 },
]
export function RingMenuDemo() {
  const [bits, setBits] = React.useState(startBits)
  const [picked, setPicked] = React.useState(3)
  return (
    <Stage colors={{ paper: "#f4efe4", ink: "#1c1a17", key: "#1c1a17" }} className="min-h-[36rem]">
      <RingMenu
        defaultOpen
        label="Paper shapes"
        className="flex-1 touch-pan-y bg-[radial-gradient(rgb(28_26_23/0.16)_1.1px,transparent_1.5px)] [background-size:22px_22px]"
        onOpen={(on) => {
          const bit = on.closest<HTMLElement>("[data-bit]")?.dataset.bit
          if (bit) setPicked(Number(bit))
        }}
        onPick={(what, on) => {
          const id = Number(on.closest<HTMLElement>("[data-bit]")?.dataset.bit ?? picked)
          setBits((all) => {
            const bit = all.find((b) => b.id === id) ?? all.at(-1)
            if (!bit) return startBits
            const set = (next: Partial<Bit>) => all.map((b) => (b === bit ? { ...b, ...next } : b))
            if (what === "copy") return [...all, { ...bit, id: Date.now(), x: Math.min(84, bit.x + 13), y: Math.min(84, bit.y + 9), color: (bit.color + 1) % 5 }]
            if (what === "paint") return set({ color: (bit.color + 1) % 5 })
            if (what === "turn") return set({ turn: bit.turn + 45 })
            if (what === "grow") return set({ size: Math.min(270, bit.size * 1.22) })
            if (what === "front") return [...all.filter((b) => b !== bit), bit]
            return all.filter((b) => b !== bit)
          })
        }}
        items={[
          { id: "copy", label: "Copy", icon: <Copy /> }, { id: "paint", label: "New colour", icon: <Palette /> }, { id: "turn", label: "Turn", icon: <RotateCw /> },
          { id: "delete", label: "Delete", icon: <Trash2 />, danger: true }, { id: "grow", label: "Bigger", icon: <ZoomIn /> }, { id: "front", label: "To front", icon: <Move /> },
        ]}
      >
        {bits.map((b) => (
          <svg key={b.id} aria-hidden="true" viewBox="-6 -6 112 112" className="absolute transition-[width,height,rotate,left,top] duration-700 ease-bounce [filter:drop-shadow(0_3px_3px_rgb(40_20_0/0.28))] motion-reduce:transition-none" style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.size, height: b.size, translate: "-50% -50%", rotate: `${b.turn}deg`, pointerEvents: "none" }}>
            <g data-bit={b.id} fill={papers[b.color]} className="pointer-events-auto transition-[fill] duration-300">{cuts[b.kind]}</g>
          </svg>
        ))}
        <p className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-[15px] font-medium text-muted-foreground"><span className="pointer-coarse:hidden">Right click a shape</span><span className="hidden pointer-coarse:inline">Hold a shape</span></p>
      </RingMenu>
    </Stage>
  )
}

/* Folder tabs: one job, four folders */

const folders: Folder[] = [
  { id: "brief", label: "Brief", color: "#f2c464", content: (
    <div className="flex h-full flex-col">
      <h3 className="max-w-[12ch] text-[2.4rem] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-5xl">A small hotel by the sea</h3>
      <p className="mt-5 max-w-[34ch] text-[17px] leading-snug">Nine rooms, one long table, and a name people can say on the phone. Open by the first week of May.</p>
      <p className="mt-auto pt-6 font-semibold">For Casa Aldo, Goa</p>
    </div>
  ) },
  { id: "photos", label: "Photos", color: "#f08a6c", content: (
    <div className="relative h-full">
      {(["noon-stairs", "small-in-the-frame", "one-pomegranate"] as const).map((p, i) => (
        <Img key={p} id={p} className="absolute w-[46%] border-[7px] border-b-[26px] border-[#fffdf7] shadow-[0_12px_20px_-10px_rgb(60_10_0/0.6)]" style={{ left: `${[2, 28, 52][i]}%`, top: `${[4, 20, 0][i]}%`, rotate: `${[-6, 3, 8][i]}deg`, aspectRatio: "4 / 5" }} />
      ))}
    </div>
  ) },
  { id: "costs", label: "Costs", color: "#8fb996", content: (
    <div className="flex h-full flex-col">
      <h3 className="text-[1.7rem] font-semibold tracking-[-0.04em]">What it adds up to</h3>
      <dl className="mt-4 text-[17px]">{[["Name and logo", "₹2,40,000"], ["Signs for nine doors", "₹86,000"], ["Website", "₹1,75,000"], ["Photos, two days", "₹60,000"]].map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-b border-current/25 py-2.5"><dt>{a}</dt><dd className="tabular-nums">{b}</dd></div>)}</dl>
      <p className="mt-auto flex justify-between pt-6 text-2xl font-semibold tracking-[-0.035em] tabular-nums"><span>Total</span><span>₹5,61,000</span></p>
    </div>
  ) },
  { id: "notes", label: "Notes", color: "#94b8e6", content: (
    <ul className="space-y-4 text-[1.35rem] font-medium leading-tight tracking-[-0.025em]">
      <li>Aldo hates the word “boutique”.</li><li>The blue on the gate is from 1961. Match it.</li><li>Ask Priya about the tiles before Friday.</li><li>Breakfast is the best part. Start there.</li>
    </ul>
  ) },
]
export function FolderTabsDemo() {
  const [value, setValue] = React.useState("brief")
  return <Stage colors={{ paper: "#4a3b30", ink: "#1d1a16" }} className="min-h-[36rem] p-4 sm:px-10 sm:pb-10 sm:pt-4"><FolderTabs label="Casa Aldo" folders={folders} value={value} onValueChange={setValue} className="flex-1" /></Stage>
}

/* Peek menu: an architecture studio */

const full = "relative flex min-h-full flex-col justify-end p-6 @2xl:p-10"
const huge = "relative text-[clamp(3rem,11cqw,7.5rem)] font-semibold leading-[0.86] tracking-[-0.065em]"
const pages: Record<string, { label: string; page: React.ReactNode }> = {
  home: { label: "Home", page: <div className={cn(full, "text-white")}><Img id="noon-stairs" className="absolute inset-0 size-full" style={{ objectPosition: "50% 30%" }} /><span className="absolute left-6 top-7 text-2xl font-semibold tracking-[-0.05em] text-[#14202c] @2xl:left-10 @2xl:top-9">orsa</span><h3 className={huge}>We build<br />with shade</h3></div> },
  work: { label: "Work", page: <div className={cn(full, "bg-[#0e2a2c] text-[#ffd9bd]")}><Img id="warm-spiral" className="absolute inset-x-6 top-24 h-[52%] w-[calc(100%-3rem)] rounded-3xl @2xl:inset-x-10 @2xl:w-[calc(100%-5rem)]" /><h3 className={huge}>Concert hall, Aarhus</h3></div> },
  studio: { label: "Studio", page: <div className={cn(full, "bg-[#e9e7ec] text-[#26232d]")}><Img id="white-circle" className="absolute inset-0 size-full mix-blend-multiply" /><h3 className={huge}>Nine people,<br />one table</h3></div> },
  journal: { label: "Journal", page: <div className={cn(full, "bg-[#f0a500] text-[#2a1600]")}><div className="absolute inset-x-6 top-24 space-y-3 text-xl font-semibold tracking-[-0.03em] @2xl:inset-x-10 @2xl:text-3xl">{["Why we draw at noon", "A wall is a clock", "Notes on a cheap window"].map((t) => <p key={t} className="border-b border-current/30 pb-3">{t}</p>)}</div><h3 className={huge}>Journal</h3></div> },
  contact: { label: "Contact", page: <div className={cn(full, "bg-[#1f4bd8] text-white")}><h3 className={huge}>Come and<br />sit down</h3><p className="relative mt-6 text-xl font-medium">14 Harbour Row, open from ten</p></div> },
}
export function PeekMenuDemo() {
  const [open, setOpen] = React.useState(true)
  const [at, setAt] = React.useState("home")
  return (
    <Stage colors={{ paper: "#ffffff", ink: "#161616", key: "#e8431f", onKey: "#fff3e6" }} className="min-h-[42rem]">
      <PeekMenu open={open} onOpenChange={setOpen} value={at} onValueChange={setAt} items={Object.entries(pages).map(([id, p]) => ({ id, label: p.label, preview: <div className="@container size-full">{p.page}</div> }))} footer={<p className="hidden font-medium leading-snug @2xl:block">14 Harbour Row<br />hello@orsa.example</p>}>
        <div className="@container size-full">{pages[at].page}</div>
      </PeekMenu>
    </Stage>
  )
}

/* Hang tag: tools for one photo */

export function HangTagDemo() {
  const start = { light: 1, grey: false, flip: false, zoom: 1, turn: 0 }
  const [look, setLook] = React.useState(start)
  const tools: { label: string; note: string; icon: React.ReactNode; on: () => void }[] = [
    { label: "Brighten", note: "One step", icon: <Sun />, on: () => setLook({ ...look, light: look.light > 1.5 ? 1 : look.light + 0.3 }) },
    { label: "No colour", note: "Like 1953", icon: <Contrast />, on: () => setLook({ ...look, grey: !look.grey }) },
    { label: "Mirror it", note: "Left is right", icon: <FlipVertical2 />, on: () => setLook({ ...look, flip: !look.flip }) },
    { label: "Move closer", note: "Three steps", icon: <Crop />, on: () => setLook({ ...look, zoom: look.zoom > 1.7 ? 1 : look.zoom + 0.35 }) },
    { label: "Start over", note: "Nothing is lost", icon: <Undo2 />, on: () => setLook(start) },
  ]
  return (
    <Stage colors={{ paper: "#b8dcec", ink: "#10252f", pop: "#ffffff" }} className="min-h-[36rem] items-center p-5 sm:p-8">
      <div role="toolbar" aria-label="Photo tools" className="relative z-10 flex rounded-full bg-popover p-1.5 shadow-[0_18px_30px_-18px_rgb(0_40_60/0.6)]">
        {tools.map((t, i) => (
          <HangTag key={t.label} label={t.label} note={t.note} defaultOpen={i === 2}>
            <button type="button" aria-label={t.label} onClick={t.on} className="grid size-[3.25rem] place-items-center rounded-full outline-none transition-[background-color,scale] duration-300 ease-bounce hover:bg-accent active:scale-88 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-[21px]">{t.icon}</button>
          </HangTag>
        ))}
      </div>
      <div className="mt-6 min-h-0 w-full flex-1 overflow-hidden rounded-[1.5rem]">
        <div className="relative size-full"><Img id="dark-oranges" className="absolute inset-0 size-full transition-[transform,filter] duration-700 ease-spring motion-reduce:transition-none" style={{ transform: `scale(${look.zoom * (look.flip ? -1 : 1)}, ${look.zoom})`, filter: `brightness(${look.light}) grayscale(${Number(look.grey)})` }} /></div>
      </div>
    </Stage>
  )
}

/* Dock: a desktop */

const App = ({ from, to, children }: { from: string; to: string; children: React.ReactNode }) => (
  <svg viewBox="0 0 60 60" className="block size-full" style={{ background: `linear-gradient(${from}, ${to})` }}>{children}</svg>
)
const apps: DockItem[] = [
  { id: "notes", label: "Notes", icon: <App from="#fffdf4" to="#f3ead0"><rect width="60" height="16" fill="#ffc421" /><path d="M12 28h36M12 37h36M12 46h22" stroke="#b9ab86" strokeWidth="2.6" strokeLinecap="round" /></App> },
  { id: "photos", label: "Photos", icon: <App from="#ffffff" to="#ececf0">{["#ff5a4d", "#ff9a1f", "#ffd21f", "#5ccb5f", "#2fb5e8", "#3c6df0", "#8e54e9", "#f0509a"].map((c, i) => <ellipse key={c} cx="30" cy="17.5" rx="6.6" ry="10.5" fill={c} opacity="0.88" transform={`rotate(${i * 45} 30 30)`} style={{ mixBlendMode: "multiply" }} />)}</App> },
  { id: "mail", label: "Mail", badge: 3, icon: <App from="#4db3ff" to="#1763f0"><rect x="10" y="17" width="40" height="27" rx="5" fill="#fff" /><path d="M12 20l18 14 18-14" fill="none" stroke="#1f73f5" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" /></App> },
  { id: "music", label: "Music", icon: <App from="#ff7a59" to="#e0234e"><g fill="#fff"><path d="M24 16l20-4v6l-17 3.6V40h-3z" /><rect x="41" y="14" width="3" height="22" /><ellipse cx="21.5" cy="41" rx="6" ry="4.8" transform="rotate(-14 21.5 41)" /><ellipse cx="38.5" cy="37" rx="6" ry="4.8" transform="rotate(-14 38.5 37)" /></g></App> },
  { id: "calendar", label: "Calendar", icon: <App from="#ffffff" to="#f0f0f2"><text x="30" y="17" textAnchor="middle" fontSize="9" fontWeight="700" fill="#e5352b">TUE</text><text x="30" y="46" textAnchor="middle" fontSize="29" fontWeight="500" letterSpacing="-1.5" fill="#1b1b1f">29</text></App> },
  { id: "weather", label: "Weather", icon: <App from="#2a86e8" to="#8fd0ff"><circle cx="23" cy="24" r="10" fill="#ffd43b" /><path d="M20 44a8 8 0 0 1 .6-16A11.5 11.5 0 0 1 42.5 30A7.2 7.2 0 0 1 42 44Z" fill="#fff" /></App> },
  { id: "terminal", label: "Terminal", icon: <App from="#3a3d45" to="#121317"><path d="M14 20l9 8-9 8" fill="none" stroke="#6df59a" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /><path d="M28 39h16" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" /></App> },
]
export function DockDemo() {
  const [on, setOn] = React.useState(["photos", "music"])
  return (
    <Stage colors={{ paper: "#1b3a40", ink: "#15181c", pop: "#ffffff" }} className="min-h-[36rem] justify-end p-4 sm:p-6">
      <Img id="warm-spiral" className="absolute inset-0 size-full" />
      <Dock items={apps.map((a) => ({ ...a, active: on.includes(a.id), badge: on.includes(a.id) ? undefined : a.badge, onSelect: () => setOn(on.includes(a.id) ? on.filter((i) => i !== a.id) : [...on, a.id]) }))} />
    </Stage>
  )
}

/* Sidebar: a plant nursery */

const stock: Record<string, [string, string][]> = {
  today: [["Water the ferns", "before 9"], ["Van from Pune", "11:30"], ["Repot the figs", "42 pots"], ["Call the school", "after lunch"]],
  indoor: [["Snake plant", "118"], ["Pothos", "96"], ["Rubber fig", "42"], ["Peace lily", "31"]],
  outdoor: [["Frangipani", "24"], ["Bougainvillea", "61"], ["Curry leaf", "77"], ["Hibiscus", "18"]],
  seeds: [["Marigold", "340"], ["Tomato", "210"], ["Coriander", "185"], ["Okra", "96"]],
  orders: [["Riya Shah", "6 plants"], ["Café Lota", "22 plants"], ["Dev Nair", "1 plant"], ["Hill School", "80 plants"]],
  vans: [["Van 1", "Kothrud"], ["Van 2", "At the shop"]],
  journal: [["Rain came early", "Monday"], ["New shade net", "last week"], ["The fig recovered", "12 May"]],
}
const names: Record<string, string> = { today: "Today", indoor: "Indoor", outdoor: "Outdoor", seeds: "Seeds", orders: "Orders", vans: "Vans", journal: "Journal" }
export function SidebarDemo() {
  const [at, setAt] = React.useState("indoor")
  const [small, setSmall] = React.useState(() => typeof innerWidth === "number" && innerWidth < 640)
  return (
    <Stage colors={{ paper: "#f5f1e6", ink: "#16291f", key: "#14452f", onKey: "#e9f5d8", pop: "#ffffff" }} className="min-h-[38rem] flex-row">
      <Sidebar
        value={at}
        onValueChange={setAt}
        collapsed={small}
        onCollapsedChange={setSmall}
        name="Fernhill"
        logo={<Leaf aria-hidden="true" className="size-6 fill-[#b9e36b] text-[#14452f]" />}
        items={[
          { id: "today", label: "Today", icon: <Sun />, hint: "4" },
          { id: "plants", label: "Plants", icon: <Sprout />, items: [{ id: "indoor", label: "Indoor" }, { id: "outdoor", label: "Outdoor" }, { id: "seeds", label: "Seeds" }] },
          { id: "orders", label: "Orders", icon: <Package />, hint: "12" },
          { id: "vans", label: "Vans", icon: <Truck /> },
          { id: "journal", label: "Journal", icon: <BookOpen /> },
        ]}
        className="self-stretch"
      />
      <div key={at} className="min-w-0 flex-1 p-6 ui-rise sm:p-9">
        <h3 className="text-[2.6rem] font-semibold leading-none tracking-[-0.055em] sm:text-6xl">{names[at]}</h3>
        <ul className="mt-7">{stock[at].map(([a, b]) => <li key={a} className="flex flex-wrap justify-between gap-x-4 border-t border-border py-3.5 text-[17px]"><span className="font-medium">{a}</span><span className="text-muted-foreground tabular-nums">{b}</span></li>)}</ul>
      </div>
    </Stage>
  )
}

/* Dialog: a photo album */

export function DialogDemo() {
  const [name, setName] = React.useState("Goa, in March")
  const [draft, setDraft] = React.useState(name)
  const [gone, setGone] = React.useState(false)
  const [sent, setSent] = React.useState(false)
  return (
    <Stage colors={{ paper: "#d9ccff", ink: "#221243", key: "#4a22c9" }} className="min-h-[38rem] items-center justify-between p-6 sm:p-8">
      <div className="grid w-full flex-1 place-items-center">
        <div className="relative h-72 w-56">
          {(["white-circle", "late-grapes", "green-satin"] as const).map((p, i) => (
            <Img key={p} id={p} className="absolute inset-x-0 top-0 h-64 w-full rounded-[1.4rem] shadow-[0_24px_36px_-20px_rgb(34_18_67/0.7)] transition-[transform,opacity] duration-700 ease-spring motion-reduce:transition-none" style={{ transform: gone ? `translateY(${60 + i * 14}px) rotate(${(i - 1) * 24}deg) scale(0.5)` : `translateX(${(i - 1) * 34}px) rotate(${(i - 1) * 9}deg)`, opacity: gone ? 0 : 1, transitionDelay: `${i * 50}ms` }} />
          ))}
          {gone ? <button type="button" onClick={() => setGone(false)} className={cn(solid, "absolute left-1/2 top-24 -translate-x-1/2 whitespace-nowrap ui-pop")}>Bring them back</button> : null}
        </div>
      </div>
      <h3 className="text-center text-4xl font-semibold leading-none tracking-[-0.05em]">{name}</h3>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Dialog label={<><PenLine aria-hidden="true" />Rename</>} title="What should it be called?" onClosed={() => setDraft((d) => d)} className="bg-[#fff] text-[#221243]">
          {(close) => (
            <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) setName(draft.trim()); close() }}>
              <input aria-label="Album name" value={draft} maxLength={24} onChange={(e) => setDraft(e.target.value)} className="h-14 w-full rounded-2xl bg-muted px-4 text-xl font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring" />
              <div className="mt-6 flex gap-2"><button type="button" onClick={close} className={cn(soft, "flex-1")}>Cancel</button><button type="submit" className={cn(solid, "flex-1")}>Save</button></div>
            </form>
          )}
        </Dialog>
        <Dialog label={<><UserPlus aria-hidden="true" />{sent ? "Shared" : "Share"}</>} title="Share with Mira?" text="Mira can look at every photo and add new ones. You can stop sharing whenever you like.">
          {(close) => <div className="flex gap-2"><button type="button" onClick={close} className={cn(soft, "flex-1")}>Not now</button><button type="button" onClick={() => { setSent(true); close() }} className={cn(solid, "flex-1")}>Share it</button></div>}
        </Dialog>
        <Dialog mustAnswer label={<><Trash2 aria-hidden="true" />Delete</>} title="Delete all 14 photos?" text="They stay in the bin for 30 days, and then they are gone." className="bg-[#d23a28] text-white">
          {(close) => <div className="flex gap-2"><button type="button" onClick={close} className={cn(soft, "flex-1")}>Keep them</button><button type="button" onClick={() => { setGone(true); close() }} className={cn(pill, "flex-1 bg-destructive-solid text-destructive-foreground")}>Delete</button></div>}
        </Dialog>
      </div>
    </Stage>
  )
}

/* Toast: a small inbox */

const inbox = [
  { id: 1, from: "Mira Rao", text: "The tiles arrived, all of them" }, { id: 2, from: "Night train", text: "Your seats: coach 4, 21 and 22" }, { id: 3, from: "Jun Abe", text: "Can you look at page six?" }, { id: 4, from: "Library", text: "Two books are due on Friday" },
]
export function ToastDemo() {
  const root = React.useRef<HTMLDivElement>(null)
  const [mail, setMail] = React.useState(inbox)
  React.useEffect(() => {
    // Says hello the first time it comes into view.
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      toast({ title: "You’re back online", text: "Everything is up to date" })
    }, { threshold: 0.6 })
    seen.observe(root.current!)
    return () => seen.disconnect()
  }, [])
  const take = (m: (typeof inbox)[number], what: string, icon: React.ReactNode) => {
    setMail((all) => all.filter((x) => x.id !== m.id))
    toast({ title: what, text: `From ${m.from}`, icon, action: { label: "Undo", onClick: () => setMail((all) => [...all, m].sort((a, b) => a.id - b.id)) } })
  }
  const icon = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-[scale,color] duration-300 ease-bounce hover:text-foreground active:scale-85 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[19px]"
  return (
    <Stage colors={{ paper: "#ff8a4c", ink: "#200c02", pop: "#fff8f1", key: "#200c02" }} className="min-h-[38rem]">
      <div ref={root} className="mt-auto rounded-t-[2rem] bg-popover p-4 pb-6 sm:p-6">
        <h3 className="px-2 text-[2.2rem] font-semibold leading-none tracking-[-0.05em]">Inbox</h3>
        <ul className="mt-4 min-h-[19rem]">
          {mail.map((m) => (
            <li key={m.id} className="flex items-center border-t border-border py-2 pl-2 ui-rise">
              <span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold">{m.from}</span><span className="block truncate text-[15px] text-muted-foreground">{m.text}</span></span>
              <button type="button" aria-label={`Archive ${m.from}`} onClick={() => take(m, "Archived", <Archive />)} className={icon}><Archive aria-hidden="true" /></button>
              <button type="button" aria-label={`Delete ${m.from}`} onClick={() => take(m, "Deleted", <Trash2 />)} className={icon}><Trash2 aria-hidden="true" /></button>
            </li>
          ))}
          {mail.length ? null : <li className="grid h-72 place-items-center"><button type="button" onClick={() => setMail(inbox)} className={solid}>Fill it again</button></li>}
        </ul>
        <button type="button" onClick={() => toast({ tone: "bad", title: "That didn’t send", text: "Check your connection", action: { label: "Retry", onClick: () => toast({ tone: "good", title: "Sent", text: "Mira has it now" }) } })} className={cn(solid, "w-full")}><Mail aria-hidden="true" />Reply to everyone</button>
      </div>
      <Toasts />
    </Stage>
  )
}

/* Tour: pocket money */

const spent = [38, 62, 45, 88, 30, 71, 54]
export function TourDemo() {
  const [step, setStep] = React.useState<number | null>(0)
  return (
    <Stage colors={{ paper: "#e4e8ff", ink: "#141a45", key: "#3346e0" }} className="min-h-[38rem] p-5 sm:p-8">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-semibold tracking-[-0.045em]">Pocket</h3>
        <button id="pocket-tour" type="button" onClick={() => setStep(0)} className={cn(pill, "h-11 bg-popover")}><Eye aria-hidden="true" />Show me around</button>
      </div>
      <div id="pocket-balance" className="mt-6 w-fit rounded-2xl"><p className="font-medium text-muted-foreground">Left this month</p><p className="text-[3.4rem] font-semibold leading-none tracking-[-0.06em] tabular-nums sm:text-7xl">₹18,240</p></div>
      <div className="mt-7 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-[1.5fr_1fr] sm:gap-4">
        <div id="pocket-week" className="col-span-2 flex min-h-48 flex-col rounded-[1.6rem] bg-popover p-5 sm:col-span-1">
          <p className="font-semibold">This week</p>
          <div className="mt-4 flex flex-1 items-end gap-2">{spent.map((h, i) => <span key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2 text-[13px] text-muted-foreground"><span className={cn("w-full rounded-lg", i === 3 ? "bg-primary" : "bg-[#c3cbff]")} style={{ height: `${h}%` }} />{"MTWTFSS"[i]}</span>)}</div>
        </div>
        <div className="contents sm:flex sm:flex-col sm:gap-4">
          <div id="pocket-goal" className="flex flex-1 flex-col justify-between gap-5 rounded-[1.6rem] bg-[#ffd166] p-5 text-[#2f1d00]"><p className="font-semibold">Lisbon</p><div><p className="text-3xl font-semibold tracking-[-0.045em]">64%</p><div className="mt-2 h-2.5 rounded-full bg-[#2f1d00]/15"><div className="h-full w-[64%] rounded-full bg-[#2f1d00]" /></div></div></div>
          <button id="pocket-add" type="button" className="flex min-h-20 flex-1 items-center justify-center gap-2.5 rounded-[1.6rem] bg-primary font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:flex-none [&_svg]:size-5"><CreditCard aria-hidden="true" />Add a cost</button>
        </div>
      </div>
      <Tour
        step={step}
        onStepChange={setStep}
        steps={[
          { target: "#pocket-balance", title: "What you can still spend", text: "Rent and bills are already taken out, so this number is really yours.", pad: 14 },
          { target: "#pocket-week", title: "The week so far", text: "Thursday was the big one. The bars start again every Monday." },
          { target: "#pocket-goal", title: "Something to look forward to", text: "Put away a little each week and watch it fill up." },
          { target: "#pocket-add", title: "Bought something?", text: "Add it here. It takes about four seconds." },
        ]}
      />
    </Stage>
  )
}

/* Contents rail: a long read */

const chapters = [
  { id: "vine-light", label: "The last warm hour", text: ["The growers here pick after four. By then the leaves have gone thin and yellow, and you can see the fruit from the road.", "Nobody owns a clock. You stop when the shadow of the wall touches the third row, and you carry the baskets down in the dark."] },
  { id: "vine-hands", label: "Forty hands", text: ["Every autumn forty people come up from the coast. Some have been coming since they were small, and know which rows are sweet.", "They work in pairs, one on each side of the vine, and they talk the whole time. It keeps the wasps away, they say."] },
  { id: "vine-weight", label: "What a basket weighs", text: ["Eleven kilos, if you fill it properly. Nine if you are being kind to your back. The old scale by the gate has never once agreed with either.", "The best ones never reach the scale at all. They are eaten standing up."] },
  { id: "vine-table", label: "One long table", text: ["At the end there is a table under the fig tree, with bread, oil, and whatever was left in the baskets.", "It goes on until the lamps run out. In the morning the vines look lighter, as if they had put something down."] },
]
export function ContentsRailDemo() {
  const page = React.useRef<HTMLDivElement>(null)
  return (
    <Stage colors={{ paper: "#fbf6ee", ink: "#2b120b", key: "#d2401c" }} className="min-h-[38rem]">
      <div ref={page} tabIndex={0} role="region" aria-label="Late grapes, an article" className="absolute inset-0 overflow-y-auto outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        <article className="pb-16">
          <div className="relative mr-20 h-72 overflow-hidden rounded-br-[2rem] sm:mr-24"><Img id="late-grapes" className="size-full" /><h3 className="absolute bottom-5 left-6 text-6xl font-semibold leading-[0.86] tracking-[-0.06em] text-[#ffe9c9] sm:left-10 sm:text-7xl">Late<br />grapes</h3></div>
          <div className="max-w-[33rem] pl-6 pr-20 sm:pl-10 sm:pr-24">
            {chapters.map((c) => <section key={c.id}><h4 id={c.id} className="pt-9 text-[1.75rem] font-semibold leading-tight tracking-[-0.04em]">{c.label}</h4>{c.text.map((t) => <p key={t} className="mt-3 text-pretty text-[18px] leading-[1.6]">{t}</p>)}</section>)}
          </div>
        </article>
      </div>
      <ContentsRail scroller={page} sections={chapters} className="absolute right-4 top-1/2 h-[24rem] -translate-y-1/2 sm:right-6" />
    </Stage>
  )
}

/* Cookie notice: a bakery */

export function CookieNoticeDemo() {
  const [open, setOpen] = React.useState(true)
  const [said, setSaid] = React.useState("")
  return (
    <Stage colors={{ paper: "#ffb3c1", ink: "#3a0f1a", pop: "#fffaf3", key: "#3a0f1a" }} className="min-h-[38rem] p-6 sm:p-8">
      <h3 className="text-[clamp(3.4rem,15cqw,5rem)] font-semibold leading-[0.86] tracking-[-0.065em]">Bread<br />at six</h3>
      <p role="status" className="mt-4 text-lg font-medium">{said || "Then buns, until they run out."}</p>
      {open ? null : <button type="button" onClick={() => setOpen(true)} className={cn(solid, "mt-6 self-start ui-pop")}>Bake another one</button>}
      <CookieNotice
        open={open}
        onSave={(choice) => {
          setOpen(false)
          const yes = Object.values(choice).filter(Boolean).length
          setSaid(yes === 3 ? "All of them. Thank you." : yes === 1 ? "Only the ones we need, then." : "Saved, just how you like it.")
        }}
        options={[
          { id: "need", label: "Needed", text: "Keeps your basket full", required: true },
          { id: "count", label: "Counting", text: "Tells us what people read" },
          { id: "ads", label: "Ads", text: "Shows our buns elsewhere" },
        ]}
      />
    </Stage>
  )
}
