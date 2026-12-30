import * as React from "react"

import { cn } from "@/lib/utils"
import { photo, type PhotoId } from "../../cards-carousels/src/photos"
import type { LoaderProps } from "@/registry/loaders/hooks/use-loader"
import { Birds } from "@/registry/loaders/ui/birds"
import { CaretField } from "@/registry/loaders/ui/caret-field"
import { Fireflies } from "@/registry/loaders/ui/fireflies"
import { FlatButton } from "@/registry/loaders/ui/flat-button"
import { Kolam } from "@/registry/loaders/ui/kolam"
import { Leapfrog } from "@/registry/loaders/ui/leapfrog"
import { LetterSwap } from "@/registry/loaders/ui/letter-swap"
import { Marbling } from "@/registry/loaders/ui/marbling"
import { Mosaic } from "@/registry/loaders/ui/mosaic"
import { PatientSwitch } from "@/registry/loaders/ui/patient-switch"
import { PinArt } from "@/registry/loaders/ui/pin-art"
import { RugCard } from "@/registry/loaders/ui/rug-card"
import { SingingSand } from "@/registry/loaders/ui/singing-sand"
import { SlitFilm } from "@/registry/loaders/ui/slit-film"
import { Snowflake } from "@/registry/loaders/ui/snowflake"
import { SoapBubble } from "@/registry/loaders/ui/soap-bubble"
import { StepWheel } from "@/registry/loaders/ui/step-wheel"
import { Sundial } from "@/registry/loaders/ui/sundial"
import { Uncurl } from "@/registry/loaders/ui/uncurl"
import { Viewpoint } from "@/registry/loaders/ui/viewpoint"
import { WordGhosts } from "@/registry/loaders/ui/word-ghosts"

// Drawn by a long shader, so the website loads it only on a page that shows it.
const Mercury = React.lazy(() => import("@/registry/loaders/ui/mercury").then((m) => ({ default: m.Mercury })))

type Run = Pick<LoaderProps, "progress" | "done" | "onFinished" | "label">
const pill = "min-h-11 rounded-full px-4 text-[15px] font-medium outline-none transition-[scale,background-color] duration-300 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"

/** Something that seems to load. It hurries and slows down, the way real loading does, and then starts over. */
function Loading({ seconds = 8, label, children, className, style }: { seconds?: number; label: string; children: (run: Run) => React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const box = React.useRef<HTMLDivElement>(null)
  const [known, setKnown] = React.useState(true)
  const [progress, setProgress] = React.useState(0)
  const [done, setDone] = React.useState(false)
  const [seen, setSeen] = React.useState(false)
  const name = React.useId()

  React.useEffect(() => {
    const sight = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting))
    sight.observe(box.current!)
    return () => sight.disconnect()
  }, [])
  React.useEffect(() => {
    if (!seen || !known || done) return
    const tick = setInterval(() => {
      setProgress((p) => Math.min(1, p + (0.15 / seconds) * (0.5 + Math.random())))
    }, 150)
    return () => clearInterval(tick)
  }, [seen, known, done, seconds])
  React.useEffect(() => {
    if (progress >= 1) setDone(true)
  }, [progress])
  const again = () => {
    setDone(false)
    setProgress(0)
  }
  const pause = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(pause.current), [])
  const finished = () => {
    pause.current = setTimeout(again, 1500)
  }

  return (
    <div ref={box} className="flex min-w-0 flex-1 flex-col">
      <div style={style} className={cn("relative isolate flex min-h-[24rem] min-w-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-muted p-6 dark:bg-card", className)}>
        {children({ progress: known ? progress : undefined, done, label, onFinished: finished })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1">
        <fieldset className="flex rounded-full bg-muted dark:bg-card">
          <legend className="sr-only">How long {label.toLowerCase()} takes</legend>
          {["0 to 100", "No end known"].map((text, i) => (
            <label key={text} className={cn(pill, "flex cursor-pointer items-center text-muted-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring")}>
              <input type="radio" name={name} className="sr-only" checked={known === !i} onChange={() => { clearTimeout(pause.current); again(); setKnown(!i) }} />
              {text}
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => setDone(true)} className={cn(pill, "hover:bg-muted dark:hover:bg-card")}>Finish</button>
      </div>
    </div>
  )
}
const ground = "relative isolate flex min-h-[24rem] min-w-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-muted p-6 dark:bg-card"
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Calls back the first time it can be seen. */
function useSight<T extends Element>(then: () => void) {
  const ref = React.useRef<T>(null)
  const live = React.useRef(then)
  live.current = then
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const sight = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      sight.disconnect()
      timer = setTimeout(() => live.current(), 700)
    }, { threshold: 0.6 })
    sight.observe(ref.current!)
    return () => {
      sight.disconnect()
      clearTimeout(timer)
    }
  }, [])
  return ref
}

export function LeapfrogDemo() {
  return (
    <Loading seconds={5} label="Loading">
      {(run) => (
        <>
          <Leapfrog {...run} className="h-32 w-48" />
          <p className="absolute inset-x-6 bottom-6 flex items-center justify-between text-[15px] font-medium">
            <span className="rounded-[1.4rem] rounded-bl-md bg-card px-4 py-2.5 dark:bg-muted"><Leapfrog {...run} onFinished={undefined} className="h-6 w-9" /></span>
            <span className="flex items-center gap-1">{run.done ? "Saved" : "Saving"}<Leapfrog {...run} onFinished={undefined} className="h-5 w-8" /></span>
          </p>
        </>
      )}
    </Loading>
  )
}

/** The first moments nobody knows how long it will take, so it's a ring. Then it opens. */
export const UncurlDemo = () => (
  <Loading seconds={7} label="Downloading">
    {(run) => <Uncurl {...run} progress={run.progress === undefined || run.progress < 0.24 ? undefined : (run.progress - 0.24) / 0.76} className="h-32 w-80" />}
  </Loading>
)

export function FlatButtonDemo() {
  const box = useSight<HTMLDivElement>(() => box.current?.querySelector("button")?.click())
  const tries = React.useRef(0)
  return (
    <div className={cn(ground, "gap-5")}>
      <div ref={box}>
        <FlatButton
          doneLabel="Uploaded"
          className="h-20 rounded-3xl px-10 text-[2rem] tracking-[-0.02em]"
          onAction={async (report) => {
            for (let p = 0; p < 1; p += 0.03 + Math.random() * 0.03) {
              report(p)
              await wait(110)
            }
          }}
        >
          Upload file
        </FlatButton>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <FlatButton doneLabel="Sent" onAction={() => wait(2600)} className="bg-[#2f6bff] text-white shadow-[0_4px_0_#1846c4]">Send</FlatButton>
        <FlatButton doneLabel="Paid" onAction={async () => { await wait(1800); if (tries.current++ % 2 === 0) throw new Error("No answer") }} className="not-data-[stage=failed]:bg-[#ffd23f] not-data-[stage=failed]:text-[#241c00] not-data-[stage=failed]:data-[stage=idle]:shadow-[0_4px_0_#c99a00] data-[stage=done]:shadow-[0_4px_0_#c99a00]">Pay</FlatButton>
      </div>
    </div>
  )
}

export function PatientSwitchDemo() {
  const box = useSight<HTMLDivElement>(() => box.current?.querySelector("input")?.click())
  const rows = [
    { name: "Back up photos", note: "Saves after a moment", save: () => wait(3200) },
    { name: "Share my location", note: "Saves faster", save: () => wait(1300), on: true },
    { name: "Join the beta", note: "The server says no", save: async () => { await wait(2000); throw new Error("Full") } },
  ]
  return (
    <div className={ground}>
      <div ref={box} className="w-full max-w-sm divide-y divide-border rounded-3xl bg-card px-5 dark:bg-muted">
        {rows.map((row) => (
          <label key={row.name} className="flex min-h-[4.75rem] cursor-pointer items-center justify-between gap-4">
            <span><span className="block text-[17px] font-medium">{row.name}</span><span className="text-[15px] text-muted-foreground">{row.note}</span></span>
            <PatientSwitch defaultChecked={row.on} onChange={row.save} />
          </label>
        ))}
      </div>
    </div>
  )
}

const doing = ["Reading the file", "Finding the tables", "Adding it all up", "Writing a summary", "Here you go"]
export function LetterSwapDemo() {
  const [at, setAt] = React.useState(0)
  React.useEffect(() => {
    const turn = setInterval(() => setAt((n) => n + 1), 1900)
    return () => clearInterval(turn)
  }, [])
  const i = at % doing.length
  return (
    <div className={cn(ground, "items-start justify-between")}>
      <LetterSwap text={doing[i]} done={i === doing.length - 1} className="my-auto text-[clamp(1.75rem,7.5vw,3.25rem)] font-semibold tracking-[-0.03em]" />
      <LetterSwap text={["Thinking", "Searching", "Reading", "Writing"][at % 4]} className="text-[17px] text-muted-foreground" />
    </div>
  )
}

export function StepWheelDemo() {
  const steps = ["Pack the files", "Run the tests", "Build the site", "Send it over", "Warm the cache"]
  const [at, setAt] = React.useState(0)
  React.useEffect(() => {
    const next = setTimeout(() => setAt((n) => (n + 1) % (steps.length + 2)), at >= steps.length ? 1500 : 1300 + (at % 3) * 600)
    return () => clearTimeout(next)
  }, [at, steps.length])
  return (
    <div className={ground}>
      <StepWheel label="Putting the site online" steps={steps} step={at} done={at >= steps.length} doneText="It’s online" className="mx-auto w-fit min-w-[13em] text-[clamp(1.5rem,6.5vw,2.25rem)]" />
    </div>
  )
}

const face = "size-12 shrink-0 rounded-full object-cover"
export const WordGhostsDemo = () => (
  <Loading seconds={5} label="Loading the note">
    {(run) => (
      <WordGhosts {...run} className="w-full max-w-md">
        {run.done ? (
          <article>
            <header className="flex items-center gap-3"><img src={photo("flamingo").src} alt="" className={face} /><p className="leading-tight"><strong className="block font-semibold">Meera Joshi</strong><span className="text-[15px] text-muted-foreground">Yesterday, 18:40</span></p></header>
            <h3 className="mt-5 text-[1.7rem] font-semibold leading-tight tracking-[-0.025em]">The lake was so still that I counted the hills twice</h3>
            <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">We got there just before dark. Nobody spoke for a while, and then somebody opened the biscuits.</p>
          </article>
        ) : (
          <article>
            <header className="flex items-center gap-3"><span data-ghost="" className={cn(face, "block")} /><p className="leading-tight"><strong className="block font-semibold">First Lastname</strong><span className="text-[15px]">The day, a time</span></p></header>
            <h3 className="mt-5 text-[1.7rem] font-semibold leading-tight tracking-[-0.025em]">A title goes here and it can run on for two lines</h3>
            <p className="mt-3 text-[17px] leading-relaxed">Some words of a usual length, more or less, so that the lines break where they often do. That is all it needs to be.</p>
          </article>
        )}
      </WordGhosts>
    )}
  </Loading>
)

export function MosaicDemo() {
  const shots: PhotoId[] = ["flamingo", "red-wall", "still-lake", "yellow-knit"]
  const [at, setAt] = React.useState(0)
  const { src, title } = photo(shots[at % shots.length])
  return (
    <Loading seconds={7} label="Painting a picture">
      {/* The whole photo stands in for the tiny preview that an image service gives you. */}
      {(run) => <Turn done={run.done} onTurn={() => setAt((n) => n + 1)}><Mosaic progress={run.progress} preview={src} src={run.done ? src : undefined} alt={title} onFinished={run.onFinished} className={cn(whole, "aspect-auto")} /></Turn>}
    </Loading>
  )
}
/** Tells when a new round starts. */
function Turn({ done, onTurn, children }: { done?: boolean; onTurn: () => void; children: React.ReactNode }) {
  const was = React.useRef(done)
  React.useEffect(() => {
    if (was.current && !done) onTurn()
    was.current = done
  })
  return children
}

export const RugCardDemo = () => (
  <Loading seconds={8} label="Backing up">
    {(run) => (
      <RugCard {...run} surface="text-card dark:text-muted" className="w-full max-w-sm">
        <p className="flex items-baseline justify-between gap-3 text-xl font-semibold tracking-[-0.02em]">{run.done ? "Backed up" : "Backing up"}{run.progress === undefined || run.done ? null : <span className="tabular-nums text-muted-foreground">{Math.round(run.progress * 100)}%</span>}</p>
        <p className="mt-1 text-muted-foreground">{run.done ? "All 214 photos are safe." : "214 photos. You can close this page."}</p>
        <div className="mt-5 flex gap-2">
          {(["flamingo", "red-wall", "still-lake", "yellow-knit"] as const).map((id) => <img key={id} src={photo(id).src} alt="" className="aspect-square min-w-0 flex-1 rounded-xl object-cover" />)}
        </div>
      </RugCard>
    )}
  </Loading>
)

const taken = ["mottl", "admin", "hello"]
export const CaretFieldDemo = () => (
  <div className={ground}>
    <CaretField
      label="Pick a user name"
      defaultValue="kolam_studio"
      hint="Letters, numbers and _"
      className="max-w-sm"
      check={async (name) => {
        await wait(2400)
        return taken.includes(name.toLowerCase()) ? `${name} is taken` : undefined
      }}
    />
    <p className="mt-3 text-[15px] text-muted-foreground">Try “mottl” too. That one is taken.</p>
  </div>
)

/** The scenes with a ground of their own fill the whole stage. */
const whole = "absolute inset-0 size-full max-w-none rounded-none"

export const PinArtDemo = () => <Loading seconds={10} label="Importing photos">{(run) => <PinArt {...run} className={cn(whole, "aspect-auto")} />}</Loading>
export const SlitFilmDemo = () => <Loading seconds={9} label="Fetching your film">{(run) => <SlitFilm {...run} className={cn(whole, "aspect-auto")} />}</Loading>
export const ViewpointDemo = () => <Loading seconds={9} label="Getting things in place">{(run) => <Viewpoint {...run} className={cn(whole, "h-full")} />}</Loading>
export const BirdsDemo = () => <Loading seconds={11} label="Bringing everyone together">{(run) => <Birds {...run} className={cn(whole, "h-full")} />}</Loading>
export const FirefliesDemo = () => <Loading seconds={12} label="Syncing your devices">{(run) => <Fireflies {...run} className={cn(whole, "h-full")} />}</Loading>
export const SingingSandDemo = () => <Loading seconds={13} label="Tuning in">{(run) => <SingingSand {...run} className={whole} />}</Loading>
export const MarblingDemo = () => (
  <Loading seconds={9} label="Mixing your colours" style={{ backgroundColor: "#b9dcf7" }}>{(run) => <Marbling {...run} className="size-[min(20rem,100%)] h-auto aspect-square" />}</Loading>
)
export const MercuryDemo = () => <Loading seconds={8} label="Loading" style={{ backgroundColor: "#ff5a2c" }}>{(run) => <React.Suspense fallback={null}><Mercury {...run} color="#ff5a2c" className="size-[min(19rem,100%)] h-auto aspect-square" /></React.Suspense>}</Loading>
export const SoapBubbleDemo = () => (
  <Loading seconds={8} label="Loading">
    {(run) => (
      <>
        <SoapBubble {...run} className="size-64" />
        <p className="absolute bottom-6 flex items-center gap-2 text-[15px] text-muted-foreground"><SoapBubble {...run} progress={undefined} onFinished={undefined} className="size-8" />Small ones work too</p>
      </>
    )}
  </Loading>
)
export const SnowflakeDemo = () => <Loading seconds={8} label="Loading">{(run) => <Snowflake {...run} className="size-[min(19rem,100%)] h-auto aspect-square" />}</Loading>
export const KolamDemo = () => (
  <Loading seconds={9} label="Loading" style={{ backgroundColor: "#b5432a" }}>
    {(run) => (
      <>
        <Kolam {...run} className="size-[min(19rem,100%)] h-auto aspect-square" />
        <p className="mt-3 flex items-center gap-2.5 text-lg font-medium text-[#fffaf0]"><Kolam {...run} onFinished={undefined} className="size-8" />{run.done ? "Done" : "Saving"}</p>
      </>
    )}
  </Loading>
)
export const SundialDemo = () => (
  <Loading seconds={8} label="Loading">
    {(run) => (
      <>
        <Sundial {...run} className="text-[clamp(3rem,13vw,5.5rem)] tracking-normal" />
        <Sundial {...run} onFinished={undefined} text="Fetching your report" doneText="Here it is" className="text-lg font-semibold" />
      </>
    )}
  </Loading>
)
