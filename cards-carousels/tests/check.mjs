import { chromium, devices } from "playwright-core"
import assert from "node:assert/strict"
const url = process.env.URL ?? "http://localhost:4173/"
const shots = process.env.SHOTS ?? "/tmp/shots"
// ONLY="wallet" runs the checks whose name contains it. PART=1/3 runs every third one.
const only = process.env.ONLY
const [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number)
let count = 0
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" })
const results = []
const pc = { viewport: { width: 1360, height: 900 } }
const phone = { ...devices["iPhone 13"], defaultBrowserType: undefined }
const test = async (name, options, fn) => {
  if (only && !name.includes(only)) return
  if (count++ % parts !== part - 1) return
  const context = await browser.newContext(options)
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => m.type() === "error" && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()))
  try {
    await page.goto(url)
    await page.locator("section").first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await fn(page, (id) => page.locator(`#${id}`))
    assert.deepEqual(errors, [])
    results.push(`ok    ${name}`)
  } catch (e) {
    results.push(`FAIL  ${name}\n      ${String(e.message).split("\n").slice(0, 7).join("\n      ")}`)
  }
  await context.close()
}
const wait = (page, ms) => page.waitForTimeout(ms)
const shot = (loc, name) => loc.screenshot({ path: `${shots}/${name}.png` })
const middle = async (loc) => {
  await loc.scrollIntoViewIfNeeded()
  const b = await loc.boundingBox()
  return [b.x + b.width / 2, b.y + b.height / 2]
}
const focused = (page) => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent)

for (const [name, opts] of [["pc", pc], ["pane", { viewport: { width: 700, height: 800 } }], ["phone", phone], ["small", { ...phone, viewport: { width: 360, height: 700 } }]])
  for (const colorScheme of ["light", "dark"])
    await test(`${name} ${colorScheme} renders and fits`, { ...opts, colorScheme }, async (page) => {
      await wait(page, 700)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "page scrolls sideways")
      await page.screenshot({ path: `${shots}/cards-${name}-${colorScheme}.png`, fullPage: true })
    })

await test("expand card: opens, traps focus, Escape returns", pc, async (page, at) => {
  const c = at("expand-card").getByRole("button", { name: /Red wall/ })
  await c.click()
  await wait(page, 170)
  await page.screenshot({ path: `${shots}/expand-mid.png` })
  await wait(page, 800)
  await page.screenshot({ path: `${shots}/expand-open.png` })
  const d = page.getByRole("dialog", { name: "Red wall" })
  await d.getByRole("button", { name: /Add to bag/ }).focus()
  await page.keyboard.press("Escape")
  await d.waitFor({ state: "detached" })
  assert.match(await focused(page), /Red wall/)
})
await test("expand card on a phone", phone, async (page, at) => {
  await at("expand-card").getByRole("button", { name: /Small in the frame/ }).tap()
  await wait(page, 1000)
  await page.screenshot({ path: `${shots}/expand-phone.png` })
  await page.getByRole("button", { name: "Close" }).tap()
  await page.getByRole("dialog", { name: "Small in the frame" }).waitFor({ state: "detached" })
})
await test("tilt card: leans and rests", pc, async (page, at) => {
  const t = at("tilt-card").locator("[data-slot=tilt-card]")
  const [x, y] = await middle(t)
  await page.mouse.move(x + 100, y - 60, { steps: 4 })
  await wait(page, 300)
  assert.match(await t.evaluate((e) => e.style.transform), /rotateY/)
  await shot(at("tilt-card"), "tilt")
  await page.mouse.move(5, 300)
  assert.equal(await t.evaluate((e) => e.style.transform), "")
})
await test("swipe deck: throw, buttons, undo, empty", pc, async (page, at) => {
  const d = at("swipe-deck")
  const status = d.locator("[role=status]")
  const [x, y] = await middle(d.locator("[data-slot=swipe-deck] > div").first())
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 130, y + 10, { steps: 8 })
  await shot(d, "swipe-mid")
  await page.mouse.up()
  assert.match(await status.textContent(), /2 of 5/)
  await d.getByRole("button", { name: "Undo" }).click()
  assert.match(await status.textContent(), /Wide stripes. 1 of 5/)
  for (let i = 0; i < 5; i++) await d.getByRole("button", { name: i % 2 ? "Skip" : "Keep" }).click()
  await d.getByText("You kept 3").waitFor()
  await wait(page, 700)
  await shot(d, "swipe-empty")
})
await test("wallet: jumps out, swaps, goes back", pc, async (page, at) => {
  const w = at("wallet")
  const card = (name) => w.getByRole("button", { name })
  const pressed = (name) => card(name).getAttribute("aria-pressed")
  await card(/Ember/).click({ position: { x: 60, y: 14 } })
  await wait(page, 250)
  await shot(w, "wallet-mid")
  await wait(page, 900)
  await shot(w, "wallet-out")
  assert.equal(await pressed(/Ember/), "true")
  await card(/Opaline/).click({ position: { x: 60, y: 5 } })
  assert.equal(await pressed(/Opaline/), "true")
  assert.equal(await pressed(/Ember/), "false")
  await page.keyboard.press("Escape")
  assert.equal(await pressed(/Opaline/), "false")
})
await test("bank card: materials and back", pc, async (page, at) => {
  const b = at("bank-card")
  for (const m of ["Titanium", "Matte", "Foil"]) {
    await b.getByText(m, { exact: true }).click()
    await shot(b, `bank-${m}`)
  }
  await b.getByRole("button", { name: "Turn over" }).click()
  await wait(page, 1100)
  await shot(b, "bank-back")
})
await test("spread: opens another", pc, async (page, at) => {
  await at("spread").getByRole("button", { name: "Brown wall" }).click()
  await wait(page, 1100)
  await shot(at("spread"), "spread")
})
await test("spread: drag, arrow keys and folds that fill the width", pc, async (page, at) => {
  const s = at("spread").locator("[data-slot=spread]")
  const open = () => s.locator("button[aria-pressed=true]").getAttribute("aria-label")
  await s.scrollIntoViewIfNeeded()
  await wait(page, 1800)
  const b = await s.boundingBox()
  await page.mouse.move(b.x + b.width * 0.6, b.y + 200)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width * 0.18, b.y + 204, { steps: 12 })
  await wait(page, 150)
  await shot(at("spread"), "spread-drag")
  await page.mouse.up()
  assert.equal(await open(), "Late grapes")
  await s.getByRole("button", { name: "Late grapes" }).focus()
  await page.keyboard.press("ArrowLeft")
  await page.keyboard.press("ArrowLeft")
  assert.equal(await open(), "Blurred step")
  assert.equal(await focused(page), "Blurred step")
  await page.mouse.move(5, 5)
  await wait(page, 2500)
  const wide = await s.locator("button").evaluateAll((all) => all.reduce((n, e) => n + e.getBoundingClientRect().width, 0))
  assert.ok(Math.abs(wide - b.width) < 2, `${wide} of ${b.width}`)
})
await test("reduced motion: everything still works", { ...pc, reducedMotion: "reduce" }, async (page, at) => {
  await at("wallet").getByRole("button", { name: /Ember/ }).click({ position: { x: 60, y: 14 } })
  await wait(page, 200)
  assert.equal(await at("wallet").getByRole("button", { name: /Ember/ }).getAttribute("aria-pressed"), "true")
  await at("expand-card").getByRole("button", { name: /Red wall/ }).click()
  await page.keyboard.press("Escape")
  await page.getByRole("dialog", { name: "Red wall" }).waitFor({ state: "detached" })
})
console.log(results.join("\n"))
await browser.close()
if (results.some((r) => r.startsWith("FAIL"))) process.exit(1)
