import * as React from "react"
import {
  Archive, Bookmark, Check, ChevronLeft, Clock, Coffee, Copy, Heart, House, Lamp, Mail, MailOpen, Minus, Navigation, Plus, Reply, Search, Send, Star, Sun, Trash2, UserRound,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { AmountPad } from "@/registry/mobile/ui/amount-pad"
import { BottomSheet } from "@/registry/mobile/ui/bottom-sheet"
import { DayPicker } from "@/registry/mobile/ui/day-picker"
import { LevelSlider } from "@/registry/mobile/ui/level-slider"
import { MiniPlayer, type PlayerTrack } from "@/registry/mobile/ui/mini-player"
import { PhotoViewer } from "@/registry/mobile/ui/photo-viewer"
import { PressMenu } from "@/registry/mobile/ui/press-menu"
import { PullRefresh } from "@/registry/mobile/ui/pull-refresh"
import { StretchHeader } from "@/registry/mobile/ui/stretch-header"
import { SwipeRow } from "@/registry/mobile/ui/swipe-row"
import { TabBar } from "@/registry/mobile/ui/tab-bar"
import { WheelPicker, WheelPickerGroup } from "@/registry/mobile/ui/wheel-picker"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"
import { Phone } from "./phone"

function Stage({ children, note, className }: { children: React.ReactNode; note: string; className?: string }) {
  return (
    <div className={cn("relative isolate flex min-w-0 flex-1 flex-col items-center rounded-[2rem] bg-muted px-2 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-12 dark:bg-card", className)}>
      {children}
      <p className="mt-7 text-balance text-center text-[15px] text-muted-foreground">{note}</p>
    </div>
  )
}

const Img = ({ id, className }: { id: PhotoId; className?: string }) => (
  <img src={photo(id).src} alt="" draggable={false} style={{ objectPosition: photo(id).focus }} className={cn("object-cover", className)} />
)
const quiet = "outline-none focus-visible:ring-2 focus-visible:ring-ring"
const glass = "grid size-11 place-items-center rounded-full bg-black/35 text-white outline-none transition-[scale] duration-500 ease-bounce active:scale-90 focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none [&_svg]:size-5"

/* Tab bar: a photo magazine */

const stories: { id: PhotoId; title: string; by: string }[] = [
  { id: "noon-stairs", title: "The hour with no soft light", by: "Ines Marr" },
  { id: "red-wall", title: "One suit, one wall", by: "Tomas Reed" },
  { id: "warm-spiral", title: "Every staircase is a drawing", by: "Priya Nair" },
  { id: "long-coat", title: "Dressed for weather that never came", by: "Jun Abe" },
]
const magazine = [
  { id: "today", label: "Today", icon: <House /> },
  { id: "search", label: "Search", icon: <Search /> },
  { id: "saved", label: "Saved", icon: <Bookmark />, badge: true },
  { id: "you", label: "You", icon: <UserRound /> },
]
export function TabBarPhone() {
  const [tab, setTab] = React.useState("today")
  const [small, setSmall] = React.useState(false)
  const last = React.useRef(0)
  return (
    <Phone veil label="A photo magazine app" metal="silver">
      <div
        key={tab}
        onScroll={(e) => {
          const y = e.currentTarget.scrollTop
          if (Math.abs(y - last.current) < 6) return
          setSmall(y > last.current && y > 30)
          last.current = y
        }}
        className="h-full overflow-y-auto [animation:ui-fade_300ms_both] [scrollbar-width:none]"
      >
        <h3 className="px-5 pb-4 pt-16 text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">{magazine.find((t) => t.id === tab)!.label}</h3>
        {tab === "today" ? (
          <div className="grid gap-7 pb-28">
            {stories.map((s, i) => (
              <article key={s.id}>
                <Img id={s.id} className={cn("w-full", i ? "aspect-square" : "aspect-[4/5]")} />
                <h4 className="mt-3 text-balance px-5 text-[1.45rem] font-semibold leading-[1.1] tracking-[-0.03em]">{s.title}</h4>
                <p className="mt-1 px-5 text-[15px] text-muted-foreground">{s.by}</p>
              </article>
            ))}
          </div>
        ) : tab === "search" ? (
          <div className="px-3 pb-28">
            <div className="mb-3 flex h-12 items-center gap-2.5 rounded-2xl bg-muted px-4 text-muted-foreground"><Search className="size-[18px]" />People, places, light</div>
            <div className="columns-2 gap-2 [&>img]:mb-2">
              {(["green-satin", "one-pomegranate", "white-circle", "yellow-knit", "dark-oranges", "shadow-play", "wide-stripes", "late-grapes"] as PhotoId[]).map((id, i) => <Img key={id} id={id} className={cn("w-full rounded-xl", i % 3 ? "aspect-square" : "aspect-[3/4]")} />)}
            </div>
          </div>
        ) : tab === "saved" ? (
          <ul className="grid gap-3 px-5 pb-28">
            {stories.slice(1).map((s) => <li key={s.id} className="flex items-center gap-4"><Img id={s.id} className="size-24 rounded-2xl" /><span className="text-lg font-semibold leading-tight tracking-[-0.02em]">{s.title}</span></li>)}
          </ul>
        ) : (
          <div className="px-5 pb-28">
            <Img id="yellow-knit" className="aspect-[5/4] w-full rounded-[1.75rem]" />
            <p className="mt-5 text-[1.45rem] font-semibold leading-tight tracking-[-0.03em]">Asha Rao</p>
            <p className="mt-1 text-pretty text-muted-foreground">Reads the photo essays first, then pretends to have read the rest.</p>
          </div>
        )}
      </div>
      <TabBar tabs={magazine} value={tab} onValueChange={(t) => { setTab(t); setSmall(false); last.current = 0 }} compact={small} onExpand={() => setSmall(false)} className="absolute bottom-7 left-4 max-w-[calc(100%-2rem)]" />
    </Phone>
  )
}
export const TabBarDemo = () => <Stage note="Scroll the page, or slide your thumb along the bar"><TabBarPhone /></Stage>

/* Bottom sheet: cafes on a map */

const cafes = [
  { id: "a", name: "Third Pour", street: "14 Mill Lane", far: "4 min walk", open: "Open until 19:00", photo: "one-pomegranate" as PhotoId, x: 47, y: 25 },
  { id: "b", name: "Slow Drip", street: "2 Canal Street", far: "7 min walk", open: "Open until 17:30", photo: "late-grapes" as PhotoId, x: 21, y: 40 },
  { id: "c", name: "Nine Cups", street: "81 Park Road", far: "12 min walk", open: "Open until 21:00", photo: "dark-oranges" as PhotoId, x: 76, y: 45 },
]
function CityMap() {
  return (
    <svg aria-hidden="true" viewBox="0 0 320 688" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full">
      <rect width="320" height="688" className="fill-[#ece7dc] dark:fill-[#23262b]" />
      <path d="M-20 238C60 214 96 300 168 292s96-62 180-40v66c-70-20-104 34-180 40S50 300-20 312Z" className="fill-[#a9d3e8] dark:fill-[#17405a]" />
      <path d="M196 0h140v128l-96 26c-20 5-34-6-38-22Z" className="fill-[#c5dfb4] dark:fill-[#28452f]" />
      <path d="M0 420h108l22 110-60 60H0Z" className="fill-[#c5dfb4] dark:fill-[#28452f]" />
      <g className="stroke-[#dcd5c6] dark:stroke-[#30343b]" strokeWidth="1.5" fill="none">
        {[34, 62, 118, 146].map((x) => <path key={x} d={`M${x} 0 ${x - 26} 236`} />)}
        {[40, 118, 156].map((y) => <path key={y} d={`M0 ${y} 190 ${y + 26}`} />)}
        {[176, 214, 288].map((x) => <path key={x} d={`M${x} 350 ${x - 22} 688`} />)}
        {[420, 494, 530].map((y) => <path key={y} d={`M120 ${y}h220`} />)}
      </g>
      <g fill="none" strokeLinecap="round" className="stroke-white dark:stroke-[#454b55]">
        <path d="M-10 82 330 128" strokeWidth="11" />
        <path d="M94 -10 62 700" strokeWidth="9" />
        <path d="M200 -10C190 120 226 190 214 300s30 210 14 400" strokeWidth="13" />
        <path d="M-10 196 330 176" strokeWidth="7" />
        <path d="M-10 392C90 372 210 408 330 378" strokeWidth="12" />
        <path d="M100 468 330 456" strokeWidth="7" />
      </g>
      <g className="fill-[#6e6858] text-[10px] font-semibold dark:fill-[#a7adb8]">
        <text x="250" y="66">Linden Park</text>
        <text x="106" y="316" className="fill-[#2f6d8c] italic dark:fill-[#86bfdd]">Old Canal</text>
      </g>
    </svg>
  )
}
export function BottomSheetPhone({ start = 1 }: { start?: number }) {
  const [point, setPoint] = React.useState<number | null>(start)
  const [at, setAt] = React.useState(0)
  const cafe = cafes[at]
  return (
    <Phone label="A map app" metal="blue">
      <CityMap />
      {cafes.map((c, i) => (
        <button key={c.id} type="button" aria-label={c.name} aria-pressed={i === at} onClick={() => { setAt(i); setPoint(Math.max(point ?? 0, 0)) }} style={{ left: `${c.x}%`, top: `${c.y}%` }} className="group absolute grid size-12 -translate-x-1/2 -translate-y-full place-items-center outline-none">
          <span className={cn("grid size-9 place-items-center rounded-full rounded-br-[3px] shadow-[0_6px_12px_-4px_rgb(0_0_0/0.5)] transition-[scale,background-color] duration-500 ease-bounce [rotate:45deg] group-active:scale-90 group-focus-visible:ring-2 group-focus-visible:ring-ring motion-reduce:transition-none", i === at ? "scale-125 bg-[#d8431f] text-white" : "bg-white text-neutral-900")}><Coffee className="size-[18px] [rotate:-45deg]" /></span>
        </button>
      ))}
      <BottomSheet
        point={point}
        onPointChange={setPoint}
        points={[0.27, 0.56, 0.9]}
        closable={false}
        title={cafe.name}
        header={
          <div key={cafe.id} className="flex items-start justify-between gap-3 ui-rise">
            <div className="min-w-0">
              <p className="truncate text-[1.75rem] font-semibold leading-tight tracking-[-0.035em]">{cafe.name}</p>
              <p className="text-muted-foreground">{cafe.street}, {cafe.far}</p>
            </div>
            <button type="button" aria-label="Directions" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#d8431f] text-white outline-none transition-[scale] duration-500 ease-bounce active:scale-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none"><Navigation className="size-5 fill-current" /></button>
          </div>
        }
      >
        <div key={cafe.id} className="[animation:ui-fade_300ms_both]">
          <p className="flex items-center gap-2 pb-4 text-[15px] font-medium"><Clock className="size-4" />{cafe.open}</p>
          <div className="grid grid-cols-[1.6fr_1fr] gap-2"><Img id={cafe.photo} className="h-44 w-full rounded-2xl" /><div className="grid gap-2"><Img id="tomatoes-uncut" className="h-[5.25rem] w-full rounded-2xl" /><Img id="warm-spiral" className="h-[5.25rem] w-full rounded-2xl" /></div></div>
          <h4 className="mt-6 text-xl font-semibold tracking-[-0.02em]">On the counter</h4>
          <ul className="mt-1 divide-y divide-border">
            {[["Filter, whatever’s fresh", "₹220"], ["Flat white", "₹260"], ["Cold brew with orange", "₹290"], ["Cardamom bun", "₹180"], ["Toast, butter, honey", "₹240"], ["Beans to take home", "₹650"]].map(([name, cost]) => <li key={name} className="flex justify-between py-3.5"><span>{name}</span><span className="tabular-nums text-muted-foreground">{cost}</span></li>)}
          </ul>
        </div>
      </BottomSheet>
    </Phone>
  )
}
export const BottomSheetDemo = () => <Stage note="Flick the sheet up or down. At the top, its list scrolls"><BottomSheetPhone /></Stage>

/* Swipe row: an inbox */

interface Letter { id: number; from: string; subject: string; text: string; time: string; unread?: boolean; colour: string }
const letters: Letter[] = [
  { id: 1, from: "Mira Shah", subject: "Keys are under the pot", text: "The blue one, not the one that looks like a", time: "9:12", unread: true, colour: "#d8431f" },
  { id: 2, from: "Northline Rail", subject: "Your seats for Friday", text: "Coach B, 14 and 15. Doors close two minutes", time: "8:47", unread: true, colour: "#155e4b" },
  { id: 3, from: "Dev", subject: "Dinner, round two", text: "I’m bringing the good knife this time and", time: "8:03", colour: "#7a3bd1" },
  { id: 4, from: "Studio Fold", subject: "Proofs are ready", text: "Two small notes on page nine, otherwise it", time: "Mon", colour: "#1f5fd0" },
  { id: 5, from: "The Allotment", subject: "Tomatoes. So many.", text: "Please come and take some. Bring a bag, or", time: "Mon", colour: "#a8481a" },
  { id: 6, from: "Nani", subject: "Photo from 1974", text: "Look at your grandfather’s trousers in this", time: "Sun", colour: "#8c2f5b" },
]
export function SwipeRowPhone() {
  const [list, setList] = React.useState(letters)
  const [gone, setGone] = React.useState<{ letter: Letter; at: number; word: string } | null>(null)
  React.useEffect(() => {
    if (!gone) return
    const t = setTimeout(() => setGone(null), 5000)
    return () => clearTimeout(t)
  }, [gone])
  const take = (letter: Letter, word: string) => () => {
    setGone({ letter, at: list.indexOf(letter), word })
    setList((l) => l.filter((x) => x.id !== letter.id))
  }
  return (
    <Phone veil label="An email app" metal="graphite" camera="hole">
      <div className="h-full overflow-y-auto pb-24 [scrollbar-width:none]">
        <h3 className="px-5 pb-3 pt-16 text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">Inbox</h3>
        <ul>
          {list.map((m) => (
            <li key={m.id}>
              <SwipeRow
                leading={{ label: m.unread ? "Read" : "Unread", icon: m.unread ? <MailOpen /> : <Mail />, className: "bg-[#1f5fd0] text-white", onAct: () => setList((l) => l.map((x) => (x.id === m.id ? { ...x, unread: !x.unread } : x))) }}
                trailing={[
                  { label: "Archive", icon: <Archive />, className: "bg-accent text-foreground", removes: true, onAct: take(m, "Archived") },
                  { label: "Delete", icon: <Trash2 />, className: "bg-destructive-solid text-destructive-foreground", removes: true, onAct: take(m, "Deleted") },
                ]}
              >
                <div className="flex gap-3.5 px-5 py-3.5">
                  <span aria-hidden="true" style={{ backgroundColor: m.colour }} className="grid size-11 shrink-0 place-items-center rounded-full text-lg font-semibold text-white">{m.from[0] === "T" ? "A" : m.from[0]}</span>
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="flex items-baseline justify-between gap-2"><span className={cn("truncate", m.unread ? "font-bold" : "font-medium")}>{m.from}</span><span className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground">{m.unread ? <span className="size-2 rounded-full bg-[#1f5fd0] dark:bg-[#6ea0ff]"><span className="sr-only">Unread</span></span> : null}{m.time}</span></span>
                    <span className={cn("block truncate text-[15px]", m.unread && "font-semibold")}>{m.subject}</span>
                    <span className="block truncate text-[15px] text-muted-foreground">{m.text}</span>
                  </span>
                </div>
              </SwipeRow>
            </li>
          ))}
        </ul>
        {list.length ? null : <div className="grid justify-items-center gap-4 px-8 pt-24 text-center ui-rise"><p className="text-2xl font-semibold tracking-[-0.03em]">Nothing left to answer</p><button type="button" onClick={() => { setList(letters); setGone(null) }} className={cn("min-h-11 rounded-full bg-primary px-5 font-medium text-primary-foreground", quiet)}>Bring them back</button></div>}
      </div>
      <div role="status" className="absolute inset-x-4 bottom-7">
        {gone ? (
          <div key={gone.letter.id} className="flex items-center justify-between rounded-2xl bg-primary py-1.5 pl-5 pr-1.5 text-primary-foreground shadow-[0_18px_40px_-14px_rgb(0_0_0/0.6)] ui-pop">
            {gone.word}
            <button type="button" onClick={() => { setList((l) => l.toSpliced(gone.at, 0, gone.letter)); setGone(null) }} className="min-h-11 rounded-xl px-4 font-semibold outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-current">Undo</button>
          </div>
        ) : null}
      </div>
    </Phone>
  )
}
export const SwipeRowDemo = () => <Stage note="Swipe a message left or right. Swipe all the way to finish it"><SwipeRowPhone /></Stage>

/* Pull refresh: live scores */

const games = [
  { a: "Comets", b: "Harbour", runs: 142, out: 3, balls: 98, need: 171, line: "Iyer on 61, and in no hurry" },
  { a: "Foxes", b: "Northside", runs: 88, out: 6, balls: 71, need: 154, line: "Three gone in nine balls" },
  { a: "Tigers", b: "Old Mill", runs: 33, out: 0, balls: 24, need: 190, line: "A quiet, tidy start" },
  { a: "Royals", b: "Seaview", runs: 119, out: 4, balls: 90, need: 148, line: "Two dropped catches so far" },
]
const oversOf = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`
export function PullRefreshPhone() {
  const [play, setPlay] = React.useState(0)
  const later = (g: (typeof games)[number], i: number) => {
    const balls = Math.min(120, g.balls + play * (3 + (i % 3)))
    return { ...g, balls, runs: Math.min(g.need, g.runs + play * (7 + (i % 3) * 3)) }
  }
  const [main, ...rest] = games.map(later)
  const won = main.runs >= main.need
  return (
    <Phone label="A live scores app" metal="gold" bar="light" className="bg-[#0d3b2a] text-white">
      <PullRefresh inset={52} dots="text-[#d6f34a]" onRefresh={() => new Promise<void>((done) => setTimeout(() => { setPlay((p) => p + 1); done() }, 1900))}>
        <div className="px-5 pb-10 pt-16">
          <h3 className="text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">Live now</h3>
          <div className="-mx-1.5 mt-6 rounded-[2rem] bg-[#d6f34a] p-5 text-[#0d2b1f]">
            <p className="flex justify-between font-semibold"><span>{main.a}</span><span className="tabular-nums">{oversOf(main.balls)} overs</span></p>
            <p key={main.runs} className="mt-3 text-[5.4rem] font-semibold tabular-nums leading-[0.85] tracking-[-0.06em] ui-rise">{main.runs}<span className="text-[0.5em] tracking-[-0.03em]">/{main.out}</span></p>
            <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-[#0d2b1f]/15"><span style={{ width: `${(main.runs / main.need) * 100}%` }} className="block h-full rounded-full bg-[#0d2b1f] transition-[width] duration-700 ease-spring" /></div>
            <p className="mt-3 font-medium">{won ? `${main.a} win it` : `${main.need - main.runs} more to beat ${main.b}`}</p>
            <p className="text-[15px]">{won ? "And the whole ground is up" : main.line}</p>
          </div>
          <ul className="mt-3 divide-y divide-white/15">
            {rest.map((g) => (
              <li key={g.a} className="flex items-center justify-between py-4">
                <span><span className="block text-lg font-semibold">{g.a} v {g.b}</span><span className="text-[15px] text-white/75">{g.line}</span></span>
                <span className="text-right tabular-nums"><span className="block text-2xl font-semibold tracking-[-0.03em]">{g.runs}/{g.out}</span><span className="text-[13px] text-white/75">{oversOf(g.balls)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </PullRefresh>
    </Phone>
  )
}
export const PullRefreshDemo = () => <Stage note="Pull the scores down until the dots snap tight"><PullRefreshPhone /></Stage>

/* Wheel picker: an alarm. The sky follows the hour. */

const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"))
const minutes = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"))
const skies = [
  { until: 5, name: "Before the birds", sky: "linear-gradient(#070b1f,#16204a 60%,#2a2f66)", light: true, sun: 112 },
  { until: 7, name: "First light", sky: "linear-gradient(#27336f,#b0547c 62%,#ffa364)", light: true, sun: 74 },
  { until: 11, name: "A fair morning", sky: "linear-gradient(#4aa5e8,#a5dcf5 65%,#fff0c4)", light: false, sun: 40 },
  { until: 16, name: "That’s a nap", sky: "linear-gradient(#1f86dd,#6cc0f5 70%,#c8ebfb)", light: false, sun: 12 },
  { until: 19, name: "Last light", sky: "linear-gradient(#40357f,#df5f5a 60%,#ffb35c)", light: true, sun: 70 },
  { until: 24, name: "Night shift", sky: "linear-gradient(#060918,#101a3d 60%,#20285a)", light: true, sun: 112 },
]
export function WheelPickerPhone({ start = "06" }: { start?: string }) {
  const [hour, setHour] = React.useState(start)
  const [minute, setMinute] = React.useState("30")
  const [on, setOn] = React.useState(false)
  const now = skies.findIndex((s) => Number(hour) < s.until)
  const sky = skies[now]
  return (
    <Phone label="An alarm app" metal="graphite" bar={sky.light ? "light" : "dark"} className={cn("transition-colors duration-700", sky.light ? "text-white" : "text-[#0b2233]")}>
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        {skies.map((s, i) => <span key={i} style={{ backgroundImage: s.sky }} className={cn("absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none", i === now ? "opacity-100" : "opacity-0")} />)}
        <span style={{ top: `${sky.sun}%` }} className="absolute left-1/2 size-52 -translate-x-1/2 rounded-full bg-[#fff3c9] opacity-90 blur-[2px] transition-[top] duration-1000 ease-agent motion-reduce:transition-none" />
      </div>
      <div className="flex h-full flex-col px-5 pb-10 pt-20">
        <p className="text-lg font-medium">Wake me at</p>
        <p key={sky.name} className="mt-1 text-[2.6rem] font-semibold leading-[1] tracking-[-0.045em] ui-rise">{sky.name}</p>
        <WheelPickerGroup aria-label="Time" className="my-auto">
          <WheelPicker label="Hour" options={hours} value={hour} onValueChange={(h) => { setHour(h); setOn(false) }} className="w-24" />
          <span aria-hidden="true" className="grid place-items-center pb-1 text-3xl font-semibold">:</span>
          <WheelPicker label="Minute" options={minutes} value={minute} onValueChange={(m) => { setMinute(m); setOn(false) }} className="w-24" />
        </WheelPickerGroup>
        <button type="button" aria-pressed={on} onClick={() => setOn(!on)} className={cn("flex h-16 items-center justify-center gap-2 rounded-full text-lg font-semibold outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none", sky.light ? "bg-white text-neutral-950" : "bg-[#0b2233] text-white")}>
          {on ? <><Check className="size-5" />Set for {hour}:{minute}</> : "Set alarm"}
        </button>
      </div>
    </Phone>
  )
}
export const WheelPickerDemo = () => <Stage note="Spin the hours and watch the sky"><WheelPickerPhone /></Stage>

/* Amount pad: paying a friend */

export function AmountPadPhone({ start = "" }: { start?: string }) {
  const [amount, setAmount] = React.useState(start)
  const [sent, setSent] = React.useState(false)
  const value = Number(amount)
  const money = `₹${value.toLocaleString("en-IN")}`
  return (
    <Phone label="A payment app" metal="orange" bar="dark" className="bg-[#ff7a3d] text-neutral-950">
      <div inert={sent} className="flex h-full flex-col px-4 pb-9 pt-16">
        <div className="flex items-center gap-3 px-1">
          <Img id="yellow-knit" className="size-12 rounded-full" />
          <span className="leading-tight"><span className="block text-lg font-semibold tracking-[-0.02em]">Pay Kabir</span><span className="text-[15px]">For Friday’s dinner</span></span>
        </div>
        <AmountPad value={amount} onValueChange={setAmount} max={12480} className="mt-auto">
          <p className="mb-5 mt-3 text-center text-[15px] font-medium">You have ₹12,480</p>
        </AmountPad>
        <button type="button" disabled={!value} onClick={() => setSent(true)} className="mt-3 h-16 rounded-full bg-neutral-950 text-lg font-semibold text-white outline-none transition-[scale,opacity] duration-500 ease-bounce active:scale-95 disabled:opacity-35 focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff7a3d] motion-reduce:transition-none">{value ? `Pay ${money}` : "Pay"}</button>
      </div>
      <div inert={!sent} className={cn("absolute inset-0 z-10 flex flex-col justify-between bg-[#d6f34a] px-6 pb-9 pt-20 transition-[clip-path] duration-700 ease-agent motion-reduce:transition-none", sent ? "[clip-path:circle(130%_at_50%_90%)]" : "[clip-path:circle(0%_at_50%_90%)]")}>
        <div>
          <span className="grid size-16 place-items-center rounded-full bg-neutral-950 text-[#d6f34a]"><Check className="size-8" strokeWidth={2.5} /></span>
          <p role="status" className="mt-6 text-balance text-[2.9rem] font-semibold leading-[0.98] tracking-[-0.045em]">{sent ? `Kabir has your ${money}` : ""}</p>
        </div>
        <button type="button" onClick={() => { setSent(false); setAmount("") }} className="h-16 rounded-full bg-neutral-950 text-lg font-semibold text-white outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-[#d6f34a] motion-reduce:transition-none">Done</button>
      </div>
    </Phone>
  )
}
export const AmountPadDemo = () => <Stage note="Type an amount. Hold delete to clear it, or try to overspend"><AmountPadPhone start="1250" /></Stage>

/* Photo viewer: a camera roll */

const roll: { id: PhotoId; alt: string; at: string }[] = [
  { id: "white-circle", alt: "A woman standing in a white circle, seen from behind", at: "col-span-2 row-span-2" },
  { id: "dark-oranges", alt: "Oranges in deep shadow", at: "" },
  { id: "red-wall", alt: "A man in a black suit against a red wall", at: "" },
  { id: "shadow-play", alt: "A woman with her hands raised in hard light", at: "" },
  { id: "warm-spiral", alt: "A wooden spiral staircase", at: "" },
  { id: "late-grapes", alt: "Grapes in a vase beside two apples", at: "" },
  { id: "wide-stripes", alt: "A woman in a white top", at: "" },
  { id: "noon-stairs", alt: "White stairs under a blue sky", at: "col-span-2" },
  { id: "blurred-step", alt: "A man caught mid step, blurred", at: "" },
  { id: "small-in-the-frame", alt: "A person in front of a tall white building", at: "" },
  { id: "tomatoes-uncut", alt: "A plate of tomatoes and a knife", at: "" },
]
export function PhotoViewerPhone() {
  const [at, setAt] = React.useState<number | null>(null)
  const [liked, setLiked] = React.useState<string[]>(["red-wall"])
  const thumbs = React.useRef<(HTMLButtonElement | null)[]>([])
  const now = at === null ? null : roll[at]
  return (
    <Phone veil label="A photo app" metal="silver" bar={now ? "light" : "auto"}>
      <div className="h-full overflow-y-auto px-1 pb-10 [scrollbar-width:none]">
        <h3 className="px-4 pb-1 pt-16 text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">March</h3>
        <p className="px-4 pb-4 text-muted-foreground">{roll.length} photos</p>
        <div className="grid grid-flow-dense auto-rows-[6.4rem] grid-cols-3 gap-1">
          {roll.map((p, i) => (
            <button key={p.id} ref={(el) => { thumbs.current[i] = el }} type="button" aria-label={p.alt} onClick={() => setAt(i)} className={cn("overflow-hidden rounded-xl outline-none transition-[scale] duration-300 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", p.at)}>
              <Img id={p.id} className="size-full" />
            </button>
          ))}
        </div>
      </div>
      <PhotoViewer
        photos={roll.map((p) => ({ src: photo(p.id).src, alt: p.alt }))}
        index={at}
        onIndexChange={setAt}
        thumb={(i) => thumbs.current[i]}
        footer={now ? (
          <div className="flex items-center justify-between gap-4">
            <span className="min-w-0 text-lg font-semibold tracking-[-0.02em]">{photo(now.id).title}</span>
            <button type="button" aria-label="Like" aria-pressed={liked.includes(now.id)} onClick={() => setLiked((l) => (l.includes(now.id) ? l.filter((x) => x !== now.id) : [...l, now.id]))} className="grid size-12 shrink-0 place-items-center rounded-full bg-white/15 outline-none transition-[scale] duration-500 ease-bounce active:scale-75 aria-pressed:text-[#ff5470] focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"><Heart className={cn("size-6", liked.includes(now.id) && "fill-current")} /></button>
          </div>
        ) : null}
      />
    </Phone>
  )
}
export const PhotoViewerDemo = () => <Stage note="Open one. Swipe, double tap to zoom, pull down to drop it back"><PhotoViewerPhone /></Stage>

/* Press menu: a chat */

interface Note { id: number; text: string; mine?: boolean; photo?: PhotoId; mark?: string; star?: boolean }
const chat: Note[] = [
  { id: 1, text: "Found the wall you were talking about" },
  { id: 2, text: "", photo: "red-wall" },
  { id: 3, text: "No. Way. Same suit?", mine: true, mark: "😂" },
  { id: 4, text: "Borrowed it. He wants it back by six" },
  { id: 5, text: "Then stop texting and shoot", mine: true },
]
export function PressMenuPhone() {
  const screen = React.useRef<HTMLDivElement>(null)
  const end = React.useRef<HTMLDivElement>(null)
  const [notes, setNotes] = React.useState(chat)
  const [answer, setAnswer] = React.useState<Note | null>(null)
  const [text, setText] = React.useState("")
  const change = (id: number, more: Partial<Note>) => setNotes((l) => l.map((n) => (n.id === id ? { ...n, ...more } : n)))
  React.useEffect(() => {
    if (notes.length > chat.length) end.current?.scrollTo({ top: 9999, behavior: "smooth" })
  }, [notes.length])
  return (
    <Phone ref={screen} label="A chat app" metal="blue" camera="hole">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-border px-4 pb-3 pt-14">
          <Img id="green-satin" className="size-10 rounded-full" />
          <span className="leading-tight"><span className="block font-semibold">Mira</span><span className="text-[13px] text-muted-foreground">On set until six</span></span>
        </div>
        <div ref={end} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-4 [scrollbar-width:none]">
          {notes.map((n) => (
            <div key={n.id} className={cn("flex shrink-0", n.mine && "justify-end", n.id > 5 && "ui-pop origin-bottom-right", n.mark && "mb-4")}>
              <PressMenu
                container={screen}
                align={n.mine ? "end" : "start"}
                label={`${n.mine ? "Your message" : "Message from Mira"}: ${n.text || "photo"}`}
                reactions={["❤️", "😂", "🔥", "👏", "😮"]}
                reaction={n.mark}
                onReact={(mark) => change(n.id, { mark: mark === n.mark ? undefined : mark })}
                items={[
                  { label: "Reply", icon: <Reply />, onSelect: () => setAnswer(n) },
                  { label: n.star ? "Remove star" : "Star", icon: <Star />, onSelect: () => change(n.id, { star: !n.star }) },
                  { label: "Copy", icon: <Copy />, onSelect: () => void navigator.clipboard?.writeText(n.text).catch(() => {}) },
                  { label: "Delete", icon: <Trash2 />, danger: true, onSelect: () => setNotes((l) => l.filter((x) => x.id !== n.id)) },
                ]}
                className="max-w-[15rem]"
              >
                <div className={cn("relative w-fit rounded-[1.4rem] text-[17px] leading-snug", n.photo ? "" : "px-4 py-2.5", n.mine ? "bg-[#1f5fd0] text-white" : "bg-muted dark:bg-accent")}>
                  {n.photo ? <Img id={n.photo} className="h-40 w-36 rounded-[1.4rem]" /> : n.text}
                  {n.star ? <Star aria-label="Starred" className="ml-1.5 inline size-3.5 -translate-y-px fill-current" /> : null}
                  {n.mark ? <span key={n.mark} className={cn("absolute -bottom-4 grid h-7 min-w-8 place-items-center rounded-full bg-popover px-1.5 text-[15px] shadow-[0_2px_6px_rgb(0_0_0/0.2)] ring-2 ring-background ui-pop", n.mine ? "left-3" : "right-3")}>{n.mark}</span> : null}
                </div>
              </PressMenu>
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            setNotes((l) => [...l, { id: Date.now(), text: text.trim(), mine: true }])
            setText("")
            setAnswer(null)
          }}
          className="px-3 pb-8 pt-2"
        >
          {answer ? <p className="flex items-center gap-2 truncate px-3 pb-2 text-[15px] text-muted-foreground ui-rise"><Reply className="size-4 shrink-0" />{answer.text || "Photo"}</p> : null}
          <div className="flex h-12 items-center rounded-full bg-muted pl-4 pr-1 focus-within:ring-2 focus-within:ring-ring">
            <input aria-label="Message Mira" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted-foreground" />
            <button type="submit" aria-label="Send" className={cn("grid size-10 place-items-center rounded-full bg-[#1f5fd0] text-white outline-none transition-[scale,opacity] duration-500 ease-bounce focus-visible:ring-2 focus-visible:ring-ring", !text.trim() && "scale-75 opacity-40")}><Send className="size-[18px]" /></button>
          </div>
        </form>
      </div>
    </Phone>
  )
}
export const PressMenuDemo = () => <Stage note="Hold a message, keep holding, and slide to a reaction"><PressMenuPhone /></Stage>

/* Mini player: a music app */

const songs: (PlayerTrack & { id: PhotoId })[] = [
  { id: "green-satin", title: "Green Apple", by: "The Halden Set", art: photo("green-satin").src, colour: "#17452f", length: 214 },
  { id: "red-wall", title: "Suit and Wall", by: "Mira Fold", art: photo("red-wall").src, colour: "#9c1f0c", length: 187 },
  { id: "dark-oranges", title: "Orange Hour", by: "Noon Club", art: photo("dark-oranges").src, colour: "#8a3c06", length: 241 },
  { id: "blurred-step", title: "Slow Exit", by: "Winter Post", art: photo("blurred-step").src, colour: "#3a3a3d", length: 198 },
  { id: "yellow-knit", title: "Knitwear", by: "Paper Radio", art: photo("yellow-knit").src, colour: "#6d5200", length: 176 },
]
export function MiniPlayerPhone({ start = false, first = 0 }: { start?: boolean; first?: number }) {
  const [at, setAt] = React.useState(first)
  const [playing, setPlaying] = React.useState(true)
  const [time, setTime] = React.useState(68)
  const [open, setOpen] = React.useState(start)
  const track = songs[at]
  const go = (by: number) => { setAt((n) => (n + by + songs.length) % songs.length); setTime(0) }
  React.useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setTime((s) => Math.min(track.length, s + 1)), 1000)
    return () => clearInterval(t)
  }, [playing, track])
  React.useEffect(() => { if (time >= track.length) go(1) }, [time, track])
  return (
    <Phone veil label="A music app" metal="graphite" bar={open ? "light" : "auto"}>
      <div inert={open} className="h-full overflow-y-auto pb-28 [scrollbar-width:none]">
        <h3 className="px-5 pb-4 pt-16 text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">On repeat</h3>
        <ul className="px-2">
          {songs.map((s, i) => (
            <li key={s.id}>
              <button type="button" aria-current={i === at || undefined} onClick={() => { if (i !== at) setTime(0); setAt(i); setPlaying(true) }} className={cn("flex w-full items-center gap-4 rounded-2xl p-2.5 text-left transition-colors aria-current:bg-muted", quiet)}>
                <Img id={s.id} className="size-[4.5rem] rounded-2xl" />
                <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold tracking-[-0.02em]">{s.title}</span><span className="block truncate text-muted-foreground">{s.by}</span></span>
                {i === at ? <span aria-hidden="true" className="mr-2 flex items-end gap-[3px]">{[0, 1, 2].map((n) => <span key={n} style={{ animationDelay: `${n * -300}ms`, animationPlayState: playing ? "running" : "paused" }} className="h-4 w-1 origin-bottom animate-[demo-bars_800ms_ease-in-out_infinite_alternate] rounded-full bg-foreground motion-reduce:animate-none" />)}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <MiniPlayer track={track} playing={playing} onPlayingChange={setPlaying} time={time} onSeek={setTime} onNext={() => go(1)} onBack={() => (time > 3 ? setTime(0) : go(-1))} open={open} onOpenChange={setOpen} lift={26} />
    </Phone>
  )
}
export const MiniPlayerDemo = () => <Stage note="Pull the small player up, then throw it back down"><MiniPlayerPhone /></Stage>

/* Level slider: a lamp that lights the room */

const warmths = ["Daylight", "Soft white", "Candle"]
export function LevelSliderPhone({ start = 72 }: { start?: number }) {
  const [bright, setBright] = React.useState(start)
  const [warm, setWarm] = React.useState(64)
  const light = `color-mix(in oklab, #ff9a3c ${warm}%, #e8f1ff)`
  const words = bright === 0 ? "The lamp is off" : bright < 25 ? "Just enough to find the door" : bright < 70 ? "Good for a long book" : "Bright enough to sew by"
  return (
    <Phone label="A lights app" metal="gold" bar="light" className="bg-[#14110f] text-white">
      <div aria-hidden="true" style={{ background: `radial-gradient(75% 48% at 50% 25%, ${light}, transparent)`, opacity: bright / 118 }} className="absolute inset-0" />
      <svg aria-hidden="true" viewBox="0 0 320 250" className="absolute inset-x-0 top-0 w-full">
        <path d="M160 0v92" stroke="#000" strokeWidth="2.5" />
        <path d="M86 172c0-46 33-80 74-80s74 34 74 80Z" fill="#241d18" />
        <path d="M86 172c0-46 33-80 74-80s74 34 74 80Z" style={{ fill: light, opacity: bright / 130 }} />
        <ellipse cx="160" cy="172" rx="74" ry="9" style={{ fill: light, opacity: 0.12 + bright / 114 }} />
      </svg>
      <div className="relative flex h-full flex-col justify-end px-5 pb-10">
        <p className="text-lg text-white/80">Reading corner</p>
        <p aria-live="polite" className="mt-1 min-h-[4.6rem] text-balance text-[2.3rem] font-semibold leading-none tracking-[-0.045em]">{words}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div>
            <LevelSlider label="Brightness" value={bright} onValueChange={setBright} icon={<Sun />} fill="bg-white text-neutral-950" className="h-60 w-full bg-white/15 focus-visible:ring-white" />
            <p className="mt-2.5 text-center text-[15px] tabular-nums">{bright}% bright</p>
          </div>
          <div style={{ "--lamp": light } as React.CSSProperties}>
            <LevelSlider label="Warmth" value={warm} onValueChange={setWarm} icon={<Lamp />} valueText={warmths[Math.min(2, Math.floor(warm / 34))]} fill="bg-(--lamp) text-neutral-950" className="h-60 w-full bg-white/15 focus-visible:ring-white" />
            <p className="mt-2.5 text-center text-[15px]">{warmths[Math.min(2, Math.floor(warm / 34))]}</p>
          </div>
        </div>
      </div>
    </Phone>
  )
}
export const LevelSliderDemo = () => <Stage note="Drag either slider, then push it past the end"><LevelSliderPhone /></Stage>

/* Day picker: booking a class */

const classes = [
  { name: "Throwing for beginners", who: "Leela", photo: "one-pomegranate" as PhotoId, times: ["10:00", "14:30"] },
  { name: "Glaze and wait", who: "Marcus", photo: "late-grapes" as PhotoId, times: ["11:15", "18:00"] },
  { name: "One very good bowl", who: "Yuki", photo: "dark-oranges" as PhotoId, times: ["09:30", "16:45"] },
]
export function DayPickerPhone({ start = false }: { start?: boolean }) {
  const [day, setDay] = React.useState(() => new Date())
  const [open, setOpen] = React.useState(start)
  const [booked, setBooked] = React.useState<string[]>([])
  const seed = day.getDate()
  const today = [classes[seed % 3], classes[(seed + 1) % 3]]
  const past = (d: Date) => d.getTime() < new Date().setHours(0, 0, 0, 0)
  return (
    <Phone label="A class booking app" metal="silver" bar="dark" className="bg-[#cdbcf7] text-[#23153f]">
      <div className="h-full overflow-y-auto pb-10 [--primary:#23153f] [--primary-foreground:#fff] [--ring:#23153f] [scrollbar-width:none]">
        <h3 className="px-5 pb-5 pt-16 text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">Pick a class</h3>
        <DayPicker value={day} onValueChange={setDay} open={open} onOpenChange={setOpen} disabled={past} marked={(d) => booked.some((b) => b.startsWith(d.toDateString()))} locale="en-GB" className="mx-3 rounded-[1.75rem] bg-[#e4dafc] px-3 pt-3" />
        <ul key={day.toDateString()} className="mt-3 grid gap-3 px-3">
          {today.map((c, i) => (
            <li key={c.name} style={{ animationDelay: `${i * 50}ms` }} className="rounded-[1.75rem] bg-white p-3 ui-rise">
              <div className="flex items-center gap-3"><Img id={c.photo} className="size-16 rounded-2xl" /><span className="leading-tight"><span className="block text-lg font-semibold tracking-[-0.02em]">{c.name}</span><span className="text-[15px] opacity-80">With {c.who}</span></span></div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {c.times.map((t) => {
                  const id = `${day.toDateString()} ${c.name} ${t}`
                  const on = booked.includes(id)
                  return <button key={t} type="button" aria-pressed={on} aria-label={`${c.name}, ${t}`} onClick={() => setBooked((b) => (on ? b.filter((x) => x !== id) : [...b, id]))} className={cn("flex h-12 items-center justify-center gap-1.5 rounded-2xl font-semibold tabular-nums outline-none transition-[scale,background-color,color] duration-300 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none", on ? "bg-[#23153f] text-white" : "bg-[#efe9fd]")}>{on ? <Check className="size-4" /> : null}{t}</button>
                })}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Phone>
  )
}
export const DayPickerDemo = () => <Stage note="Pull the week open, swipe between weeks, book a time"><DayPickerPhone /></Stage>

/* Stretch header: a recipe */

const parts: [number, string, string][] = [[4, "", "ripe tomatoes"], [2, "", "peaches"], [120, "g", "burrata"], [3, "tbsp", "olive oil"], [1, "handful", "basil"], [2, "slices", "old bread"]]
export function StretchHeaderPhone() {
  const [people, setPeople] = React.useState(2)
  const [have, setHave] = React.useState<string[]>(["olive oil"])
  const [saved, setSaved] = React.useState(false)
  const step = "grid size-11 place-items-center rounded-full bg-muted outline-none transition-[scale] duration-500 ease-bounce active:scale-90 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [&_svg]:size-4"
  return (
    <Phone label="A recipe app" metal="orange" bar="light" foot="auto">
      <StretchHeader
        inset={46}
        tall={370}
        media={<Img id="tomatoes-uncut" />}
        title="Tomatoes, barely dressed"
        subtitle="15 minutes, no cooking"
        leading={<button type="button" aria-label="Back" className={glass}><ChevronLeft /></button>}
        trailing={<button type="button" aria-label="Save" aria-pressed={saved} onClick={() => setSaved(!saved)} className={glass}><Bookmark className={cn(saved && "fill-current")} /></button>}
      >
        <div className="bg-background px-5 pb-12 pt-5">
          <div className="flex items-center justify-between">
            <p className="text-xl font-semibold tracking-[-0.02em]">For {people} {people === 1 ? "person" : "people"}</p>
            <div className="flex gap-2">
              <button type="button" aria-label="Fewer people" disabled={people === 1} onClick={() => setPeople(people - 1)} className={step}><Minus /></button>
              <button type="button" aria-label="More people" disabled={people === 12} onClick={() => setPeople(people + 1)} className={step}><Plus /></button>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-border">
            {parts.map(([much, unit, name]) => {
              const on = have.includes(name)
              return (
                <li key={name}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 text-[17px]">
                    <input type="checkbox" checked={on} onChange={() => setHave((h) => (on ? h.filter((x) => x !== name) : [...h, name]))} className="peer sr-only" />
                    <span className="grid size-6 place-items-center rounded-full border-2 border-input transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">{on ? <Check className="size-3.5 text-primary-foreground ui-pop" strokeWidth={3} /> : null}</span>
                    <span className={cn("flex-1 transition-opacity", on && "line-through opacity-60")}>{name}</span>
                    <span className="tabular-nums text-muted-foreground">{(much * people) / 2} {unit}</span>
                  </label>
                </li>
              )
            })}
          </ul>
          <h4 className="mt-7 text-xl font-semibold tracking-[-0.02em]">What to do</h4>
          <p className="mt-2 text-pretty text-[17px] leading-relaxed">Tear the bread and toast it dry. Slice the fruit thicker than feels right, salt it, and leave it alone for ten minutes. Pour the juice it gives you back over the bread.</p>
          <p className="mt-3 text-pretty text-[17px] leading-relaxed">Open the burrata in the middle. Oil, basil, done.</p>
        </div>
      </StretchHeader>
    </Phone>
  )
}
export const StretchHeaderDemo = () => <Stage note="Pull the photo down, then scroll the recipe"><StretchHeaderPhone /></Stage>
