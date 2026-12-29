import { createRoot } from "react-dom/client"

import { cn } from "@/lib/utils"
import { items } from "./catalog"
import "./index.css"

// A plain page for working on the package. The real showcase is the website.
document.documentElement.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches)

createRoot(document.getElementById("root")!).render(
  <main className="mx-auto grid max-w-[77.5rem] gap-x-5 gap-y-12 px-4 py-10 sm:px-6 lg:grid-cols-12">
    <h1 className="text-5xl font-semibold tracking-[-0.035em] lg:col-span-12">Cards and carousels</h1>
    {items.map((s) => (
      <section key={s.id} id={s.id} className={cn("flex min-w-0 flex-col", s.span)}>
        <s.Demo />
        <h2 className="mt-4 text-xl font-semibold">{s.name}</h2>
        <p className="text-muted-foreground">{s.text}</p>
      </section>
    ))}
  </main>,
)
