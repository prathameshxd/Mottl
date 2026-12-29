import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Puts the script and styles inside index.html, so the site is one file.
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
        const code = file.code.replaceAll("</script", "<\\/script")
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

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), singleFile()],
  build: { assetsInlineLimit: 20_000_000, chunkSizeWarningLimit: 20_000 },
  server: { fs: { allow: [".."] } },
  resolve: {
    // Packages live beside the site and use the site's copy of these.
    dedupe: ["react", "react-dom", "lucide-react", "clsx", "tailwind-merge"],
    // Add a line here for each new package.
    alias: [
      { find: "@/registry/agentic", replacement: at("../agentic-components/registry/agentic") },
      { find: "@/registry/buttons", replacement: at("../buttons/registry/buttons") },
      { find: "@/registry/cards", replacement: at("../cards-carousels/registry/cards") },
      { find: "@/registry/charts", replacement: at("../charts-data/registry/charts") },
      { find: "@/registry/inputs", replacement: at("../inputs/registry/inputs") },
      { find: "@/registry/menus", replacement: at("../menus-popups/registry/menus") },
      { find: "@/registry/mobile", replacement: at("../mobile-components/registry/mobile") },
      { find: "@/registry/sections", replacement: at("../landing-sections/registry/sections") },
      { find: /^@\//, replacement: at("./") },
    ],
  },
})
