import { renderToString } from "react-dom/server"

import { about, alias, SITE } from "./about"
import { App } from "./app"
import type { Route } from "./go"
import { GUIDE } from "./community"
import { Mark } from "./mark"
import { packages, places, total } from "./packages"
import { paintFor } from "./pictures"
import { address, agentPrompt, install } from "./prompt"
import { registry } from "./registry"

/**
 * Runs while the site is built, see pages.mjs. Most AI agents don't run a page's code, so every
 * page is also written out as plain HTML, and every component as a text file they can read whole.
 */
const routes: Route[] = [
  { page: "home", hash: "" },
  { page: "components", hash: "" },
  ...places.flatMap((pack): Route[] => [{ page: "package", pack, hash: "" }, ...pack.items.map((item): Route => ({ page: "component", pack, item, hash: "" }))]),
]

export { SITE }

/** What lost.html, the page for an address that isn't there, needs to know: every package in its colours. */
export const lost = () => ({ mark: renderToString(<Mark />), packs: packages.map((p, i) => [p.id, p.short, ...paintFor(i)]) })

/** The same facts, in the form search engines read. */
function facts(route: Route) {
  const { title, text, path } = about(route)
  const url = SITE + path
  const list: object[] = []
  if (route.page === "home") list.push({ "@type": "WebSite", name: "Mottl", url, description: text })
  if (route.pack && route.item)
    list.push({
      "@type": "SoftwareSourceCode", name: route.item.name, alternateName: alias(route.item.id, route.item.name), description: route.item.text, url,
      programmingLanguage: "TypeScript", runtimePlatform: "React 19", codeRepository: "https://github.com/prathameshxd/Mottl", license: "https://opensource.org/license/mit", isAccessibleForFree: true,
      ...(route.item.by ? { author: { "@type": "Person", name: route.item.by.name, url: route.item.by.link } } : {}),
    })
  if (route.pack) {
    const steps = [["Packages", "components/"], [route.pack.name, `${route.pack.id}/`], ...(route.item ? [[route.item.name, path]] : [])]
    list.push({ "@type": "BreadcrumbList", itemListElement: steps.map(([name, at], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + at })) })
  }
  return { title, text, path, url, facts: list.length ? JSON.stringify({ "@context": "https://schema.org", "@graph": list }).replaceAll("<", "\\u003c") : "" }
}

export const pages = () => routes.map((route) => ({ ...facts(route), html: renderToString(<App at={route} />) }))

const name = (id: string, own: string) => (alias(id, own) ? `${own} (${alias(id, own)})` : own)

export const files = () => ({
  ...Object.fromEntries(packages.flatMap((pack) => pack.items.map((item) => [`${pack.id}/${item.id}.md`, agentPrompt(pack, item)]))),
  ...registry(),
  "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((r) => `  <url><loc>${SITE}${about(r).path}</loc></url>`).join("\n")}\n</urlset>\n`,
  "robots.txt": `# Search engines and AI agents are welcome.\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`,
  "llms.txt": `# Mottl

> ${total} free, animated React components for React 19 and Tailwind CSS 4. Each link below is a text file with everything needed to add that component to a project: the steps, the full code and the colours. No account, no package to install from us, MIT licence.

To add a component, open its link and follow the steps in it. To show it to a person first, open the same address without \`.md\` and with a slash at the end.

In a project that has shadcn/ui set up, \`${install("hold-button")}\` does the same in one command. Swap in the name of any component from the links below. It keeps the project's colours. All of them are listed in ${address("registry")}

${packages.map((p) => `## ${p.name}\n\n${p.text}\n\n${p.items.map((i) => `- [${name(i.id, i.name)}](${SITE}${p.id}/${i.id}.md): ${i.text}${i.by ? ` Made by ${i.by.name}, ${i.by.link}` : ""}`).join("\n")}`).join("\n\n")}

## More

- [All packages, live](${SITE}components/)
- [Send in a component of your own](${GUIDE}): the rules, and how to open the pull request
- [Code on GitHub](https://github.com/prathameshxd/Mottl)
`,
})
