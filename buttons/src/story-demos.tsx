// These use GSAP. They sit in a file of their own, so the site only loads it where one of them is shown.
import * as React from "react"
import { AtSign, CalendarDays, Gift, Heart, MessageCircle, Package, Phone, Star, UserPlus, UserRound } from "lucide-react"

import { BellButton } from "@/registry/buttons/ui/bell-button"
import { BlisterPack } from "@/registry/buttons/ui/blister-pack"
import { BowButton } from "@/registry/buttons/ui/bow-button"
import { BubbleWrap } from "@/registry/buttons/ui/bubble-wrap"
import { Button } from "@/registry/buttons/ui/button"
import { CrushButton } from "@/registry/buttons/ui/crush-button"
import { FlameButton } from "@/registry/buttons/ui/flame-button"
import { FreezeButton } from "@/registry/buttons/ui/freeze-button"
import { PlugButton } from "@/registry/buttons/ui/plug-button"
import { RingPullButton } from "@/registry/buttons/ui/ring-pull-button"
import { SandButton } from "@/registry/buttons/ui/sand-button"
import { SnapButton } from "@/registry/buttons/ui/snap-button"
import { StudButton } from "@/registry/buttons/ui/stud-button"
import { TeaButton } from "@/registry/buttons/ui/tea-button"
import { WishboneButton } from "@/registry/buttons/ui/wishbone-button"

export const Flame = () => <FlameButton label="Refer a friend" mine="You get ₹200" theirs="They get ₹200" resetAfter={3600} />

const rupees = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const
export function Snap() {
  const [people, setPeople] = React.useState(3)
  return <SnapButton total={2480} people={people} onPeopleChange={setPeople} format={rupees} locale="en-IN" />
}

export function Stud() {
  const [on, setOn] = React.useState(false)
  return <StudButton on={on} onChange={setOn} offLabel="Follow" onLabel="Following" icon={<UserRound aria-hidden="true" />} />
}

export function Plug() {
  const [on, setOn] = React.useState(false)
  return <PlugButton connected={on} onConnectedChange={setOn} offLabel="Connect" onLabel="Connected" icon={<CalendarDays aria-hidden="true" />} />
}

export function Bow() {
  const [open, setOpen] = React.useState(false)
  return <BowButton open={open} onOpenChange={setOpen} label="A gift for Asha"><Gift aria-hidden="true" />₹500 for coffee</BowButton>
}

export function RingPull() {
  const [round, setRound] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <RingPullButton key={round} label="Your reward" code="CHAI20" onOpen={() => setOpen(true)} />
      <Button variant="ghost" className={open ? undefined : "invisible"} onClick={() => { setOpen(false); setRound(round + 1) }}>New tin</Button>
    </>
  )
}

export function Bell() {
  const [on, setOn] = React.useState(false)
  return <BellButton on={on} onChange={setOn} offLabel="Notify me" onLabel="We’ll ring you" />
}

export function Tea() {
  const [steeped, setSteeped] = React.useState(false)
  return <TeaButton steeped={steeped} onSteepedChange={setSteeped} offLabel="Take a break" onLabel="Back in 5 minutes" />
}

export const Sand = () => <SandButton label="Remind me later" runningLabel={(s) => `In ${s} second${s === 1 ? "" : "s"}`} doneLabel="Time’s up" seconds={8} />

export const Wishbone = () => <WishboneButton label="Make a wish" prize="25% off" resetAfter={4200} />

export function Freeze() {
  const [frozen, setFrozen] = React.useState(false)
  return <FreezeButton frozen={frozen} onFrozenChange={setFrozen} offLabel="Freeze card" onLabel="Card frozen" />
}

export function Crush() {
  const [crushed, setCrushed] = React.useState(false)
  return <CrushButton crushed={crushed} onCrushedChange={setCrushed} offLabel="Compress file" onLabel="75% smaller" from={24.6} to={6.1} />
}

/** Comes back once there is nothing left, in a place that is kept for it. */
const Again = ({ show, onClick, children }: { show: boolean; onClick: () => void; children: string }) => (
  <Button variant="ghost" size="sm" onClick={onClick} inert={!show} className={`mt-6 transition-opacity duration-500 ${show ? "delay-700" : "opacity-0"}`}>{children}</Button>
)

export function Blister() {
  const [popped, setPopped] = React.useState<number[]>([])
  return (
    <>
      <BlisterPack aria-label="Your invites" popped={popped} onPoppedChange={setPopped} itemLabel={(n) => `Use invite ${n}`} className="mt-12">
        {(left) => (left ? `${left} ${left === 1 ? "invite" : "invites"} left` : "No invites left")}
      </BlisterPack>
      <Again show={popped.length === 5} onClick={() => setPopped([])}>New pack</Again>
    </>
  )
}

const news = [["message", "Clear 1 message", MessageCircle], ["like", "Clear 1 like", Heart], ["call", "Clear 1 missed call", Phone], ["follow", "Clear 1 follower", UserPlus], ["mention", "Clear 1 mention", AtSign], ["parcel", "Clear 1 delivery", Package], ["review", "Clear 1 review", Star]] as const
const wrapped = news.map(([id, label, Icon]) => ({ id, label, icon: <Icon className="size-6" strokeWidth={2.2} /> }))

export function Wrap() {
  const [popped, setPopped] = React.useState<string[]>([])
  return (
    <>
      <BubbleWrap aria-label="Notifications" items={wrapped} popped={popped} onPoppedChange={setPopped} className="mt-12">All caught up</BubbleWrap>
      <Again show={popped.length === wrapped.length} onClick={() => setPopped([])}>Wrap it again</Again>
    </>
  )
}
