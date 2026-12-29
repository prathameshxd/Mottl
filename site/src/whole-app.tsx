import * as React from "react"
import { ChevronDown, Layers, Moon, Sun } from "lucide-react"

import { cn } from "@/lib/utils"
import { Approval } from "@/registry/agentic/ui/approval"
import { VinylButton } from "@/registry/buttons/ui/vinyl-button"
import { EventCard } from "@/registry/cards/ui/event-card"
import { LineChart } from "@/registry/charts/ui/line-chart"
import { Slider } from "@/registry/inputs/ui/slider"
import { Dropdown } from "@/registry/menus/ui/dropdown"
import { MiniPlayer, type PlayerTrack } from "@/registry/mobile/ui/mini-player"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"
import { Phone } from "../../mobile-components/src/phone"
import { packages } from "./packages"

/** How the whole app leans once it is apart. The labels turn back by the same amount, so they face you. */
const LEAN = "rotateX(var(--back)) rotateZ(var(--turn))"
const FACE = "rotateZ(calc(var(--turn) * -1)) rotateX(calc(var(--back) * -1))"
const move = "transition-transform duration-[1100ms] ease-agent motion-reduce:transition-none"

const Apart = React.createContext(false)
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const Img = ({ id }: { id: PhotoId }) => <img src={photo(id).src} alt="" draggable={false} style={{ objectPosition: photo(id).focus }} />

/** One component in the app. Apart, it floats over the place it came from and opens its package. */
function Piece({ id, pack, lift, wait = 0, round = "rounded-[1.75rem]", tag = "left-0 top-0", className, children }: { id: string; pack: string; lift: number; wait?: number; round?: string; tag?: string; className?: string; children: React.ReactNode }) {
  const apart = React.useContext(Apart)
  const [near, setNear] = React.useState(false)
  const from = packages.find((p) => p.id === pack)!
  const name = from.items.find((i) => i.id === id)!.name
  const height = apart ? lift + (near ? 46 : 0) : 0
  const pace = { transitionDelay: near ? "0ms" : `${wait}ms`, transitionDuration: near ? "350ms" : undefined }
  return (
    <div className={cn("relative min-w-0 [transform-style:preserve-3d]", apart && "pointer-events-none", className)}>
      <span aria-hidden="true" className={cn("absolute inset-0 border-2 border-dashed border-white/45 transition-opacity duration-500", round, apart ? "opacity-100" : "opacity-0")} />
      <div style={{ transform: `translateZ(${height}px)`, ...pace }} className={cn("relative flex h-full min-w-0 flex-col [transform-style:preserve-3d]", move)}>
        <div inert={apart} className="flex min-w-0 flex-1 flex-col">{children}</div>
        {apart ? (
          <a
            href={`#${pack}-${id}`}
            aria-label={`${name}, from ${from.name}`}
            onPointerEnter={() => setNear(true)}
            onPointerLeave={() => setNear(false)}
            onFocus={() => setNear(true)}
            onBlur={() => setNear(false)}
            className={cn("group/piece pointer-events-auto absolute inset-0 outline-none [transform-style:preserve-3d] focus-visible:ring-4 focus-visible:ring-white", round)}
          >
            <span className={cn("absolute block size-0 [transform-style:preserve-3d]", tag)}>
              <span style={{ transform: `translateZ(80px) ${FACE} translate(-50%, -50%) scale(var(--label))` }} className="absolute block w-max whitespace-nowrap">
                <span style={{ animationDelay: `${wait + 420}ms` }} className="ui-pop block rounded-full bg-primary px-3.5 py-1.5 text-[15px] font-semibold leading-tight tracking-[-0.01em] text-primary-foreground shadow-[0_6px_12px_-6px_rgb(0_0_0/0.5)] transition-colors group-hover/piece:bg-signal-solid group-hover/piece:text-white group-focus-visible/piece:bg-signal-solid group-focus-visible/piece:text-white">
                  {name} <span className="font-normal opacity-75">{from.short}</span>
                </span>
              </span>
            </span>
          </a>
        ) : null}
      </div>
    </div>
  )
}

const plays = (days: number, seed: number) => {
  let v = 900
  return Array.from({ length: days }, (_, i) => {
    seed = (seed * 16807) % 2147483647
    v += (seed / 2147483647 - 0.4) * 130 + Math.sin(i / 5) * 26
    return { label: new Date(Date.UTC(2026, 11, 27 - days + 1 + i)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }), value: Math.round(v) }
  })
}
const quarter = plays(90, 41)
const track: PlayerTrack = { title: "Night Garden", by: "The Low Tides", art: photo("black-tulip").src, colour: "#4a1410", length: 252 }
const next: { id: PhotoId; title: string; by: string }[] = [
  { id: "dark-oranges", title: "Orange Hour", by: "Noon Club" },
  { id: "blurred-step", title: "Slow Exit", by: "Winter Post" },
  { id: "still-lake", title: "Flat Water", by: "Ada Lune" },
  { id: "yellow-knit", title: "Knitwear", by: "Paper Radio" },
]

const cities = ["Mumbai", "Lisbon", "Tokyo"]

/** A made-up listening bar, run on nothing but Mottl. */
function LowRoom() {
  const apart = React.useContext(Apart)
  const [playing, setPlaying] = React.useState(true)
  const [time, setTime] = React.useState(74)
  const [open, setOpen] = React.useState(true)
  const [lights, setLights] = React.useState(34)
  const [going, setGoing] = React.useState(false)
  const [city, setCity] = React.useState(cities[0])
  React.useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setTime((s) => (s + 1) % track.length), 1000)
    return () => clearInterval(t)
  }, [playing])
  return (
    <div
      style={{ "--room": `color-mix(in oklab, #0a2a20, #2c8a67 ${lights}%)` } as React.CSSProperties}
      className={cn("relative rounded-[2.25rem] bg-(--room) outline outline-transparent p-4 text-white [transform-style:preserve-3d] sm:p-6 xl:pr-[24.5rem]", !apart && "shadow-[0_50px_90px_-50px_rgb(0_0_0/0.6)]")}
    >
      <div className="relative z-10 mb-4 flex min-h-12 items-center justify-between gap-4 [transform-style:preserve-3d] sm:mb-6">
        <p className="pl-1 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.035em] sm:text-4xl">The Low Room</p>
        <Piece id="dropdown" pack="menus" lift={130} wait={60} round="rounded-full" tag="left-1/2 top-0">
          <Dropdown label="City" align="end" width={200} className="bg-white text-neutral-950 focus-visible:ring-white focus-visible:ring-offset-0" items={cities.map((c) => ({ id: c, label: c, checked: c === city, onSelect: () => setCity(c) }))}>
            {city}<ChevronDown aria-hidden="true" className="size-4" />
          </Dropdown>
        </Piece>
      </div>
      <div className="grid gap-4 [transform-style:preserve-3d] lg:grid-cols-[minmax(0,19.5rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 [transform-style:preserve-3d] max-lg:contents">
          <Piece id="event-card" pack="cards" lift={210} wait={120} className="max-lg:hidden" tag="left-[12%] top-0">
            <EventCard title="Records till late" day="31" month="December" time="Thursday, 9 pm" place={`The Low Room, ${city}`} guests={[<Img key="a" id="long-coat" />, <Img key="b" id="yellow-knit" />]} you={<Img id="red-wall" />} count={64} going={going} onGoingChange={setGoing} />
          </Piece>
          <Piece id="slider" pack="inputs" lift={90} wait={180} className="flex-1 max-lg:hidden" tag="left-[80%] bottom-0">
            <div style={{ "--foreground": "#21124f", "--background": "#d9ccff" } as React.CSSProperties} className="flex flex-1 flex-col justify-between rounded-[1.75rem] bg-[#d9ccff] p-5 text-[#21124f]">
              <p className="flex items-center justify-between font-semibold">Room lights{lights > 50 ? <Sun aria-hidden="true" className="size-5" /> : <Moon aria-hidden="true" className="size-5" />}</p>
              <Slider label="Room lights" value={lights} onValueChange={setLights} ticks={41} format={(v) => `${v}%`} />
            </div>
          </Piece>
        </div>
        <div className="flex min-w-0 flex-col gap-4 [transform-style:preserve-3d] max-lg:contents">
          <Piece id="line-chart" pack="charts" lift={110} wait={0} className="flex-1 max-lg:order-1" tag="left-[45%] top-0">
            <div style={{ "--card": "#ff5a26" } as React.CSSProperties} className="flex flex-1 flex-col rounded-[1.75rem] bg-[#ff5a26] p-5 text-[#1d0a03] sm:p-6">
              <LineChart className="flex-1 [&>div:nth-child(2)]:min-h-44" title="Night Garden, plays a day" defaultRange={1} ranges={[{ label: "1W", data: quarter.slice(-7) }, { label: "1M", data: quarter.slice(-30) }, { label: "3M", data: quarter }]} />
            </div>
          </Piece>
          <Piece id="vinyl-button" pack="buttons" lift={250} wait={240} className="max-lg:order-2" tag="left-[86%] top-0">
            <VinylButton playing={playing} onPlayingChange={setPlaying} title={track.title} artist={track.by} cover={<Img id="black-tulip" />} className="w-full" />
          </Piece>
          <Piece id="approval" pack="agentic" lift={160} wait={300} round="rounded-2xl" className="max-lg:order-5" tag="left-[62%] bottom-0 lg:left-[84%]">
            <Approval title="Press 300 more copies?" description="Night Garden sells out on Friday at this pace." confirmLabel="Press them" denyLabel="Not yet" approvedLabel="300 copies on the way" deniedLabel="Holding at 300 copies" />
          </Piece>
        </div>
      </div>
      <Piece id="mini-player" pack="mobile" lift={330} wait={360} round="rounded-[3.6rem]" className="!absolute right-6 top-6 w-[21.5rem] max-xl:hidden" tag="left-1/2 top-0">
        <Phone veil label="The bar’s music app" metal="graphite" bar={open ? "light" : "auto"}>
          <div inert={open} className="h-full overflow-hidden px-4 pt-16">
            <p className="pb-4 text-[2.5rem] font-semibold leading-none tracking-[-0.045em]">Up next</p>
            <ul className="grid gap-4">
              {next.map((s) => (
                <li key={s.id} className="flex items-center gap-4 [&>img]:size-[4.5rem] [&>img]:rounded-2xl [&>img]:object-cover">
                  <Img id={s.id} />
                  <span><span className="block text-lg font-semibold tracking-[-0.02em]">{s.title}</span><span className="block text-muted-foreground">{s.by}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <MiniPlayer track={track} playing={playing} onPlayingChange={setPlaying} time={time} onSeek={setTime} onNext={() => setTime(0)} onBack={() => setTime(0)} open={open} onOpenChange={setOpen} lift={26} />
        </Phone>
      </Piece>
    </div>
  )
}

/** It arrives in pieces, comes together once you can see it, and comes apart again when you ask. */
export function WholeApp() {
  const stage = React.useRef<HTMLDivElement>(null)
  const [apart, setApart] = React.useState(true)
  const touched = React.useRef(false)
  React.useEffect(() => {
    if (calm()) return setApart(false)
    let t: ReturnType<typeof setTimeout>
    const seen = new IntersectionObserver(([e]) => {
      clearTimeout(t)
      if (touched.current) return seen.disconnect()
      if (e.isIntersecting) t = setTimeout(() => { if (!touched.current) setApart(false); seen.disconnect() }, 1700)
    }, { rootMargin: "-45% 0px -45% 0px" })
    seen.observe(stage.current!)
    return () => { clearTimeout(t); seen.disconnect() }
  }, [])
  return (
    <Apart.Provider value={apart}>
      <div className="mb-6 lg:mb-8">
        <button
          type="button"
          aria-pressed={apart}
          onClick={() => { touched.current = true; setApart(!apart) }}
          className="inline-flex h-13 items-center gap-2.5 rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
        >
          <Layers aria-hidden="true" className={cn("size-5 transition-transform duration-700 ease-bounce motion-reduce:transition-none", apart && "-scale-y-100")} />
          {apart ? "Put it back together" : "Take it apart"}
        </button>
      </div>
      <div ref={stage} className="relative [perspective:2600px]">
        <div aria-hidden="true" className={cn("absolute -inset-x-6 -inset-y-10 text-foreground/25 transition-opacity duration-1000 [background-image:radial-gradient(circle,currentColor_1px,transparent_1.5px)] [background-position:center] [background-size:16px_16px] [mask-image:radial-gradient(closest-side,#000_40%,transparent)]", apart ? "opacity-100" : "opacity-0")} />
        <div
          style={{ transform: apart ? `translateY(var(--drop)) scale(var(--fit)) ${LEAN}` : "translateY(0) scale(1) rotateX(0deg) rotateZ(0deg)" }}
          className={cn("mx-auto max-w-md [--back:42deg] [--drop:4%] [--fit:0.62] [--label:1.3] [--turn:-17deg] [transform-style:preserve-3d] lg:max-w-none lg:[--back:50deg] lg:[--drop:7%] lg:[--fit:0.7] lg:[--label:1.42] lg:[--turn:-32deg]", move)}
        >
          <LowRoom />
        </div>
      </div>
    </Apart.Provider>
  )
}
