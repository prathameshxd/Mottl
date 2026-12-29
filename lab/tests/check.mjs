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
    await page.locator("[data-state=ready]").waitFor()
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
  ["quick-change", "the last pick wins, even when picked in a hurry", pc, async (page) => {
    const box = page.locator("[data-slot=quick-change]")
    const room = () => box.evaluate((e) => getComputedStyle(e).backgroundColor)
    const first = await room()
    await page.getByLabel("Moss velvet").check({ force: true })
    await page.getByLabel("Deckchair stripe").check({ force: true })
    assert.match(await box.innerText(), /Deckchair stripe/)
    await until(page, async () => (await room()) !== first, "the room never changed")
    await until(page, async () => (await room()) === "rgb(255, 210, 77)", "ended on another room", 300)
  }],
  ["quick-change", "arrow keys pick a fabric", still, async (page) => {
    await page.getByLabel("Oat bouclé").focus()
    await page.keyboard.press("ArrowRight")
    await until(page, () => page.locator("[data-slot=quick-change]").evaluate((e) => getComputedStyle(e).backgroundColor === "rgb(185, 211, 155)"), "no velvet")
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
  ["marble-poll", "hides the results, then adds up to 100", pc, async (page) => {
    const poll = page.locator("[data-slot=marble-poll]")
    assert.match(await poll.innerText(), /Drop in your marble/)
    assert.doesNotMatch(await page.getByRole("radio").first().evaluate((e) => e.parentElement.textContent), /per cent/)
    await page.getByRole("radio", { name: /Light mode/ }).check({ force: true })
    const parts = async () => (await page.getByRole("radio").evaluateAll((all) => all.map((e) => Number(e.parentElement.textContent.match(/(\d+) per cent/)[1]))))
    assert.equal((await parts()).reduce((a, b) => a + b), 100)
    await page.keyboard.press("ArrowRight")
    assert.equal(await page.getByRole("radio", { name: /system/ }).isChecked(), true)
    assert.equal((await parts()).reduce((a, b) => a + b), 100)
  }],
]
for (const id of ["basket", "quick-change", "take-apart", "balloon-text", "marble-poll"]) {
  all.push([id, "small phone and reduced motion", { ...phone, viewport: { width: 360, height: 700 }, reducedMotion: "reduce" }, async () => {}])
  all.push([id, "a finger moving down over it scrolls the page", phone, async (page) => {
    await page.evaluate(() => document.body.style.setProperty("padding-bottom", "900px"))
    const cdp = await page.context().newCDPSession(page)
    const b = await page.locator("canvas").boundingBox()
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
