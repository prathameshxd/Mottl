// These six use GSAP. They sit in a file of their own, so the site only loads it where one of them is shown.
import * as React from "react"
import { CalendarDays, Gift, UserRound } from "lucide-react"

import { BowButton } from "@/registry/buttons/ui/bow-button"
import { Button } from "@/registry/buttons/ui/button"
import { FlameButton } from "@/registry/buttons/ui/flame-button"
import { PlugButton } from "@/registry/buttons/ui/plug-button"
import { RingPullButton } from "@/registry/buttons/ui/ring-pull-button"
import { SnapButton } from "@/registry/buttons/ui/snap-button"
import { StudButton } from "@/registry/buttons/ui/stud-button"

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
