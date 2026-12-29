import * as React from "react"
import { createRoot } from "react-dom/client"

import { items } from "./catalog"
import "./index.css"

// The page for trying the package. ?only=basket shows one component by itself.
const only = new URLSearchParams(location.search).get("only")
document.documentElement.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches)

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <main className="mx-auto max-w-[72rem] px-4 pb-24 sm:px-6">
      {only ? null : (
        <header className="pb-10 pt-12 sm:pb-14 sm:pt-20">
          <h1 className="font-[Funnel_Display] text-5xl font-semibold tracking-[-0.02em] sm:text-7xl">Mottl Lab</h1>
          <p className="mt-4 max-w-[36rem] text-lg text-muted-foreground">Buttons, sliders and fields made of fur, magnetic liquid, glass and a black hole. Press them, pull them, stroke them.</p>
        </header>
      )}
      <div className="grid gap-x-5 gap-y-16 sm:gap-y-24 lg:grid-cols-2">
        {items.filter((s) => !only || s.id === only).map((s) => (
          <section key={s.id} id={s.id} className={s.half ? "flex min-w-0 flex-col [&>:first-child]:grow" : "min-w-0 lg:col-span-2"}>
            <s.Demo />
            {only ? null : (
              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 px-1">
                <h2 className="text-2xl font-semibold tracking-[-0.02em]">{s.name}</h2>
                <p className="text-sm text-muted-foreground">Uses {s.uses.join(" and ")}</p>
                <p className="basis-full text-muted-foreground"><span className="block max-w-[38rem]">{s.text}</span></p>
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  </React.StrictMode>,
)
