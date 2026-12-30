import { called, packageCalled } from "./called"
import type { Route } from "./go"
import { community } from "./community"
import { countOf, packages, total } from "./packages"

/** The one place that knows the public address. */
export const SITE = "https://mottl.js.org/"

/** "OTP input" stays as it is, "date range picker" gets a capital. */
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)

const nameFor = (id: string) => called[id] ?? community.items.find((i) => i.id === id)?.called

/** The plain name, when it says more than the component's own name. */
export const alias = (id: string, name: string) => {
  const plain = nameFor(id)
  return plain && plain.toLowerCase() !== name.toLowerCase() ? capital(plain) : undefined
}

/** What a page says about itself to a browser tab, a search engine and a shared link. */
export function about({ page, pack, item }: Route) {
  if (pack && item) {
    const plain = nameFor(item.id) ?? item.name.toLowerCase()
    return {
      title: alias(item.id, item.name) ? `React ${plain}: ${item.name} by Mottl` : `React ${plain} for Tailwind CSS by Mottl`,
      text: `${item.text}${item.by ? ` Made by ${item.by.name}.` : ""} A free React and Tailwind CSS component with its full code, ready for your coding agent.`,
      path: `${pack.id}/${item.id}/`,
    }
  }
  if (pack === community && !pack.items.length) return { title: "Submit a React component to Mottl", text: "Send in a React and Tailwind CSS component you made. If it goes in, it carries your name and a link to you.", path: "community/" }
  if (pack) return { title: `${packageCalled[pack.id] ?? pack.name} by Mottl`, text: `${pack.text} ${countOf(pack).replace(" ", " free ")} for React and Tailwind CSS, each with a prompt for your coding agent.`, path: `${pack.id}/` }
  if (page === "components") return { title: `${total} free React and Tailwind components by Mottl`, text: `${packages.map((p) => p.name).join(", ")}. Try every component live, then copy a prompt for your coding agent.`, path: "components/" }
  return { title: "Mottl: React components for your coding agent", text: `${total} free, animated React and Tailwind CSS components. Copy one prompt and Claude Code, Cursor or any coding agent adds the component to your project.`, path: "" }
}
