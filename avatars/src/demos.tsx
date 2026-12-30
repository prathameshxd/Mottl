import * as React from "react"
import { Dices } from "lucide-react"

import { cn } from "@/lib/utils"
import type { AvatarProps } from "@/registry/avatars/hooks/use-avatar"
import { DoodleAvatar, doodleMinds, type DoodleMind } from "@/registry/avatars/ui/doodle-avatar"
import { EngravedAvatar } from "@/registry/avatars/ui/engraved-avatar"
import { NoodleAvatar } from "@/registry/avatars/ui/noodle-avatar"
import { SlotAvatar } from "@/registry/avatars/ui/slot-avatar"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted dark:focus-visible:ring-offset-card"
const people = ["Aarav", "Ines", "Kofi", "Yuki", "Lena", "Omar", "Priya", "Jonas", "Zoe", "Ravi", "Ana", "Bilal", "Chen", "Diego", "Esi", "Fatima", "Goran", "Hana", "Ivo", "Jaya", "Karim", "Lucia", "Meera", "Tom", "Nadia", "Oskar", "Paloma", "Quinn", "Rosa", "Sven", "Tala", "Uma"]

/** One big avatar over a field for its name, and below it the place where such a set would live. */
function Try({ Avatar, start, more, children }: { Avatar: React.ComponentType<AvatarProps>; start: string; more?: Partial<AvatarProps>; children: React.ReactNode }) {
  const [name, setName] = React.useState(start)
  const id = React.useId()
  const roll = () => setName((was) => people[(people.indexOf(was) + 1 + Math.floor(Math.random() * (people.length - 1))) % people.length])
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded-[2rem] bg-muted px-4 pb-4 pt-20 sm:px-6 sm:pb-6 dark:bg-card">
      <Avatar name={name || "?"} label={name || "Nobody yet"} className="size-52 sm:size-60" {...more} />
      <div className="mt-8 flex w-full max-w-xs items-center gap-1.5 rounded-full bg-background p-1.5 dark:bg-muted">
        <label htmlFor={id} className="sr-only">Name</label>
        <input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Type a name" autoComplete="off" spellCheck={false} maxLength={40} className={cn("h-11 min-w-0 flex-1 rounded-full bg-transparent px-4 text-[17px] font-medium placeholder:text-muted-foreground", ring)} />
        <button type="button" aria-label="Another name" onClick={roll} className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[scale] duration-500 ease-bounce active:scale-90 motion-reduce:transition-none", ring)}>
          <Dices aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="mt-auto w-full pt-8">{children}</div>
    </div>
  )
}

/** The name picks what goes on up there, or you do. */
export function DoodleAvatarDemo() {
  const [mind, setMind] = React.useState<DoodleMind | undefined>("sea")
  return (
    <Try Avatar={DoodleAvatar} start="Ines" more={{ mind } as Partial<AvatarProps>}>
      <div role="group" aria-label="On their mind" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-6 [scrollbar-width:none] sm:-mx-6 sm:px-6">
        {doodleMinds.map((m) => (
          <button key={m} type="button" aria-pressed={mind === m} onClick={() => setMind(mind === m ? undefined : m)} className={cn("flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-2xl pb-2 pt-1 text-[15px] font-medium capitalize text-muted-foreground aria-pressed:text-foreground", ring)}>
            <DoodleAvatar name={`${m} ${m}`} label="" mind={m} className={cn("size-14 transition-[scale] duration-500 ease-spring motion-reduce:transition-none", mind === m && "scale-110")} />
            {m}
          </button>
        ))}
      </div>
    </Try>
  )
}

const team = [
  { name: "Omar Haddad", job: "Plans the week", away: false },
  { name: "Hana Novak", job: "Draws the icons", away: false },
  { name: "Kofi Mensah", job: "Back on Monday", away: true },
]
/** Each row is a button, and the avatar in it wakes with the row. */
export function SlotAvatarDemo() {
  const [who, setWho] = React.useState(0)
  return (
    <Try Avatar={SlotAvatar} start="Lucia">
      <ul className="w-full rounded-3xl bg-background p-1.5 dark:bg-muted">
        {team.map((p, i) => (
          <li key={p.name}>
            <button type="button" aria-pressed={who === i} onClick={() => setWho(i)} className={cn("flex w-full items-center gap-3.5 rounded-[1.25rem] p-2.5 text-left aria-pressed:bg-muted dark:aria-pressed:bg-card", ring)}>
              <SlotAvatar name={p.name} label="" motion="hover" className="size-12" />
              <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-medium">{p.name}</span><span className="block truncate text-[15px] text-muted-foreground">{p.job}</span></span>
              <span className={cn("mr-2 size-2.5 rounded-full", p.away ? "ring-2 ring-inset ring-muted-foreground" : "bg-[#12a26a]")}><span className="sr-only">{p.away ? "Away" : "Here"}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </Try>
  )
}

/** Beside words. The lines need some room, so this set likes 56 pixels and up. */
export function EngravedAvatarDemo() {
  return (
    <Try Avatar={EngravedAvatar} start="Zoe">
      <ul className="space-y-4 rounded-3xl bg-background p-4 dark:bg-muted">
        {[["Lena Brandt", "The second one. It looks like money."], ["Omar Haddad", "Agreed. Can mine look a little richer?"]].map(([name, text]) => (
          <li key={name} className="flex items-center gap-4">
            <EngravedAvatar name={name} label="" className="size-16" />
            <p className="min-w-0 text-[17px] leading-snug"><span className="font-semibold">{name}</span><span className="block text-pretty text-muted-foreground">{text}</span></p>
          </li>
        ))}
      </ul>
    </Try>
  )
}

/** A stack for whoever has a file open. */
export function NoodleAvatarDemo() {
  const guests = ["Priya", "Jonas", "Tala", "Ravi", "Esi", "Sven"]
  return (
    <Try Avatar={NoodleAvatar} start="Kofi">
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-background p-4 dark:bg-muted">
        <p className="min-w-0 text-[17px] font-medium leading-tight">Trip to Hampi<span className="block text-[15px] font-normal text-muted-foreground">6 people in here</span></p>
        <ul aria-label="In this file" className="flex shrink-0 -space-x-2.5">
          {guests.map((g, i) => <li key={g} className={cn("rounded-full ring-3 ring-background transition-[translate] duration-500 ease-spring hover:-translate-y-1.5 motion-reduce:transition-none dark:ring-muted", i > 3 && "max-sm:hidden")}><NoodleAvatar name={g} className="size-11" contained /></li>)}
        </ul>
      </div>
    </Try>
  )
}
