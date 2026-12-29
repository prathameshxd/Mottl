import { chromium, devices } from "playwright-core"
import assert from "node:assert/strict"

const url = process.env.URL ?? "http://localhost:4173/"
// ONLY="basket" runs the checks whose name contains it.
const only = process.env.ONLY
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
const results = []
const pc = { viewport: { width: 900, height: 760 } }
const phone = { ...devices["iPhone 13"], defaultBrowserType: undefined, deviceScaleFactor: 1 }
const still = { ...pc, reducedMotion: "reduce" }
const test = async (id, name, options, fn) => {
  if (only && !`${id} ${name}`.includes(only)) return
  const context = await browser.newContext(options)
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => m.type() === "error" && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()))
  try {
    await page.goto(`${url}?only=${id}`)
    await page.locator("[data-state=ready]").first().waitFor()
    await page.waitForTimeout(400)
    await fn(page)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "page scrolls sideways")
    assert.deepEqual(errors, [])
    results.push(`ok    ${id}: ${name}`)
  } catch (e) {
    results.push(`FAIL  ${id}: ${name}\n      ${String(e.message).split("\n").slice(0, 7).join("\n      ")}`)
  }
  await context.close()
}
// Drawing without a graphics card is slow, so things take longer here than on a real screen.
const until = async (page, fn, what, tries = 100) => {
  for (let i = 0; i < tries; i++) {
    if (await fn()) return
    await page.waitForTimeout(100)
  }
  assert.fail(what)
}

const count = (page, name) => page.getByLabel(`${name} in the basket`).innerText().then(Number, () => 0)
const all = [
  ["basket", "plus and minus, by keyboard too", pc, async (page) => {
    await page.getByLabel("Add one Cheese").click()
    assert.equal(await count(page, "Cheese"), 1)
    await page.getByLabel("Add one Cheese").press("Enter")
    assert.equal(await count(page, "Cheese"), 2)
    await page.getByLabel("Take out one Orange").press("Enter")
    assert.equal(await count(page, "Orange"), 2)
    for (let i = 0; i < 9; i++) await page.getByLabel("Add one Milk").click({ force: true })
    assert.equal(await count(page, "Milk"), 9)
    assert.equal(await page.getByLabel("Add one Milk").isDisabled(), true)
  }],
  ["basket", "pulling something out by hand takes one off", pc, async (page) => {
    const sum = async () => (await page.locator("output").allInnerTexts()).reduce((a, b) => a + Number(b), 0)
    const before = await sum()
    const b = await page.locator("canvas").boundingBox()
    // Feels its way over the basket until the pointer says there is something to grab.
    const host = page.locator("canvas").locator("..")
    let at
    search: for (let y = 0.5; y < 0.8; y += 0.05)
      for (let x = 0.36; x < 0.66; x += 0.03) {
        await page.mouse.move(b.x + b.width * x, b.y + b.height * y)
        if ((await host.evaluate((e) => e.style.cursor)) === "grab") {
          at = [b.x + b.width * x, b.y + b.height * y]
          break search
        }
      }
    assert.ok(at, "found nothing to grab")
    await page.mouse.down()
    await page.mouse.move(at[0], b.y + 60, { steps: 8 })
    await page.mouse.move(b.x + b.width - 30, b.y + 60, { steps: 8 })
    await page.waitForTimeout(1500)
    await page.mouse.up()
    await until(page, async () => (await sum()) === before - 1, "still in the basket")
  }],
  ["take-apart", "slider, parts and back", pc, async (page) => {
    const s = page.getByRole("slider")
    await s.focus()
    await page.keyboard.press("End")
    assert.equal(await s.inputValue(), "100")
    await page.getByRole("button", { name: "Iris" }).press("Enter")
    assert.match(await page.locator("[aria-live]").innerText(), /Nine blades/)
    await s.press("Home")
    assert.match(await page.locator("[aria-live]").innerText(), /Pull the slider/)
    await page.getByRole("button", { name: "Mount" }).press("Enter")
    assert.equal(await s.inputValue(), "100")
  }],
  ["balloon-text", "types, empties and comes back", pc, async (page) => {
    const words = page.getByLabel("Words to blow up")
    for (const t of ["Hi & bye 24", "नमस्ते", "", "Big sale"]) {
      await words.fill(t)
      await page.waitForTimeout(250)
    }
    assert.match(await page.locator("[data-slot=balloon-text]").innerText(), /Big sale/)
    const b = await page.locator("canvas").boundingBox()
    await page.mouse.click(b.x + b.width / 2 - 60, b.y + b.height / 2 - 60)
    await page.waitForTimeout(500)
  }],
  ["glass-button", "click and keyboard", pc, async (page) => {
    await page.getByRole("button", { name: "Save" }).click()
    await page.getByRole("button", { name: "Saved" }).press("Enter")
    assert.equal(await page.getByRole("button", { name: "Save", exact: true }).getAttribute("aria-pressed"), "false")
  }],
  ["mercury-button", "asks first, Escape goes back, focus follows", pc, async (page) => {
    const ask = page.getByRole("button", { name: "Delete project" })
    const focused = () => page.evaluate(() => document.activeElement.textContent)
    await ask.press("Enter")
    assert.equal(await focused(), "Keep")
    await page.keyboard.press("Escape")
    assert.equal(await focused(), "Delete project")
    await ask.click()
    await page.getByRole("button", { name: "Delete", exact: true }).click()
    assert.equal(await page.getByRole("status").innerText(), "Deleted")
    await until(page, () => ask.isVisible(), "never comes back")
  }],
  ["glass-switch", "click, drag and space each change it once", pc, async (page) => {
    const s = page.getByRole("switch", { name: "Night light" })
    const b = await page.locator("[data-slot=glass-switch]").nth(1).boundingBox()
    const y = b.y + b.height / 2
    await page.mouse.click(b.x + 20, y)
    assert.equal(await s.isChecked(), true)
    await page.mouse.move(b.x + b.width - 28, y)
    await page.mouse.down()
    await page.mouse.move(b.x + 20, y, { steps: 6 })
    await page.mouse.up()
    assert.equal(await s.isChecked(), false)
    await s.press("Space")
    assert.equal(await s.isChecked(), true)
  }],
  ["glass-slider", "drag and arrow keys", pc, async (page) => {
    const s = page.getByRole("slider")
    const b = await s.boundingBox()
    const at = (v) => b.x + 40 + (b.width - 80) * v
    await page.mouse.move(at(0.62), b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(at(0.2), b.y + b.height / 2, { steps: 6 })
    await page.mouse.up()
    assert.ok(Math.abs(Number(await s.inputValue()) - 20) <= 1, `landed on ${await s.inputValue()}`)
    const was = Number(await s.inputValue())
    await s.press("ArrowRight")
    assert.equal(Number(await s.inputValue()), was + 1)
  }],
  ["glass-tabs", "click, drag and arrow keys", pc, async (page) => {
    const tab = (name) => page.getByRole("radio", { name })
    const mid = async (name) => {
      const b = await page.locator("label", { hasText: name }).boundingBox()
      return [b.x + b.width / 2, b.y + b.height / 2]
    }
    await page.mouse.click(...(await mid("Year")))
    assert.equal(await tab("Year").isChecked(), true)
    await page.mouse.move(...(await mid("Year")))
    await page.mouse.down()
    await page.mouse.move(...(await mid("Day")), { steps: 8 })
    await page.mouse.up()
    assert.equal(await tab("Day").isChecked(), true)
    await tab("Day").press("ArrowRight")
    assert.equal(await tab("Week").isChecked(), true)
  }],
  ["crystal-dial", "turning by hand and by keyboard", pc, async (page) => {
    const s = page.getByRole("slider")
    const now = async () => Number(await s.getAttribute("aria-valuenow"))
    const b = await s.boundingBox()
    const at = (a) => [b.x + b.width / 2 + Math.cos(a) * 60, b.y + b.height / 2 + Math.sin(a) * 60]
    await page.mouse.move(...at(-1.5))
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(...at(-1.5 - i * 0.1))
    await page.mouse.up()
    // 0.8 of a radian is 17 of the 100 steps.
    assert.ok(Math.abs((await now()) - 47) <= 1, `landed on ${await now()}`)
    await s.press("End")
    assert.equal(await now(), 100)
    await s.press("ArrowRight")
    assert.equal(await now(), 100)
  }],
]
for (const id of ["glass-button", "mercury-button", "crystal-dial", "glass-tabs", "glass-switch", "glass-slider", "basket", "take-apart", "balloon-text"]) {
  all.push([id, "small phone and reduced motion", { ...phone, viewport: { width: 360, height: 700 }, reducedMotion: "reduce" }, async () => {}])
  all.push([id, "a finger moving down over it scrolls the page", phone, async (page) => {
    await page.evaluate(() => document.body.style.setProperty("padding-bottom", "900px"))
    const cdp = await page.context().newCDPSession(page)
    const b = await page.locator("canvas").first().boundingBox()
    // Near the edge, where there is nothing to pick up.
    const x = b.x + 14
    const touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x, y }] : [] })
    const y = b.y + b.height * 0.6
    await touch("touchStart", y)
    for (let i = 1; i < 16; i++) {
      await touch("touchMove", y - i * 10)
      await page.waitForTimeout(16)
    }
    await touch("touchEnd")
    await until(page, () => page.evaluate(() => scrollY > 50), "blocks scrolling")
  }])
}
// Three at a time.
await Promise.all([0, 1, 2].map(async (n) => {
  for (let i = n; i < all.length; i += 3) await test(...all[i])
}))
console.log(results.sort().join("\n"))
await browser.close()
if (results.some((r) => r.startsWith("FAIL"))) process.exit(1)
