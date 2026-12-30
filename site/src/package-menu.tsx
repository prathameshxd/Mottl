import * as React from "react"
import { ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { community } from "./community"
import { to } from "./go"
import { countOf, packages, type Package } from "./packages"
import { drawingFor, paintFor, print } from "./pictures"

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring"
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** Community has its own place in the bar. */
const shelf = packages.filter((p) => p !== community)
/** With more than twelve packages the tiles get small, and the wall takes them all without growing much. */
const small = shelf.length > 12

/** How many tiles share the row of each tile. Rows are as even as they can be, so the wall never ends in a gap. */
function rowsOf(count: number, most: number) {
  const rows = Math.ceil(count / most)
  const [each, over] = [Math.floor(count / rows), count % rows]
  return Array.from({ length: rows }, (_, i) => each + Number(i < over)).flatMap((n) => Array<number>(n).fill(n))
}
const phone = rowsOf(shelf.length, 2)
const tablet = rowsOf(shelf.length, small ? 4 : 3)
const pc = rowsOf(shelf.length, small ? 6 : shelf.length === 9 || shelf.length === 10 ? 5 : 4)

/** The button in the top bar, and the wall of packages that comes down under it. */
export function PackageMenu({ pack, at }: { /** The package you are in. */ pack?: Package; /** The page you are on. */ at: string }) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const [open, setOpen] = React.useState(false)
  // The pictures wait for the first time it opens. The links are always there, for search engines too.
  const [met, setMet] = React.useState(false)

  React.useEffect(() => setOpen(false), [at])
  React.useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      // Search opens over everything, and takes over from here.
      if (e.key !== "Escape") return void ((e.key === "/" || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) && setOpen(false))
      e.preventDefault()
      setOpen(false)
      button.current?.focus({ preventScroll: true })
    }
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("keydown", key)
    document.addEventListener("pointerdown", outside)
    return () => {
      document.removeEventListener("keydown", key)
      document.removeEventListener("pointerdown", outside)
    }
  }, [open])

  function choose(e: React.MouseEvent) {
    // A new tab leaves this page, and the menu, as they are.
    if (!(e.target as Element).closest("a") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }

  return (
    <div ref={root} onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => { setMet(true); setOpen(!open) }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" || !open) return
          e.preventDefault()
          root.current?.querySelector<HTMLElement>("li a")?.focus({ preventScroll: true })
        }}
        className={cn("flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-medium transition-colors min-[375px]:px-3", ring, open || pack || at.startsWith("components") ? "text-foreground" : "text-muted-foreground hover:text-foreground", open && "bg-muted")}
      >
        <Dots open={open} />
        Components
      </button>

      <div aria-hidden="true" onClick={() => setOpen(false)} className={cn("fixed inset-x-0 bottom-0 top-14 touch-none bg-black/45 transition-[opacity,visibility] duration-300 motion-reduce:transition-none dark:bg-black/65", !open && "invisible opacity-0")} />
      <div
        id={id}
        className={cn(
          "absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain rounded-b-[1.75rem] bg-background shadow-[0_40px_60px_-30px_rgb(0_0_0/0.45)] transition-[clip-path,visibility] motion-reduce:transition-none sm:rounded-b-[2.25rem]",
          open ? "duration-[480ms] ease-agent [clip-path:inset(0_-5rem_-8rem)]" : "invisible duration-200 ease-in [clip-path:inset(0_-5rem_100%)]",
        )}
      >
        <nav aria-label="Packages" onClick={choose} className="mx-auto max-w-[84rem] px-4 pb-3 pt-2 sm:px-6 sm:pb-4">
          <ul className="flex flex-wrap gap-2">
            {shelf.map((p, i) => <Tile key={p.id} pack={p} at={i} open={open} met={met} here={p === pack ? (at === `package ${p.id} undefined` ? "page" : "true") : undefined} />)}
          </ul>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 sm:mt-3">
            <a href={to("components")} className={cn("group -mx-1 flex min-h-11 items-center gap-2 rounded-full px-3 font-medium", ring)}>
              See them all live
              <ArrowRight aria-hidden="true" className="size-4 transition-[translate] duration-300 ease-agent group-hover:translate-x-1 motion-reduce:transition-none" />
            </a>
            <a href={to(community.id)} className={cn("-mx-1 flex min-h-11 items-center rounded-full px-3 font-medium sm:hidden", ring)}>Community</a>
          </div>
        </nav>
      </div>
    </div>
  )
}

/** Nine dots, like the ones in the logo. Open, they make a cross. */
function Dots({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 3 3" aria-hidden="true" className="size-[15px] overflow-visible max-[339px]:hidden">
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={(i % 3) + 0.5} cy={Math.floor(i / 3) + 0.5} r={0.46} fill="currentColor" style={{ transitionDelay: `${i * 14}ms` }} className={cn("origin-center transition-[scale] duration-400 ease-spring [transform-box:fill-box] motion-reduce:transition-none", open ? (i % 2 ? "scale-[0.3]" : "scale-110") : "scale-[0.78]")} />
      ))}
    </svg>
  )
}

function Tile({ pack, at, open, met, here }: { pack: Package; at: number; open: boolean; met: boolean; here?: "page" | "true" }) {
  const [busy, setBusy] = React.useState(false)
  // The one you are in has its colours the other way round.
  const [paper, ink] = here ? [...paintFor(at)].reverse() : paintFor(at)
  return (
    <li
      style={{ "--phone": phone[at], "--tablet": tablet[at], "--pc": pc[at] } as React.CSSProperties}
      className="min-w-0 grow basis-[calc(100%/var(--in)-0.75rem)] [--in:var(--phone)] sm:[--in:var(--tablet)] lg:[--in:var(--pc)]"
    >
      <a
        href={to(pack.id)}
        aria-current={here}
        aria-label={`${pack.name}, ${countOf(pack)}`}
        onPointerEnter={(e) => e.pointerType === "mouse" && setBusy(true)}
        onPointerLeave={() => setBusy(false)}
        onFocus={() => setBusy(true)}
        onBlur={() => setBusy(false)}
        style={{ background: paper, color: ink }}
        className={cn(
          "flex outline-none transition-[scale] duration-300 ease-spring focus-visible:shadow-[inset_0_0_0_3px_currentColor] active:scale-[0.98] motion-reduce:transition-none",
          small ? "h-16 items-center gap-2.5 rounded-2xl px-2.5 lg:h-[4.75rem] xl:gap-3" : "h-[7.25rem] flex-col justify-between rounded-[1.25rem] p-3.5 sm:h-40 sm:rounded-3xl sm:p-5 lg:h-[11.5rem]",
        )}
      >
        <Picture pack={pack} ink={ink} open={open} met={met} busy={busy} wait={at * (small ? 14 : 38)} className={small ? "h-[1.75rem] w-[2.7rem] sm:h-[2.2rem] sm:w-[3.4rem] xl:h-[2.5rem] xl:w-[3.87rem]" : "h-[3.6rem] w-full sm:h-[5rem] lg:h-[6rem]"} />
        <span className={cn("min-w-0", !small && "flex items-baseline justify-between gap-2")}>
          <span className={cn("flex items-baseline font-display font-semibold tracking-[-0.03em]", small ? "text-[15px] leading-tight xl:text-[17px] xl:leading-tight" : "text-xl leading-tight sm:text-[1.75rem] sm:leading-tight")}>
            {here ? <span aria-hidden="true" className={cn("shrink-0 self-center rounded-full bg-current", small ? "mr-1.5 size-1.5" : "mr-2 size-2 sm:size-2.5")} /> : null}
            <span className="truncate">{pack.short}</span>
          </span>
          <span className={cn("block tabular-nums", small ? "text-[13px] leading-tight" : "text-[15px] font-medium sm:text-lg")}>{pack.items.length}</span>
        </span>
      </a>
    </li>
  )
}

const LOOP = 1900
const SWELL = 620

/** It prints itself each time the wall comes down, plays once the first time, and after that while you are on it. It finishes what it starts. */
function Picture({ pack, ink, open, met, busy, wait, className }: { pack: Package; ink: string; open: boolean; met: boolean; busy: boolean; wait: number; className?: string }) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const now = React.useRef({ busy, t: 0, shown: 0, waited: 0, last: 0, frame: 0, hello: !small })

  const run = React.useCallback(() => {
    const state = now.current
    const still = calm()
    const tick = (time: number) => {
      // A slow frame, or the time spent resting, doesn't count as a jump ahead.
      const by = state.last ? Math.min(50, Math.max(0, time - state.last)) : 0
      state.last = time
      state.waited += by
      if (still) state.shown = 1
      else if (state.waited > wait) state.shown = Math.min(1, state.shown + by / SWELL)
      if (!still && state.shown === 1 && (state.busy || state.t || state.hello)) {
        state.hello = false
        state.t += by / LOOP
        if (state.t >= 1) state.t = state.busy ? state.t % 1 : 0
      }
      if (canvas.current) print(canvas.current, drawingFor(pack.id, pack.short), ink, state.t, state.shown)
      // Nothing left to do, so nothing runs.
      const more = !still && (state.shown < 1 || state.busy || state.t > 0)
      state.frame = more ? requestAnimationFrame(tick) : 0
      if (!more) state.last = 0
    }
    if (!state.frame) tick(performance.now())
  }, [pack, ink, wait])

  React.useEffect(() => {
    if (!open) return
    const state = now.current
    Object.assign(state, { t: 0, shown: 0, waited: 0, last: 0 })
    // Also when its size changes with the window. The first call comes by itself.
    const size = new ResizeObserver(run)
    size.observe(canvas.current!)
    return () => {
      size.disconnect()
      cancelAnimationFrame(state.frame)
      state.frame = 0
    }
  }, [open, run])
  React.useEffect(() => {
    now.current.busy = busy
    if (busy && open) run()
  }, [busy, open, run])

  return met ? <canvas ref={canvas} aria-hidden="true" className={cn("shrink-0", className)} /> : <span className={cn("shrink-0", className)} />
}
