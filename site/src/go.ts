import { packages, places, type Item, type Package } from "./packages"

/** The preview is one file with no folders, so there the address stays behind a #. */
const one = import.meta.env.MODE === "one"

/** Where the site starts: "/" on its own domain, "/Mottl/" on github.io. Each built page says how far up that is. */
export const root = import.meta.env.SSR
  ? "/"
  : one
    ? location.pathname
    : new URL(document.querySelector<HTMLMetaElement>("meta[name=root]")?.content ?? "/", location.href).pathname

export interface Route {
  page: "home" | "components" | "package" | "component"
  pack?: Package
  item?: Item
  /** The part of the page to stop at. */
  hash: string
}

/**
 * The address of a place: "home", "components", "buttons", or "buttons-hold-button",
 * which is that component on its package's page.
 */
export function to(place: string) {
  if (one) return `#${place}`
  if (place === "home") return root
  if (place === "components") return `${root}components/`
  const pack = places.find((p) => place === p.id || place.startsWith(`${p.id}-`))
  if (!pack) return root
  return `${root}${pack.id}/${place === pack.id ? "" : `#${place}`}`
}

/** The address of the page that is only about one component. */
export const toItem = (pack: Package, item: Item) => (one ? `#${pack.id}-${item.id}` : `${root}${pack.id}/${item.id}/`)

export function readRoute(path: string, fragment: string): Route {
  const hash = fragment.replace(/^#/, "")
  const [first, second] = path.startsWith(root) ? path.slice(root.length).replace(/index\.html$/, "").split("/").filter(Boolean) : []
  if (first === "components") return { page: "components", hash }
  const pack = places.find((p) => p.id === first)
  const item = pack?.items.find((i) => i.id === second)
  if (pack && item) return { page: "component", pack, item, hash }
  if (pack) return { page: "package", pack, hash }
  // Links from before the pages had their own address: #buttons and #buttons-hold-button.
  const old = places.find((p) => hash === p.id || hash.startsWith(`${p.id}-`))
  if (old) return { page: "package", pack: old, hash: hash === old.id ? "" : hash }
  return { page: hash === "components" ? "components" : "home", hash: hash === "components" || hash === "home" ? "" : hash }
}

/** Go somewhere in the site without loading it again. */
export function go(href: string) {
  if (href !== location.pathname + location.hash) history.pushState(null, "", href)
  dispatchEvent(new Event("mottl:go"))
}

/** A click on a link that stays in the site. Files such as .md, new tabs and other sites load as usual. */
export function stay(e: MouseEvent) {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]")
  if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin) return
  if (!link.pathname.startsWith(root) || !(one || link.pathname.endsWith("/"))) return
  if (one && !link.getAttribute("href")!.startsWith("#")) return
  e.preventDefault()
  const place = link.hash.slice(1)
  // A # link to a component works from any page, not only from its package's.
  go(packages.some((p) => p.items.some((i) => place === `${p.id}-${i.id}`)) ? to(place) : link.pathname + link.hash)
}
