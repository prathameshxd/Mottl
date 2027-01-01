import * as React from "react"
import { Moon, Search, Star, Sun } from "lucide-react"

import { cn } from "@/lib/utils"
import { Ask } from "./ask"
import { Browse } from "./browse"
import { Footer } from "./footer"
import { Mark } from "./mark"
import { Home } from "./home"
import { about, SITE } from "./about"
import { community } from "./community"
import { CommunityPage } from "./community-page"
import { ComponentPage } from "./component-page"
import { readRoute, stay, to, type Route } from "./go"
import { PackageMenu } from "./package-menu"
import { PackagePage } from "./package-page"
import { PackagePills } from "./package-pills"
import { SearchBox } from "./search"
import { count } from "./site"
import { REPO } from "./star"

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

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring"

/** `at` is the page being written into its own HTML file when the site is built. */
export function App({ at }: { at?: Route }) {
  const [dark, setDark] = useTheme()
  const [route, setRoute] = React.useState<Route>(() => at ?? readRoute(location.pathname, location.hash))
  const place = `${route.page} ${route.pack?.id} ${route.item?.id}`
  const page = React.useRef(place)
  const arrived = React.useRef(false)
  React.useEffect(() => {
    // An old link, such as /#buttons, moves to the address the page has now.
    const now = to(route.pack ? route.hash || route.pack.id : route.page)
    if (!at && !route.item && route.page !== "home" && now !== location.pathname + location.hash) history.replaceState(null, "", now)
  }, [])
  React.useEffect(() => {
    const on = () => setRoute(readRoute(location.pathname, location.hash))
    document.addEventListener("click", stay)
    addEventListener("popstate", on)
    addEventListener("mottl:go", on)
    return () => {
      document.removeEventListener("click", stay)
      removeEventListener("popstate", on)
      removeEventListener("mottl:go", on)
    }
  }, [])
  React.useEffect(() => {
    const { title, text, path } = about(route)
    document.title = title
    document.querySelector("meta[name=description]")?.setAttribute("content", text)
    document.querySelector("link[rel=canonical]")?.setAttribute("href", SITE + path)
  }, [route])
  React.useLayoutEffect(() => {
    const same = page.current === place
    page.current = place
    const target = route.hash ? document.getElementById(route.hash) : null
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const first = !arrived.current
    arrived.current = true
    if (target) {
      target.scrollIntoView({ behavior: same && !calm && !first ? "smooth" : "instant" })
      // The fonts can still move things on the first visit, so it aims once more when they are in.
      if (first) {
        const at = scrollY
        document.fonts.ready.then(() => requestAnimationFrame(() => Math.abs(scrollY - at) < 300 && target.scrollIntoView({ behavior: "instant" })))
      }
      // A short ring says "this one" when you arrive from search or another page.
      if (route.pack && (route.pack !== community || target.dataset.item)) target.firstElementChild?.animate([{ boxShadow: "0 0 0 3px var(--ring)" }, { boxShadow: "0 0 0 3px var(--ring)", offset: 0.6 }, { boxShadow: "0 0 0 3px transparent" }], { duration: 1600 })
    }
    else scrollTo({ top: 0, behavior: "instant" })
  }, [route, place])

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
          <a href={to("home")} aria-label={`${NAME} home`} className={cn("-ml-1.5 flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-1.5 text-xl font-bold tracking-[-0.035em]", ring)}>
            <Mark className="size-8" />
            {NAME}
          </a>
          <div className="ml-auto flex sm:ml-4">
            <PackageMenu pack={route.pack === community ? undefined : route.pack} at={place} />
            <a href={to(community.id)} aria-current={route.pack === community ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-full px-3 text-[15px] font-medium transition-colors max-sm:hidden", ring, route.pack === community ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>{community.short}</a>
          </div>
          <a href={REPO} target="_blank" rel="noopener" onClick={() => count("GitHub star", "Top bar")} aria-label="Star Mottl on GitHub" className={cn("group flex min-h-11 items-center gap-2 rounded-full px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground max-[374px]:hidden max-sm:px-2.5 sm:ml-auto", ring)}>
            <Star aria-hidden="true" className="size-[18px] transition-[rotate,fill,color] duration-700 ease-spring group-hover:rotate-[144deg] group-hover:fill-[#ffc22e] group-hover:text-[#c98a00] motion-reduce:transition-none" /><span className="max-md:hidden">Star</span>
          </a>
          <button type="button" aria-label="Search the components" onClick={search} className={cn("grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground lg:mx-1 lg:flex lg:h-10 lg:w-56 lg:gap-2.5 lg:bg-muted lg:px-4", ring)}>
            <Search aria-hidden="true" className="size-[18px] lg:size-4" /><span className="text-[15px] max-lg:hidden">Search</span><kbd className="ml-auto font-sans text-[15px] max-lg:hidden">/</kbd>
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
      <main>{route.pack ? <PackagePills pack={route.pack} at={route.item ? "true" : "page"} /> : null}{route.pack && route.item ? <ComponentPage key={route.item.id} pack={route.pack} item={route.item} /> : route.pack === community ? <CommunityPage /> : route.pack ? <PackagePage key={route.pack.id} pack={route.pack} /> : route.page === "components" ? <Browse onSearch={search} /> : <Home />}</main>
      <Footer />
      <Ask />
      <SearchBox open={searching} onOpenChange={setSearching} />
    </>
  )
}
