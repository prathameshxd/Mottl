import * as React from "react"
import { Check, Fingerprint } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusMark } from "@/registry/agentic/ui/status-mark"
import { HoldButton } from "@/registry/buttons/ui/hold-button"
import { Card, CardBody, CardMedia, CardText, CardTitle } from "@/registry/cards/ui/card"
import { photo } from "../../cards-carousels/src/photos"

/* An agent at work inside a component. You choose what to ask, its cursor walks over and changes that part. */

type Ask = "summer" | "hold" | "square" | "huge" | "hindi"
type Look = Record<Ask, boolean>
const plain: Look = { summer: false, hold: false, square: false, huge: false, hindi: false }

const asks: { id: Ask; say: string; doing: string; spot: string }[] = [
  { id: "summer", say: "Make it feel like summer", doing: "Changing the light", spot: "photo" },
  { id: "hold", say: "Make people hold to book", doing: "Swapping the button", spot: "button" },
  { id: "huge", say: "Make the name huge", doing: "Setting the name", spot: "title" },
  { id: "square", say: "Square off the corners", doing: "Trimming the corners", spot: "corner" },
  { id: "hindi", say: "Say it in Hindi", doing: "Translating", spot: "text" },
]

const words = (l: Look) => l.hindi
  ? { title: "रात की तैराकी", text: "शनिवार, रात 9 बजे। तौलिया लाना न भूलें।", tap: "₹600 में बुक करें", hold: "दबाकर रखें, ₹600", done: "बुक हो गया" }
  : { title: "Night swim", text: "Saturday, 9 pm. Bring a towel and a friend.", tap: "Book for ₹600", hold: "Hold to book, ₹600", done: "Booked" }
const colours = (l: Look) => l.summer
  ? { stage: "#ffb61f", ink: "#2b1200", card: "#cf2c12", on: "#fff4e6", soft: "#ffeadd", key: "#fff4e6", onKey: "#7a1405" }
  : { stage: "#0d3145", ink: "#eaf6fb", card: "#e6f1f5", on: "#0b2938", soft: "#3b5866", key: "#0b2938", onKey: "#ffffff" }

/** The same card as code, one line for each part, so the line that changes can light up. */
const code = (l: Look) => {
  const w = words(l)
  const c = colours(l)
  return [
    `<Card className="${l.square ? "rounded-none" : "rounded-[2.25rem]"} bg-[${c.card}]">`,
    `  <CardMedia><img src="/${l.summer ? "red-fortress" : "one-swimmer"}.webp" /></CardMedia>`,
    `  <CardTitle className="${l.huge ? "text-7xl" : "text-3xl"}">${w.title}</CardTitle>`,
    `  <CardText>${w.text}</CardText>`,
    l.hold ? `  <HoldButton label="${w.hold}" />` : `  <Button>${w.tap}</Button>`,
    `</Card>`,
  ]
}

function Poster({ look }: { look: Look }) {
  const w = words(look)
  const c = colours(look)
  const p = photo(look.summer ? "red-fortress" : "one-swimmer")
  const corner = look.square ? "rounded-none" : ""
  const vars = { "--card": c.card, "--card-foreground": c.on, "--foreground": c.on, "--muted-foreground": c.soft, "--primary": c.key, "--primary-foreground": c.onKey, "--border": "transparent", "--background": c.card, "--ring": c.on } as React.CSSProperties
  return (
    <div style={vars} lang={look.hindi ? "hi" : undefined} className={cn("w-[min(20rem,calc(100vw-4.5rem))] sm:w-[23rem]", look.hindi && "font-[Hanken_Grotesk,Hind,sans-serif]")}>
      <Card className={cn("h-[29rem] rounded-[2.25rem] p-3 shadow-[0_50px_70px_-40px_rgb(0_0_0/0.6)] sm:h-[31rem]", corner)}>
        <CardMedia data-spot="photo" className={cn("aspect-auto min-h-0 flex-1 rounded-[1.6rem]", corner)}><img src={p.src} alt="" draggable={false} style={{ objectPosition: p.focus }} /></CardMedia>
        <CardBody className="flex-none gap-2 pb-4 pt-5">
          <CardTitle data-spot="title" className={cn("font-semibold tracking-[-0.045em]", look.huge ? (look.hindi ? "text-[2.7rem] leading-[1.1] sm:text-[3.3rem]" : "text-[3.6rem] leading-[0.84] sm:text-[4.7rem]") : "text-3xl leading-tight")}>{w.title}</CardTitle>
          <CardText data-spot="text">{w.text}</CardText>
        </CardBody>
        <div data-spot="button" className={cn("grid px-1 pb-1 [&>button]:w-full", look.square && "[&>button]:rounded-none")}>
          {look.hold
            ? <HoldButton label={w.hold} confirmedLabel={w.done} icon={<Fingerprint aria-hidden="true" />} />
            : <button type="button" className="h-14 rounded-full bg-primary text-[17px] font-semibold text-primary-foreground outline-none transition-[scale] duration-500 ease-bounce active:scale-[0.97] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">{w.tap}</button>}
        </div>
      </Card>
    </div>
  )
}

/** Types itself again whenever it changes. */
function Line({ text }: { text: string }) {
  const [shown, setShown] = React.useState(text.length)
  const [fresh, setFresh] = React.useState(false)
  const was = React.useRef(text)
  React.useEffect(() => {
    if (was.current === text) return
    let same = 0
    while (was.current[same] === text[same] && same < text.length) same++
    was.current = text
    setFresh(true)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(text.length)
    setShown(same)
    const pace = Math.max(1, Math.ceil((text.length - same) / 34))
    const t = setInterval(() => setShown((n) => {
      if (n >= text.length) clearInterval(t)
      return Math.min(text.length, n + pace)
    }), 18)
    return () => clearInterval(t)
  }, [text])
  React.useEffect(() => {
    if (!fresh) return
    const t = setTimeout(() => setFresh(false), 2600)
    return () => clearTimeout(t)
  }, [fresh, text])
  return <span className={cn("block whitespace-pre rounded-md px-2 transition-colors duration-700", fresh && "bg-signal-solid text-white duration-100")}>{text.slice(0, shown) || " "}</span>
}

export function ChangeIt({ headClass }: { headClass: string }) {
  const [look, setLook] = React.useState(plain)
  // The newest layer opens over the old one, in a circle that starts where the cursor pressed.
  const [layers, setLayers] = React.useState([{ id: 0, look: plain, x: 0, y: 0 }])
  const [busy, setBusy] = React.useState<Ask | null>(null)
  const [cursor, setCursor] = React.useState({ x: 82, y: 90, press: false })
  const stage = React.useRef<HTMLDivElement>(null)
  const next = React.useRef(1)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const mine = React.useRef(false)
  const live = React.useRef(look)
  const working = React.useRef(false)
  const after = (ms: number, run: () => void) => void timers.current.push(setTimeout(run, ms))
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function ask(id: Ask) {
    if (working.current) return
    working.current = true
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const box = stage.current!.getBoundingClientRect()
    const top = [...stage.current!.querySelectorAll<HTMLElement>("[data-layer]")].at(-1)!
    const { spot } = asks.find((a) => a.id === id)!
    const card = top.getBoundingClientRect()
    const part = top.querySelector(`[data-spot=${spot}]`)?.getBoundingClientRect() ?? new DOMRect(card.right - 14, card.top + 14, 0, 0)
    const x = part.left + part.width * 0.62
    const y = part.top + part.height * 0.55
    setBusy(id)
    setCursor({ x: ((x - box.left) / box.width) * 100, y: ((y - box.top) / box.height) * 100, press: false })
    after(calm ? 0 : 1050, () => {
      const to = { ...live.current, [id]: !live.current[id] }
      live.current = to
      setCursor((c) => ({ ...c, press: true }))
      setLook(to)
      setLayers((l) => [...l, { id: next.current++, look: to, x: x - card.left, y: y - card.top }])
      after(calm ? 0 : 170, () => setCursor((c) => ({ ...c, press: false })))
      after(calm ? 0 : 1050, () => {
        setLayers((l) => l.slice(-1))
        setBusy(null)
        working.current = false
      })
    })
  }

  // It does two things by itself, so people see what this is. Then it waits.
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      after(700, () => !mine.current && ask("summer"))
      after(4300, () => !mine.current && ask("hold"))
    }, { threshold: 0.55 })
    seen.observe(stage.current!)
    return () => seen.disconnect()
  }, [])

  const c = colours(look)
  const doing = asks.find((a) => a.id === busy)?.doing
  return (
    <div style={{ background: c.stage, color: c.ink }} className="overflow-hidden rounded-[2rem] transition-colors duration-300 lg:rounded-[2.5rem]">
      <div className="grid gap-x-10 gap-y-10 px-5 pb-8 pt-10 sm:px-10 sm:pt-14 lg:grid-cols-12 lg:px-14 lg:pt-16">
        <div className="min-w-0 lg:col-span-6">
          <h2 id="change" className={cn(headClass, "max-w-[11ch]")}>Change it by asking</h2>
          <p className="mt-5 max-w-[40ch] text-pretty text-lg leading-snug opacity-85 sm:text-xl sm:leading-snug">Every component lives in your project as plain code, so your agent can change any part of it. Ask for something here.</p>
          <ul className="mt-8 lg:mt-12">
            {asks.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  aria-pressed={look[a.id]}
                  aria-disabled={busy !== null}
                  onClick={() => { mine.current = true; ask(a.id) }}
                  className="group flex min-h-12 w-full items-center gap-4 rounded-xl text-left font-display text-[1.45rem] font-medium leading-tight tracking-[-0.025em] outline-none focus-visible:ring-2 focus-visible:ring-current sm:min-h-14 sm:text-[1.9rem]"
                >
                  <span aria-hidden="true" className={cn("grid size-7 shrink-0 place-items-center rounded-full border-2 border-current transition-[background-color,opacity] duration-300", !look[a.id] && busy !== a.id && "opacity-45 group-hover:opacity-100")}>
                    {busy === a.id ? <StatusMark status="running" label="" className="size-4 text-current" /> : <Check strokeWidth={3} className={cn("size-4 transition-[scale] duration-500 ease-bounce motion-reduce:transition-none", !look[a.id] && "scale-0")} />}
                  </span>
                  <span className="transition-transform duration-500 ease-spring group-hover:translate-x-1.5 motion-reduce:transition-none">{a.say}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div ref={stage} className="relative grid min-w-0 place-items-center lg:col-span-6">
          <div className="grid">
            {layers.map((l, i) => (
              <div
                key={l.id}
                data-layer
                inert={i < layers.length - 1}
                style={{ "--x": `${l.x}px`, "--y": `${l.y}px` } as React.CSSProperties}
                className={cn("[grid-area:1/1]", i > 0 && "animate-[site-open_1000ms_var(--ease-agent)_both] motion-reduce:animate-none")}
              >
                <Poster look={l.look} />
              </div>
            ))}
          </div>
          <div aria-hidden="true" style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }} className="pointer-events-none absolute z-10 transition-[left,top] duration-[1000ms] [transition-timing-function:cubic-bezier(0.6,0,0.2,1),cubic-bezier(0.3,0,0.1,1)] motion-reduce:transition-none">
            <div className={cn("origin-top-left transition-[scale] duration-200", cursor.press && "scale-75")}>
              <svg viewBox="0 0 24 24" className="size-8 fill-signal-solid stroke-white drop-shadow-[0_6px_8px_rgb(0_0_0/0.35)]" strokeWidth="1.6" strokeLinejoin="round"><path d="M3 2.5 20.5 10l-7.4 2.8L10 20.5Z" /></svg>
              <span className="absolute left-6 top-7 whitespace-nowrap rounded-full bg-signal-solid px-3.5 py-1.5 text-[15px] font-semibold text-white shadow-[0_10px_20px_-10px_rgb(0_0_0/0.6)] max-sm:-left-24">{doing ?? "Your agent"}</span>
            </div>
          </div>
          <p role="status" className="sr-only">{doing ? `${doing}` : ""}</p>
        </div>
      </div>
      <div className="mx-2 mb-2 overflow-x-auto rounded-[1.6rem] bg-neutral-950 p-5 text-neutral-200 [scrollbar-width:none] sm:p-7 lg:rounded-[2.1rem]">
        <pre className="w-max min-w-full font-mono text-[13px] leading-[1.75] sm:text-[15px]"><code>{code(look).map((text, i) => <Line key={i} text={text} />)}</code></pre>
      </div>
    </div>
  )
}
