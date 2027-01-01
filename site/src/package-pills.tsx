import * as React from "react"
import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"
import { to } from "./go"
import { packages, type Package } from "./packages"
import { drawingFor, paintFor, print } from "./pictures"

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const pill =
  "flex h-12 items-center justify-center rounded-full text-[15px] outline-none transition-[flex-grow,font-weight,border-radius,scale] duration-[620ms] ease-squeeze active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"

/**
 * A pill for every package, at the top of every page that belongs to one. They share one row that is always full,
 * so when one grows, the others are squeezed. The row stays where it is from page to page, and that is why it can move.
 */
export function PackagePills({ pack, at }: { pack: Package; /** "page" on the package's own page, "true" on the page of one of its components. */ at: "page" | "true" }) {
  const row = React.useRef<HTMLUListElement>(null)
  const was = React.useRef<Package | undefined>(undefined)

  // Where they don't all fit, the row scrolls, and the one you are in comes to the middle.
  React.useLayoutEffect(() => {
    const list = row.current!
    const middle = (behavior: ScrollBehavior) => {
      const here = list.querySelector("[aria-current]")?.parentElement
      if (here) list.scrollTo({ left: here.offsetLeft - (list.clientWidth - here.offsetWidth) / 2, behavior })
    }
    middle(was.current && was.current !== pack && !calm() ? "smooth" : "instant")
    was.current = pack
    // Also when a phone is turned.
    let wide = list.clientWidth
    const size = new ResizeObserver(() => {
      if (list.clientWidth !== wide) middle("instant")
      wide = list.clientWidth
    })
    size.observe(list)
    return () => size.disconnect()
  }, [pack])

  return (
    <nav aria-label="Switch package" className="mx-auto max-w-[84rem]">
      <ul ref={row} className="relative flex gap-[3px] overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:px-6 lg:pt-5">
        <li className="shrink-0">
          <a href={to("components")} aria-label="All packages" title="All packages" className={cn(pill, "w-12 bg-muted")}><ArrowLeft aria-hidden="true" className="size-[18px]" /></a>
        </li>
        {packages.map((p, i) => <Pill key={p.id} pack={p} index={i} here={p === pack ? at : undefined} />)}
      </ul>
    </nav>
  )
}

function Pill({ pack, index, here }: { pack: Package; index: number; here?: "page" | "true" }) {
  const [paper, ink] = paintFor(index)
  return (
    <li className={cn("flex shrink-0 basis-auto transition-[flex-grow] duration-[620ms] ease-squeeze motion-reduce:transition-none", here ? "grow-[4]" : "grow hover:grow-[5]")}>
      <a href={to(pack.id)} aria-current={here} style={{ background: paper, color: ink }} className={cn(pill, "grow whitespace-nowrap px-3 lg:max-xl:px-2.5", here ? "rounded-[14px] font-bold" : "font-[560] hover:font-[720]")}>
        <span aria-hidden="true" className={cn("overflow-hidden transition-[width,margin] duration-[560ms] ease-squeeze motion-reduce:transition-none", here ? "mr-2.5 w-11" : "w-0")}>
          <Picture pack={pack} ink={ink} on={!!here} />
        </span>
        {pack.short}
      </a>
    </li>
  )
}

/** The package's picture from the menu. It prints itself when you arrive, and plays once. */
function Picture({ pack, ink, on }: { pack: Package; ink: string; on: boolean }) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    if (!on) return
    const still = calm()
    let from = 0
    let frame = 0
    const tick = (now: number) => {
      from ||= now
      const ms = still ? 2500 : now - from
      print(canvas.current!, drawingFor(pack.id, pack.short), ink, (Math.min(1900, Math.max(0, ms - 600)) / 1900) % 1, Math.min(1, ms / 600))
      if (ms < 2500) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [on, pack, ink])
  return <canvas ref={canvas} className="block h-7 w-11" />
}
