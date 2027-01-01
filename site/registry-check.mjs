// Reads the finished site the way `npx shadcn add` does, and stops when an install would break. Run it after
// `npm run build`: `node registry-check.mjs`. It needs no network, and it never runs a component.
import fs from "node:fs"

const problems = []
const wrong = (where, what) => problems.push(`${where}: ${what}`)
const read = (name) => JSON.parse(fs.readFileSync(`dist/r/${name}.json`, "utf8"))
const here = "https://mottl.js.org/r/"
const base = (file) => file.split("/").pop().replace(/\.tsx?$/, "")

const { items } = read("registry")
const names = items.map((i) => i.name)
const known = new Set(names)
if (known.size !== names.length) wrong("registry.json", "has a name twice")
if (items.some((i) => i.files?.some((f) => "content" in f))) wrong("registry.json", "holds code. It should only list the files, or the shadcn directory turns it down")
// Components that left the site keep their file in public/r, so a command somebody saved still works.
const retired = fs.readdirSync("public/r").map((file) => file.replace(".json", ""))
for (const name of retired) if (known.has(name)) wrong(name, "is in public/r and on the site. Delete the old file")
for (const file of fs.readdirSync("dist/r")) if (file !== "registry.json" && ![...names, ...retired].includes(file.replace(".json", ""))) wrong(file, "isn't in registry.json or public/r")

const colours = Object.keys(read("theme").cssVars.light)
for (const name of [...names, ...retired]) {
  if (!fs.existsSync(`dist/r/${name}.json`)) { wrong(name, "is listed but has no file"); continue }
  const item = read(name)
  if (item.name !== name) wrong(name, `calls itself "${item.name}"`)
  // The CLI writes over people's colours for these types, and for no others.
  if (name !== "theme" && !["registry:ui", "registry:block"].includes(item.type)) wrong(name, `is a ${item.type}, which could replace someone's theme`)
  for (const mode of name === "theme" ? [] : ["light", "dark"]) for (const colour of colours) if (item.cssVars?.[mode]?.[colour]) wrong(name, `brings its own --${colour}. That belongs to the project's theme`)
  const others = (item.registryDependencies ?? []).map((url) => url.replace(here, "").replace(".json", ""))
  for (const [i, other] of others.entries()) if (!known.has(other)) wrong(name, `needs ${item.registryDependencies[i]}, which isn't there`)
  const files = item.files ?? []
  if (item.type === "registry:ui" && !files.length) wrong(name, "has no code")
  for (const { path, content } of files)
    for (const [, from] of content.matchAll(/(?:^import |\bfrom |\bimport\()["']([^"'\n]+)["']/gm)) {
      if (["react", "react-dom", "@/lib/utils"].includes(from)) continue
      if (from.startsWith("@/hooks/") ? files.some((f) => f.type === "registry:hook" && base(f.path) === base(from)) : from.startsWith("@/components/ui/") ? others.includes(base(from)) : item.dependencies?.includes(from.split("/")[0])) continue
      wrong(path, `imports "${from}", which isn't installed with ${name}`)
    }
}

if (problems.length) {
  console.error(`${problems.length} to fix:\n\n${problems.map((p) => `- ${p}`).join("\n")}`)
  process.exit(1)
}
console.log(`Fine: ${items.length} things to install, and ${retired.length} that left the site`)
