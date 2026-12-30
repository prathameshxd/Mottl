(() => {
  const q = new URLSearchParams(location.search)
  const say = []
  const live = new Set(); let made = 0
  const box = document.createElement("pre")
  box.setAttribute("aria-label","diag")
  box.style.cssText = "position:fixed;right:4px;bottom:4px;z-index:9999;margin:0;padding:4px 6px;background:#000c;color:#7f7;font:11px/1.3 monospace;max-width:45%;max-height:60px;overflow:hidden;white-space:pre-wrap;pointer-events:none"
  const show = () => { box.textContent = `gl made ${made} live ${[...live].filter(g=>!g.isContextLost()).length} fps ${fps} chunks ${performance.getEntriesByType("resource").filter(r=>/three|Rounded/.test(r.name)).length}\n${say.slice(-6).join("\n")}` }
  let fps = 0, n = 0, t0 = performance.now(), worst = 0, prev = t0
  const loop = (t) => { n++; worst = Math.max(worst, t - prev); prev = t; if (t - t0 > 1000) { fps = Math.round(n * 1000 / (t - t0)) + "/" + Math.round(worst) + "ms"; n = 0; worst = 0; t0 = t; show() } requestAnimationFrame(loop) }
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    if (/webgl/.test(kind) && q.has("nogl")) return null
    const c = get.call(this, kind, ...a)
    if (/webgl/.test(kind)) { if (!c) say.push(kind + " null"); else if (!live.has(c)) { live.add(c); made++ } }
    return c
  }
  const mm = window.matchMedia.bind(window)
  if (q.has("calm")) window.matchMedia = (s) => /reduced-motion/.test(s) ? { matches: true, addEventListener() {}, removeEventListener() {} } : mm(s)
  if (q.has("dark")) document.documentElement.dataset.theme = "dark"
  const err = console.error
  console.error = (...a) => { say.push(a.map(String).join(" ").slice(0, 400)); err(...a) }
  addEventListener("error", (e) => say.push("error " + e.message))
  addEventListener("unhandledrejection", (e) => say.push("rejected " + e.reason))
  addEventListener("DOMContentLoaded", () => { document.documentElement.append(box); requestAnimationFrame(loop)
    if (q.has("at")) { let k = 0; const go = () => { document.getElementById(q.get("at"))?.scrollIntoView({ block: "start", behavior: "instant" }); if (k++ < 12) setTimeout(go, 250) }; go() } })
})()
