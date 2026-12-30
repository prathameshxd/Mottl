import css from "../../buttons/src/tokens.css?raw"
import type { Item, Package } from "./packages"

/** Components other people sent in. Each folder in community/ is one, and CONTRIBUTING.md says how they get there. */
interface About {
  name: string
  text: string
  called: string
  words: string
  by: { name: string; link: string }
}

const here = (files: Record<string, unknown>) => Object.entries(files).map(([path, file]) => [path.split("/").at(-2)!, file] as const)
const abouts = here(import.meta.glob(["../../community/*/about.json", "!**/_*/**"], { import: "default", eager: true })) as (readonly [string, About])[]
const demos = Object.fromEntries(here(import.meta.glob(["../../community/*/demo.tsx", "!**/_*/**"], { import: "Demo", eager: true }))) as Record<string, Item["Demo"]>
const sources = Object.fromEntries(here(import.meta.glob(["../../community/*/*.tsx", "!**/demo.tsx", "!**/_*/**"], { query: "?raw", import: "default", eager: true }))) as Record<string, string>

export const community: Package = {
  id: "community",
  name: "Community",
  short: "Community",
  text: "Made by people who use Mottl. Every one is tried and read before it goes in.",
  cover: "",
  items: abouts.map(([id, { words, ...about }]) => ({ ...about, id, uses: words, src: sources[id], span: "lg:col-span-6", Demo: demos[id] })),
  css,
  hooks: {},
}

export interface Contributor {
  name: string
  link: string
  /** Their name on GitHub or X. Their face is drawn from it. */
  handle: string
  items: Item[]
}

export const handleOf = (link: string) => link.split("/").pop()!

/** Everyone with a component on the site, in the order of their first one. */
export const contributors: Contributor[] = []
for (const item of community.items) {
  const { name, link } = item.by!
  const known = contributors.find((c) => c.link.toLowerCase() === link.toLowerCase())
  if (known) known.items.push(item)
  else contributors.push({ name, link, handle: handleOf(link), items: [item] })
}

export const GUIDE = "https://github.com/prathameshxd/Mottl/blob/main/CONTRIBUTING.md"

/** Where someone makes their own copy of Mottl on GitHub, to upload a folder to. */
export const FORK = "https://github.com/prathameshxd/Mottl/fork"

/** What people paste into their agent to send a component in. */
export const submitPrompt = `Help me send one of my own React components to Mottl, an open library of React and Tailwind CSS components: https://github.com/prathameshxd/Mottl

1. Read ${GUIDE} first. It has the rules, and what gets turned down.
2. If I haven't said which component to send, ask me. It has to be my own work.
3. Ask me which name to show and which GitHub or X profile to link to. Don't guess them.
4. Fork the repository and copy community/_template to community/ followed by the component's name, such as community/folding-map. Fill in its three files. Change nothing outside that folder.
5. Run \`node community/check.mjs\`, then \`npm ci --ignore-scripts\`, \`npm run typecheck\` and \`npm run build\` in the site folder. Fix what they find.
6. Run \`npm run dev\` in the site folder and let me try the component at /community/ on a wide and a narrow window, with the keyboard and in dark mode.
7. Open a pull request only after I say yes. Leave the boxes in it for me: they are my word that the work is mine and that it can be shared under the MIT licence.
`
