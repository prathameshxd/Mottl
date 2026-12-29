import * as React from "react"
import { ArrowRight, Bell, Check, Download, Link2, Mail, MessageCircle, Plus, Send, Share2, Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { ActionButton } from "@/registry/buttons/ui/action-button"
import { Button } from "@/registry/buttons/ui/button"
import { DustButton } from "@/registry/buttons/ui/dust-button"
import { FlapButton } from "@/registry/buttons/ui/flap-button"
import { FlipButton } from "@/registry/buttons/ui/flip-button"
import { HoldButton } from "@/registry/buttons/ui/hold-button"
import { JellyButton } from "@/registry/buttons/ui/jelly-button"
import { LikeButton } from "@/registry/buttons/ui/like-button"
import { MagneticButton } from "@/registry/buttons/ui/magnetic-button"
import { QuantityButton } from "@/registry/buttons/ui/quantity-button"
import { RippleButton } from "@/registry/buttons/ui/ripple-button"
import { RollButton } from "@/registry/buttons/ui/roll-button"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { ShredButton } from "@/registry/buttons/ui/shred-button"
import { SplitButton } from "@/registry/buttons/ui/split-button"
import { Choice } from "./site"

const rupees = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const

function Stage({ children, note, className }: { children: React.ReactNode; note?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate flex min-h-80 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-muted p-4 sm:p-8 dark:bg-card", className)}>
      {children}
      {note ? <div className="mt-6 text-center text-[15px] text-muted-foreground" role="status">{note}</div> : null}
    </div>
  )
}

export function JellyButtonDemo() {
  return <Stage className="min-h-[26rem]"><JellyButton className="h-24 px-16 text-3xl tracking-[-0.02em]">Poke me</JellyButton></Stage>
}

export function FlapButtonDemo() {
  const [i, setI] = React.useState(0)
  const places = ["MUMBAI", "TOKYO", "LISBON", "OAXACA", "OSLO"]
  return <Stage note="Press for the next flight"><FlapButton text={places[i % places.length]} length={6} onClick={() => setI(i + 1)} className="origin-center sm:scale-125 sm:active:scale-[1.19]" /></Stage>
}

export function DustButtonDemo() {
  const [saved, setSaved] = React.useState(false)
  return <Stage><DustButton label={saved ? "Saved to library" : "Save"} onClick={() => setSaved(!saved)} /></Stage>
}

export function ShredButtonDemo() {
  return <Stage className="pt-16"><ShredButton label="Delete forever" icon={<Trash2 aria-hidden="true" />} doneLabel="Gone for good" resetAfter={2200} /></Stage>
}

export function RippleButtonDemo() {
  return <Stage><RippleButton className="h-32 w-full max-w-md text-2xl">Make waves</RippleButton></Stage>
}

export function MagneticButtonDemo() {
  return <Stage><MagneticButton><Plus aria-hidden="true" />Come closer</MagneticButton></Stage>
}

export function FlipButtonDemo() {
  const [on, setOn] = React.useState(false)
  return <Stage><FlipButton on={on} onChange={setOn} offLabel={<><Bell aria-hidden="true" />Follow</>} onLabel={<><Check aria-hidden="true" />Following</>} /></Stage>
}

export function RollButtonDemo() {
  return <Stage><RollButton label="Start a project" hoverLabel="Let’s make it" icon={<ArrowRight aria-hidden="true" />} /></Stage>
}

export function SplitButtonDemo() {
  const [last, setLast] = React.useState("")
  const act = (id: string, label: string, icon: React.ReactNode) => ({ id, label, icon, onSelect: () => setLast(`You chose ${label.toLowerCase()}`) })
  return (
    <Stage note={last || "Tap it"}>
      <SplitButton
        label="Share"
        icon={<Share2 aria-hidden="true" />}
        actions={[
          act("link", "Copy link", <Link2 aria-hidden="true" />),
          act("message", "Message", <MessageCircle aria-hidden="true" />),
          act("email", "Email", <Mail aria-hidden="true" />),
        ]}
      />
    </Stage>
  )
}

export function ActionButtonDemo() {
  const [outcome, setOutcome] = React.useState<"works" | "fails">("works")
  return (
    <Stage className="gap-8">
      <ActionButton
        icon={<Send aria-hidden="true" />}
        doneLabel="Invite sent"
        onAction={() => new Promise<void>((yes, no) => setTimeout(outcome === "works" ? yes : () => no(new Error("offline")), 1700))}
      >
        Send invite
      </ActionButton>
      <Choice label="Outcome" options={["works", "fails"]} value={outcome} onChange={setOutcome} />
    </Stage>
  )
}

export function HoldButtonDemo() {
  return (
    <Stage>
      <div className="flex flex-col items-center gap-3">
        <HoldButton label="Hold to publish" confirmedLabel="Published" />
        <HoldButton destructive label="Hold to delete" confirmedLabel="Deleted" icon={<Trash2 aria-hidden="true" />} />
      </div>
    </Stage>
  )
}

export function LikeButtonDemo() {
  const [liked, setLiked] = React.useState(false)
  const [heart, setHeart] = React.useState(true)
  return (
    <Stage>
      <div className="flex items-center gap-3">
        <LikeButton liked={liked} onLikedChange={setLiked} count={1299 + Number(liked)} />
        <LikeButton liked={heart} onLikedChange={setHeart} label="Save" />
      </div>
    </Stage>
  )
}

export function QuantityButtonDemo() {
  const [n, setN] = React.useState(0)
  return (
    <Stage note={<span className="inline-flex items-baseline gap-1.5">Total <RollingNumber value={n * 1800} format={rupees} locale="en-IN" className="font-medium text-foreground" /></span>}>
      <QuantityButton value={n} onValueChange={setN} label="Add to bag" itemName="prints" max={12} />
    </Stage>
  )
}

export function RollingNumberDemo() {
  const [i, setI] = React.useState(0)
  const values = [48250, 51975, 126400, 98040]
  return (
    <Stage className="gap-7">
      <RollingNumber value={values[i % values.length]} format={rupees} locale="en-IN" className="text-5xl font-semibold tracking-[-0.03em] sm:text-6xl" />
      <Button variant="outline" onClick={() => setI(i + 1)}>Next month</Button>
    </Stage>
  )
}

export function ButtonDemo() {
  const [size, setSize] = React.useState<"small" | "medium" | "large">("large")
  const [pending, setPending] = React.useState(false)
  const s = ({ small: "sm", medium: "md", large: "lg" } as const)[size]
  React.useEffect(() => {
    if (!pending) return
    const t = setTimeout(() => setPending(false), 2200)
    return () => clearTimeout(t)
  }, [pending])
  return (
    <Stage className="gap-8">
      <div className="flex min-h-32 flex-wrap items-center justify-center gap-3">
        <Button size={s} pending={pending} onClick={() => setPending(true)}>Save changes</Button>
        <Button size={s} variant="soft"><Download aria-hidden="true" />Download</Button>
        <Button size={s} variant="outline">Preview</Button>
        <Button size={s} variant="ghost">Not now</Button>
        <Button size={s} variant="destructive"><Trash2 aria-hidden="true" />Delete</Button>
      </div>
      <Choice label="Button size" options={["small", "medium", "large"]} value={size} onChange={setSize} />
    </Stage>
  )
}
