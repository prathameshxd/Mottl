import * as React from "react"

import { cn } from "@/lib/utils"
import type { LoaderProps } from "@/registry/loaders/hooks/use-loader"
import { Birds } from "@/registry/loaders/ui/birds"
import { Dandelion } from "@/registry/loaders/ui/dandelion"
import { Fireflies } from "@/registry/loaders/ui/fireflies"
import { Kintsugi } from "@/registry/loaders/ui/kintsugi"
import { Kolam } from "@/registry/loaders/ui/kolam"
import { Loom } from "@/registry/loaders/ui/loom"
import { Marbling } from "@/registry/loaders/ui/marbling"
import { PinArt } from "@/registry/loaders/ui/pin-art"
import { SingingSand } from "@/registry/loaders/ui/singing-sand"
import { SlitFilm } from "@/registry/loaders/ui/slit-film"
import { Snowflake } from "@/registry/loaders/ui/snowflake"
import { SoapBubble } from "@/registry/loaders/ui/soap-bubble"
import { Sundial } from "@/registry/loaders/ui/sundial"
import { Tightrope } from "@/registry/loaders/ui/tightrope"
import { Viewpoint } from "@/registry/loaders/ui/viewpoint"

type Run = Pick<LoaderProps, "progress" | "done" | "onFinished" | "label">
const pill = "min-h-11 rounded-full px-4 text-[15px] font-medium outline-none transition-[scale,background-color] duration-300 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"

/** Something that seems to load. It hurries, slows down and gets stuck, the way real loading does, and then starts over. */
function Loading({ seconds = 8, stuck = 0, label, children, className, style }: { seconds?: number; /** Seconds it stands still halfway. */ stuck?: number; label: string; children: (run: Run) => React.ReactNode; className?: string; style?: React.CSSProperties }) {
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
    let waited = 0
    const tick = setInterval(() => {
      setProgress((p) => {
        if (stuck && p >= 0.46 && waited < stuck) {
          waited += 0.15
          return p
        }
        return Math.min(1, p + (0.15 / seconds) * (0.5 + Math.random()))
      })
    }, 150)
    return () => clearInterval(tick)
  }, [seen, known, done, seconds, stuck])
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
/** The scenes with a ground of their own fill the whole stage. */
const whole = "absolute inset-0 size-full max-w-none rounded-none"

export const KintsugiDemo = () => <Loading seconds={9} label="Restoring your files">{(run) => <Kintsugi {...run} className={cn(whole, "aspect-auto")} />}</Loading>
export const DandelionDemo = () => <Loading seconds={9} label="Sending 100 invites">{(run) => <Dandelion {...run} className={whole} />}</Loading>
export const LoomDemo = () => <Loading seconds={15} label="Building your site">{(run) => <Loom {...run} className={whole} />}</Loading>
export const TightropeDemo = () => <Loading seconds={9} stuck={3} label="Uploading">{(run) => <Tightrope {...run} className={cn(whole, "h-full")} />}</Loading>
export const PinArtDemo = () => <Loading seconds={10} label="Importing photos">{(run) => <PinArt {...run} className={cn(whole, "aspect-auto")} />}</Loading>
export const SlitFilmDemo = () => <Loading seconds={9} label="Fetching your film">{(run) => <SlitFilm {...run} className={cn(whole, "aspect-auto")} />}</Loading>
export const ViewpointDemo = () => <Loading seconds={9} label="Getting things in place">{(run) => <Viewpoint {...run} className={cn(whole, "h-full")} />}</Loading>
export const BirdsDemo = () => <Loading seconds={11} label="Bringing everyone together">{(run) => <Birds {...run} className={cn(whole, "h-full")} />}</Loading>
export const FirefliesDemo = () => <Loading seconds={12} label="Syncing your devices">{(run) => <Fireflies {...run} className={cn(whole, "h-full")} />}</Loading>
export const SingingSandDemo = () => <Loading seconds={13} label="Tuning in">{(run) => <SingingSand {...run} className={whole} />}</Loading>
export const MarblingDemo = () => (
  <Loading seconds={9} label="Mixing your colours" style={{ backgroundColor: "#b9dcf7" }}>{(run) => <Marbling {...run} className="size-[min(20rem,100%)] h-auto aspect-square" />}</Loading>
)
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
