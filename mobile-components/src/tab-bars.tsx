import * as React from "react"
import { AudioLines, Bell, Bike, Bookmark, Camera, Compass, Flame, Heart, House, Library, Map, MessageCircle, Mic, Moon, PenLine, Search, ShoppingBag, Sparkles, Ticket, UserRound, Wallet } from "lucide-react"

import { cn } from "@/lib/utils"
import { CreateBar } from "@/registry/mobile/ui/create-bar"
import { NotchBar } from "@/registry/mobile/ui/notch-bar"
import { SplitBar } from "@/registry/mobile/ui/split-bar"
import { SpotlightBar } from "@/registry/mobile/ui/spotlight-bar"
import { TabBar } from "@/registry/mobile/ui/tab-bar"
import { TurnBar } from "@/registry/mobile/ui/turn-bar"

/** Just the bar, at the width of a phone, on a colour that suits it. */
function Shelf({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-[19rem] min-w-0 flex-1 flex-col items-center justify-center rounded-[2rem] px-4 py-12 sm:px-8", className)}>
      <div className="w-full max-w-[22rem]">{children}</div>
    </div>
  )
}

const first = [
  { id: "today", label: "Today", icon: <House /> },
  { id: "search", label: "Search", icon: <Search /> },
  { id: "saved", label: "Saved", icon: <Bookmark />, badge: true },
  { id: "you", label: "You", icon: <UserRound /> },
]
export function TabBarDemo() {
  const [tab, setTab] = React.useState("today")
  const [small, setSmall] = React.useState(false)
  return (
    <Shelf className="bg-[#ff7a3d]">
      <div className="flex h-16 justify-center"><TabBar tabs={first} value={tab} onValueChange={setTab} compact={small} onExpand={() => setSmall(false)} /></div>
      <button type="button" onClick={() => setSmall(!small)} className="mx-auto mt-7 block min-h-11 rounded-full px-5 font-semibold text-neutral-950 underline decoration-2 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950">{small ? "Open it" : "Fold it, as on scroll"}</button>
    </Shelf>
  )
}

const ride = [
  { id: "map", label: "Map", icon: <Map /> },
  { id: "ride", label: "Ride", icon: <Bike /> },
  { id: "pass", label: "Pass", icon: <Ticket /> },
  { id: "pay", label: "Pay", icon: <Wallet /> },
]
export function NotchBarDemo() {
  const [tab, setTab] = React.useState("ride")
  return <Shelf className="bg-[#cdbcf7]"><NotchBar tabs={ride} value={tab} onValueChange={setTab} ball="bg-[#4b1fd1] text-white" /></Shelf>
}

const night = [
  { id: "listen", label: "Listen", icon: <AudioLines /> },
  { id: "explore", label: "Explore", icon: <Compass /> },
  { id: "sleep", label: "Sleep", icon: <Moon /> },
  { id: "library", label: "Library", icon: <Library /> },
  { id: "you", label: "You", icon: <UserRound /> },
]
export function SpotlightBarDemo() {
  const [tab, setTab] = React.useState("sleep")
  return <Shelf className="bg-[#2a2623]"><SpotlightBar tabs={night} value={tab} onValueChange={setTab} /></Shelf>
}

const social = [
  { id: "home", label: "Home", icon: <House /> },
  { id: "hot", label: "Hot", icon: <Flame /> },
  { id: "chats", label: "Chats", icon: <MessageCircle />, count: 3 },
  { id: "alerts", label: "Alerts", icon: <Bell /> },
]
export function SplitBarDemo() {
  const [tab, setTab] = React.useState("home")
  return <Shelf className="bg-[#d6f34a]"><SplitBar tabs={social} value={tab} onValueChange={setTab} active="bg-[#0d3b2a] text-[#d6f34a]" /></Shelf>
}

const shop = [
  { id: "new", label: "New", icon: <Sparkles />, className: "bg-[#ffcf33] text-neutral-950" },
  { id: "find", label: "Find", icon: <Search />, className: "bg-[#1f5fd0] text-white" },
  { id: "likes", label: "Likes", icon: <Heart />, className: "bg-[#d92c4c] text-white" },
  { id: "bag", label: "Bag", icon: <ShoppingBag />, className: "bg-[#0f6b48] text-white" },
]
export function TurnBarDemo() {
  const [tab, setTab] = React.useState("likes")
  return <Shelf className="bg-[#f7b8d0]"><TurnBar tabs={shop} value={tab} onValueChange={setTab} /></Shelf>
}

const journal = [
  { id: "home", label: "Home", icon: <House /> },
  { id: "search", label: "Search", icon: <Search /> },
  { id: "saved", label: "Saved", icon: <Heart /> },
  { id: "you", label: "You", icon: <UserRound /> },
]
export function CreateBarDemo() {
  const [tab, setTab] = React.useState("home")
  const [open, setOpen] = React.useState(false)
  const [made, setMade] = React.useState("")
  return (
    <Shelf className="bg-[#8fd0f5]">
      <div className="flex h-[10.75rem] flex-col justify-end">
        <p role="status" className={cn("mb-auto text-center text-xl font-semibold tracking-[-0.02em] text-[#0b2233] transition-opacity duration-300", open && "opacity-0")}>{made}</p>
        <CreateBar
          tabs={journal}
          value={tab}
          onValueChange={setTab}
          open={open}
          onOpenChange={setOpen}
          actions={[
            { label: "Write", icon: <PenLine />, className: "bg-[#ffcf33] text-neutral-950", onSelect: () => setMade("A blank page, ready") },
            { label: "Photo", icon: <Camera />, className: "bg-[#ff7a3d] text-neutral-950", onSelect: () => setMade("Camera, action") },
            { label: "Voice", icon: <Mic />, className: "bg-[#cdbcf7] text-neutral-950", onSelect: () => setMade("Listening to you") },
          ]}
        />
      </div>
    </Shelf>
  )
}
