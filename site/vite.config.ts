import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))

/**
 * What the page may load: its own files, and Umami, which counts visitors. Code that gets in some other way
 * can't run and can't send anything out. A new outside service has to be added here first.
 */
const policy = [
  "default-src 'none'",
  "script-src 'self' https://cloud.umami.is/script.js",
  // Some components carry their own <style>, so styles may be inline.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://gateway.umami.is",
  "base-uri 'none'",
  "form-action 'none'",
  "upgrade-insecure-requests",
].join("; ")

/**
 * For the preview of a pull request (PREVIEW=1). Its scripts are inside the page, and it can't reach anything at all,
 * because it holds code nobody has read yet.
 */
const previewPolicy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'"

// Only in the build that goes live: the dev server needs inline scripts.
const contentPolicy = (content: string): Plugin => ({
  name: "content-policy",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content }, injectTo: "head-prepend" }],
})

// `npm run build:one` puts everything inside index.html, for a preview that is a single file.
const singleFile = (): Plugin => ({
  name: "single-file",
  enforce: "post",
  generateBundle(_, bundle) {
    const html = bundle["index.html"]
    if (html?.type !== "asset") return
    let page = String(html.source)
    for (const [name, file] of Object.entries(bundle)) {
      if (name.endsWith(".js") && file.type === "chunk") {
        page = page.replace(new RegExp(`<script[^>]*${name}[^>]*></script>`), "")
        // Everything is here already, so there is nothing to fetch ahead of an import().
        const code = file.code.replaceAll("</script", "<\\/script").replace(/__VITE_PRELOAD__\w*/g, "void 0")
        page = page.replace("</body>", () => `<script type="module">${code}</script></body>`)
        delete bundle[name]
      } else if (name.endsWith(".css") && file.type === "asset") {
        const css = String(file.source)
        page = page.replace(new RegExp(`<link[^>]*${name}[^>]*>`), () => `<style>${css}</style>`)
        delete bundle[name]
      }
    }
    html.source = page
  },
})

export default defineConfig(({ mode, isSsrBuild }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), ...(mode === "one" ? [singleFile(), ...(process.env.PREVIEW ? [contentPolicy(previewPolicy)] : [])] : [contentPolicy(policy)])],
  build: { assetsInlineLimit: mode === "one" ? 20_000_000 : 0, chunkSizeWarningLimit: 20_000,
    // React and the like change rarely, so returning visitors keep them. Three.js is big and only three carousels use it,
    // so it stays in files of its own, which load when one of those comes near the screen. GSAP is for six buttons, in the same way.
    ...(mode === "one" ? { rolldownOptions: { output: { codeSplitting: false } } } : isSsrBuild ? {} : { rolldownOptions: { output: { manualChunks: (id: string) => (/node_modules\/(three|gsap)\//.test(id) ? undefined : id.includes("node_modules") ? "vendor" : id.includes("?raw") ? "sources" : undefined) } } }) },
  server: { fs: { allow: [".."] } },
  resolve: {
    // Packages live beside the site and use the site's copy of these.
    dedupe: ["react", "react-dom", "lucide-react", "clsx", "tailwind-merge", "three", "gsap"],
    // Add a line here for each new package.
    alias: [
      // Packages carry the same file twice when both need it. The page needs only one of them.
      { find: /^@\/registry\/(?:menus|loaders)\/hooks\/(shader|use-glass)$/, replacement: at("../inputs/registry/inputs/hooks/$1.ts") },
      { find: "@/registry/agentic", replacement: at("../agentic-components/registry/agentic") },
      { find: "@/registry/avatars", replacement: at("../avatars/registry/avatars") },
      { find: "@/registry/empty", replacement: at("../empty-states/registry/empty") },
      { find: "@/registry/illustrations", replacement: at("../illustrations/registry/illustrations") },
      { find: "@/registry/chat", replacement: at("../chat/registry/chat") },
      { find: "@/registry/buttons", replacement: at("../buttons/registry/buttons") },
      { find: "@/registry/cards", replacement: at("../cards-carousels/registry/cards") },
      { find: "@/registry/charts", replacement: at("../charts-data/registry/charts") },
      { find: "@/registry/inputs", replacement: at("../inputs/registry/inputs") },
      { find: "@/registry/loaders", replacement: at("../loaders/registry/loaders") },
      { find: "@/registry/menus", replacement: at("../menus-popups/registry/menus") },
      { find: "@/registry/mobile", replacement: at("../mobile-components/registry/mobile") },
      { find: /^@\//, replacement: at("./") },
    ],
  },
}))
