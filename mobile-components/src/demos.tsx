import * as React from "react"
import {
  Check, Copy, Reply, Send, Star, Trash2,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { AmountPad } from "@/registry/mobile/ui/amount-pad"
import { PressMenu } from "@/registry/mobile/ui/press-menu"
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
