import * as React from "react"
import { Archive, Minus, Search, Wifi, WifiOff } from "lucide-react"

import { cn } from "@/lib/utils"
import { AlmostTyping } from "@/registry/empty/ui/almost-typing"
import { CardDrawer } from "@/registry/empty/ui/card-drawer"
import { CompassEdge } from "@/registry/empty/ui/compass-edge"
import { DominoBars } from "@/registry/empty/ui/domino-bars"
import { FallingWord } from "@/registry/empty/ui/falling-word"
import { LightCart } from "@/registry/empty/ui/light-cart"
import { LoosePage } from "@/registry/empty/ui/loose-page"
import { LooseSignal } from "@/registry/empty/ui/loose-signal"
import { OpenHours } from "@/registry/empty/ui/open-hours"
import { PhotoCorners } from "@/registry/empty/ui/photo-corners"
import { Pigeonholes } from "@/registry/empty/ui/pigeonholes"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted dark:focus-visible:ring-offset-card"
const panel = "flex min-w-0 flex-1 flex-col gap-4 rounded-[2.5rem] bg-muted p-3 sm:p-4 dark:bg-card"
const pill = cn("inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-foreground transition-[scale] duration-500 ease-bounce active:scale-95 motion-reduce:transition-none", ring)
const list = "flex-1 rounded-[2rem] bg-background p-2 dark:bg-muted"

/** A search field over a list. What it doesn't find, `children` shows. */
function Finder({ label, start, rows, children }: { label: string; start: string; rows: string[][]; children: (query: string) => React.ReactNode }) {
  const [text, setText] = React.useState(start)
  const id = React.useId()
  const query = text.trim()
  const found = rows.filter(([name]) => name.toLowerCase().includes(query.toLowerCase()))
  return (
    <div className={cn(panel, "min-h-[33rem]")}>
      <div className="flex items-center gap-3 rounded-full bg-background pl-5 pr-2 focus-within:ring-2 focus-within:ring-ring dark:bg-muted">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        <label htmlFor={id} className="sr-only">{label}</label>
        <input id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder={label} autoComplete="off" spellCheck={false} maxLength={40} className="h-13 min-w-0 flex-1 bg-transparent text-[17px] font-medium outline-none placeholder:text-muted-foreground" />
      </div>
      <p role="status" className="sr-only">{found.length ? `${found.length} found` : `Nothing for ${query}`}</p>
      {found.length ? (
        <ul className={list}>
          {found.map(([name, more]) => (
            <li key={name} className="flex h-15 items-center justify-between gap-4 rounded-2xl px-4 text-[17px]"><span className="truncate font-medium">{name}</span><span className="shrink-0 tabular-nums text-muted-foreground">{more}</span></li>
          ))}
        </ul>
      ) : (
        children(query)
      )}
    </div>
  )
}

const shop = [["Rain jacket", "₹2,400"], ["Running shoes", "₹3,850"], ["Wool socks", "₹320"], ["Travel mug", "₹690"], ["Backpack", "₹2,150"]]
/** Type something that isn't there. */
export function FallingWordDemo() {
  return (
    <Finder label="Search the shop" start="desk lamp" rows={shop}>
      {(query) => <FallingWord query={query} className="flex-1" pictureClassName="aspect-auto min-h-[25rem]" />}
    </Finder>
  )
}

const books = [["Persuasion", "1817"], ["Middlemarch", "1871"], ["Dracula", "1897"], ["Kim", "1901"], ["Gitanjali", "1910"]]
/** Another search, with words under the picture. */
export function CardDrawerDemo() {
  return (
    <Finder label="Search the library" start="Moby-Dick" rows={books}>
      {(query) => <CardDrawer query={query} className="flex-1" title="No such book">Nothing is filed under that name.</CardDrawer>}
    </Finder>
  )
}

/** Switch it on again. */
export function LooseSignalDemo() {
  const [online, setOnline] = React.useState(false)
  return (
    <div className={panel}>
      <LooseSignal
        online={online}
        className="flex-1"
        title={online ? "You’re back online" : "You’re offline"}
        action={<button type="button" onClick={() => setOnline(!online)} className={pill}>{online ? <WifiOff aria-hidden="true" className="size-5" /> : <Wifi aria-hidden="true" className="size-5" />}{online ? "Go offline" : "Reconnect"}</button>}
      >
        {online ? "Everything gets through again." : "Nothing gets through right now."}
      </LooseSignal>
    </div>
  )
}

/** Rows that go one by one. */
function Rows({ rows, icon: Icon, verb, onTake }: { rows: string[][]; icon: typeof Minus; verb: string; onTake: (name: string) => void }) {
  return (
    <ul className={list}>
      {rows.map(([name, text]) => (
        <li key={name} className="flex items-center gap-3 rounded-2xl p-3 text-[17px]">
          <span className="min-w-0 flex-1"><span className="block truncate font-medium">{name}</span><span className="block truncate text-[15px] text-muted-foreground">{text}</span></span>
          <button type="button" aria-label={`${verb} ${name}`} onClick={() => onTake(name)} className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-muted dark:bg-card", ring)}><Icon aria-hidden="true" className="size-5" /></button>
        </li>
      ))}
    </ul>
  )
}

const goods = [["Alphonso mangoes", "One dozen, ₹900"], ["Filter coffee", "500 g, ₹380"]]
/** Take the last thing out. */
export function LightCartDemo() {
  const [things, setThings] = React.useState<string[][]>([])
  return (
    <div className={cn(panel, "min-h-[33rem]")}>
      {things.length ? (
        <Rows rows={things} icon={Minus} verb="Take out" onTake={(name) => setThings((t) => t.filter(([n]) => n !== name))} />
      ) : (
        <LightCart currency="₹" className="flex-1" title="Your cart is empty" action={<button type="button" className={pill} onClick={() => setThings(goods)}>Put something in</button>}>
          What you add will be waiting here.
        </LightCart>
      )}
    </div>
  )
}

const mail = [["Meera", "The tickets are booked"], ["Ravi", "Did you see the new logo?"], ["Ana", "Lunch on Thursday"]]
/** Archive them all, one by one. */
export function PigeonholesDemo() {
  const [left, setLeft] = React.useState<string[][]>([])
  return (
    <div className={cn(panel, "min-h-[33rem]")}>
      {left.length ? (
        <Rows rows={left} icon={Archive} verb="Archive the message from" onTake={(name) => setLeft((l) => l.filter(([n]) => n !== name))} />
      ) : (
        <Pigeonholes className="flex-1" title="No messages" action={<button type="button" className={pill} onClick={() => setLeft(mail)}>Get some post</button>}>
          Everybody else got theirs.
        </Pigeonholes>
      )}
    </div>
  )
}

const errors = [
  { code: 404, title: "This page isn’t here", text: "It has moved, or it never was." },
  { code: 410, title: "This page is gone", text: "It was here once, and won’t be back." },
  { code: 500, title: "That one is on us", text: "Please try again in a minute." },
]
/** The hole takes any code. */
export function LoosePageDemo() {
  const [at, setAt] = React.useState(0)
  const { code, title, text } = errors[at]
  const next = (at + 1) % errors.length
  return (
    <div className={panel}>
      <LoosePage code={code} path="mottl.js.org/this-page" className="flex-1" title={title} action={<button type="button" className={pill} onClick={() => setAt(next)}>Make it a {errors[next].code}</button>}>
        {text}
      </LoosePage>
    </div>
  )
}

const chats = [["Meera", "The tickets are booked"], ["Studio", "New logo is in the folder"]]
/** Mark them all as read. */
export function AlmostTypingDemo() {
  const [left, setLeft] = React.useState<string[][]>([])
  return (
    <div className={cn(panel, "min-h-[33rem]")}>
      {left.length ? (
        <Rows rows={left} icon={Archive} verb="Close the chat with" onTake={(name) => setLeft((l) => l.filter(([n]) => n !== name))} />
      ) : (
        <AlmostTyping className="flex-1" title="No messages yet" action={<button type="button" className={pill} onClick={() => setLeft(chats)}>Say hello first</button>}>
          It looked like somebody was about to.
        </AlmostTyping>
      )}
    </div>
  )
}

/** Any number goes down. */
export function DominoBarsDemo() {
  return (
    <div className={panel}>
      <DominoBars className="flex-1" title="No data yet">Your first numbers show up here within a day.</DominoBars>
    </div>
  )
}

const days = [["Today", 9], ["Tomorrow", 13], ["Saturday", 7]] as const
/** Another day, just as free. */
export function OpenHoursDemo() {
  const [at, setAt] = React.useState(0)
  const [day, first] = days[at]
  return (
    <div className={panel}>
      <OpenHours first={first} className="flex-1" title={`Nothing on ${at < 2 ? day.toLowerCase() : day}`} action={<button type="button" className={pill} onClick={() => setAt((at + 1) % days.length)}>Next day</button>}>
        The whole day is yours.
      </OpenHours>
    </div>
  )
}

export function PhotoCornersDemo() {
  return (
    <div className={panel}>
      <PhotoCorners className="flex-1" title="No photos yet">The ones you add are kept here.</PhotoCorners>
    </div>
  )
}

export function CompassEdgeDemo() {
  return (
    <div className={panel}>
      <CompassEdge className="flex-1" title="No files yet">Drop one here, and it knows where to go.</CompassEdge>
    </div>
  )
}
