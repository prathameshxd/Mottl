import * as React from "react"
import { ArrowRight, Bell, Check, Copy, Download, EyeOff, Globe, Link2, Mail, MessageCircle, Plus, Send, Share2, Sparkles, Trash2 } from "lucide-react"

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
import { PlaneButton } from "@/registry/buttons/ui/plane-button"
import { FingerprintButton } from "@/registry/buttons/ui/fingerprint-button"
import { ReceiptButton } from "@/registry/buttons/ui/receipt-button"
import { GlassButton } from "@/registry/buttons/ui/glass-button"
import { PourButton } from "@/registry/buttons/ui/pour-button"
import { ZipButton } from "@/registry/buttons/ui/zip-button"
import { HeatButton } from "@/registry/buttons/ui/heat-button"
import { VinylButton } from "@/registry/buttons/ui/vinyl-button"
import { FuseButton } from "@/registry/buttons/ui/fuse-button"
import { GuardButton } from "@/registry/buttons/ui/guard-button"
import { PeelButton } from "@/registry/buttons/ui/peel-button"
import { ShutterButton } from "@/registry/buttons/ui/shutter-button"
import { CoinButton } from "@/registry/buttons/ui/coin-button"
import { ScratchButton } from "@/registry/buttons/ui/scratch-button"
import { Choice } from "./site"

/** GSAP loads with the first of these that is on the page, and not before. */
const story = (name: keyof typeof import("./story-demos")) => React.lazy(() => import("./story-demos").then((m) => ({ default: m[name] as React.ComponentType })))
const [Flame, Snap, Stud, Plug, Bow, RingPull, DeskBell, Tea, Sand, Wishbone, Freeze, Crush, Blister, Wrap] = (["Flame", "Snap", "Stud", "Plug", "Bow", "RingPull", "Bell", "Tea", "Sand", "Wishbone", "Freeze", "Crush", "Blister", "Wrap"] as const).map(story)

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

export function PlaneButtonDemo() {
  return <Stage className="min-h-[24rem]"><PlaneButton label="Send message" sentLabel="On its way" resetAfter={1800} /></Stage>
}

export function ReceiptButtonDemo() {
  return (
    <Stage className="min-h-[27rem] justify-start sm:pt-10">
      <ReceiptButton label="Pay ₹2,480" title="Corner Bakery" lines={[{ name: "Sourdough", price: "₹380" }, { name: "Almond cake", price: "₹1,650" }, { name: "Filter coffee", price: "₹450" }]} total="₹2,480" />
    </Stage>
  )
}

export function ZipButtonDemo() {
  const [open, setOpen] = React.useState(false)
  return <Stage><ZipButton open={open} onOpenChange={setOpen} label="Open the bag"><Sparkles aria-hidden="true" />You’re in</ZipButton></Stage>
}

export function GuardButtonDemo() {
  return <Stage className="min-h-[24rem]"><GuardButton label="Launch" doneLabel="Lift off" /></Stage>
}

export function FuseButtonDemo() {
  return <Stage className="min-h-[24rem]"><FuseButton label="Delete album" icon={<Trash2 aria-hidden="true" />} /></Stage>
}

export function PourButtonDemo() {
  const [done, setDone] = React.useState(0)
  const [going, setGoing] = React.useState(false)
  React.useEffect(() => {
    if (!going) return
    const t = setInterval(() => setDone((d) => Math.min(1, d + 0.02 + Math.random() * 0.05)), 170)
    return () => clearInterval(t)
  }, [going])
  React.useEffect(() => {
    if (done === 1) setGoing(false)
  }, [done])
  return (
    <Stage>
      <PourButton
        progress={done}
        label={done === 1 ? "Downloaded" : going ? `${Math.round(done * 100)}%` : "Download"}
        icon={done === 1 ? <Check aria-hidden="true" /> : going ? undefined : <Download aria-hidden="true" />}
        onClick={() => {
          if (going) return
          setDone(0)
          if (done !== 1) setGoing(true)
        }}
      />
    </Stage>
  )
}

export function PeelButtonDemo() {
  return <Stage><PeelButton label="Copy link" icon={<Copy aria-hidden="true" />} underLabel="Copied" resetAfter={2400} /></Stage>
}

export function ScratchButtonDemo() {
  const [round, setRound] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  return (
    <Stage className="gap-6">
      <ScratchButton key={round} label="Scratch for 20% off" onReveal={() => setOpen(true)}>CHAI20</ScratchButton>
      <Button variant="ghost" className={cn(!open && "invisible")} onClick={() => { setOpen(false); setRound(round + 1) }}>New card</Button>
    </Stage>
  )
}

export function HeatButtonDemo() {
  return <Stage><HeatButton>Warm it up</HeatButton></Stage>
}

export function VinylButtonDemo() {
  const [playing, setPlaying] = React.useState(false)
  return (
    <Stage>
      <VinylButton
        playing={playing}
        onPlayingChange={setPlaying}
        title="Slow Monsoon"
        artist="Paper Lanterns"
        cover={<svg viewBox="0 0 64 64" className="block"><rect width="64" height="64" fill="#f0492e" /><circle cx="32" cy="30" r="17" fill="#ffd9a0" /><path d="M0 38h64v26H0z" fill="#17306b" /><path d="M0 44h64M0 50h64M0 56h64" stroke="#ffd9a0" strokeWidth="1.6" strokeDasharray="11 5" /></svg>}
      />
    </Stage>
  )
}

export function ShutterButtonDemo() {
  const [on, setOn] = React.useState(false)
  return <Stage><ShutterButton on={on} onChange={setOn} offLabel={<><Globe aria-hidden="true" />Public</>} onLabel={<><EyeOff aria-hidden="true" />Private</>} /></Stage>
}

export function GlassButtonDemo() {
  return <Stage className="min-h-[27rem]"><GlassButton label="Break in emergency" brokenLabel="Help is coming" resetAfter={3200} /></Stage>
}

export function FingerprintButtonDemo() {
  return <Stage className="min-h-[24rem]"><FingerprintButton label="Hold to pay" detail="₹12,400 to Asha" confirmedLabel="Paid" /></Stage>
}

export function CoinButtonDemo() {
  const [n, setN] = React.useState(0)
  return (
    <Stage className="min-h-[24rem] pt-28" note={<span className="inline-flex items-baseline gap-1.5">Tips so far <RollingNumber value={n * 50} format={rupees} locale="en-IN" className="font-medium text-foreground" /></span>}>
      <CoinButton label="Leave a tip" onLand={() => setN((x) => x + 1)} />
    </Stage>
  )
}

export function FlameButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Flame /></React.Suspense></Stage>
}

export function SnapButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Snap /></React.Suspense></Stage>
}

export function StudButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Stud /></React.Suspense></Stage>
}

export function PlugButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Plug /></React.Suspense></Stage>
}

export function BowButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Bow /></React.Suspense></Stage>
}

export function RingPullButtonDemo() {
  return <Stage className="min-h-[24rem] gap-6 pt-16"><React.Suspense><RingPull /></React.Suspense></Stage>
}

export function BellButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><DeskBell /></React.Suspense></Stage>
}

export function TeaButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Tea /></React.Suspense></Stage>
}

export function SandButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Sand /></React.Suspense></Stage>
}

export function WishboneButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Wishbone /></React.Suspense></Stage>
}

export function FreezeButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Freeze /></React.Suspense></Stage>
}

export function CrushButtonDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Crush /></React.Suspense></Stage>
}

export function BlisterPackDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Blister /></React.Suspense></Stage>
}

export function BubbleWrapDemo() {
  return <Stage className="min-h-[24rem]"><React.Suspense><Wrap /></React.Suspense></Stage>
}
