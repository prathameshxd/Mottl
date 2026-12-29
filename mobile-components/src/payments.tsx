import * as React from "react"

import { cn } from "@/lib/utils"
import { PaidCoin } from "@/registry/mobile/ui/paid-coin"
import { PaidDots } from "@/registry/mobile/ui/paid-dots"
import { PaidReceipt } from "@/registry/mobile/ui/paid-receipt"
import { Phone, type PhoneProps } from "./phone"

/** Plays when it scrolls into view, and leaves a way to play it again. */
function Till({ children, note, className, bar, ...phone }: Omit<PhoneProps, "children"> & { children: (again: () => void) => React.ReactNode; note: string }) {
  const box = React.useRef<HTMLDivElement>(null)
  const [turn, setTurn] = React.useState(0)
  React.useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setTurn(1)
      seen.disconnect()
    }, { threshold: 0.35 })
    seen.observe(box.current!)
    return () => seen.disconnect()
  }, [])
  return (
    <div ref={box} className="flex min-w-0 flex-1 flex-col items-center rounded-[2rem] bg-muted px-2 pb-6 pt-6 sm:pb-8 sm:pt-12 dark:bg-card">
      <Phone bar={bar} className={className} {...phone}>
        {turn ? <React.Fragment key={turn}>{children(() => setTurn((n) => n + 1))}</React.Fragment> : null}
      </Phone>
      <p className="mt-7 text-balance text-center text-[15px] text-muted-foreground">{note}</p>
    </div>
  )
}
const Again = ({ onClick, className, children = "Play it again" }: { onClick: () => void; className: string; children?: React.ReactNode }) => (
  <button type="button" onClick={onClick} className={cn("h-16 w-full rounded-full text-lg font-semibold outline-none transition-[scale] duration-500 ease-bounce active:scale-95 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none", className)}>{children}</button>
)

export const PaidDotsDemo = () => (
  <Till label="A payment that went through" note="Run a finger through the dots" metal="silver" bar="light" className="bg-[#1b3df5]">
    {(again) => <PaidDots amount="₹1,250" to="Kabir Sethi" detail="From Everyday account" className="bg-[#1b3df5] text-white"><Again onClick={again} className="bg-white text-[#1b3df5]" /></PaidDots>}
  </Till>
)

export function PaidReceiptDemo() {
  const [torn, setTorn] = React.useState(false)
  return (
    <Till label="A shop payment with its receipt" note="Pull the receipt down to tear it off" metal="graphite" camera="hole" bar="dark" className="bg-[#ffcf33]">
      {(again) => (
        <PaidReceipt
          amount="₹840"
          to="Third Pour"
          detail="14 Mill Lane, table 6"
          lines={[{ label: "Flat white, two", value: "₹520" }, { label: "Cardamom bun", value: "₹180" }, { label: "Toast and honey", value: "₹140" }]}
          onTear={() => setTorn(true)}
          className="bg-[#ffcf33] text-neutral-950"
        >
          <Again onClick={() => { setTorn(false); again() }} className="bg-neutral-950 text-white">{torn ? "Print another" : "Play it again"}</Again>
        </PaidReceipt>
      )}
    </Till>
  )
}

export const PaidCoinDemo = () => (
  <Till label="Money sent to a friend" note="Flick the coin" metal="gold" bar="dark" className="bg-[#f7b8d0]">
    {(again) => <PaidCoin amount="₹5,000" to="Mira Shah" detail="Happy birthday, a day late" className="bg-[#f7b8d0] text-[#47091f]"><Again onClick={again} className="bg-[#47091f] text-white" /></PaidCoin>}
  </Till>
)
