import * as React from "react"
import { Archive, Minus, Search, Wifi, WifiOff } from "lucide-react"

import { cn } from "@/lib/utils"
import { IdlePost } from "@/registry/empty/ui/idle-post"
import { Semaphore } from "@/registry/empty/ui/semaphore"
import { StrayCart } from "@/registry/empty/ui/stray-cart"
import { WrongFetch } from "@/registry/empty/ui/wrong-fetch"
import { WrongFloor } from "@/registry/empty/ui/wrong-floor"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted dark:focus-visible:ring-offset-card"
const panel = "flex min-w-0 flex-1 flex-col gap-4 rounded-[2.5rem] bg-muted p-3 sm:p-4 dark:bg-card"
const pill = cn("inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-[17px] font-semibold transition-[scale] duration-500 ease-bounce active:scale-95 motion-reduce:transition-none", ring)
/** On the coloured cards, whatever the theme is. */
const dark = cn(pill, "bg-[#1d1233] text-white focus-visible:ring-[#1d1233] focus-visible:ring-offset-transparent")

const shelf = [["Rain jacket", "₹2,400"], ["Running shoes", "₹3,850"], ["Wool socks", "₹320"], ["Travel mug", "₹690"], ["Desk lamp", "₹1,150"]]

/** Type something that isn't there. */
export function WrongFetchDemo() {
  const [text, setText] = React.useState("yellow submarine")
  const id = React.useId()
  const field = React.useRef<HTMLInputElement>(null)
  const query = text.trim()
  const found = shelf.filter(([name]) => name.toLowerCase().includes(query.toLowerCase()))
  return (
    <div className={cn(panel, "min-h-[34rem]")}>
      <div className="flex items-center gap-3 rounded-full bg-background pl-5 pr-2 dark:bg-muted">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        <label htmlFor={id} className="sr-only">Search the shop</label>
        <input ref={field} id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder="Search the shop" autoComplete="off" spellCheck={false} maxLength={40} className={cn("h-13 min-w-0 flex-1 rounded-full bg-transparent text-[17px] font-medium placeholder:text-muted-foreground", "outline-none")} />
      </div>
      <p role="status" className="sr-only">{found.length ? `${found.length} found` : `Nothing for ${query}`}</p>
      {found.length ? (
        <ul className="flex-1 rounded-[2rem] bg-background p-2 dark:bg-muted">
          {found.map(([name, price]) => (
            <li key={name} className="flex h-15 items-center justify-between gap-4 rounded-2xl px-4 text-[17px]"><span className="truncate font-medium">{name}</span><span className="tabular-nums text-muted-foreground">{price}</span></li>
          ))}
        </ul>
      ) : (
        <WrongFetch query={query} className="flex-1" title={<>Nothing for “<span className="break-words">{query}</span>”</>} action={<button type="button" className={dark} onClick={() => { setText(""); field.current?.focus() }}>Show everything</button>}>
          We did bring you something else, though.
        </WrongFetch>
      )}
    </div>
  )
}

const bought = [["Alphonso mangoes", "One dozen", "₹900"], ["Filter coffee", "500 g", "₹380"]]
/** Take the last thing out. */
export function StrayCartDemo() {
  const [things, setThings] = React.useState<string[]>([])
  return (
    <div className={cn(panel, "min-h-[34rem]")}>
      <div className="flex h-13 items-center justify-between px-4 text-[17px] font-semibold"><span>Your cart</span><span className="tabular-nums text-muted-foreground">{things.length}</span></div>
      {things.length ? (
        <ul className="flex-1 rounded-[2rem] bg-background p-2 dark:bg-muted">
          {bought.filter(([name]) => things.includes(name)).map(([name, size, price]) => (
            <li key={name} className="flex items-center gap-3 rounded-2xl p-3 text-[17px]">
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{name}</span><span className="block text-[15px] text-muted-foreground">{size}, {price}</span></span>
              <button type="button" aria-label={`Take out ${name}`} onClick={() => setThings((t) => t.filter((n) => n !== name))} className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-muted dark:bg-card", ring)}><Minus aria-hidden="true" className="size-5" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <StrayCart className="flex-1" title="Your cart has gone wild" action={<button type="button" className={dark} onClick={() => setThings(bought.map(([name]) => name))}>Fill it again</button>}>
          Nobody put anything in it for a while.
        </StrayCart>
      )}
    </div>
  )
}

/** Your own words, in flags. */
export function SemaphoreDemo() {
  const [text, setText] = React.useState("Anyone there")
  const [online, setOnline] = React.useState(false)
  const id = React.useId()
  return (
    <div className={panel}>
      <Semaphore message={text} online={online} className="flex-1" title={online ? "You’re back online" : "You’re offline"}>
        {online ? "The whale never doubted it." : "We’re trying another way to reach them."}
      </Semaphore>
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">What the sailor signals</label>
        <input id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder="Signal something" autoComplete="off" spellCheck={false} maxLength={18} className={cn("h-13 min-w-0 flex-1 rounded-full bg-background px-5 text-[17px] font-medium placeholder:text-muted-foreground dark:bg-muted", ring)} />
        <button type="button" aria-pressed={online} onClick={() => setOnline(!online)} className={cn(pill, "h-13 bg-primary px-5 text-primary-foreground")}>
          {online ? <WifiOff aria-hidden="true" className="size-5" /> : <Wifi aria-hidden="true" className="size-5" />}
          {online ? "Go offline" : "Reconnect"}
        </button>
      </div>
    </div>
  )
}

const mail = [["Meera", "The tickets are booked"], ["Ravi", "Did you see the new logo?"], ["Ana", "Lunch on Thursday"]]
/** Archive them all, one by one. */
export function IdlePostDemo() {
  const [left, setLeft] = React.useState<string[]>([])
  return (
    <div className={panel}>
      {left.length ? (
        <ul className="flex-1 rounded-[2rem] bg-background p-2 dark:bg-muted">
          {mail.filter(([name]) => left.includes(name)).map(([name, text]) => (
            <li key={name} className="flex items-center gap-3 rounded-2xl p-3 text-[17px]">
              <span className="min-w-0 flex-1"><span className="block font-semibold">{name}</span><span className="block truncate text-muted-foreground">{text}</span></span>
              <button type="button" aria-label={`Archive the message from ${name}`} onClick={() => setLeft((l) => l.filter((n) => n !== name))} className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-muted dark:bg-card", ring)}><Archive aria-hidden="true" className="size-5" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <IdlePost className="flex-1" title="No messages" action={<button type="button" className={dark} onClick={() => setLeft(mail.map(([name]) => name))}>Get some post</button>}>
          The post has the day off.
        </IdlePost>
      )}
      <IdlePost layout="row" title="No replies yet" className="rounded-[2rem] bg-background p-3 dark:bg-muted">Small enough for a list, too.</IdlePost>
    </div>
  )
}

const errors = [
  { code: 404, title: "This floor doesn’t exist", text: "The page has moved, or it never was. Press the lift to try your luck." },
  { code: 410, title: "This floor is gone", text: "It was here once. Press the lift to see what is there now." },
  { code: 500, title: "The lift has a mind of its own", text: "That one is on us. Press it, or come back in a minute." },
]
/** A whole page. The lamps take any code. */
export function WrongFloorDemo() {
  const [at, setAt] = React.useState(0)
  const { code, title, text } = errors[at]
  const next = (at + 1) % errors.length
  return (
    <div className={panel}>
      <WrongFloor code={code} className="flex-1" pictureClassName="sm:aspect-[2/1] lg:aspect-[12/5]" title={title} action={<button type="button" className={dark} onClick={() => setAt(next)}>Make it a {errors[next].code}</button>}>
        {text}
      </WrongFloor>
    </div>
  )
}
