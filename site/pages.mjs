// The last step of `npm run build`: gives every page its own HTML file, with its text already in it.
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const out = path.resolve("dist")
// There is no screen here, so the parts that ask about one while drawing get a plain answer.
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
const blank = new Proxy(() => blank, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank), set: () => true })
globalThis.document = { documentElement: { dataset: {} }, createElement: () => ({ getContext: () => blank, toDataURL: () => "data:," }) }
process.env.NODE_ENV = "production"
const { pages, files, lost, SITE } = await import(path.resolve(".pages/pages.js"))

const safe = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")
const put = (page, find, text) => {
  if (!find.test(page)) throw new Error(`This page has no ${find}`)
  return page.replace(find, () => text)
}
// Counts visitors without cookies, and only on the real address. The id is public, it is not a password.
const umami = `<script defer src="https://cloud.umami.is/script.js" data-website-id="e3daa8d3-8b74-4035-b01f-2a5fceed163c" data-domains="mottl.js.org" data-exclude-hash="true"></script>`
const shell = fs.readFileSync(path.join(out, "index.html"), "utf8")
const write = (file, text) => {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true })
  fs.writeFileSync(path.join(out, file), text)
}

for (const { title, text, path: at, url, facts, html } of pages()) {
  const up = "../".repeat(at.split("/").length - 1) || "./"
  let page = shell
  page = put(page, /<title>.*?<\/title>/, `<title>${safe(title)}</title>\n    <link rel="canonical" href="${url}" />\n    <meta name="root" content="${up}" />\n    <script src="./theme.js"></script>\n    ${umami}${facts ? `\n    <script type="application/ld+json">${facts}</script>` : ""}`)
  page = put(page, /(?<=<meta name="description" content=")[^"]*/, safe(text))
  page = put(page, /(?<=<meta property="og:title" content=")[^"]*/, safe(title))
  page = put(page, /(?<=<meta property="og:description" content=")[^"]*/, safe(text))
  page = put(page, /(?<=<meta property="og:url" content=")[^"]*/, url)
  page = page.replaceAll(/(src|href)="\.\//g, `$1="${up}`)
  // Pictures and links are drawn from the top of the site. Going up from here also works where the site sits in a folder.
  const body = html.replaceAll(/(?<=["'(\s,]|&quot;|&#x27;)\/assets\//g, `${up}assets/`).replaceAll(/href="\/(?!\/)/g, `href="${up}`)
  if (/[^.]\/assets\/|file:\/\//.test(body)) throw new Error(`${at} has a picture it can't reach`)
  write(`${at}index.html`, put(page, /<div id="root"><\/div>/, `<div id="root">${body}</div>`))
}
for (const [file, text] of Object.entries(files())) write(file, text)
write("theme.js", `document.documentElement.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches)\n`)
// GitHub shows this for any address that isn't there, however deep, so it can't rely on files beside it.
{
  const { packs, mark } = lost()
  const font = (name) => `${SITE}assets/${fs.readdirSync(path.join(out, "assets")).find((file) => file.startsWith(name))}`
  let page = fs.readFileSync("lost.html", "utf8")
  page = put(page, /https:\/\/mottl\.js\.org\/FUNNEL/, font("funnel-display-latin-wght"))
  page = put(page, /https:\/\/mottl\.js\.org\/HANKEN/, font("hanken-grotesk-latin-wght"))
  page = put(page, /<!--MARK-->/, mark)
  page = put(page, /\/\*PACKS\*\/ \[\]/, JSON.stringify(packs).replaceAll("<", "\\u003c"))
  // The same rules as on the other pages. Its one script is in the page, so it is named here by its hash.
  const hash = createHash("sha256").update(page.match(/<script>([\s\S]*?)<\/script>/)[1]).digest("base64")
  const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'`
  write("404.html", put(page, /<meta charset="utf-8" \/>/, `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`))
}
fs.rmSync(".pages", { recursive: true })
