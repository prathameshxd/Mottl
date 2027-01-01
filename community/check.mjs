// Checks the components people send in. Needs only Node: `node community/check.mjs`, or add a folder's name to check one.
// It reads the files and never runs them. It catches what is missing and what stands out. It can't prove that code is
// safe or good, so a person still tries every component and reads it before it is merged.
//   --built <folder>    checks the finished site instead: every component has its page, its text file and its author
//   --changed <file>    a list of changed files, one a line: a submission may touch its own folder only
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const top = path.dirname(here)
const args = process.argv.slice(2)
const option = (name) => {
  const at = args.indexOf(name)
  return at < 0 ? undefined : args.splice(at, 2)[1]
}
const built = option("--built")
const changed = option("--changed")
const GUIDE = "CONTRIBUTING.md in the top folder explains each rule."

const problems = []
const wrong = (where, what) => problems.push(`${where}: ${what}`)
const read = (file) => fs.readFileSync(file, "utf8")
const pascal = (id) => id.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("")

const known = ["README.md", "check.mjs", "REVIEWING.md"]
const folders = fs.readdirSync(here, { withFileTypes: true }).filter((e) => {
  if (e.isDirectory() || known.includes(e.name)) return e.isDirectory() && !e.name.startsWith("_")
  return wrong(`community/${e.name}`, "only component folders go here"), false
}).map((e) => e.name)
const asked = args.length ? args : folders
for (const id of asked) if (!folders.includes(id)) wrong(id, "there is no folder with this name in community")

/** The names Mottl's own components already have. */
const taken = new Set()
/** Colours and utilities that exist on the site but don't travel with a community component. */
const css = {}
for (const pack of fs.readdirSync(top)) {
  const kinds = path.join(top, pack, "registry")
  if (!fs.existsSync(kinds)) continue
  for (const kind of fs.readdirSync(kinds)) for (const file of fs.readdirSync(path.join(kinds, kind, "ui"))) taken.add(file.replace(".tsx", ""))
  css[pack] = read(path.join(top, pack, "src/tokens.css"))
}
const colours = (text) => [...text.matchAll(/^\s*--color-([a-z-]+):/gm)].map((m) => m[1])
const utilities = (text) => [...text.matchAll(/^@utility ([a-z-]+)/gm)].map((m) => m[1])
const only = (list) => [...new Set(Object.values(css).flatMap(list))].filter((n) => !list(css.buttons).includes(n))
const foreign = [
  ...only(colours).map((n) => [n, new RegExp(`[a-z]-${n}(?![\\w-])|var\\(--(?:color-)?${n}\\)|\\(--${n}\\)`)]),
  ...only(utilities).map((n) => [n, new RegExp(`(?<![\\w-])${n}(?![\\w-])`)]),
]

const imports = ["react", "react-dom", "lucide-react", "@/lib/utils"]
/** Things a component has no need for. Most of them wouldn't work on the site anyway. */
const banned = [
  [/\b(fetch|importScripts)\s*\(|\b(XMLHttpRequest|WebSocket|EventSource|RTCPeerConnection|sendBeacon)\b/, "talks to the network"],
  [/\beval\b|\bnew\s+Function\b|\bFunction\s*\(|\bconstructor\s*\[|\[\s*["'`]constructor/, "runs text as code"],
  [/\bimport\s*\(|\brequire\s*\(|\bimport\.meta\b|\bprocess\b\s*[.[]|\bglobalThis\b/, "loads code or reads the build"],
  [/dangerouslySetInnerHTML|\b(inner|outer)HTML\b|insertAdjacentHTML|document\.write|createContextualFragment/, "writes HTML by hand"],
  [/document\s*\.\s*cookie|\b(localStorage|sessionStorage|indexedDB|cookieStore|serviceWorker)\b/, "stores or reads data in the browser"],
  [/\b(window|self|top|parent)\s*\[|\bdocument\s*\[/, "hides which browser feature it uses"],
  [/\bwindow\s*\.\s*open\b|\blocation\s*\.\s*(assign|replace|href\s*=)|\blocation\s*=|\bpostMessage\b/, "sends people somewhere else"],
  [/\bclipboard\s*\.\s*read|\bgeolocation\b|\bgetUserMedia\b|\bgetDisplayMedia\b/, "asks for the clipboard, place, camera or microphone"],
  [/<\s*(iframe|script|object|embed|link|base|meta)\b|createElement\(\s*["'`](iframe|script|object|embed|link)/, "puts another page or script inside"],
  [/\batob\b|fromCharCode|fromCodePoint|\\x[2-7]|\\u(00|\{0*)[2-7][0-9a-f](?![0-9a-f])|(\\u.*){4}/i, "has text in a form people can't read"],
  [/(?:https?:)?\/\/(?!www\.w3\.org\/(?:2000\/svg|1999\/xhtml|1999\/xlink)\b)[a-z0-9-]+\.[a-z]{2,}/i, "holds a web address. Everything it needs has to be in the file"],
  [/@ts-(ignore|nocheck|expect-error)/, "switches a check off"],
]
/** Characters that look like nothing, or that make text read in another order. */
const hidden = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0e\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e0fff}]/u

function code(id, file, most) {
  const where = `community/${id}/${file}`
  const text = read(path.join(here, id, file))
  if (text.length > most) wrong(where, `is ${Math.ceil(text.length / 1024)} KB. The most is ${most / 1024} KB`)
  if (hidden.test(text)) wrong(where, "has characters people can't see")
  text.split("\n").forEach((line, i) => {
    if (line.length > 700) wrong(`${where}:${i + 1}`, "the line is over 700 characters. Send the code as you wrote it, not squeezed")
    for (const [find, why] of banned) if (find.test(line)) wrong(`${where}:${i + 1}`, why)
  })
  for (const [, from] of text.matchAll(/\b(?:import\b[^"'`;()]*|export\b[^"'`;()=]*\bfrom\s*)["'`]([^"'`]+)["'`]/g)) {
    if (imports.includes(from) || (file === "demo.tsx" && from === `./${id}`)) continue
    const own = from.match(/^@\/registry\/[a-z]+\/ui\/([a-z0-9-]+)$/)
    if (own && taken.has(own[1])) continue
    wrong(where, `imports "${from}". Allowed are ${imports.join(", ")} and Mottl's own components, such as @/registry/buttons/ui/button`)
  }
  return { where, text }
}

const links = new Map()
function submission(id) {
  const where = `community/${id}`
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id) || id.length > 32) return wrong(where, "name the folder in small letters with hyphens, such as folding-map")
  if (["submit", "contributors", "request", "registry", "theme", "mobile", "buttons", "inputs", "cards", "charts", "loaders", "menus", "avatars", "empty", "illustrations", "chat", "agentic", "community"].includes(id)) wrong(where, "Mottl uses this name for something else. Pick another")
  if (taken.has(id)) wrong(where, "Mottl already has a component with this name. Pick another")
  const wanted = ["about.json", "demo.tsx", `${id}.tsx`]
  const found = fs.readdirSync(path.join(here, id))
  for (const f of found) if (!wanted.includes(f)) wrong(`${where}/${f}`, `a component has only ${wanted.join(", ")}`)
  for (const f of wanted) {
    if (!found.includes(f)) wrong(where, `${f} is missing`)
    // A link could point at a file anywhere on the computer that builds the site.
    else if (!fs.lstatSync(path.join(here, id, f)).isFile()) wrong(`${where}/${f}`, "has to be a plain file")
  }
  if (!wanted.every((f) => found.includes(f) && fs.lstatSync(path.join(here, id, f)).isFile())) return

  let about
  try { about = JSON.parse(read(path.join(here, id, "about.json"))) } catch (e) { return wrong(`${where}/about.json`, `isn't valid JSON: ${e.message}`) }
  if (!about || typeof about !== "object" || Array.isArray(about)) return wrong(`${where}/about.json`, "has to look like the one in _template")
  const line = (key, value, least, most) => {
    const at = `${where}/about.json`
    if (typeof value !== "string" || value !== value.trim() || value.length < least || value.length > most) return wrong(at, `"${key}" has to be text of ${least} to ${most} characters`)
    // These words go into the prompt people paste into their agent, so they stay plain words.
    if (/[<>`{}\[\]\\|#*_\n\r\t]|:\/\/|www\./.test(key === "link" ? "" : value) || hidden.test(value)) wrong(at, `"${key}" has to be plain words, with no links or code`)
  }
  const template = JSON.parse(read(path.join(here, "_template/about.json")))
  const keys = (o, allowed, at) => Object.keys(o ?? {}).forEach((k) => allowed.includes(k) || wrong(`${where}/about.json`, `"${at}${k}" isn't used`))
  keys(about, Object.keys(template), "")
  keys(about.by, ["name", "link"], "by.")
  line("name", about.name, 2, 28)
  line("text", about.text, 20, 140)
  line("called", about.called, 3, 60)
  line("words", about.words, 3, 140)
  line("by.name", about.by?.name, 2, 40)
  const link = about.by?.link
  if (typeof link !== "string" || !/^https:\/\/(github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})|x\.com\/[A-Za-z0-9_]{1,15})$/.test(link)) wrong(`${where}/about.json`, '"by.link" has to be https://github.com/name or https://x.com/name')
  else {
    const was = links.get(link.toLowerCase())
    if (was && was.name !== about.by.name) wrong(`${where}/about.json`, `${link} is already here as "${was.name}", in community/${was.id}. Use the same name`)
    links.set(link.toLowerCase(), { name: about.by.name, id })
  }
  for (const [key, value] of Object.entries({ ...template, ...template.by })) if (key !== "by" && ({ ...about, ...about.by })[key] === value) wrong(`${where}/about.json`, `"${key}" still has the template's words`)

  const own = code(id, `${id}.tsx`, 24 * 1024)
  const demo = code(id, "demo.tsx", 16 * 1024)
  if (!own.text.startsWith('"use client"')) wrong(own.where, 'has to start with "use client"')
  if (!new RegExp(`export (?:function|const) ${pascal(id)}\\b`).test(own.text)) wrong(own.where, `has to export ${pascal(id)}`)
  if (!/export function Demo\(\)/.test(demo.text)) wrong(demo.where, "has to export function Demo()")
  if (!demo.text.includes(`"./${id}"`)) wrong(demo.where, `has to show the component from "./${id}"`)
  const moves = /animat|transition(?!-(?:colors|opacity|shadow|none))|requestAnimationFrame/
  if (moves.test(own.text) && !/motion-(reduce|safe)|prefers-reduced-motion/.test(own.text)) wrong(own.where, "moves, but doesn't respect the reduced motion setting. Use motion-reduce: or matchMedia")
  if (/outline-none/.test(own.text) && !/focus-visible|focus-within|focus:/.test(own.text)) wrong(own.where, "removes the focus outline and puts nothing in its place")
  for (const [name, find] of foreign) if (find.test(own.text)) wrong(own.where, `uses "${name}", which belongs to another package and wouldn't travel with it. The names you can use are in buttons/src/tokens.css`)
  return about
}

const abouts = asked.filter((id) => folders.includes(id)).map((id) => [id, submission(id)])

if (changed) {
  const files = read(changed).split("\n").filter(Boolean)
  const touched = new Set(files.map((f) => f.match(/^community\/([^_/][^/]*)\//)?.[1]).filter(Boolean))
  if (touched.size) {
    if (touched.size > 1) wrong("This pull request", `has ${touched.size} components: ${[...touched].join(", ")}. Send one at a time`)
    for (const f of files) if (![...touched].some((id) => f.startsWith(`community/${id}/`))) wrong(f, "a submission changes files in its own folder only")
  }
}

if (built) {
  const page = (file) => (fs.existsSync(path.join(built, file)) ? read(path.join(built, file)) : (wrong(file, "isn't in the finished site"), ""))
  const [list, map, all] = [page("llms.txt"), page("sitemap.xml"), page("community/index.html")]
  const safe = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;")
  for (const [id, about] of abouts) {
    if (!about) continue
    if (!page(`community/${id}/index.html`).includes(safe(about.by.name))) wrong(`community/${id}/`, "the page doesn't name its author")
    if (!page(`community/${id}.md`).includes(about.by.link)) wrong(`community/${id}.md`, "doesn't name its author")
    if (!list.includes(`community/${id}.md`)) wrong("llms.txt", `doesn't list ${id}`)
    if (!map.includes(`/community/${id}/`)) wrong("sitemap.xml", `doesn't list ${id}`)
    if (!all.includes(safe(about.by.link))) wrong("community/", `doesn't show ${about.by.name} as a contributor`)
  }
}

if (problems.length) {
  console.error(`${problems.length} to fix:\n\n${problems.map((p) => `- ${p}`).join("\n")}\n\n${GUIDE}`)
  process.exit(1)
}
console.log(asked.length ? `Fine: ${asked.join(", ")}` : "No community components yet. Nothing to check.")
