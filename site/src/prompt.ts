import utilsSrc from "@/lib/utils.ts?raw"
import { SITE } from "./about"
import { packages, portable, type Item, type Package } from "./packages"

export interface NeededFile {
  name: string
  path: string
  code: string
}

// Parts that others are drawn with but have no page of their own, such as Bank card.
export const parts = Object.fromEntries(
  Object.entries(import.meta.glob("../../*/registry/*/ui/*.tsx", { query: "?raw", import: "default", eager: true }) as Record<string, string>)
    .map(([path, code]) => [path.split("/").pop()!.replace(".tsx", ""), { folder: path.split("/").at(-3)!, code: portable(code) }]),
)

/** The other files a component imports, so nobody has to read the code to find out. */
export function needs(pack: Package, src: string) {
  const list: NeededFile[] = []
  const seen = new Set<string>()
  // Its own package first, then the others: Card details is drawn with Bank card.
  const all = [pack, ...packages.filter((p) => p !== pack)]
  const read = (code: string) => {
    for (const [, kind, id] of code.matchAll(/from "@\/(components\/ui|hooks)\/([\w-]+)"/g)) {
      if (seen.has(id)) continue
      seen.add(id)
      const part = all.flatMap((p) => p.items).find((i) => i.id === id)
      const found = kind === "hooks" ? all.find((p) => p.hooks[id])?.hooks[id] : (part?.src ?? parts[id]?.code)
      if (!found) continue
      list.push({ name: part?.name ?? id, path: `${kind}/${id}.${kind === "hooks" ? "ts" : "tsx"}`, code: found })
      read(found)
    }
  }
  read(src)
  return list
}

/** What has to be installed from npm for this code to run, and to check its types. */
export function packagesFor(code: string) {
  const three = /["']three["'/]/.test(code)
  return { dependencies: [...(code.includes('"lucide-react"') ? ["lucide-react"] : []), ...(three ? ["three"] : []), ...(/from "gsap["/]/.test(code) ? ["gsap"] : [])], devDependencies: three ? ["@types/three"] : [] }
}

/** Where `npx shadcn add` finds a component. The whole address works in every project, also where nobody has set up "@mottl". */
export const address = (name: string) => `${SITE}r/${name}.json`
export const install = (name: string) => `npx shadcn@latest add ${address(name)}`

const block = (path: string, code: string) => `### ${path}\n\n\`\`\`${path.split(".").pop()}\n${code.trim()}\n\`\`\``

/**
 * Everything a coding agent needs to add one component: what it is, how to fit
 * it in, and every file in full. It works without a network or an account.
 */
export function agentPrompt(pack: Package, item: Item, ask?: string) {
  const files = [{ path: `components/ui/${item.id}.tsx`, code: item.src }, ...needs(pack, item.src)]
  const { dependencies, devDependencies } = packagesFor(files.map((f) => f.code).join("\n"))
  return `${ask ?? `Add the ${item.name} from Mottl to this project.`}

Use the Mottl component below, called ${item.name}${item.by ? `, made by ${item.by.name} (${item.by.link})` : ""}. ${item.text}

How to add it:

1. It needs React 19, TypeScript and Tailwind CSS 4. If any of these is missing, ask me before you add it.
2. Install what is missing: \`npm install clsx tailwind-merge${dependencies.map((d) => ` ${d}`).join("")}\`${devDependencies.length ? `, and \`npm install -D ${devDependencies.join(" ")}\`` : ""}.
3. Create the files below with this exact code. \`@/\` is the project's source folder. If the project uses another alias, change only the import paths. Keep files that already exist and match, such as \`lib/utils.ts\`.
4. Add \`mottl.css\` next to the main CSS file and import it there, after Tailwind. If the project already sets colours with the same names, as shadcn does, keep the project's values and add only the names that are missing.
5. Put the component where I asked for it. If I didn't say where, show me the import and one example.
6. Don't redesign it. Keep its motion, its keyboard support, its focus ring and its reduced motion rules.
7. Run the type check, then tell me what you added.

## Files

${files.map((f) => block(f.path, f.code)).join("\n\n")}

${block("lib/utils.ts", utilsSrc)}

${block("mottl.css", `@custom-variant dark (&:is(.dark *));\n\n${pack.css}`)}
`
}

/** How big it is, in words people use. */
export const sizeOf = (text: string) => `${Math.max(1, Math.round(new Blob([text]).size / 1024))} KB`
