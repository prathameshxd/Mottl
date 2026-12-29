import * as React from "react"

import { cn } from "@/lib/utils"

const metals = {
  graphite: "linear-gradient(100deg,#6d6b69 0%,#2c2b2a 7%,#4b4a48 48%,#2a2928 93%,#75726f 100%)",
  silver: "linear-gradient(100deg,#fbfaf8 0%,#a9a7a3 7%,#dddbd7 48%,#a3a09c 93%,#f6f4f1 100%)",
  gold: "linear-gradient(100deg,#f8e6cc 0%,#ab8c67 7%,#dcc3a1 48%,#a58560 93%,#f3dfc3 100%)",
  blue: "linear-gradient(100deg,#93a7c2 0%,#2f4058 7%,#566d8c 48%,#2b3b52 93%,#8a9fbc 100%)",
  orange: "linear-gradient(100deg,#ffbf94 0%,#b34d17 7%,#e4773a 48%,#a94814 93%,#ffb487 100%)",
}

export interface PhoneProps {
  children: React.ReactNode
  metal?: keyof typeof metals
  /** Two kinds of phone: one with an island, one with a small camera hole. */
  camera?: "island" | "hole"
  /** Colour of the clock and battery, to suit the screen under them. */
  bar?: "light" | "dark" | "auto"
  /** Colour of the line at the bottom, when it differs from the clock. */
  foot?: "light" | "dark" | "auto"
  /** Fades the page out behind the clock, for screens that scroll under it. */
  veil?: boolean
  /** The screen itself. */
  className?: string
  label: string
}

/** A phone to try things in. It isn't part of the package, and the components work the same without it. */
export const Phone = React.forwardRef<HTMLDivElement, PhoneProps>(function Phone({ children, metal = "graphite", camera = "island", bar = "auto", foot = bar, veil, className, label }, ref) {
  const [now, setNow] = React.useState("9:41")
  React.useEffect(() => {
    const read = () => setNow(new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" }))
    read()
    const t = setInterval(read, 20000)
    return () => clearInterval(t)
  }, [])
  const ink = { light: "text-white", dark: "text-neutral-950", auto: "text-foreground" }
  const island = camera === "island"
  const button = "absolute w-[3px] shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_1px_rgb(0_0_0/0.5)]"
  return (
    <div role="group" aria-label={label} className="relative w-full max-w-[21.5rem] shrink-0">
      <span aria-hidden="true" style={{ background: metals[metal] }} className={cn(button, "-left-[2px] top-[7.4rem] h-7 rounded-l-sm", !island && "hidden")} />
      <span aria-hidden="true" style={{ background: metals[metal] }} className={cn(button, "-left-[2px] top-[10.6rem] h-12 rounded-l-sm", !island && "hidden")} />
      <span aria-hidden="true" style={{ background: metals[metal] }} className={cn(button, "-left-[2px] top-[14.4rem] h-12 rounded-l-sm", !island && "hidden")} />
      <span aria-hidden="true" style={{ background: metals[metal] }} className={cn(button, "-right-[2px] top-[12rem] h-[4.6rem] rounded-r-sm")} />
      <span aria-hidden="true" style={{ background: metals[metal] }} className={cn(button, "-right-[2px] top-[7.6rem] h-11 rounded-r-sm", island && "hidden")} />
      <div
        style={{ background: metals[metal] }}
        className={cn("p-[3px] shadow-[0_50px_60px_-40px_rgb(0_0_0/0.55),0_18px_30px_-18px_rgb(0_0_0/0.35),inset_0_0_2px_rgb(0_0_0/0.6)]", island ? "rounded-[3.6rem]" : "rounded-[2.9rem]")}
      >
        <div className={cn("bg-black p-[8px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09)]", island ? "rounded-[3.42rem]" : "rounded-[2.72rem]")}>
          <div ref={ref} className={cn("relative isolate h-[43rem] overflow-hidden bg-background text-left text-foreground", island ? "rounded-[2.92rem]" : "rounded-[2.22rem]", className)}>
            {children}
            {veil ? <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-linear-to-b from-background from-55% to-transparent" /> : null}
            <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0 z-[60] flex h-12 items-center justify-between pt-1 text-[15px] font-semibold tabular-nums transition-colors duration-500", island ? "px-4 min-[380px]:px-7" : "px-6", ink[bar])}>
              <span className={island ? "w-14 text-center min-[380px]:w-16" : ""}>{now}</span>
              <span className={cn("absolute left-1/2 -translate-x-1/2 bg-black", island ? "top-2.5 h-[1.85rem] w-[5.6rem] rounded-full min-[380px]:w-[6.2rem]" : "top-3.5 size-[1.15rem] rounded-full")}>
                <span className={cn("absolute rounded-full bg-[radial-gradient(circle_at_38%_35%,#3d4b77,#0b0d16_58%)]", island ? "right-2 top-1/2 size-3 -translate-y-1/2" : "inset-[4px]")} />
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect y="7" width="3" height="4" rx="1" /><rect x="4.6" y="4.8" width="3" height="6.2" rx="1" /><rect x="9.2" y="2.4" width="3" height="8.6" rx="1" /><rect x="13.8" width="3" height="11" rx="1" /></svg>
                <svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M1.2 3.8a10 10 0 0 1 13.6 0M3.8 6.5a6.2 6.2 0 0 1 8.4 0" /><circle cx="8" cy="9.4" r=".7" fill="currentColor" /></svg>
                <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3.4" stroke="currentColor" opacity=".45" /><rect x="2" y="2" width="16" height="8" rx="2.1" fill="currentColor" /><path d="M24 4v4c.9-.3 1.5-1.1 1.5-2S24.9 4.3 24 4Z" fill="currentColor" opacity=".5" /></svg>
              </span>
            </div>
            <span aria-hidden="true" className={cn("pointer-events-none absolute bottom-2 left-1/2 z-[60] h-[5px] w-28 -translate-x-1/2 rounded-full bg-current transition-colors duration-500", ink[foot])} />
          </div>
        </div>
      </div>
    </div>
  )
})
