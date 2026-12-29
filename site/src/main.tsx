import * as React from "react"
import { createRoot } from "react-dom/client"
import { Moon, Search, Sun } from "lucide-react"

import { cn } from "@/lib/utils"
import { Browse } from "./browse"
import { Mark } from "./mark"
import { Home } from "./home"
import "./index.css"
import { PackagePage } from "./package-page"
import { packages } from "./packages"
import { SearchBox } from "./search"

/** The library’s name, beside the face. */
const NAME = "Mottl"

/** Follows the page's own setting first, then the device. */
function useTheme() {
  const read = () => {
    const set = document.documentElement.dataset.theme
    return set ? set === "dark" : matchMedia("(prefers-color-scheme: dark)").matches
  }
  const [dark, setDark] = React.useState(read)
  React.useEffect(() => {
    const update = () => setDark(read())
    const seen = new MutationObserver(update)
    seen.observe(document.documentElement, { attributeFilter: ["data-theme"] })
    const media = matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", update)
    return () => {
      seen.disconnect()
      media.removeEventListener("change", update)
    }
  }, [])
  React.useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  return [dark, setDark] as const
}

/** #components is where you pick a package, #buttons is one, and #buttons-hold-button is a component on its page. */
const readRoute = () => {
  const hash = location.hash.slice(1)
  const pack = packages.find((p) => hash === p.id || hash.startsWith(`${p.id}-`))
  return { hash, pack, page: pack?.id ?? (hash === "components" ? "components" : "home") }
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring"

function App() {
  const [dark, setDark] = useTheme()
  const [route, setRoute] = React.useState(readRoute)
  const page = React.useRef(route.page)
  const arrived = React.useRef(false)
  React.useEffect(() => {
    const on = () => setRoute(readRoute())
    addEventListener("hashchange", on)
    return () => removeEventListener("hashchange", on)
  }, [])
  React.useLayoutEffect(() => {
    const same = page.current === route.page
    page.current = route.page
    const to = route.pack?.id === route.hash ? null : document.getElementById(route.hash)
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const first = !arrived.current
    arrived.current = true
    if (to) {
      to.scrollIntoView({ behavior: same && !calm && !first ? "smooth" : "instant" })
      // The fonts can still move things on the first visit, so it aims once more when they are in.
      if (first) {
        const at = scrollY
        document.fonts.ready.then(() => requestAnimationFrame(() => Math.abs(scrollY - at) < 300 && to.scrollIntoView({ behavior: "instant" })))
      }
      // A short ring says "this one" when you arrive from search or another page.
      if (route.pack) to.firstElementChild?.animate([{ boxShadow: "0 0 0 3px var(--ring)" }, { boxShadow: "0 0 0 3px var(--ring)", offset: 0.6 }, { boxShadow: "0 0 0 3px transparent" }], { duration: 1600 })
    }
    else scrollTo({ top: 0, behavior: "instant" })
  }, [route])

  const [searching, setSearching] = React.useState(false)
  const search = React.useCallback(() => setSearching(true), [])
  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const slash = e.key === "/" && !(e.target as Element).closest?.("input, textarea, select, [contenteditable]")
      if (!slash && !(e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) return
      e.preventDefault()
      search()
    }
    addEventListener("keydown", on)
    return () => removeEventListener("keydown", on)
  }, [search])

  return (
    <>
      <header className="sticky top-0 z-[60] bg-background">
        <div className="mx-auto flex h-14 max-w-[84rem] items-center px-4 sm:px-6">
          <a href="#home" aria-label={`${NAME} home`} className={cn("-ml-1.5 flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-1.5 text-xl font-bold tracking-[-0.035em]", ring)}>
            <Mark className="size-8" />
            {NAME}
          </a>
          <nav aria-label="Packages" className="ml-auto flex">
            <a href="#components" aria-current={route.page === "components" ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-full px-3 text-[15px] font-medium transition-colors lg:hidden", ring, route.page === "components" ? "bg-muted" : "text-muted-foreground hover:text-foreground")}>Packages</a>
            {packages.map((p) => (
              <a key={p.id} href={`#${p.id}`} aria-current={route.pack === p ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-full px-3 text-[15px] font-medium transition-colors max-lg:hidden", ring, route.pack === p ? "bg-muted" : "text-muted-foreground hover:text-foreground")}>{p.short}</a>
            ))}
          </nav>
          <button type="button" aria-label="Search the components" onClick={search} className={cn("grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground sm:ml-2", ring)}>
            <Search className="size-[18px]" />
          </button>
          <button
            type="button"
            aria-label={dark ? "Use light colours" : "Use dark colours"}
            onClick={() => setDark(!dark)}
            className={cn("-mr-2.5 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground", ring)}
          >
            {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>
        </div>
      </header>
      <main>{route.pack ? <PackagePage key={route.pack.id} pack={route.pack} /> : route.page === "components" ? <Browse onSearch={search} /> : <Home />}</main>
      <Footer />
      <SearchBox open={searching} onOpenChange={setSearching} />
    </>
  )
}

function Footer() {
  const link = cn("inline-flex min-h-11 items-center rounded-lg font-medium text-muted-foreground transition-colors hover:text-foreground", ring)
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[84rem] flex-wrap items-center gap-x-6 px-4 py-6 sm:px-6">
        <a href="#home" className={cn("flex min-h-11 items-center gap-2.5 rounded-lg text-xl font-bold tracking-[-0.035em] max-sm:w-full sm:mr-auto", ring)}><Mark className="size-8" />{NAME}</a>
        <a href="#components" className={link}>All packages</a>
        {packages.map((p) => <a key={p.id} href={`#${p.id}`} className={link}>{p.name}</a>)}
        <a href="https://github.com/prathameshxd/Mottl" className={link}>Code on GitHub</a>
      </div>
    </footer>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
