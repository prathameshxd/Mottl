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
  ["holo-card", "tap, flick and Enter turn it over", pc, async (page) => {
    const card = page.getByRole("button", { name: /Turn the card over/ })
    const back = () => card.getAttribute("aria-pressed")
    const b = await page.locator("canvas").boundingBox()
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    await until(page, async () => (await back()) === "true", "a tap does nothing")
    await card.press("Enter")
    assert.equal(await back(), "false")
    await page.waitForTimeout(1500)
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width * 0.3 + 270, b.y + b.height / 2, { steps: 8 })
    await page.waitForTimeout(600)
    await page.mouse.up()
    assert.equal(await back(), "true")
  }],
  ["unbox-card", "opens and closes, by keyboard too", pc, async (page) => {
    const box = page.getByRole("button", { name: /in its box/ })
    const b = await page.locator("canvas").boundingBox()
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    await until(page, async () => (await box.getAttribute("aria-expanded")) === "true", "a tap does nothing")
    assert.equal(await page.getByRole("listitem").count(), 4)
    await box.press("Enter")
    assert.equal(await box.getAttribute("aria-expanded"), "false")
    // Pulling turns it round and does not open it.
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width / 2 + 120, b.y + b.height / 2, { steps: 5 })
    await page.mouse.up()
    assert.equal(await box.getAttribute("aria-expanded"), "false")
  }],
  ["cloth-ticket", "tears by hand and by keyboard", pc, async (page) => {
    const torn = () => page.locator("[data-slot=cloth-ticket]").getAttribute("data-torn")
    const b = await page.locator("canvas").boundingBox()
    const at = [b.x + b.width / 2 + 80, b.y + b.height * 0.86]
    // A light touch must not rip it.
    await page.mouse.move(...at)
    await page.mouse.down()
    await page.mouse.move(at[0] - 12, at[1] + 4, { steps: 3 })
    await page.waitForTimeout(500)
    await page.mouse.up()
    await page.waitForTimeout(800)
    assert.equal(await torn(), "false")
    await page.mouse.move(...at)
    await page.mouse.down()
    for (let i = 1; i <= 30; i++) {
      await page.mouse.move(at[0] - i * 11, at[1] + i * 3)
      await page.waitForTimeout(80)
    }
    await until(page, async () => (await torn()) === "true", "does not tear")
    await page.mouse.up()
    await page.getByRole("button", { name: "New ticket" }).click()
    assert.equal(await torn(), "false")
    await page.getByRole("button", { name: "Tear off the stub" }).press("Enter")
    await until(page, async () => (await torn()) === "true", "the keyboard does not tear it", 200)
  }],
  ["liquid-text", "is a real heading, and moves", pc, async (page) => {
    assert.equal(await page.getByRole("heading", { name: "Stay liquid" }).count(), 1)
    const look = () => page.locator("canvas").evaluate((c) => c.toDataURL().length)
    const first = await look()
    await page.locator("canvas").click()
    await until(page, async () => (await look()) !== first, "stands still")
  }],
  ["crumble-text", "breaks where you poke it and comes back", pc, async (page) => {
    assert.equal(await page.getByRole("heading", { name: "Fragile" }).count(), 1)
    const look = () => page.locator("canvas").evaluate((c) => c.toDataURL())
    const rests = async () => {
      const a = await look()
      await page.waitForTimeout(700)
      return a === (await look())
    }
    await until(page, rests, "never finishes building", 30)
    const whole = await look()
    const host = page.locator("canvas").locator("..")
    const b = await page.locator("canvas").boundingBox()
    let hit = false
    for (let y = 0.3; y < 0.8 && !hit; y += 0.06) {
      await page.mouse.move(b.x + b.width * 0.18, b.y + b.height * y)
      await page.waitForTimeout(60)
      hit = (await host.evaluate((e) => e.style.cursor)) === "pointer"
    }
    assert.equal(hit, true, "no letter found")
    await page.mouse.down()
    await page.mouse.up()
    await until(page, async () => (await look()) !== whole, "does not break")
    await until(page, rests, "never comes back", 30)
    assert.equal(await look(), whole)
  }],
  ...["ribbon", "pillow", "shatter", "cube"].map((n) => [`${n}-carousel`, "swipe, keys, and round the end", pc, async (page) => {
    const now = () => page.locator("section[aria-roledescription] [aria-hidden=true].text-lg").innerText()
    const last = (await now()).split("/")[1]
    const b = await page.locator("canvas").boundingBox()
    const swipe = async (from, to) => {
      await page.mouse.move(b.x + b.width * from, b.y + b.height * 0.4)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width * to, b.y + b.height * 0.4, { steps: 6 })
      await page.waitForTimeout(500)
      await page.mouse.up()
    }
    await swipe(0.65, 0.35)
    await until(page, async () => (await now()) === `2/${last}`, `swipe left gives ${await now()}`)
    await page.waitForTimeout(700)
    await swipe(0.35, 0.65)
    await until(page, async () => (await now()) === `1/${last}`, `swipe right gives ${await now()}`)
    await page.getByRole("group").first().press("ArrowLeft")
    assert.equal(await now(), `${last}/${last}`)
    await page.getByRole("button", { name: "Next picture" }).press("Enter")
    assert.equal(await now(), `1/${last}`)
  }]),
  ...["domino", "twist", "stairs", "mercury", "jelly"].map((n) => [`${n}-loader`, "says it is loading, and moves", pc, async (page) => {
    assert.equal(await page.getByRole("status").innerText(), "Loading")
    const look = () => page.locator("canvas").evaluate((c) => c.toDataURL().length)
    const first = await look()
    await until(page, async () => (await look()) !== first, "stands still")
  }]),
  ["fill-loader", "tells the number", pc, async (page) => {
    const bar = page.getByRole("progressbar", { name: "Uploading" })
    const first = await bar.getAttribute("aria-valuenow")
    await until(page, async () => (await bar.getAttribute("aria-valuenow")) !== first, "never moves on")
  }],
]
for (const id of ["holo-card", "unbox-card", "cloth-ticket", "liquid-text", "crumble-text", "ribbon-carousel", "pillow-carousel", "shatter-carousel", "cube-carousel", "domino-loader", "twist-loader", "stairs-loader", "mercury-loader", "jelly-loader", "fill-loader", "glass-tabs", "glass-switch", "glass-slider", "basket", "take-apart", "balloon-text"]) {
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
