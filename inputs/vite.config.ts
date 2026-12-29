import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

// Puts the script and styles inside index.html, so the showcase is one file.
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
  build: { assetsInlineLimit: 1e7 },
  plugins: [react(), tailwindcss(), singleFile()],
  // The demos borrow sample photos, Bank card and Rolling number from the packages beside this one.
  server: { fs: { allow: [".."] } },
  resolve: {
    dedupe: ["react", "react-dom", "lucide-react", "clsx", "tailwind-merge"],
    alias: [
      { find: "@/registry/buttons", replacement: fileURLToPath(new URL("../buttons/registry/buttons", import.meta.url)) },
      { find: "@/registry/cards", replacement: fileURLToPath(new URL("../cards-carousels/registry/cards", import.meta.url)) },
      { find: /^@\//, replacement: fileURLToPath(new URL("./", import.meta.url)) },
    ],
  },
})
