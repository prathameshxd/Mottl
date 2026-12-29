import * as React from "react"

import { cn } from "@/lib/utils"
import { AskList } from "@/registry/sections/ui/ask-list"
import { CrossedOut } from "@/registry/sections/ui/crossed-out"
import { FeatureBoard, type FeatureBoardItem } from "@/registry/sections/ui/feature-board"
import { GatherCall } from "@/registry/sections/ui/gather-call"
import { LogoStory } from "@/registry/sections/ui/logo-story"
import { OpeningHero } from "@/registry/sections/ui/opening-hero"
import { PricingScale } from "@/registry/sections/ui/pricing-scale"
import { SentenceHero } from "@/registry/sections/ui/sentence-hero"
import { SiteHeader } from "@/registry/sections/ui/site-header"
import { StepsPath } from "@/registry/sections/ui/steps-path"
import { TallFooter } from "@/registry/sections/ui/tall-footer"
import { TicketWaitlist } from "@/registry/sections/ui/ticket-waitlist"
import { Voices } from "@/registry/sections/ui/voices"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"
import * as pics from "./photos"

/** The same colour names every time, with other values. This is all it takes to make a section yours. */
interface Look {
  bg: string
  ink: string
  card?: string
  cardInk?: string
  main?: string
  mainInk?: string
  soft?: string
  muted?: string
  heading?: string
}
const serif = '"Young Serif", Georgia, serif'
const reading = '"Newsreader", Georgia, serif'
const poster = '"Anton", Impact, sans-serif'

function World({ look, className, children }: { look?: Look; className?: string; children: React.ReactNode }) {
  const l = look
  const style = l && {
    "--background": l.bg, "--foreground": l.ink, "--card": l.card ?? l.bg, "--card-foreground": l.cardInk ?? l.ink, "--popover": l.card ?? l.bg, "--popover-foreground": l.cardInk ?? l.ink,
    "--primary": l.main ?? l.ink, "--primary-foreground": l.mainInk ?? l.bg, "--muted": l.muted ?? l.card ?? l.bg, "--muted-foreground": l.soft ?? l.ink,
    "--accent": `color-mix(in oklab, ${l.cardInk ?? l.ink} 9%, ${l.card ?? l.bg})`, "--accent-foreground": l.cardInk ?? l.ink, "--ring": l.ink, "--font-heading": l.heading, colorScheme: "light",
  }
  return <div style={style as React.CSSProperties} className={cn("min-w-0 overflow-clip rounded-[2rem]", !l && "border border-border", className)}>{children}</div>
}
const Img = ({ src, focus, className }: { src: string; focus?: string; className?: string }) => <img src={src} alt="" draggable={false} style={{ objectPosition: focus }} className={cn("size-full object-cover", className)} />
const Shared = ({ id }: { id: PhotoId }) => <Img src={photo(id).src} focus={photo(id).focus} />
const press = "outline-none transition-[scale] duration-300 ease-spring active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
const solid = cn("inline-flex h-14 items-center justify-center rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground", press)
const later = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/* A restaurant */

export const SentenceHeroDemo = () => (
  <World look={{ bg: "#c42d1a", ink: "#ffe6de", card: "#fff5f1", cardInk: "#4d0f07", main: "#ffe6de", mainInk: "#6b1408", heading: serif }}>
    <SentenceHero
      as="h3"
      className="min-h-[38rem]"
      sentence={[
        "A table for",
        { id: "size", label: "How many people", options: ["one", "two", "three", "four", "six"] },
        "on",
        { id: "day", label: "Day", options: ["Thursday", "Friday", "Saturday", "Sunday"] },
        "at",
        { id: "time", label: "Time", options: ["18:00", "18:45", "19:30", "20:15", "21:00"] },
      ]}
      defaultPicked={{ size: "two", day: "Friday", time: "19:30" }}
      text="Tomatoes from the garden, fire in the corner, and eleven tables."
      action={(p) => (p.size === "one" ? "Book my seat" : `Book for ${p.size}`)}
      done={(p) => `See you ${p.day} at ${p.time}.`}
      onSubmit={() => later(500)}
      media={<Shared id="tomatoes-uncut" />}
    />
  </World>
)

/* A house to rent */

export const OpeningHeroDemo = () => (
  <World look={{ bg: "#10303a", ink: "#f6ead0", main: "#f4b436", mainInk: "#20160a" }} className="[--header:3.5rem] max-lg:[--header:7.5rem]">
    <OpeningHero
      as="h3"
      className="[&_h3]:font-semibold"
      before="Nowhere"
      after="to be"
      media={<Img src={pics.lakeHouse} focus="42% 50%" />}
      text="One house, one lake, and no road for the last two miles."
      actions={<button type="button" className={solid}>Pick your nights</button>}
    />
  </World>
)

/* A furniture maker's page, small enough to scroll here */

export function SiteHeaderDemo() {
  const page = React.useRef<HTMLDivElement>(null)
  const parts = [
    { id: "stol-chairs", label: "Chairs", title: "Nine parts, no screws", src: pics.whiteChair, focus: "50% 40%", bg: "#d9a72e", ink: "#241a02" },
    { id: "stol-workshop", label: "Workshop", title: "Woven by hand in four hours", src: pics.lowChair, focus: "50% 80%", bg: "#48605e", ink: "#ffffff" },
    { id: "stol-repairs", label: "Repairs", title: "Bring it back in thirty years", src: photo("small-in-the-frame").src, focus: "50% 90%", bg: "#efd9c6", ink: "#241812" },
  ]
  // On your own site the links work by themselves. Here they must only move the sample page.
  const jump = (e: React.MouseEvent) => {
    const to = (e.target as Element).closest("a")?.getAttribute("href")?.slice(1)
    if (!to) return
    e.preventDefault()
    page.current!.scrollTo({ top: document.getElementById(to)!.offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  return (
    <World look={{ bg: "#d9d1d1", ink: "#14231d", card: "#ffffff", main: "#1c4a3b", mainInk: "#ffffff", muted: "#ece7e7" }}>
      <div ref={page} tabIndex={0} role="region" aria-label="A sample page to scroll" onClick={jump} className="h-[38rem] relative overflow-y-auto bg-background outline-none [scrollbar-width:none]">
        <SiteHeader
          scroller={page}
          brand={<span className="text-2xl font-bold tracking-[-0.05em]">Stolle</span>}
          links={parts.map((p) => ({ label: p.label, href: `#${p.id}` }))}
          action={<button type="button" className={cn("inline-flex h-10 items-center rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-foreground pointer-coarse:h-11", press)}>Visit us</button>}
        />
        <div className="relative h-[38rem] text-foreground">
          <Img src={pics.greenChair} focus="62% 50%" className="absolute inset-0" />
          <p className="absolute left-6 top-28 max-w-[8ch] text-[clamp(3.25rem,8vw,7rem)] font-semibold leading-[0.9] tracking-[-0.055em] sm:left-10">Sit down for once</p>
          <p className="absolute bottom-8 left-6 max-w-[24ch] text-lg leading-snug sm:left-10">Scroll this page and watch the bar.</p>
        </div>
        {parts.map((p) => (
          <div key={p.id} id={p.id} style={{ background: p.bg, color: p.ink }} className="grid min-h-[36rem] sm:grid-cols-2">
            <p className="self-end p-6 text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.045em] sm:p-10">{p.title}</p>
            <div className="relative min-h-72"><Img src={p.src} focus={p.focus} className="absolute inset-0" /></div>
          </div>
        ))}
      </div>
    </World>
  )
}

/* Six made-up companies */

const Mark = ({ children, name, className }: { children: React.ReactNode; name: string; className?: string }) => (
  <span className="inline-flex items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0" fill="currentColor">{children}</svg><span className={cn("text-[1.45rem] leading-none", className)}>{name}</span></span>
)
export const LogoStoryDemo = () => (
  <World>
    <LogoStory
      as="h3"
      intro="This is how"
      items={[
        { id: "norra", name: "Norra", story: "plans the night shift for forty nurses.", logo: <Mark name="Norra" className="font-bold tracking-[-0.05em]"><path d="M3 21V3l9 10V3h9v18l-9-10v10z" /></Mark> },
        { id: "pilka", name: "Pilka", story: "keeps nine kitchens stocked with lemons.", logo: <Mark name="pilka" className="font-display font-semibold tracking-[-0.03em]"><path fillRule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 0a14 14 0 0 1 0 20 14 14 0 0 1 0-20Z" /></Mark> },
        { id: "ternby", name: "Ternby", story: "gets a ferry timetable right on the first try.", logo: <Mark name="TERNBY" className="text-[1.2rem] font-extrabold tracking-[0.02em]"><path d="M2 7c5-3 8-1 10 3 2-4 5-6 10-3-5 0-8 4-10 11C10 11 7 7 2 7Z" /></Mark> },
        { id: "olmo", name: "Olmo", story: "finds the one tree that needs water today.", logo: <Mark name="olmo" className="font-semibold tracking-[-0.06em]"><circle cx="8" cy="9" r="6" /><circle cx="16.5" cy="9" r="5" opacity="0.55" /><path d="M10.5 12h3v10h-3z" /></Mark> },
        { id: "brask", name: "Brask", story: "answers every guest before breakfast.", logo: <Mark name="Brask" className="font-extrabold tracking-[-0.03em]"><path d="M3 3h12a5 5 0 0 1 3 9 5 5 0 0 1-3 9H3v-7h9v-4H3z" /></Mark> },
        { id: "quill", name: "Quillet", story: "reads four hundred letters a day out loud.", logo: <Mark name="Quillet" className="font-medium tracking-[-0.04em]"><path d="M20 2C9 3 4 10 4 22h3c0-3 1-5 2-6 7 0 11-5 11-14Z" /></Mark> },
      ]}
    />
  </World>
)

/* One lamp, five tiles. They all share its light. */

const finishes = [["Tomato", "#d8412a"], ["Moss", "#5d7340"], ["Bone", "#e6dccb"], ["Ink", "#27304a"]] as const
export function FeatureBoardDemo() {
  const [level, setLevel] = React.useState(72)
  const [warm, setWarm] = React.useState(70)
  const [minutes, setMinutes] = React.useState(25)
  const [finish, setFinish] = React.useState(0)
  const [pair, setPair] = React.useState([true, true])
  const light = warm > 40 ? `color-mix(in oklab, #ff7d12 ${(warm - 40) / 0.6}%, #ffdcae)` : `color-mix(in oklab, #ffdcae ${warm * 2.5}%, #d3e2ff)`
  const glow = (on: number, at = "50% 34%") => `radial-gradient(circle at ${at}, color-mix(in oklab, ${light} ${on * 0.82}%, #171210) 0%, color-mix(in oklab, ${light} ${on * 0.34}%, #171210) 38%, #171210 78%)`
  const globe = (full: number, size: string) => {
    // Eyes notice the first bit of light most, so the glass goes bright early.
    const on = Math.round(100 * (full / 100) ** 0.42)
    return (
    <span aria-hidden="true" style={{ width: size, background: `radial-gradient(circle at 42% 36%, color-mix(in oklab, #fff ${on}%, #6b625b), color-mix(in oklab, ${light} ${on}%, #453d38) 82%)`, boxShadow: `0 0 ${full * 1.3}px ${full * 0.2}px color-mix(in oklab, ${light} ${on * 0.85}%, transparent)` }} className="block aspect-square rounded-full" />
    )
  }
  const cover = "absolute inset-0 size-full opacity-0"
  const ring = "pointer-events-none absolute inset-1.5 rounded-[1.4rem] peer-focus-visible:ring-3 peer-focus-visible:ring-white"

  const items: FeatureBoardItem[] = [
    {
      id: "dim", title: "Drag it brighter", text: "Slide up or down anywhere on the lamp. All the tiles share the same light.",
      media: (big) => (
        <div style={{ background: glow(level) }} className="absolute inset-0">
          <span className={cn("absolute left-1/2 -translate-x-1/2 -translate-y-1/2", big ? "top-[34%]" : "top-[38%]")}>{globe(level, big ? "min(13rem, 30vw)" : "4.5rem")}</span>
          <input type="range" min={6} max={100} value={level} aria-label="Brightness" onChange={(e) => setLevel(+e.target.value)} className={cn(cover, "peer cursor-ns-resize touch-none [direction:rtl] [writing-mode:vertical-lr]")} />
          <span className={ring} />
          {big ? <span aria-hidden="true" className="pointer-events-none absolute right-6 top-6 text-3xl font-semibold tabular-nums tracking-[-0.03em]">{level}%</span> : null}
        </div>
      ),
    },
    {
      id: "warm", title: "From candle to noon", text: "Slide left for a candle, right for the middle of the day.",
      media: (big) => (
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#ff7a1a,#ffb765_38%,#ffe9cf_66%,#c9ddff)]">
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-[#171210] via-[#171210]/55 via-35% to-transparent to-75%" />
          <span aria-hidden="true" style={{ left: `${8 + (100 - warm) * 0.84}%` }} className={cn("absolute w-1 -translate-x-1/2 rounded-full bg-[#171210]", big ? "bottom-[48%] top-10" : "bottom-[55%] top-5")} />
          <input type="range" min={0} max={100} value={100 - warm} aria-label="Warmth" aria-valuetext={`${1800 + (100 - warm) * 40} kelvin`} onChange={(e) => setWarm(100 - +e.target.value)} className={cn(cover, "peer cursor-ew-resize touch-pan-y")} />
          <span className={ring} />
        </div>
      ),
    },
    {
      id: "sunset", title: "A sunset on a timer", text: "Choose how long it takes. The light goes down with you.",
      media: (big) => (
        <div className="absolute inset-0 bg-[linear-gradient(#2b1a3f,#8a2f45_38%,#e8692f_58%,#171210_59%)]">
          <span aria-hidden="true" style={{ top: `${20 + (60 - minutes) * 0.32}%`, width: big ? "9rem" : "4rem" }} className="absolute left-1/2 aspect-square -translate-x-1/2 rounded-full bg-[#ffd27a] shadow-[0_0_70px_16px_rgb(255_170_80/0.55)]" />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[59%] bg-[#171210]" />
          {big ? <span aria-hidden="true" className="absolute left-6 top-6 text-3xl font-semibold tabular-nums tracking-[-0.03em]">{minutes} minutes</span> : null}
          <input type="range" min={5} max={60} step={5} value={minutes} aria-label="Sunset length in minutes" onChange={(e) => setMinutes(+e.target.value)} className={cn(cover, "peer cursor-ew-resize touch-pan-y")} />
          <span className={ring} />
        </div>
      ),
    },
    {
      id: "finish", title: `Try it in ${finishes[finish][0].toLowerCase()}`, text: "Four glazed bases. Swap yours whenever you repaint.",
      media: (big) => (
        <div style={{ background: glow(level * 0.8, "50% 24%") }} className="absolute inset-0">
          <span className={cn("absolute left-1/2 grid -translate-x-1/2 justify-items-center", big ? "top-[9%]" : "top-[12%]")}>
            {globe(level, big ? "8.5rem" : "3.25rem")}
            <span aria-hidden="true" style={{ background: `linear-gradient(90deg, rgb(255 255 255 / 0.22), transparent 40%, rgb(0 0 0 / 0.35)), ${finishes[finish][1]}` }} className={cn("transition-[background] duration-500", big ? "-mt-2 h-28 w-20 rounded-[1.6rem_1.6rem_2.4rem_2.4rem]" : "-mt-1 h-11 w-8 rounded-[0.6rem_0.6rem_1rem_1rem]")} />
          </span>
          {big ? (
            <div role="group" aria-label="Finish" className="absolute right-5 top-5 grid gap-2">
              {finishes.map(([name, c], i) => <button key={name} type="button" aria-label={name} aria-pressed={i === finish} onClick={() => setFinish(i)} style={{ background: c }} className="size-11 rounded-full outline-none ring-white ring-offset-[3px] ring-offset-[#171210] transition-[scale] duration-300 ease-bounce focus-visible:scale-110 active:scale-90 aria-pressed:ring-[3px] motion-reduce:transition-none" />)}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: "pair", title: "Two that talk", text: "Tap either lamp. Put one at home and one with somebody you miss.",
      media: (big) => (
        <div style={{ background: `${pair[0] ? glow(level * 0.7, "28% 34%") : "none"}, #171210` }} className="absolute inset-0">
          <div style={{ background: pair[1] ? glow(level * 0.7, "72% 34%") : undefined }} className="absolute inset-0 mix-blend-screen" />
          <div className={cn("absolute inset-x-0 flex justify-evenly", big ? "top-[18%]" : "top-[16%]")}>
            {pair.map((on, i) => <button key={i} type="button" aria-label={i ? "Their lamp" : "Your lamp"} aria-pressed={on} onClick={() => setPair(pair.map((p, j) => (j === i ? !p : p)))} className="rounded-full outline-none transition-[scale] duration-500 ease-bounce active:scale-90 focus-visible:ring-3 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#171210] motion-reduce:transition-none">{globe(on ? level : 4, big ? "min(8.5rem, 26vw)" : "3.5rem")}</button>)}
          </div>
        </div>
      ),
    },
  ]
  return (
    <World look={{ bg: "#0b0908", ink: "#fbeee0", card: "#171210", soft: "#b9aa9b" }}>
      <FeatureBoard as="h3" title="A lamp you can play" text="Every tile works. Tap a small one to try it at full size." items={items} />
    </World>
  )
}

/* A pottery */

export const StepsPathDemo = () => (
  <World look={{ bg: "#cfdcd4", ink: "#17261f", main: "#c2502f", muted: "#b9c9c0", heading: serif }}>
    <StepsPath
      as="h3"
      title="How your mug is made"
      text="Six weeks, two pairs of hands, one very hot weekend."
      items={[
        { title: "It starts as a snowball", text: "We cut the clay, weigh it and press the air out by hand.", media: <Img src={pics.clayBall} focus="50% 40%" /> },
        { title: "Ninety seconds on the wheel", text: "That is all the time a wall takes to rise. Learning it took Ana nine years.", media: <Img src={pics.clayPot} /> },
        { title: "Then nothing, for ten days", text: "It dries on the shelf by the window. Hurry it and it cracks.", media: <Img src={pics.dryingMugs} /> },
        { title: "Out of the fire, still warm", text: "Your name goes on the base, and it leaves for your kitchen.", media: <Img src={pics.firedMugs} /> },
      ]}
    />
  </World>
)

/* A letting agency */

export const CrossedOutDemo = () => (
  <World look={{ bg: "#1a35d8", ink: "#ffffff", main: "#ffb3d9", mainInk: "#1a35d8" }}>
    <CrossedOut
      as="h3"
      title="Finding a flat, and how it goes with us."
      items={[
        { before: "Forty people at one viewing", after: "Just you, for half an hour" },
        { before: "Photos from ten years ago", after: "Filmed this week" },
        { before: "We’ll call you back", after: "An answer by six o’clock" },
        { before: "One more fee at the end", after: "The first price is the price" },
      ]}
    />
  </World>
)

/* Software for small teams */

export function PricingScaleDemo() {
  const [said, setSaid] = React.useState("")
  return (
    <World look={{ bg: "#ffcf24", ink: "#1b1500", card: "#ffe58a", main: "#1b1500", mainInk: "#ffdf6b" }}>
      <PricingScale
        as="h3"
        title="How many are you?"
        yearlyNote="Two months free"
        onChoose={(plan, people) => setSaid(`${plan}, ${people}`)}
        plans={[
          { id: "table", name: "Table", text: "For a few people around one.", upTo: 5, price: (_, y) => (y ? 0 : 0), features: ["Shared calendar", "Three projects", "Phone and desktop"], action: "Start free" },
          { id: "room", name: "Room", text: "For a team that fits in one.", upTo: 25, price: (n, y) => n * (y ? 5 : 6), features: ["Everything in Table", "Endless projects", "Guests for free"], action: "Try it for a month" },
          { id: "house", name: "House", text: "For everyone under one roof.", price: (n, y) => n * (y ? 8 : 10), features: ["Everything in Room", "Your own rules and roles", "A person who picks up"], action: "Talk to us" },
        ]}
      />
      <span role="status" className="sr-only">{said}</span>
    </World>
  )
}

/* Three small makers, and what they make */

export const VoicesDemo = () => (
  <World look={{ bg: "#3a0a1a", ink: "#ffc6d3", heading: reading }}>
    <Voices
      label="What people say"
      items={[
        { id: "loaf", quote: "I used to do the orders at midnight with flour on the keyboard. Now they are done before the first loaf is out.", name: "Maja Lind", role: "bakes in Malmö", media: <Img src={pics.flouredLoaf} /> },
        { id: "tulips", quote: "My mother runs the flower stall. She is seventy-one, and she set it up without calling me.", name: "Emre Aksoy", role: "sells tulips in Izmir", media: <Img src={pics.yellowTulips} focus="50% 40%" /> },
        { id: "chair", quote: "It is the only tool in my workshop that never needs sharpening.", name: "Teo Marchetti", role: "mends chairs in Turin", media: <Img src={pics.whiteChair} focus="50% 40%" /> },
      ]}
    />
  </World>
)

/* A sleeper train */

export const AskListDemo = () => (
  <World look={{ bg: "#bcd8ff", ink: "#0a1f4a", card: "#ffffff", main: "#0a1f4a", mainInk: "#ffffff", soft: "#4a5a80" }}>
    <AskList
      as="h3"
      title="Ask before you board"
      placeholder="Try “dog” or “refund”"
      defaultOpen="bed"
      empty={<>Nobody asked that before. Write to <a href="mailto:hello@example.com" className="font-semibold underline underline-offset-4">hello@example.com</a>.</>}
      items={[
        { id: "bed", question: "Is it a real bed?", words: "sleep mattress lie flat cabin blanket pillow", answer: "Yes. Two metres long, made up with cotton sheets before you get on. The seat by the window folds away under it." },
        { id: "dog", question: "Can my dog come along?", words: "pet cat animal", answer: "Dogs of any size travel free in a private cabin. We leave a blanket on the floor and a bowl by the door." },
        { id: "late", question: "What if the train is late?", words: "delay refund money back missed connection", answer: "Over an hour late, you get half the fare back by the next morning. You don’t have to ask for it." },
        { id: "food", question: "Is breakfast included?", words: "food eat coffee dinner vegan drink", answer: "Coffee, warm bread and fruit come to your door half an hour before you arrive. Tell us about allergies when you book." },
        { id: "bags", question: "How much luggage can I bring?", words: "bags suitcase bike ski", answer: "As much as you can carry on in one go. Bikes and skis have their own rack, so book a place for them." },
        { id: "change", question: "Can I change my ticket?", words: "refund cancel date move money back", answer: "Move it as often as you like until noon on the day. Cancel before then and the full fare goes back to your card." },
      ]}
    />
  </World>
)

/* A night of music on a beach */

export const TicketWaitlistDemo = () => (
  <World look={{ bg: "#ff5119", ink: "#2b0730", card: "#ffc9e3", cardInk: "#2b0730", main: "#2b0730", mainInk: "#ffc9e3", heading: poster }}>
    <TicketWaitlist
      as="h3"
      className="min-h-[40rem]"
      title={<span className="uppercase">Low tide, loud night</span>}
      facts={[{ label: "Where", value: "The long beach" }, { label: "When", value: "First warm Saturday" }]}
      thanks="You’re on the list. Bring a towel."
      action="Save my place"
      onJoin={async () => {
        await later(450)
        return "No. 0412"
      }}
    />
  </World>
)

/* A print shop. This one uses your own theme. */

export const GatherCallDemo = () => (
  <World>
    <GatherCall
      as="h3"
      title="Take one home with you"
      action={<button type="button" className={cn(solid, "h-16 px-10 text-xl")}>See the prints</button>}
      media={[
        <Shared key={0} id="red-wall" />, <Img key={1} src={pics.tulipLetter} focus="50% 70%" />, <Img key={2} src={pics.whiteChair} />, <Shared key={3} id="wide-stripes" />,
        <Shared key={4} id="dark-oranges" />, <Shared key={5} id="noon-stairs" />, <Shared key={6} id="yellow-knit" />, <Shared key={7} id="late-grapes" />,
      ]}
    />
  </World>
)

/* A garden centre */

const stay = (e: React.MouseEvent) => (e.target as Element).closest("a") && e.preventDefault()
export const TallFooterDemo = () => (
  <World look={{ bg: "#12a150", ink: "#03200f", soft: "#03200f", heading: poster }}>
    <div onClick={stay}>
      <TallFooter
        name="VERDURA"
        groups={[
          { title: "Grow", links: [{ label: "Seeds", href: "#" }, { label: "Trees", href: "#" }, { label: "Soil", href: "#" }] },
          { title: "Learn", links: [{ label: "This month", href: "#" }, { label: "Sick plants", href: "#" }, { label: "Open days", href: "#" }] },
        ]}
      >
        <p className="text-balance text-[2.5rem] font-semibold leading-[0.98] tracking-[-0.04em] sm:text-5xl">Still here? Go outside, it’s lovely.</p>
        <p className="mt-4 text-lg">Reach up over the name and see how tall it grows.</p>
      </TallFooter>
    </div>
  </World>
)
