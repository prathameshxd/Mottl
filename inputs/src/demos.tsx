import * as React from "react"
import { AtSign, Bike, Footprints, Mail, Rocket, Truck, UserRound } from "lucide-react"

import { cn } from "@/lib/utils"
import { RollingNumber } from "@/registry/buttons/ui/rolling-number"
import { CardDetails, type CardDetailsValue } from "@/registry/inputs/ui/card-details"
import { Checkbox } from "@/registry/inputs/ui/checkbox"
import { ChoiceCards } from "@/registry/inputs/ui/choice-cards"
import { CodeField, type CodeFieldProps } from "@/registry/inputs/ui/code-field"
import { DateRange, nightsIn, type DateRangeValue } from "@/registry/inputs/ui/date-range"
import { FileDrop, type DroppedFile } from "@/registry/inputs/ui/file-drop"
import { PasswordField } from "@/registry/inputs/ui/password-field"
import { PriceRange } from "@/registry/inputs/ui/price-range"
import { Select } from "@/registry/inputs/ui/select"
import { Signature } from "@/registry/inputs/ui/signature"
import { Slider } from "@/registry/inputs/ui/slider"
import { StarRating } from "@/registry/inputs/ui/star-rating"
import { StepForm } from "@/registry/inputs/ui/step-form"
import { Switch } from "@/registry/inputs/ui/switch"
import { TagPicker } from "@/registry/inputs/ui/tag-picker"
import { TextArea } from "@/registry/inputs/ui/text-area"
import { TextField } from "@/registry/inputs/ui/text-field"
import { TimeSlots, type TimeSlot } from "@/registry/inputs/ui/time-slots"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"

// The glass is drawn by long shaders, so the website loads them only on a page that shows them.
const GlassSlider = React.lazy(() => import("@/registry/inputs/ui/glass-slider").then((m) => ({ default: m.GlassSlider })))
const InkSwitch = React.lazy(() => import("@/registry/inputs/ui/ink-switch").then((m) => ({ default: m.InkSwitch })))
const GlassSwitch = React.lazy(() => import("@/registry/inputs/ui/glass-switch").then((m) => ({ default: m.GlassSwitch })))

const rupees = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const
const money = (n: number) => new Intl.NumberFormat("en-IN", rupees).format(n)

function Stage({ children, note, className, style }: { children: React.ReactNode; note?: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div style={style} className={cn("relative isolate flex min-h-[26rem] min-w-0 flex-1 flex-col items-center justify-center rounded-[2rem] bg-muted px-4 py-10 sm:p-10 dark:bg-card", className)}>
      {children}
      {note ? <div className="mt-6 text-balance text-center text-[15px] text-muted-foreground">{note}</div> : null}
    </div>
  )
}
/** A scene with its own colours, which stay the same in light and dark. */
const scene = (background: string, ink: string) => ({ "--background": background, "--foreground": ink, backgroundColor: background, color: ink }) as React.CSSProperties
const pill = "min-h-11 rounded-full px-5 font-medium outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
const Img = ({ id, className }: { id: PhotoId; className?: string }) => <img src={photo(id).src} alt="" draggable={false} style={{ objectPosition: photo(id).focus }} className={cn("object-cover", className)} />

export function CardDetailsDemo() {
  const [card, setCard] = React.useState<CardDetailsValue>({ number: "", name: "", expires: "", code: "" })
  const sample = { number: "4242424242424242", name: "Asha Rao", expires: "0932", code: "314" }
  return (
    <Stage note={<button type="button" onClick={() => setCard(card.number === sample.number ? { number: "", name: "", expires: "", code: "" } : sample)} className={cn(pill, "-my-2 text-foreground underline underline-offset-4")}>{card.number === sample.number ? "Start again" : "Fill in a sample card"}</button>}>
      <CardDetails value={card} onValueChange={setCard} material="gloss" bank="Ember" className="max-w-md" />
    </Stage>
  )
}

export function DateRangeDemo() {
  const [now] = React.useState(() => new Date())
  const day = (n: number) => new Date(now.getFullYear(), now.getMonth() + 1, n)
  const [stay, setStay] = React.useState<DateRangeValue>({ from: day(8), to: day(14) })
  const nights = nightsIn(stay)
  return (
    <Stage className="p-3 sm:p-3">
      <div className="flex w-full flex-1 flex-col overflow-hidden rounded-[1.4rem] bg-card dark:bg-background">
        <div className="relative min-h-56 flex-1 text-white">
          <Img id="noon-stairs" className="absolute inset-0 size-full" />
          <span className="absolute inset-0 bg-[linear-gradient(transparent_25%,rgb(0_20_45/0.75))]" />
          <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 sm:inset-x-7 sm:bottom-6">
            <p className="text-3xl font-semibold leading-none tracking-[-0.04em] sm:text-4xl">The white stairs</p>
            <p className="flex items-baseline gap-2 text-lg tabular-nums"><RollingNumber value={nights * 6400} format={rupees} locale="en-IN" className="text-2xl font-semibold tracking-[-0.03em]" />{nights ? `for ${nights} ${nights === 1 ? "night" : "nights"}` : "pick a last day"}</p>
          </div>
        </div>
        <div className="p-5 sm:p-7"><DateRange months={2} value={stay} onValueChange={setStay} start={day(1)} disabled={(d) => d < now} /></div>
      </div>
    </Stage>
  )
}

const stays = [2, 4, 7, 12, 18, 26, 33, 41, 46, 44, 38, 35, 39, 42, 36, 29, 24, 21, 17, 19, 15, 11, 9, 7, 8, 5, 4, 3, 2, 3, 1, 1]
export function PriceRangeDemo() {
  const [range, setRange] = React.useState<[number, number]>([3000, 9500])
  const found = stays.reduce((n, c, i) => { const at = ((i + 0.5) / stays.length) * 16000; return at >= range[0] && at <= range[1] ? n + c : n }, 0)
  return (
    <Stage style={scene("#0d3b2a", "#d6f34a")}>
      <div className="w-full max-w-4xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <p className="flex items-center gap-[0.22em] text-4xl font-semibold leading-none tracking-[-0.045em] sm:text-6xl"><RollingNumber value={found} />stays</p>
          <p className="text-lg tabular-nums sm:text-xl">{money(range[0])} to {money(range[1])} a night</p>
        </div>
        <PriceRange label="Price for a night" value={range} onValueChange={setRange} min={0} max={16000} step={250} counts={stays} format={money} />
      </div>
    </Stage>
  )
}

const samples = [["shadow-play", 2.4], ["one-pomegranate", 1.8], ["warm-spiral", 3.1], ["yellow-knit", 2.2]] as const
export function FileDropDemo() {
  const next = React.useRef(0)
  const [files, setFiles] = React.useState<DroppedFile[]>(() => [{ id: "a", name: "contract.pdf", size: 184e3 }, { id: "b", name: "red-wall.jpg", size: 26e5, preview: photo("red-wall").src }])
  const busy = files.some((f) => f.progress !== undefined)
  React.useEffect(() => {
    if (!busy) return
    // A pretend upload. Yours would set the progress from the real one.
    const t = setInterval(() => setFiles((all) => all.map((f) => (f.progress === undefined ? f : f.progress >= 1 ? { ...f, progress: undefined } : { ...f, progress: Math.min(1, f.progress + 0.06 + Math.random() * 0.12) }))), 160)
    return () => clearInterval(t)
  }, [busy])
  const add = (list: Omit<DroppedFile, "id" | "progress">[]) => setFiles((all) => [...all, ...list.map((f) => ({ ...f, id: `f${next.current++}`, progress: 0 }))])
  return (
    <Stage className="justify-start" note={<button type="button" onClick={() => { const [id, mb] = samples[next.current % samples.length]; add([{ name: `${id}.jpg`, size: mb * 1e6, preview: photo(id).src }]) }} className={cn(pill, "-my-2 text-foreground underline underline-offset-4")}>Drop in a sample photo</button>}>
      <FileDrop files={files} hint="Nothing leaves your device here" onAdd={(list) => add(list.map((f) => ({ name: f.name, size: f.size, preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined })))} onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))} className="max-w-md" />
    </Stage>
  )
}

export function StepFormDemo() {
  const [round, setRound] = React.useState(0)
  const [name, setName] = React.useState("")
  const answer = "min-h-14 rounded-2xl bg-current/10 px-5 text-left text-lg font-semibold outline-none transition-[scale,background-color] duration-500 ease-bounce hover:bg-current/18 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
  return (
    <Stage style={scene("#ffc2d9", "#3a0a22")}>
      <StepForm
        key={round}
        className="max-w-md"
        onDone={(v) => setName(v.name)}
        steps={[
          { id: "name", question: "What should we call you?", check: (v) => (v.trim() ? undefined : "Any name will do"), field: ({ value, set }) => <input aria-label="Your name" value={value} onChange={(e) => set(e.target.value)} placeholder="Asha" autoComplete="off" className="w-full border-b-2 border-current/40 bg-transparent pb-2 text-3xl font-semibold tracking-[-0.03em] outline-none placeholder:text-current/45 focus:border-current" /> },
          { id: "size", question: "How big is the party?", auto: true, field: ({ next }) => <div className="grid grid-cols-2 gap-2">{["Just us two", "Around ten", "A full house", "The whole street"].map((o) => <button key={o} type="button" onClick={() => next(o)} className={answer}>{o}</button>)}</div> },
          { id: "cake", question: "And the cake?", auto: true, field: ({ next }) => <div className="grid gap-2">{["Chocolate, obviously", "Lemon and pistachio", "Cheese board instead"].map((o) => <button key={o} type="button" onClick={() => next(o)} className={answer}>{o}</button>)}</div> },
        ]}
      >
        <p className="text-balance text-[1.9rem] font-semibold leading-[1.05] tracking-[-0.035em]">See you Saturday, {name || "friend"}</p>
        <button type="button" onClick={() => setRound(round + 1)} className={cn(pill, "mt-5 bg-foreground text-background")}>Plan another</button>
      </StepForm>
    </Stage>
  )
}

export function CodeFieldDemo() {
  const [code, setCode] = React.useState("")
  const [status, setStatus] = React.useState<CodeFieldProps["status"]>("idle")
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const check = (c: string) => {
    setStatus("checking")
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setStatus(c === "284915" ? "right" : "wrong")
      if (c !== "284915") timer.current = setTimeout(() => { setCode(""); setStatus("idle") }, 900)
    }, 900)
  }
  const again = () => { clearTimeout(timer.current); setCode(""); setStatus("idle") }
  return (
    <Stage>
      <p className="mb-7 text-balance text-center text-[1.75rem] font-semibold leading-tight tracking-[-0.035em]">{status === "right" ? "You’re in" : status === "wrong" ? "That’s not the one" : "Check your messages"}</p>
      <CodeField value={code} onValueChange={(c) => { setCode(c); setStatus("idle") }} onComplete={check} status={status} />
      <button type="button" onClick={() => { if (status === "right") return again(); setCode("284915"); check("284915") }} disabled={status === "checking"} className={cn(pill, "mt-6 underline underline-offset-4 disabled:opacity-50")}>{status === "right" ? "Start again" : "Paste 284 915"}</button>
    </Stage>
  )
}

export function PasswordFieldDemo() {
  const [password, setPassword] = React.useState("Monsoon")
  return <Stage note={password.length > 7 && /\d/.test(password) && /[^\w\s]/.test(password) && /[A-Z]/.test(password) ? "That one will hold" : "Add a number and a symbol to open it"}><PasswordField value={password} onValueChange={setPassword} label="New password" className="max-w-md" /></Stage>
}

const taken = ["asha", "mottl", "admin"]
export function TextFieldDemo() {
  const [user, setUser] = React.useState("asha")
  const [mail, setMail] = React.useState("")
  const [left, setLeft] = React.useState(false)
  const mailOk = /^\S+@\S+\.\S{2,}$/.test(mail)
  const gone = taken.includes(user.toLowerCase())
  return (
    <Stage>
      <div className="grid w-full max-w-md gap-4">
        <TextField label="Full name" autoComplete="name" icon={<UserRound />} />
        <TextField label="Username" value={user} onChange={(e) => setUser(e.target.value.replace(/\s/g, ""))} autoComplete="off" autoCapitalize="none" spellCheck={false} icon={<AtSign />} hint={user ? `example.com/${user} is yours` : "Letters and numbers"} error={gone ? `Someone already has ${user}. Try ${user}rao` : undefined} valid={user.length > 2 && !gone} />
        <TextField label="Email" type="email" autoComplete="email" value={mail} onChange={(e) => { setMail(e.target.value); setLeft(false) }} onBlur={() => setLeft(true)} icon={<Mail />} hint="Only for receipts. Never for news." error={left && mail && !mailOk ? "That’s missing an @ or an ending like .com" : undefined} valid={mailOk} />
      </div>
    </Stage>
  )
}

const Dot = ({ c }: { c: string }) => <span style={{ background: c }} className="size-5 shrink-0 rounded-full" />
export function SelectDemo() {
  const [roast, setRoast] = React.useState("honey")
  const [way, setWay] = React.useState<string>()
  const [sent, setSent] = React.useState(false)
  return (
    <Stage>
      <div className="grid w-full max-w-sm gap-3">
        <p className="mb-4 text-[1.75rem] font-semibold leading-tight tracking-[-0.035em]">Coffee, every other Friday</p>
        <Select label="Beans" value={roast} onValueChange={setRoast} options={[
          { value: "bloom", label: "Orange blossom", detail: "₹620", icon: <Dot c="linear-gradient(135deg,#ffb562,#e4572e)" /> },
          { value: "honey", label: "Black honey", detail: "₹580", icon: <Dot c="linear-gradient(135deg,#a4561f,#3b1a0a)" /> },
          { value: "berry", label: "Wild berry", detail: "₹740", icon: <Dot c="linear-gradient(135deg,#d6438a,#5b1a5e)" /> },
          { value: "cocoa", label: "Cocoa nib", detail: "₹540", icon: <Dot c="linear-gradient(135deg,#6b4433,#1f110b)" /> },
          { value: "tea", label: "Jasmine tea", detail: "₹810", icon: <Dot c="linear-gradient(135deg,#d9e37a,#5b8c3a)" /> },
        ]} />
        <Select label="Grind it for" placeholder="Choose how you brew" value={way} onValueChange={setWay} options={["Leave them whole", "Espresso", "Moka pot", "Filter", "French press"].map((l) => ({ value: l, label: l }))} />
        <button type="button" disabled={!way} onClick={() => setSent(true)} className={cn(pill, "mt-2 h-14 bg-primary text-[17px] text-primary-foreground disabled:opacity-40")}>{sent ? "First bag leaves Friday" : way ? "Send me the first bag" : "Pick a grind first"}</button>
      </div>
    </Stage>
  )
}

const pantry: [string, PhotoId][] = [["Tomatoes", "tomatoes-uncut"], ["Oranges", "dark-oranges"], ["Grapes", "late-grapes"], ["Pomegranate", "one-pomegranate"]]
export function TagPickerDemo() {
  const [has, setHas] = React.useState(["Oranges", "Paneer"])
  return (
    <Stage>
      <TagPicker label="What’s in the kitchen?" value={has} onValueChange={setHas} className="max-w-lg" options={[
        ...pantry.map(([label, id]) => ({ value: label, label, media: <Img id={id} /> })),
        ...["Paneer", "Rice", "Mint", "Eggs", "Red lentils", "Yoghurt", "Good bread", "Chillies"].map((label) => ({ value: label, label })),
      ]} />
    </Stage>
  )
}

export function StarRatingDemo() {
  const [stars, setStars] = React.useState(3.5)
  return (
    <Stage style={scene("#1c1a3a", "#ffffff")}>
      <p className="mb-6 max-w-[16ch] text-balance text-center text-3xl font-semibold leading-[1.05] tracking-[-0.04em]">How was the film?</p>
      <StarRating half label="Your rating" value={stars} onValueChange={setStars} words={["Walked out", "Checked my phone", "Fair enough", "Told a friend", "Went twice"]} />
    </Stage>
  )
}

const busyDays: string[][] = [["09:00", "09:30", "10:30", "11:00", "11:30", "14:00", "15:30"], ["10:00", "13:00", "13:30", "14:30"], ["09:00", "09:30", "10:00", "10:30", "13:30", "15:00", "15:30", "16:00"]]
const day = ["09", "10", "11", "13", "14", "15", "16"].flatMap((h) => [`${h}:00`, `${h}:30`])
export function TimeSlotsDemo() {
  const [on, setOn] = React.useState(0)
  const [time, setTime] = React.useState<string | undefined>("10:00")
  const slots: TimeSlot[] = day.map((t) => ({ time: t, taken: busyDays[on].includes(t) }))
  return (
    <Stage style={scene("#d9ccff", "#21124f")} className="justify-start">
      <div className="w-full max-w-sm">
        <div role="group" aria-label="Day" className="mb-6 flex gap-1.5">
          {["Thu", "Fri", "Sat"].map((d, i) => <button key={d} type="button" aria-pressed={on === i} onClick={() => { setOn(i); if (time && busyDays[i].includes(time)) setTime(undefined) }} className={cn("min-h-11 rounded-full px-4 text-lg font-semibold tracking-[-0.02em] outline-none transition-[background-color,color] duration-300 focus-visible:ring-2 focus-visible:ring-ring", on === i ? "bg-foreground text-background" : "hover:bg-current/10")}>{d}</button>)}
        </div>
        <TimeSlots label="Haircut times" slots={slots} length={45} value={time} onValueChange={setTime} />
      </div>
    </Stage>
  )
}

export function ChoiceCardsDemo() {
  const [way, setWay] = React.useState("bike")
  return (
    <Stage>
      <ChoiceCards label="Delivery" value={way} onValueChange={setWay} className="max-w-md" choices={[
        { value: "walk", title: "Collect it", text: "Ready in an hour, 400 m away", aside: "Free", icon: <Footprints /> },
        { value: "bike", title: "By bike", text: "Today, between 5 and 7", aside: "₹60", icon: <Bike /> },
        { value: "van", title: "With everyone else’s", text: "Tomorrow, before noon", aside: "₹30", icon: <Truck /> },
        { value: "now", title: "Right now", text: "Someone starts running", aside: "₹180", icon: <Rocket /> },
      ]} />
    </Stage>
  )
}

export function SliderDemo() {
  const [heat, setHeat] = React.useState(92)
  const say = heat < 80 ? "Green tea. Be gentle" : heat < 88 ? "White tea, or an impatient coffee" : heat < 96 ? "Just right for filter coffee" : "Black tea, or the pasta"
  return (
    <Stage style={scene("#e4481f", "#fff4e6")}>
      <div className="w-full max-w-4xl">
        <p key={say} className="mb-6 text-balance text-4xl font-semibold leading-none tracking-[-0.045em] ui-rise sm:mb-10 sm:text-6xl">{say}</p>
        <Slider label="Water temperature" value={heat} onValueChange={setHeat} min={60} max={100} ticks={81} format={(v) => `${v}°`} />
      </div>
    </Stage>
  )
}

export function SwitchDemo() {
  const [night, setNight] = React.useState(false)
  return (
    <Stage style={{ ...scene(night ? "#141a3c" : "#cfe8f8", night ? "#eef1ff" : "#0b2540"), transition: "background-color 700ms, color 700ms" }} className="gap-9">
      <Switch look="sky" aria-label="Night" checked={night} onCheckedChange={setNight} className="my-5 scale-[1.7]" />
      <div className="flex items-center gap-10">
        <Switch look="rocker" aria-label="Lamp" defaultChecked />
        <div className="grid gap-1 text-[17px] font-medium">
          {["Wake me gently", "Then loudly"].map((l, i) => <label key={l} className="flex min-h-12 cursor-pointer items-center gap-4"><Switch defaultChecked={!i} />{l}</label>)}
        </div>
      </div>
    </Stage>
  )
}

export function GlassSliderDemo() {
  const [value, setValue] = React.useState(62)
  return (
    <Stage style={scene("#ffc93d", "#2a1d00")}>
      <div className="w-full max-w-[36rem]">
        <p className="px-10 text-3xl font-semibold tracking-[-0.03em]">Brightness</p>
        <React.Suspense fallback={<div className="mt-3 h-24" />}><GlassSlider label="Brightness" value={value} onValueChange={setValue} format={(v) => `${v} per cent`} className="mt-3" /></React.Suspense>
      </div>
    </Stage>
  )
}

export function InkSwitchDemo() {
  const [dark, setDark] = React.useState(false)
  const page = React.useRef<HTMLDivElement>(null)
  return (
    <div ref={page} style={dark ? scene("#0e0e0d", "#f1efe9") : scene("#fbfaf7", "#1b1a18")} className={cn("relative isolate min-h-[34rem] min-w-0 flex-1 overflow-hidden rounded-[2rem] p-6 shadow-[inset_0_0_0_1px_var(--border)] sm:p-10", dark && "dark")}>
      <div className="flex items-start justify-between">
        <p className="pt-3.5 text-xl font-semibold tracking-[-0.02em]">The Evening Post</p>
        <React.Suspense fallback={<span className="size-14" />}><InkSwitch dark={dark} onDarkChange={setDark} within={page} ink={[14, 14, 13]} /></React.Suspense>
      </div>
      <div className="mt-10 grid gap-8 sm:grid-cols-[1.25fr_1fr] sm:items-end">
        <h3 className="text-balance text-5xl font-semibold leading-[0.95] tracking-[-0.05em] sm:text-7xl">The last boat leaves at nine</h3>
        <p className="max-w-[40ch] text-pretty text-lg leading-relaxed opacity-75">Nobody on the island owns a watch. They go by the lamp in the harbour office, and by the smell of onions from the house next to it.</p>
      </div>
    </div>
  )
}

export function GlassSwitchDemo() {
  const [on, setOn] = React.useState({ heat: true, night: false })
  const row = "flex items-center justify-between gap-6 text-2xl font-semibold tracking-[-0.025em]"
  return (
    <Stage style={scene("#16161a", "#f4f1ea")}>
      <React.Suspense fallback={null}><div className="grid w-full max-w-80 gap-10">
        <div className={row}>Heating<GlassSwitch label="Heating" checked={on.heat} onCheckedChange={(heat) => setOn({ ...on, heat })} /></div>
        <div className={row}>Night light<GlassSwitch label="Night light" colors={["#34353b", "#4d6bff"]} checked={on.night} onCheckedChange={(night) => setOn({ ...on, night })} /></div>
      </div></React.Suspense>
    </Stage>
  )
}

export function TextAreaDemo() {
  const [text, setText] = React.useState("Corner flat, two big windows, and a kitchen that gets the morning sun. The neighbour plays the cello, mostly well.")
  return (
    <Stage note="Keep writing past 160 letters">
      <TextArea label="Describe your place" value={text} onValueChange={setText} limit={160} className="max-w-lg" />
    </Stage>
  )
}

export function SignatureDemo() {
  const [signed, setSigned] = React.useState(false)
  return (
    <Stage className="overflow-hidden">
      <div style={scene("#fdf9ee", "#211d14")} className="w-full max-w-lg rounded-[6px] px-6 pb-5 pt-7 shadow-[0_1px_2px_rgb(0_0_0/0.2),0_30px_50px_-28px_rgb(0_0_0/0.55)] sm:-rotate-1 sm:px-10 sm:pt-9">
        <p className="text-3xl font-semibold tracking-[-0.04em]">The plant agreement</p>
        <p className="mt-3 max-w-[44ch] text-pretty leading-relaxed">I will water the big one on Sundays, the small ones when they look sad, and I will not name any of them after an ex.</p>
        <Signature className="mt-5" onValueChange={(image) => setSigned(Boolean(image))} />
        <p role="status" className="-mt-7 h-7 text-[15px]">{signed ? "Signed. The plants thank you." : ""}</p>
      </div>
    </Stage>
  )
}

const packing = ["Passport", "The good headphones, not the ones that only work on the left", "Socks. More socks", "Charger"]
export function CheckboxDemo() {
  const [done, setDone] = React.useState([true, false, false, false])
  const n = done.filter(Boolean).length
  return (
    <Stage style={scene("#ffd43b", "#1f1a05")}>
      <div className="w-full max-w-xs">
        <Checkbox checked={n === packing.length} mixed={n > 0 && n < packing.length} onCheckedChange={(on) => setDone(packing.map(() => on))} className="mb-1 border-b-2 border-current pb-3 text-2xl font-semibold tracking-[-0.03em]">Pack for Goa</Checkbox>
        {packing.map((t, i) => <Checkbox key={t} strike checked={done[i]} onCheckedChange={(on) => setDone(done.map((d, x) => (x === i ? on : d)))}>{t}</Checkbox>)}
      </div>
    </Stage>
  )
}
