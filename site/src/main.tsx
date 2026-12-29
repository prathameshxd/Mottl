import { createRoot } from "react-dom/client"
import "@fontsource-variable/funnel-display/index.css"
import "@fontsource-variable/geist-mono/index.css"
import "@fontsource-variable/hanken-grotesk/index.css"
import "./index.css"
import { App } from "./app"

// The HTML already holds this page as text, for readers that don't run code. This replaces it with the live one.
createRoot(document.getElementById("root")!).render(<App />)
