import * as React from "react"

import { cn } from "@/lib/utils"
import { PullBlind } from "@/registry/mobile/ui/pull-blind"
import { PullClock } from "@/registry/mobile/ui/pull-clock"
import { PullDrop } from "@/registry/mobile/ui/pull-drop"
import { PullEyes } from "@/registry/mobile/ui/pull-eyes"
import { PullRefresh } from "@/registry/mobile/ui/pull-refresh"
import { PullWave } from "@/registry/mobile/ui/pull-wave"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"

/** No phone here. The tile is the top of the screen, and all of it can be pulled. */
function Top({ children }: { children: (turn: number, more: () => Promise<void>) => React.ReactNode }) {
  const [turn, setTurn] = React.useState(0)
  const more = () => new Promise<void>((done) => setTimeout(() => { setTurn((n) => n + 1); done() }, 1900))
  // Plays once by itself when it comes into view, so it's clear that the page moves.
  const box = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      ;[...box.current!.querySelectorAll("button")].find((b) => b.textContent === "Refresh")?.click()
    }, { threshold: 0.75 })
    seen.observe(box.current!)
    return () => seen.disconnect()
  }, [])
  return <div ref={box} className="h-[27rem] w-full min-w-0 shrink-0 cursor-grab overflow-hidden rounded-[2rem] active:cursor-grabbing">{children(turn, more)}</div>
}
const Page = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mx-auto max-w-[25rem] px-6 pb-10 pt-9">
    <h3 className="text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">{title}</h3>
    {children}
  </div>
)
/** The newest is on top, and the rest wait their turn. */
const latest = <T,>(all: T[], turn: number, show = 4) => Array.from({ length: show }, (_, i) => ({ item: all[(((i - turn) % all.length) + all.length) % all.length], id: i - turn }))

const games = [
  { a: "Comets", b: "Harbour", runs: 142, out: 3, balls: 98, need: 171 },
  { a: "Foxes", b: "Northside", runs: 88, out: 6, balls: 71, need: 154 },
  { a: "Tigers", b: "Old Mill", runs: 33, out: 0, balls: 24, need: 190 },
]
export const PullRefreshDemo = () => (
  <Top>
    {(turn, more) => {
      const [main, ...rest] = games.map((g, i) => ({ ...g, balls: Math.min(120, g.balls + turn * (3 + i)), runs: Math.min(g.need, g.runs + turn * (7 + i * 3)) }))
      return (
        <PullRefresh onRefresh={more} inset={8} dots="text-[#d6f34a]" className="bg-[#0d3b2a] text-white">
          <Page title="Live now">
            <div className="mt-6 rounded-[2rem] bg-[#d6f34a] p-5 text-[#0d2b1f]">
              <p className="flex justify-between font-semibold"><span>{main.a}</span><span className="tabular-nums">{Math.floor(main.balls / 6)}.{main.balls % 6} overs</span></p>
              <p key={main.runs} className="mt-3 text-[5rem] font-semibold tabular-nums leading-[0.85] tracking-[-0.06em] ui-rise">{main.runs}<span className="text-[0.5em] tracking-[-0.03em]">/{main.out}</span></p>
              <p className="mt-4 font-medium">{main.runs >= main.need ? `${main.a} win it` : `${main.need - main.runs} more to beat ${main.b}`}</p>
            </div>
            <ul className="mt-2 divide-y divide-white/15">
              {rest.map((g) => <li key={g.a} className="flex items-center justify-between py-3.5 text-lg font-semibold"><span>{g.a} v {g.b}</span><span className="tabular-nums">{g.runs}/{g.out}</span></li>)}
            </ul>
          </Page>
        </PullRefresh>
      )
    }}
  </Top>
)

const orders = [
  { table: "Table 6", what: "Two dosas, one extra crisp" },
  { table: "Table 2", what: "Rasam, and more rasam" },
  { table: "Takeaway", what: "Nine idlis for Mr Rao" },
  { table: "Table 11", what: "Filter coffee, three" },
  { table: "Window seat", what: "Lime soda, salted" },
]
export const PullDropDemo = () => (
  <Top>
    {(turn, more) => (
      <PullDrop onRefresh={more} liquid="text-[#e8391f]" className="bg-[#ffcdb8]" page="rounded-t-[2rem] bg-[#fff4ec] text-[#3a0f06]">
        <Page title="Kitchen">
          <ul className="mt-5 divide-y divide-[#3a0f06]/12">
            {latest(orders, turn).map(({ item, id }, i) => (
              <li key={id} className="flex items-baseline justify-between gap-3 py-3.5 ui-rise"><span className="min-w-0"><span className="block text-lg font-semibold">{item.table}</span><span className="block truncate">{item.what}</span></span><span className="shrink-0 tabular-nums">{i * 3 + 1} min</span></li>
            ))}
          </ul>
        </Page>
      </PullDrop>
    )}
  </Top>
)

const letters = [
  { from: "Mira Shah", text: "Keys are under the pot", colour: "#d8431f" },
  { from: "Dev", text: "Dinner, round two?", colour: "#7a3bd1" },
  { from: "Studio Fold", text: "Your proofs are ready", colour: "#1f5fd0" },
  { from: "Nani", text: "Photo from 1974", colour: "#8c2f5b" },
  { from: "Rail Office", text: "Your seats for Friday", colour: "#155e4b" },
]
export const PullEyesDemo = () => (
  <Top>
    {(turn, more) => (
      <PullEyes onRefresh={more} skin="bg-[#7b45e6]" className="bg-[#ffcf33]" page="rounded-t-[1.5rem] bg-white text-neutral-950">
        <Page title="Inbox">
          <ul className="mt-4">
            {latest(letters, turn).map(({ item, id }) => (
              <li key={id} className="flex items-center gap-4 py-3 ui-rise">
                <span aria-hidden="true" style={{ backgroundColor: item.colour }} className="grid size-12 shrink-0 place-items-center rounded-full text-lg font-semibold text-white">{item.from[0]}</span>
                <span className="min-w-0"><span className="block text-lg font-semibold leading-tight">{item.from}</span><span className="block truncate text-neutral-600">{item.text}</span></span>
              </li>
            ))}
          </ul>
        </Page>
      </PullEyes>
    )}
  </Top>
)

const looks: PhotoId[] = ["green-satin", "red-wall", "yellow-knit", "noon-stairs", "long-coat", "wide-stripes"]
export const PullWaveDemo = () => (
  <Top>
    {(turn, more) => (
      <PullWave onRefresh={more} layers={["text-[#ffb35c]", "text-[#f2558f]", "text-[#5b2be0]"]} className="bg-[#fdf3f7]" page="bg-transparent text-[#2a0f4d]">
        <Page title="New looks">
          <div className="mt-6 grid grid-cols-2 gap-3">
            {latest(looks, turn).map(({ item, id }) => <img key={id} src={photo(item).src} alt="" draggable={false} style={{ objectPosition: photo(item).focus }} className="aspect-[4/5] w-full rounded-[1.5rem] object-cover ui-pop" />)}
          </div>
        </Page>
      </PullWave>
    )}
  </Top>
)

const skies = [
  { now: 24, word: "Clear until lunch" },
  { now: 26, word: "Warmer than it looks" },
  { now: 25, word: "A light wind from the sea" },
]
export const PullBlindDemo = () => (
  <Top>
    {(turn, more) => {
      const sky = skies[turn % skies.length]
      return (
        <PullBlind onRefresh={more} slats="bg-[#f6ead2]" page="bg-[#f6ead2] text-[#2b2013]">
          <Page title="Today">
            <p key={turn} className="mt-6 text-[8rem] font-semibold tabular-nums leading-[0.8] tracking-[-0.07em] ui-rise">{sky.now}°</p>
            <p className="mt-6 text-xl font-medium">{sky.word}</p>
            <ul className="mt-5 flex justify-between border-t border-[#2b2013]/15 pt-4 text-center tabular-nums">
              {[12, 15, 18, 21].map((h, i) => <li key={h}><span className="block">{h}:00</span><span className="text-xl font-semibold">{sky.now + [2, 3, 0, -4][i]}°</span></li>)}
            </ul>
          </Page>
        </PullBlind>
      )
    }}
  </Top>
)

const trains = [
  { to: "Harbour", from: "Platform 3", wait: 4 },
  { to: "Old Mill", from: "Platform 1", wait: 9 },
  { to: "Linden Park", from: "Platform 3", wait: 15 },
  { to: "Airport", from: "Platform 5", wait: 22 },
]
export const PullClockDemo = () => (
  <Top>
    {(turn, more) => (
      <PullClock onRefresh={more} hand="stroke-[#e8391f]" className="bg-[#47091f] text-[#f7b8d0]" page="rounded-t-[2rem] bg-[#f7b8d0] text-[#47091f]">
        <Page title="Next trains">
          <ul className="mt-5 divide-y divide-[#47091f]/15">
            {trains.map((t) => ({ ...t, wait: ((t.wait - turn * 2 + 239) % 24) + 1 })).sort((a, b) => a.wait - b.wait).map((t) => (
              <li key={t.to} className="flex items-center justify-between py-3"><span><span className="block text-lg font-semibold leading-tight">{t.to}</span>{t.from}</span><span key={t.wait} className={cn("text-2xl font-semibold tabular-nums tracking-[-0.03em] ui-rise")}>{t.wait} min</span></li>
            ))}
          </ul>
        </Page>
      </PullClock>
    )}
  </Top>
)
