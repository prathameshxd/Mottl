import { Search } from "lucide-react"

import { Doors } from "./doors"

/** One choice to make here: which package. Everything else happens inside it. */
export function Browse({ onSearch }: { onSearch: () => void }) {
  return (
    <div className="mx-auto max-w-[84rem] px-4 pb-24 pt-10 sm:px-6 lg:pb-36 lg:pt-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-5 lg:mb-12">
        <h1 className="font-display text-[2.75rem] font-semibold leading-none tracking-[-0.035em] sm:text-6xl lg:text-[4.75rem]">Pick a package</h1>
        <button type="button" onClick={onSearch} className="flex h-12 w-full items-center gap-3 rounded-full bg-muted px-5 text-left text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:w-80"><Search aria-hidden="true" className="size-[18px]" />Search every component</button>
      </div>
      <Doors names />
    </div>
  )
}
