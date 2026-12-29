// The last step of `npm run build`: gives every page its own HTML file, with its text already in it.
import fs from "node:fs"
import path from "node:path"

const out = path.resolve("dist")
// There is no screen here, so the parts that ask about one while drawing get a plain answer.
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
const blank = new Proxy(() => blank, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank), set: () => true })
globalThis.document = { documentElement: { dataset: {} }, createElement: () => ({ getContext: () => blank, toDataURL: () => "data:," }) }
process.env.NODE_ENV = "production"
const { pages, files, SITE } = await import(path.resolve(".pages/pages.js"))

const safe = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")
const put = (page, find, text) => {
  if (!find.test(page)) throw new Error(`index.html has no ${find}`)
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
write("404.html", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Nothing here: Mottl</title>
    <meta name="robots" content="noindex" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { margin: 0; min-height: 100svh; display: grid; place-content: center; justify-items: center; gap: 2rem; padding: 1.5rem; box-sizing: border-box; background: #155eef; color: #fff; font: 600 1.125rem/1.3 "Hanken Grotesk", ui-sans-serif, system-ui, sans-serif; text-align: center; }
      h1 { margin: 0; font-size: clamp(2.75rem, 11vw, 6rem); line-height: 0.95; letter-spacing: -0.04em; max-width: 10ch; }
      a { background: #fff; color: #0a0a0a; padding: 1rem 1.75rem; border-radius: 99px; text-decoration: none; }
      a:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
    </style>
  </head>
  <body>
    <h1>This page wandered off</h1>
    <a href="${SITE}components/">See every component</a>
  </body>
</html>
`)
fs.rmSync(".pages", { recursive: true })
