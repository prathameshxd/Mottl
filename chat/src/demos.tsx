import * as React from "react"
import { Clock, Wifi, WifiOff } from "lucide-react"

import { cn } from "@/lib/utils"
import { BouncedBack, type BouncedStatus } from "@/registry/chat/ui/bounced-back"
import { CarbonCopy } from "@/registry/chat/ui/carbon-copy"
import { ChatBubble } from "@/registry/chat/ui/chat-bubble"
import { HeavyStamp, type Stamp } from "@/registry/chat/ui/heavy-stamp"
import { HonestTyping, shapeOf } from "@/registry/chat/ui/honest-typing"
import { LastDrop } from "@/registry/chat/ui/last-drop"
import { QueuePoll, type PollOption } from "@/registry/chat/ui/queue-poll"
import { SendLater, type LaterTime } from "@/registry/chat/ui/send-later"
import { SqueezeNote } from "@/registry/chat/ui/squeeze-note"
import { TiedReply, type TiedMessage } from "@/registry/chat/ui/tied-reply"
import { WaitingPile, type WaitingMessage } from "@/registry/chat/ui/waiting-pile"

const panel =
  "flex h-[27rem] w-full min-w-0 flex-none flex-col justify-end gap-2 overflow-clip rounded-[2.5rem] bg-muted p-4 text-foreground [--behind:var(--muted)] [--bubble:var(--background)] [--field:var(--background)] sm:p-5 dark:bg-card dark:[--behind:var(--card)] dark:[--bubble:var(--accent)] dark:[--field:var(--accent)]"
const pill = "inline-flex h-12 items-center justify-center gap-2 self-center whitespace-nowrap rounded-full bg-(--field) px-6 text-[17px] font-semibold outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
const list = "flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-y-clip"

/** True while it is on screen. */
function useSeen(ref: React.RefObject<HTMLElement | null>) {
  const [seen, setSeen] = React.useState(false)
  React.useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 })
    if (ref.current) eye.observe(ref.current)
    return () => eye.disconnect()
  }, [ref])
  return seen
}

// What Meera types when nobody else does: "<" deletes a letter, "." waits a little.
const script = `Of course.....${"<".repeat(9)}Well....., I might be a bit late......${"<".repeat(27)}Yes! See you at eight...`
/** Meera types at the top. Type in the field to be Meera. */
export function HonestTypingDemo() {
  const box = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(box)
  const [text, setText] = React.useState("")
  const [sent, setSent] = React.useState<string>()
  const [yours, setYours] = React.useState(false)
  React.useEffect(() => {
    if (!seen || yours) return
    let [at, now, stop] = [0, "", false]
    let timer: ReturnType<typeof setTimeout>
    const key = () => {
      if (stop) return
      const c = script[at++]
      if (at > script.length) {
        setSent(now)
        setText("")
        timer = setTimeout(() => {
          setSent(undefined)
          ;[at, now] = [0, ""]
          timer = setTimeout(key, 900)
        }, 3600)
        return
      }
      if (c === "<") now = now.slice(0, -1)
      else if (c !== ".") now += c
      setText(now)
      timer = setTimeout(key, c === "." ? 260 : c === "<" ? 38 : c === " " ? 120 : 70)
    }
    timer = setTimeout(key, 600)
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [seen, yours])
  return (
    <div ref={box} className={panel}>
      <div className={list}>
        <ChatBubble mine>Are we still on for tonight?</ChatBubble>
        <HonestTyping name="Meera" shape={shapeOf(sent ?? text)} text={sent} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          setSent(text.trim())
          setText("")
        }}
        className="mt-3"
      >
        <input
          value={text}
          aria-label="Type as Meera"
          placeholder="Type as Meera"
          maxLength={120}
          autoComplete="off"
          enterKeyHint="send"
          onFocus={() => {
            if (yours) return
            setYours(true)
            setText("")
            setSent(undefined)
          }}
          onChange={(e) => {
            setText(e.target.value)
            if (e.target.value) setSent(undefined)
          }}
          className="h-14 w-full rounded-full bg-(--field) px-5 text-[17px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </form>
    </div>
  )
}

/** The wrong chat for it. Send it, and take it back. */
export function LastDropDemo() {
  const [sent, setSent] = React.useState<string[]>([])
  return (
    <div className={panel}>
      <div className={list}>
        <ChatBubble>Quick reminder: the board joins this call</ChatBubble>
        <ChatBubble>Slides are in the folder</ChatBubble>
        {sent.map((text, i) => <ChatBubble key={i} mine>{text}</ChatBubble>)}
      </div>
      <LastDrop defaultValue="Miss you already" onSend={(text) => setSent((s) => [...s, text])} />
    </div>
  )
}

const trip: TiedMessage[] = [
  { id: "1", text: "Who books the train?" },
  { id: "2", text: "Goa in January is going to be so good" },
  { id: "3", text: "I can bring the speaker" },
  { id: "4", text: "I’ll do it tonight", mine: true, to: "1" },
  { id: "5", text: "Window seat for me please" },
  { id: "6", text: "Does anybody have a tent?" },
  { id: "7", text: "We are not sleeping in a tent", mine: true },
  { id: "8", text: "Fine, a hotel then" },
  { id: "9", text: "With a pool" },
  { id: "10", text: "Only if it plays Kishore Kumar", mine: true, to: "3" },
  { id: "11", text: "My cousin has one, it sleeps four", to: "6" },
]
/** Pull the red knots, or press them. */
export function TiedReplyDemo() {
  return (
    <div className={cn(panel, "p-0 sm:p-0")}>
      <TiedReply messages={trip} aria-label="Trip to Goa" className="h-full" />
    </div>
  )
}

/** Slide the last ones aside. */
export function CarbonCopyDemo() {
  return (
    <div className={cn(panel, "gap-3")}>
      <ChatBubble>So, when do we eat?</ChatBubble>
      <CarbonCopy
        mine
        text="Dinner is at nine, at Meera’s place"
        when="10:42"
        before={[{ text: "Dinner is at eight, at my place", when: "10:15" }, { text: "Lunch is at one, at my place, and I cook", when: "9:50" }]}
      />
      <CarbonCopy text="I might bring dessert" when="10:44" before={[{ text: "I will bring two desserts", when: "10:16" }]} />
    </div>
  )
}

const note = (n: number, seed: number) => Array.from({ length: n }, (_, i) => Math.min(1, 0.16 + Math.abs(Math.sin(i * 1.7 + seed) * Math.cos(i * 0.43 + seed * 2)) * 0.95))
const [long, short] = [note(30, 1.2), note(30, 4)]
/** Hold the two lines at the end, and squeeze. */
export function SqueezeNoteDemo() {
  return (
    <div className={cn(panel, "gap-4")}>
      <ChatBubble>You have to hear what happened</ChatBubble>
      <SqueezeNote duration={84} peaks={long} />
      <SqueezeNote mine duration={9} peaks={short} />
    </div>
  )
}

/** Hold a word, then let go. */
export function HeavyStampDemo() {
  const [stamps, setStamps] = React.useState<Stamp[]>([{ word: "Yes", force: 0.45, by: "Ravi" }])
  return (
    <div className={panel}>
      <ChatBubble mine>Any news?</ChatBubble>
      <ChatBubble>They called back</ChatBubble>
      <ChatBubble mine>AND?</ChatBubble>
      <HeavyStamp stamps={stamps} onStamp={(s) => setStamps((all) => [...all.slice(-3), { ...s, by: "You" }])}>We got the flat, keys on Monday!</HeavyStamp>
    </div>
  )
}

const old: WaitingMessage[] = ["Morning all", "Is anybody at the studio?", "Not yet, twenty minutes", "The printer is making that noise again", "Which noise?", "The sad one", "Turn it off and on", "I did. Now it’s a happy one", "Can we talk about the poster?", "Blue or orange?", "Orange. No, blue", "Let me look at both on paper", "Okay, printing", "It’s making the sad noise"].map((text, i) => ({ id: `o${i}`, text, mine: i % 5 === 2 }))
const news = ["Blue looks better", "It really does", "Hold on, the client is calling", "They want orange", "Could you send me the file?", "The one from yesterday, with the big type", "Never mind, found it", "Coffee?"]
/** They keep writing while you read. */
export function WaitingPileDemo() {
  const box = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(box)
  const [more, setMore] = React.useState(0)
  React.useEffect(() => {
    if (!seen || more >= 24) return
    const timer = setTimeout(() => setMore((n) => n + 1), more < 5 ? 1100 : 3200)
    return () => clearTimeout(timer)
  }, [seen, more])
  const messages = React.useMemo(() => [...old, ...Array.from({ length: more }, (_, i) => ({ id: `n${i}`, text: news[i % news.length], forYou: i % news.length === 4 }))], [more])
  return (
    <div ref={box} className={cn(panel, "p-0 sm:p-0")}>
      <WaitingPile messages={messages} read={9} aria-label="Studio" className="h-full" />
    </div>
  )
}

/** Try again without a connection, then with one. */
export function BouncedBackDemo() {
  const box = React.useRef<HTMLDivElement>(null)
  const seen = useSeen(box)
  const [online, setOnline] = React.useState(false)
  const [status, setStatus] = React.useState<BouncedStatus>("sending")
  React.useEffect(() => {
    if (status !== "sending" || !seen) return
    const timer = setTimeout(() => setStatus(online ? "sent" : "failed"), 1300)
    return () => clearTimeout(timer)
  }, [status, online, seen])
  return (
    <div ref={box} className={panel}>
      <div className={cn(list, "justify-center")}>
        <ChatBubble>Train leaves in five. Which coach?</ChatBubble>
        <BouncedBack status={status} onRetry={() => setStatus("sending")}>B4, right at the back</BouncedBack>
      </div>
      <button
        type="button"
        className={pill}
        onClick={() => {
          setOnline(!online)
          if (online) setStatus("sending")
        }}
      >
        {online ? <WifiOff aria-hidden="true" className="size-5" /> : <Wifi aria-hidden="true" className="size-5" />}
        {online ? "Send it offline" : "Go online"}
      </button>
    </div>
  )
}

/** Pull the send button to the left. */
export function SendLaterDemo() {
  const [sent, setSent] = React.useState<{ text: string; time?: LaterTime }[]>([])
  return (
    <div className={panel}>
      <div className={list}>
        <ChatBubble>I’m off now, talk tomorrow</ChatBubble>
        {sent.map(({ text, time }, i) =>
          time ? (
            <div key={i} className="ui-rise flex flex-col items-end gap-1">
              <ChatBubble mine className="bg-transparent text-foreground shadow-[inset_0_0_0_2px_currentColor]">{text}</ChatBubble>
              <span className="flex items-center gap-1.5 px-1 text-[15px] tabular-nums text-muted-foreground"><Clock aria-hidden="true" className="size-4" />{time.label}</span>
            </div>
          ) : (
            <ChatBubble key={i} mine className="ui-rise">{text}</ChatBubble>
          ),
        )}
      </div>
      <SendLater defaultValue="Found the bug, it was a comma" onSend={(text) => setSent((s) => [...s, { text }])} onSchedule={(text, time) => setSent((s) => [...s, { text, time }])} className="mt-3" />
    </div>
  )
}

const places: PollOption[] = [
  { id: "dosa", label: "Dosa corner", voters: ["Ana", "Ravi", "Kofi"] },
  { id: "thali", label: "Thali house", voters: ["Meera", "Jaya"] },
  { id: "ramen", label: "Ramen bar", voters: ["Tom"] },
]
/** Pick one. Now and then somebody follows you. */
export function QueuePollDemo() {
  const [options, setOptions] = React.useState(places)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const move = (name: string, to: string | null) => setOptions((all) => all.map((o) => ({ ...o, voters: [...o.voters.filter((v) => v !== name), ...(o.id === to ? [name] : [])] })))
  return (
    <div className={cn(panel, "justify-center")}>
      <QueuePoll
        question="Where do we eat?"
        options={options}
        you="You"
        onVote={(id) => {
          move("You", id)
          clearTimeout(timer.current)
          const next = options.filter((o) => o.id !== id).flatMap((o) => o.voters).filter((v) => v !== "You").at(-1)
          if (id && next) timer.current = setTimeout(() => move(next, id), 1100)
        }}
      />
    </div>
  )
}
