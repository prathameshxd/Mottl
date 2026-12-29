import { chromium, devices } from "playwright-core"
import assert from "node:assert/strict"
const url = process.env.URL ?? "http://localhost:4173/"
// ONLY="voices" runs the checks whose name contains it.
const only = process.env.ONLY
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" })
const pc = { viewport: { width: 1240, height: 860 } }
const phone = { ...devices["iPhone 13"], defaultBrowserType: undefined }
const calm = { ...pc, reducedMotion: "reduce" }
const tests = []
const test = (name, options, fn) => (!only || name.includes(only)) && tests.push({ name, options, fn })
const wait = (page, ms) => page.waitForTimeout(ms)
const top = async (page, id, more = 0) => {
  await page.evaluate(([id, more]) => scrollTo(0, document.getElementById(id).getBoundingClientRect().top + scrollY + more), [id, more])
  await wait(page, 500)
}

for (const [name, opts] of [["pc", pc], ["pane", { viewport: { width: 760, height: 800 } }], ["phone", phone], ["small", { ...phone, viewport: { width: 320, height: 640 } }]])
  test(`${name} fits`, opts, async (page) => {
    await wait(page, 500)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "page scrolls sideways")
    // Nothing with words may be cut off at the side of its section.
    const cut = await page.evaluate(() => [...document.querySelectorAll("section section :is(h3, h4, p, label, input, blockquote), footer :is(p, a)")].filter((e) => {
      if (e.closest("[inert], [aria-hidden=true]") || e.closest(".sr-only")) return false
      const b = e.getBoundingClientRect()
      const s = e.closest("section, footer").getBoundingClientRect()
      return b.width > 2 && (b.left < s.left - 1 || b.right > s.right + 1)
    }).map((e) => e.textContent.slice(0, 40)))
    assert.deepEqual(cut, [])
  })

test("sentence hero: pointer, keyboard, send, change", pc, async (page, at) => {
  const s = at("sentence-hero")
  const day = s.getByRole("combobox", { name: "Day" })
  await day.click()
  await page.getByRole("option", { name: "Sunday" }).click()
  assert.match(await day.textContent(), /Sunday/)
  await day.focus()
  await page.keyboard.press("ArrowUp")
  assert.match(await day.textContent(), /Saturday/)
  await page.keyboard.press("Enter")
  assert.equal(await day.getAttribute("aria-expanded"), "true")
  await page.keyboard.press("Escape")
  assert.equal(await day.getAttribute("aria-expanded"), "false")
  const height = (await s.boundingBox()).height
  await s.getByRole("button", { name: "Book for two" }).click()
  await s.getByText("See you Saturday at 19:30.").waitFor()
  assert.equal((await s.boundingBox()).height, height)
  await s.getByRole("button", { name: "Change it" }).click()
  await day.waitFor()
})
test("opening hero: opens over the whole stage", pc, async (page) => {
  const shape = () => page.evaluate(() => [...document.querySelectorAll("#opening-hero [style*=clip-path]")].map((e) => e.style.clipPath)[0])
  await top(page, "opening-hero")
  assert.match(await shape(), /inset\((?!0px)/)
  await top(page, "opening-hero", 860 * 1.2)
  assert.match(await shape(), /inset\(0px/)
  assert.ok(await page.locator("#opening-hero [data-open]").count())
})
test("site header: top, pill, back up", pc, async (page, at) => {
  const s = at("site-header")
  const view = s.getByRole("region")
  assert.ok(await s.getByRole("navigation").getByRole("link", { name: "Workshop", includeHidden: true }).isVisible())
  await top(page, "site-header")
  await page.mouse.move(600, 500)
  await view.evaluate((e) => e.scrollTo(0, 1250))
  await wait(page, 900)
  await s.getByRole("button", { name: /You are at Workshop/ }).waitFor()
  assert.equal(await s.getByRole("navigation").getByRole("link", { name: "Workshop", includeHidden: true }).isVisible(), false)
  await view.evaluate((e) => e.scrollBy(0, -120))
  await wait(page, 500)
  assert.ok(await s.getByRole("navigation").getByRole("link", { name: "Workshop", includeHidden: true }).isVisible())
})
test("site header: phone menu", phone, async (page, at) => {
  const s = at("site-header")
  await s.getByRole("button", { name: "Open the menu" }).tap()
  await wait(page, 600)
  assert.ok(await s.getByRole("link", { name: "Repairs" }).isVisible())
  await page.keyboard.press("Escape")
  await wait(page, 100)
  assert.equal(await s.locator("[inert] a").count(), 3)
  await s.getByRole("button", { name: "Open the menu" }).tap()
  await s.getByRole("link", { name: "Repairs" }).tap()
  await s.getByRole("button", { name: /You are at Repairs/ }).waitFor()
  assert.equal(new URL(page.url()).hash, "")
})
test("logo story: point and arrow keys", pc, async (page, at) => {
  const s = at("logo-story")
  await s.getByRole("radio", { name: "Olmo" }).hover()
  assert.match(await s.getByRole("heading", { level: 3 }).textContent(), /Olmo finds/)
  await s.getByRole("radio", { name: "Olmo" }).click()
  await page.keyboard.press("ArrowRight")
  assert.match(await s.getByRole("heading", { level: 3 }).textContent(), /Brask/)
})
test("feature board: swap, then use", pc, async (page, at) => {
  const s = at("feature-board")
  await s.getByRole("button", { name: /Try: Try it in/ }).click()
  await wait(page, 900)
  await s.getByRole("button", { name: "Moss" }).click()
  await s.getByRole("heading", { name: "Try it in moss" }).waitFor()
  await s.getByRole("button", { name: "Try: Drag it brighter" }).click()
  await wait(page, 900)
  await s.getByRole("slider", { name: "Brightness" }).fill("30")
  await s.getByText("30%").waitFor()
})
test("steps path: wakes with the scroll", pc, async (page) => {
  const drawn = () => page.evaluate(() => { const p = document.querySelector("#steps-path svg path"); return 1 - parseFloat(p.style.strokeDashoffset) / parseFloat(p.style.strokeDasharray) })
  await top(page, "steps-path")
  await wait(page, 500)
  const before = await drawn()
  await top(page, "steps-path", 1500)
  await wait(page, 700)
  assert.ok((await drawn()) > before + 0.3)
})
test("crossed out: scrolls, and a tap puts it back", pc, async (page, at) => {
  await top(page, "crossed-out", 200)
  await wait(page, 700)
  const line = at("crossed-out").getByRole("button", { name: /Forty people/ })
  assert.equal(await line.getAttribute("aria-pressed"), "true")
  await line.click()
  assert.equal(await line.getAttribute("aria-pressed"), "false")
  await page.mouse.wheel(0, 60)
  await wait(page, 400)
  assert.equal(await line.getAttribute("aria-pressed"), "false")
})
test("pricing scale: the plan follows the size", pc, async (page, at) => {
  const s = at("pricing-scale")
  await s.getByRole("slider").fill("3")
  assert.ok(await s.getByRole("button", { name: "Start free" }).isVisible())
  await s.getByRole("slider").fill("40")
  await s.getByText("Takes up to 25 people").waitFor()
  await s.getByText("$320", { exact: true }).waitFor()
  await s.getByText("Monthly", { exact: true }).click()
  await s.getByText("$400", { exact: true }).waitFor()
})
test("voices: next, name, flick", phone, async (page, at) => {
  const s = at("voices")
  await s.getByRole("button", { name: "Next" }).tap()
  assert.equal(await s.getByRole("button", { name: /Emre/ }).getAttribute("aria-pressed"), "true")
  await s.getByRole("button", { name: /Teo/ }).tap()
  assert.equal(await s.locator("blockquote").getAttribute("aria-label"), "It is the only tool in my workshop that never needs sharpening.")
})
test("ask list: sorts, marks, opens, nothing found", pc, async (page, at) => {
  const s = at("ask-list")
  const f = s.getByRole("textbox")
  await f.fill("my dogs luggage")
  assert.match(await s.locator("h4").first().textContent(), /luggage/)
  await f.fill("refund")
  await page.keyboard.press("Enter")
  await wait(page, 600)
  assert.equal(await s.locator("h4 button").first().getAttribute("aria-expanded"), "true")
  await f.fill("volcano")
  await s.getByText("Nobody asked that before").waitFor()
})
test("ticket: errors, then the stub", pc, async (page, at) => {
  const s = at("ticket-waitlist")
  await s.getByRole("button", { name: "Save my place" }).click()
  await s.getByText("Write your email on the line first.").waitFor()
  await s.getByLabel("Your email").fill("mia@")
  await page.keyboard.press("Enter")
  await s.getByText("That address looks unfinished.").waitFor()
  await s.getByLabel("Your email").fill("mia@example.com")
  await page.keyboard.press("Enter")
  await s.getByText("No. 0412").waitFor()
})
test("gather call: comes and goes", pc, async (page, at) => {
  await top(page, "gather-call")
  await wait(page, 1300)
  const x = () => page.evaluate(() => document.querySelector("#gather-call img").getBoundingClientRect().x)
  const out = await x()
  await at("gather-call").getByRole("button").focus()
  await wait(page, 1300)
  assert.ok((await x()) > out + 150)
})
test("tall footer: letters stretch and rest", pc, async (page) => {
  await top(page, "tall-footer", -200)
  await wait(page, 1500)
  const tall = () => page.evaluate(() => Math.max(...[...document.querySelectorAll("#tall-footer [role=img] > span[style*=scale]")].map((e) => Number(e.style.transform.match(/[\d.]+/)[0]))))
  const w = await page.locator("#tall-footer [role=img]").boundingBox()
  await page.mouse.move(w.x + w.width / 2, w.y - 20)
  await wait(page, 900)
  assert.ok((await tall()) > 1.25, String(await tall()))
  await page.mouse.move(5, 5)
  await wait(page, 1500)
  assert.ok(Math.abs((await tall()) - 1) < 0.02)
})
test("still: everything shows without motion", calm, async (page) => {
  await wait(page, 500)
  const low = await page.evaluate(() => [...document.querySelectorAll("#voices blockquote [aria-hidden] span, #steps-path h4")].filter((e) => getComputedStyle(e).opacity < 1 || getComputedStyle(e.parentElement).opacity < 1).length)
  assert.equal(low, 0)
  assert.ok((await page.locator("#opening-hero").boundingBox()).height < 1100)
})

const results = await Promise.all(Array.from({ length: 4 }, async () => {
  const out = []
  for (let t; (t = tests.shift()); ) {
    const context = await browser.newContext(t.options)
    const page = await context.newPage()
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    page.on("console", (m) => m.type() === "error" && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()))
    page.setDefaultTimeout(8000)
    try {
      await page.goto(url)
      await page.locator("section").first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await t.fn(page, (id) => page.locator(`#${id}`))
      assert.deepEqual(errors, [])
      out.push(`ok    ${t.name}`)
    } catch (e) {
      out.push(`FAIL  ${t.name}\n      ${String(e.message).split("\n").slice(0, 7).join("\n      ")}`)
    }
    await context.close()
  }
  return out
}))
await browser.close()
const all = results.flat()
console.log(all.sort().join("\n"))
process.exitCode = all.some((r) => r.startsWith("FAIL")) ? 1 : 0
