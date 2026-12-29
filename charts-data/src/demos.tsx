import * as React from "react"
import { Archive, Minus, Plus, Send, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { ActivityCalendar } from "@/registry/charts/ui/activity-calendar"
import { BarChart } from "@/registry/charts/ui/bar-chart"
import { Board, type BoardColumn } from "@/registry/charts/ui/board"
import { Bubbles } from "@/registry/charts/ui/bubbles"
import { DataTable, type Column } from "@/registry/charts/ui/data-table"
import { DayClock } from "@/registry/charts/ui/day-clock"
import { Donut } from "@/registry/charts/ui/donut"
import { Forecast } from "@/registry/charts/ui/forecast"
import { Funnel } from "@/registry/charts/ui/funnel"
import { Gauge } from "@/registry/charts/ui/gauge"
import { GoalRings } from "@/registry/charts/ui/goal-rings"
import { LineChart } from "@/registry/charts/ui/line-chart"
import { LiveLine } from "@/registry/charts/ui/live-line"
import { MoneyFlow } from "@/registry/charts/ui/money-flow"
import { NumberTile } from "@/registry/charts/ui/number-tile"
import { Ranking } from "@/registry/charts/ui/ranking"
import { Schedule, type ScheduleItem } from "@/registry/charts/ui/schedule"
import { Treemap } from "@/registry/charts/ui/treemap"

// Every number here is made up. The same seed gives the same numbers each time.
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const DAY = 864e5
const iso = (time: number) => new Date(time).toISOString().slice(0, 10)
const short = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" })
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`
const lakh = (n: number) => `₹${(n / 1e5).toFixed(1)} lakh`
const END = Date.UTC(2026, 11, 27)

/** A panel with its own colours. The chart on it takes them from here. */
function Panel({ children, className, paper, ink, line, style }: { children: React.ReactNode; className?: string; paper?: string; ink?: string; line?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={cn("relative isolate flex min-w-0 flex-1 flex-col justify-center rounded-[2rem] p-5 sm:p-8", !paper && "bg-muted [--card:var(--muted)] dark:bg-card dark:[--card:oklch(0.2_0.003_100)]", className)}
      style={{ ...(paper && { background: paper, color: ink, "--card": paper }), ...(line && { "--chart-line": line, "--chart-1": line }), ...style } as React.CSSProperties}
    >
      {children}
    </div>
  )
}

// Line chart

const savings = (() => {
  const next = random(41)
  let v = 182000
  return Array.from({ length: 366 }, (_, i) => {
    v += (next() - 0.468) * 5200 + Math.sin(i / 23) * 520
    return { label: short(iso(END - (365 - i) * DAY)), value: Math.round(v) }
  })
})()
export function LineChartDemo() {
  return (
    <Panel paper="#ff5a26" ink="#1d0a03">
      <LineChart className="flex-1" title="Gold savings" format={rupees} defaultRange={1} ranges={[{ label: "1W", data: savings.slice(-7) }, { label: "3M", data: savings.slice(-90) }, { label: "1Y", data: savings.filter((_, i) => i % 5 === 0) }]} />
    </Panel>
  )
}

// Live line

export function LiveLineDemo() {
  const box = React.useRef<HTMLDivElement>(null)
  const [now, setNow] = React.useState({ value: 71, reading: 0 })
  React.useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined
    const next = random(77)
    let beat = 0
    const watch = new IntersectionObserver(([e]) => {
      clearInterval(timer)
      if (e.isIntersecting) timer = setInterval(() => {
        beat++
        setNow({ value: Math.round(74 + Math.sin(beat / 4) * 9 + (next() - 0.5) * 13), reading: beat })
      }, 1000)
    })
    watch.observe(box.current!)
    return () => {
      watch.disconnect()
      clearInterval(timer)
    }
  }, [])
  return (
    <div ref={box} className="flex min-w-0 flex-1">
      <Panel paper="#121310" ink="#f3f5ea" line="#c8ff3e" className="justify-stretch">
        <LiveLine label="Heart rate" value={now.value} reading={now.reading} format={(n) => String(Math.round(n))} seconds={18} history={[68, 72, 70, 75, 81, 78, 84, 80, 76, 79, 73, 70, 74, 69, 66, 70, 73, 71]} className="flex-1" />
      </Panel>
    </div>
  )
}

// Bar chart

const cups = (() => {
  const next = random(9)
  const start = Date.UTC(2026, 9, 1)
  return Array.from({ length: 88 }, (_, i) => {
    const time = start + i * DAY
    const weekend = new Date(time).getUTCDay() % 6 === 0
    return { date: iso(time), value: Math.round((weekend ? 168 : 104) + i * 0.7 + next() * 46) }
  })
})()
export function BarChartDemo() {
  return <Panel><BarChart className="flex-1" title="Coffees sold since October" data={cups} defaultGroup="week" /></Panel>
}

// Forecast

export function ForecastDemo() {
  const past = [["Jul", 310], ["Aug", 356], ["Sep", 342], ["Oct", 428], ["Nov", 470], ["Dec", 548]] as const
  const future = [["Jan", 540, 604, 668], ["Feb", 556, 660, 764], ["Mar", 566, 716, 866], ["Apr", 572, 772, 972], ["May", 574, 828, 1082], ["June", 576, 884, 1192]] as const
  return (
    <Panel paper="#cdbcff" ink="#1e0c4d" line="#3f17b8">
      <Forecast className="flex-1" label="Members at the climbing gym" past={past.map(([label, value]) => ({ label, value }))} future={future.map(([label, low, mid, high]) => ({ label, low, mid, high }))} defaultGoal={800} step={10} format={(n) => `${n.toLocaleString("en")} members`} />
    </Panel>
  )
}

// Donut

export function DonutDemo() {
  return (
    <Panel>
      <Donut
        label="Spent in December"
        format={rupees}
        data={[
          { label: "Home", parts: [{ label: "Rent", value: 24000 }, { label: "Power and water", value: 3150 }, { label: "Internet", value: 999 }, { label: "Plants", value: 1450 }] },
          { label: "Food", parts: [{ label: "Groceries", value: 8420 }, { label: "Eating out", value: 6260 }, { label: "Coffee", value: 2380 }] },
          { label: "Travel", parts: [{ label: "Train to Goa", value: 4200 }, { label: "Metro", value: 1240 }, { label: "Cabs", value: 2890 }] },
          { label: "Books and music", parts: [{ label: "Books", value: 3100 }, { label: "Records", value: 2600 }, { label: "Concert", value: 1800 }] },
          { label: "Gifts", value: 5400 },
        ]}
      />
    </Panel>
  )
}

// Day clock

const week = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((label, d) => {
  const next = random(d + 5)
  const weekend = d > 4
  const hill = (h: number, at: number, wide: number, tall: number) => tall * Math.exp(-(((h - at) / wide) ** 2))
  return { label, hours: Array.from({ length: 24 }, (_, h) => Math.round((h < 5 ? 0 : weekend ? hill(h, 10, 2.6, 62) + hill(h, 17, 3, 34) : hill(h, 7, 1.6, 54) + hill(h, 18.6, 2.2, 78 - d * 4)) * (0.9 + next() * 0.2))) }
})
export function DayClockDemo() {
  return <Panel paper="#101a3f" ink="#eef0ff" line="#ffc931"><DayClock label="Busy hours at the pool" days={week} defaultDay={2} defaultHour={18} format={(n) => (n ? `${n} people` : "Closed or empty")} /></Panel>
}

// Activity calendar

const runs = (() => {
  const next = random(23)
  return Array.from({ length: 364 }, (_, i) => {
    const season = 0.42 + 0.34 * Math.sin((i / 364) * Math.PI * 3 - 0.6)
    const long = new Date(END - (363 - i) * DAY).getUTCDay() === 0
    const resting = i > 118 && i < 131
    return { date: iso(END - (363 - i) * DAY), value: resting || next() > season + 0.26 ? 0 : Math.max(1, Math.round((long ? 13 : 5) * (0.5 + next()))) }
  })
})()
export function ActivityCalendarDemo() {
  return <Panel paper="#0c4a34" ink="#e9f8ea" line="#8df5a8" className="sm:p-10"><ActivityCalendar label="Running this year" data={runs} unit={["kilometre", "kilometres"]} /></Panel>
}

// Ranking

const songs = [["a", "Monsoon radio"], ["b", "Green apple"], ["c", "Paper boats"], ["d", "Slow local"], ["e", "Marigold"], ["f", "Night bus"]].map(([id, label]) => ({ id, label }))
const plays: Record<string, number[]> = {
  a: [120, 340, 690, 980, 1190, 1320, 1410, 1480, 1540],
  b: [610, 720, 800, 860, 930, 1150, 1520, 1980, 2460],
  c: [480, 610, 790, 1040, 1380, 1690, 1840, 1930, 2010],
  d: [820, 900, 960, 1010, 1050, 1090, 1120, 1150, 1170],
  e: [90, 130, 190, 300, 520, 880, 1290, 1720, 2140],
  f: [390, 520, 640, 730, 800, 860, 900, 930, 960],
}
export function RankingDemo() {
  const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  return (
    <Panel paper="#ffd43b" ink="#1c1500" style={{ "--chart-line": "#1c1500", "--chart-ink": "#ffe48a" } as React.CSSProperties}>
      <Ranking label="Most played songs" items={songs} frames={months.map((label, i) => ({ label, values: Object.fromEntries(songs.map((s) => [s.id, plays[s.id][i]])) }))} />
    </Panel>
  )
}

// Bubbles

export function BubblesDemo() {
  const data = React.useMemo(() => [
    ["Rice", 38, "Grown"], ["Mango", 24, "Grown"], ["Tomato", 17, "Grown"], ["Spinach", 6, "Grown"],
    ["Paneer", 29, "Dairy"], ["Curd", 14, "Dairy"], ["Ghee", 8, "Dairy"],
    ["Bread", 21, "Baked"], ["Rusk", 9, "Baked"], ["Khari", 12, "Baked"],
    ["Chai", 33, "Drinks"], ["Coffee", 19, "Drinks"], ["Lassi", 7, "Drinks"],
  ].map(([label, value, group]) => ({ id: String(label), label: String(label), value: Number(value), group: String(group) })), [])
  return <Panel><Bubbles className="flex-1" label="Sold at the corner shop today" data={data} format={(n) => `${n} kg`} colors={{ Grown: "var(--chart-3)", Dairy: "var(--chart-1)", Baked: "var(--chart-2)", Drinks: "var(--chart-5)" }} /></Panel>
}

// Money flow

const flow = [
  { from: "Ticket sales", to: "The festival", value: 1840000 },
  { from: "Sponsors", to: "The festival", value: 1120000 },
  { from: "Food stalls", to: "The festival", value: 460000 },
  { from: "The festival", to: "Artists", value: 1380000 },
  { from: "The festival", to: "Stage and sound", value: 890000 },
  { from: "The festival", to: "Crew", value: 520000 },
  { from: "The festival", to: "Permits", value: 210000 },
  { from: "The festival", to: "Next year", value: 420000 },
]
const flowColors = { "Ticket sales": "var(--chart-1)", Sponsors: "var(--chart-5)", "Food stalls": "var(--chart-4)", "The festival": "var(--foreground)", Artists: "var(--chart-2)", "Stage and sound": "var(--chart-3)", Crew: "var(--chart-4)", Permits: "var(--chart-5)", "Next year": "var(--chart-1)" }
export function MoneyFlowDemo() {
  return <Panel className="sm:p-10"><MoneyFlow label="Money through the festival" links={flow} colors={flowColors} format={lakh} /></Panel>
}

// Number tile

const months = ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"]
const year = (values: number[]) => values.map((value, i) => ({ label: months[i], value }))
export function NumberTileDemo() {
  const tile = "[--card:oklch(1_0_0)] dark:[--card:oklch(0.245_0.004_100)]"
  return (
    <Panel className="p-3 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <NumberTile className={tile} label="Books lent" trend={year([820, 910, 870, 990, 1240, 1410, 1380, 1290, 1180, 1260, 1330, 1482])} style={{ "--tile-color": "var(--chart-1)" } as React.CSSProperties} />
        <NumberTile className={tile} label="Days to come back" goodWhen="down" format={(n) => n.toFixed(1)} trend={year([19.4, 18.8, 19.1, 17.6, 16.9, 17.2, 15.8, 15.1, 14.9, 14.2, 13.6, 12.8])} style={{ "--tile-color": "var(--chart-2)" } as React.CSSProperties} />
        <NumberTile className={tile} label="New readers" trend={year([64, 71, 58, 83, 120, 142, 131, 97, 88, 92, 101, 86])} style={{ "--tile-color": "var(--chart-3)" } as React.CSSProperties} />
        <NumberTile className={tile} label="Café sales" format={rupees} trend={year([2100, 1980, 2240, 1890, 2460, 2820, 2650, 2380, 2510, 2700, 2930, 3140])} style={{ "--tile-color": "var(--chart-5)" } as React.CSSProperties} />
      </div>
    </Panel>
  )
}

// Goal rings

const round = "grid size-12 place-items-center rounded-full bg-foreground text-background outline-none transition-[scale] duration-300 ease-spring active:scale-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-30 motion-reduce:transition-none [&_svg]:size-5"
export function GoalRingsDemo() {
  const [water, setWater] = React.useState(5)
  return (
    <Panel>
      <GoalRings
        label="Today’s goals"
        goals={[
          { id: "water", label: "Water", value: water, goal: 8, color: "var(--chart-1)", format: (n) => `${n} ${n === 1 ? "glass" : "glasses"}` },
          { id: "steps", label: "Steps", value: 11200, goal: 8000, color: "var(--chart-2)" },
          { id: "read", label: "Reading", value: 22, goal: 30, color: "var(--chart-3)", format: (n) => `${n} min` },
        ]}
      />
      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" aria-label="One glass less" disabled={water === 0} onClick={() => setWater(water - 1)} className={round}><Minus aria-hidden="true" /></button>
        <span className="min-w-36 text-center font-medium">{water} {water === 1 ? "glass" : "glasses"} of water</span>
        <button type="button" aria-label="One more glass" disabled={water === 14} onClick={() => setWater(water + 1)} className={round}><Plus aria-hidden="true" /></button>
      </div>
    </Panel>
  )
}

// Gauge

export function GaugeDemo() {
  const cities = [["Pune", 86], ["Delhi", 312], ["Kochi", 38], ["Mumbai", 154]] as const
  const [at, setAt] = React.useState(0)
  const id = React.useId()
  return (
    <Panel className="items-center">
      <Gauge label={`Air quality in ${cities[at][0]}`} value={cities[at][1]} max={400} zones={[{ to: 50, label: "Clean air", color: "var(--chart-3)" }, { to: 100, label: "Fine for most people", color: "var(--chart-4)" }, { to: 200, label: "Wear a mask", color: "var(--chart-2)" }, { to: 400, label: "Stay inside", color: "var(--destructive)" }]} />
      <fieldset className="mt-9 flex flex-wrap justify-center gap-1">
        <legend className="sr-only">City</legend>
        {cities.map(([name], i) => (
          <label key={name} className="grid min-h-11 cursor-pointer place-items-center rounded-full px-4 text-[15px] font-medium transition-colors has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <input type="radio" name={id} className="sr-only" checked={i === at} onChange={() => setAt(i)} />
            {name}
          </label>
        ))}
      </fieldset>
    </Panel>
  )
}

// Funnel

export function FunnelDemo() {
  return (
    <Panel paper="#1b4dff" ink="#ffffff" className="overflow-hidden pb-0 sm:pb-0">
      <p className="mb-6 text-lg font-medium">Pottery class sign-ups</p>
      <Funnel className="flex-1" label="Pottery class sign-ups" steps={[{ label: "Saw the class", value: 4820 }, { label: "Picked a date", value: 2650 }, { label: "Started paying", value: 1340 }, { label: "Booked", value: 980 }]} />
    </Panel>
  )
}

// Treemap

export function TreemapDemo() {
  return (
    <Panel>
      <Treemap
        className="flex-1"
        label="What fills the phone"
        format={(n) => `${n.toFixed(1)} GB`}
        data={[
          { label: "Photos", items: [{ label: "Videos", value: 38.2 }, { label: "Camera", value: 21.4 }, { label: "Screenshots", value: 6.1 }, { label: "Bursts", value: 3.3 }] },
          { label: "Apps", items: [{ label: "Games", value: 14.8 }, { label: "Maps", value: 6.6 }, { label: "Editing", value: 5.2 }, { label: "Chat", value: 4.4 }] },
          { label: "Music", items: [{ label: "Albums", value: 11.7 }, { label: "Podcasts", value: 5.3 }, { label: "Recordings", value: 1.9 }] },
          { label: "Files", items: [{ label: "Fonts", value: 4.1 }, { label: "Drafts", value: 3.6 }, { label: "Old backups", value: 5.8 }] },
        ]}
      />
    </Panel>
  )
}

// Table

interface Order {
  id: string
  who: string
  what: string
  city: string
  total: number
  days: number
  state: "Packing" | "On its way" | "Delivered" | "Returned"
  note: string
}
const orders: Order[] = [
  { id: "1048", who: "Meera Iyer", what: "Stoneware bowl, set of four", city: "Chennai", total: 3200, days: 1, state: "Packing", note: "Wants gift wrapping, with a card that says happy birthday." },
  { id: "1047", who: "Kabir Anand", what: "Tall vase in rust", city: "Pune", total: 5400, days: 2, state: "On its way", note: "Left the workshop on Saturday. Arrives tomorrow before noon." },
  { id: "1045", who: "Sana Sheikh", what: "Two espresso cups", city: "Mumbai", total: 1150, days: 3, state: "Delivered", note: "Signed for by a neighbour." },
  { id: "1044", who: "Arjun Rao", what: "Dinner plates, set of six", city: "Hyderabad", total: 7800, days: 4, state: "On its way", note: "Heavy parcel, sent in two boxes." },
  { id: "1041", who: "Lila Fernandes", what: "Incense holder", city: "Goa", total: 680, days: 6, state: "Returned", note: "Chipped in the post. A new one goes out with the next firing." },
  { id: "1039", who: "Dev Malhotra", what: "Teapot with a bamboo handle", city: "Delhi", total: 4250, days: 8, state: "Delivered", note: "Asked when the matching cups will be back." },
]
const stateColor = { Packing: "var(--chart-4)", "On its way": "var(--chart-1)", Delivered: "var(--chart-3)", Returned: "var(--chart-2)" }
const orderColumns: Column<Order>[] = [
  { id: "who", label: "Customer", value: (o) => o.who, cell: (o) => <><span className="whitespace-nowrap font-medium">{o.who}</span><span className="block text-muted-foreground @3xl:hidden">{o.state}</span></> },
  { id: "what", label: "Order", cell: (o) => <span className="text-muted-foreground">{o.what}</span>, extra: true },
  { id: "city", label: "City", value: (o) => o.city, cell: (o) => o.city, extra: true },
  { id: "state", label: "Status", value: (o) => o.state, cell: (o) => <span className="inline-flex items-center gap-2 whitespace-nowrap"><span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: stateColor[o.state] }} />{o.state}</span>, extra: true },
  { id: "days", label: "Placed", value: (o) => o.days, cell: (o) => <span className="text-muted-foreground">{o.days === 1 ? "Yesterday" : `${o.days} days ago`}</span>, align: "right", extra: true },
  { id: "total", label: "Total", value: (o) => o.total, cell: (o) => <span className="font-medium">{rupees(o.total)}</span>, align: "right" },
]
export function DataTableDemo() {
  const [rows, setRows] = React.useState(orders)
  const [sent, setSent] = React.useState(false)
  const bar = "inline-flex min-h-11 items-center gap-2 rounded-full bg-background/12 px-4 font-medium outline-none transition-colors hover:bg-background/20 focus-visible:ring-2 focus-visible:ring-background [&_svg]:size-4"
  return (
    <Panel className="p-3 sm:p-6">
      <DataTable
        className="[--card:oklch(1_0_0)] dark:[--card:oklch(0.235_0.004_100)]"
        label="Orders"
        rows={rows}
        rowId={(o) => o.id}
        rowLabel={(o) => `${o.who}’s order`}
        columns={orderColumns}
        defaultSort={{ id: "days", down: false }}
        details={(o) => <p className="max-w-[60ch] text-muted-foreground"><span className="font-medium text-foreground">Order {o.id}. {o.what}.</span> {o.note}</p>}
        actions={(chosen, clear) => (
          <>
            <span className="mr-auto font-medium tabular-nums">{chosen.length} selected, {rupees(chosen.reduce((n, o) => n + o.total, 0))}</span>
            <button type="button" className={bar} onClick={() => { setSent(true); clear(); setTimeout(() => setSent(false), 2000) }}><Send aria-hidden="true" />Send update</button>
            <button type="button" className={bar} onClick={() => { setRows(rows.filter((r) => !chosen.includes(r))); clear() }}><Archive aria-hidden="true" />Archive</button>
            <button type="button" aria-label="Clear the selection" className={cn(bar, "px-3.5")} onClick={clear}><X aria-hidden="true" /></button>
          </>
        )}
      />
      {rows.length < orders.length || sent ? (
        <p className="ui-rise mt-4 flex min-h-11 items-center justify-center gap-3 text-[15px]" role="status">
          {sent ? "Update sent" : `${orders.length - rows.length} archived`}
          {sent ? null : <button type="button" className="min-h-11 rounded-lg px-2 font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setRows(orders)}>Bring back</button>}
        </p>
      ) : null}
    </Panel>
  )
}

// Board

interface Job {
  id: string
  label: string
  room: string
  color: string
  who: string
}
const jobs: BoardColumn<Job>[] = [
  { id: "next", label: "Next", color: "var(--chart-4)", cards: [
    { id: "1", label: "Order the oak shelves", room: "Study", color: "var(--chart-4)", who: "Asha" },
    { id: "2", label: "Pick a tile for the splashback", room: "Kitchen", color: "var(--chart-2)", who: "Rohan" },
    { id: "3", label: "Find someone to rewire the lamp", room: "Living room", color: "var(--chart-1)", who: "Asha" },
  ] },
  { id: "doing", label: "Doing", color: "var(--chart-1)", cards: [
    { id: "4", label: "Sand the floor, two coats of oil", room: "Living room", color: "var(--chart-1)", who: "Rohan" },
    { id: "5", label: "Paint test patches on the north wall", room: "Bedroom", color: "var(--chart-5)", who: "Asha" },
  ] },
  { id: "done", label: "Done", color: "var(--chart-3)", cards: [
    { id: "6", label: "Fix the dripping tap", room: "Kitchen", color: "var(--chart-2)", who: "Rohan" },
  ] },
]
export function BoardDemo() {
  const [columns, setColumns] = React.useState(jobs)
  return (
    <Panel className="p-3 sm:p-5">
      <div className="[--card:oklch(1_0_0)] dark:[--card:oklch(0.265_0.004_100)]">
      <Board label="Fixing up the flat" columns={columns} onColumnsChange={setColumns}>
        {(job) => (
          <>
            <p className="text-pretty text-[17px] font-medium leading-snug">{job.label}</p>
            <p className="mt-5 flex items-center gap-2 text-[15px] text-muted-foreground">
              <span aria-hidden="true" className="size-3 rounded-[4px]" style={{ background: job.color }} />
              {job.room}
              <span className="ml-auto">{job.who}</span>
            </p>
          </>
        )}
      </Board>
      </div>
    </Panel>
  )
}

// Schedule

export function ScheduleDemo() {
  const [items, setItems] = React.useState<ScheduleItem[]>([
    { id: "1", label: "Write the script", start: "2027-01-04", days: 5, color: "var(--chart-1)" },
    { id: "2", label: "Find locations", start: "2027-01-07", days: 6, color: "var(--chart-2)" },
    { id: "3", label: "Costumes", start: "2027-01-11", days: 5, color: "var(--chart-5)" },
    { id: "4", label: "Filming", start: "2027-01-18", days: 3, color: "var(--chart-3)" },
    { id: "5", label: "Edit and sound", start: "2027-01-21", days: 8, color: "var(--chart-1)" },
  ])
  return (
    <Panel className="p-3 sm:p-5">
      <Schedule className="[--card:oklch(1_0_0)] dark:[--card:oklch(0.235_0.004_100)]" label="Making a short film" items={items} onItemsChange={setItems} from="2027-01-04" days={28} today="2027-01-13" />
    </Panel>
  )
}
