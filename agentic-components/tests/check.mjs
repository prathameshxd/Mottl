import { chromium, devices } from "playwright-core"
import assert from "node:assert/strict"
const url = process.env.URL ?? "http://localhost:4173/"
const shots = process.env.SHOTS ?? "/tmp/shots"
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
})
const results = []
// PART=1/3 runs every third check, so the parts can run side by side.
const [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number)
let count = 0
// ONLY="holding" runs the checks whose name contains it.
const only = process.env.ONLY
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
    await fn(page)
    assert.deepEqual(errors, [])
    results.push(`ok    ${name}`)
  } catch (e) {
    results.push(`FAIL  ${name}\n      ${String(e.message).split("\n").slice(0, 6).join("\n      ")}`)
  }
  await context.close()
}
const pc = { viewport: { width: 1360, height: 900 } }
const phone = { ...devices["iPhone 13"], defaultBrowserType: undefined }
const noOverflow = async (page) =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "page scrolls sideways")

for (const [name, opts] of [["pc", pc], ["phone", phone], ["small", { ...phone, viewport: { width: 360, height: 700 } }]])
  for (const scheme of ["light", "dark"])
    await test(`${name} ${scheme} renders and fits`, { ...opts, colorScheme: scheme }, async (page) => {
      await page.waitForTimeout(700)
      await noOverflow(page)
      await page.screenshot({ path: `${shots}/${name}-${scheme}-top.png` })
      await page.screenshot({ path: `${shots}/${name}-${scheme}.png`, fullPage: true })
    })

await test("run: approve, act, reply", pc, async (page) => {
  await page.getByRole("button", { name: "Move and send" }).focus()
  await page.keyboard.press("Enter")
  await page.getByText("You approved the move").waitFor()
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.slot), "approval")
  await page.getByText("first hour that works for everybody.").first().waitFor()
  await page.getByRole("button", { name: "Copy reply" }).first().waitFor()
})
await test("run: send with Enter, stop with Escape", pc, async (page) => {
  const box = page.getByPlaceholder("Or tell it what to change")
  await box.fill("Line one")
  await box.press("Shift+Enter")
  assert.equal(await box.inputValue(), "Line one\n")
  await box.press("Enter")
  await page.getByRole("button", { name: "Stop", exact: true }).waitFor()
  await page.keyboard.press("Escape")
  await page.getByText("Stopped. Nothing else will happen.").waitFor()
})
await test("destructive: one short press never confirms", pc, async (page) => {
  const del = page.getByRole("button", { name: "Delete screens" })
  await del.click()
  await page.getByRole("button", { name: "Press again" }).waitFor()
  assert.equal(await page.getByText("Deleted 14 screens").count(), 0)
  await page.waitForTimeout(4300)
  await del.waitFor()
  await del.click()
  await page.getByRole("button", { name: "Press again" }).click()
  await page.getByText("Deleted 14 screens").waitFor()
})
await test("destructive: holding confirms, letting go early doesn't", pc, async (page) => {
  const del = page.getByRole("button", { name: "Delete screens" })
  await del.hover()
  await page.mouse.down()
  await page.waitForTimeout(400)
  await page.mouse.move(5, 5)
  await page.mouse.up()
  await page.waitForTimeout(900)
  assert.equal(await page.getByText("Deleted 14 screens").count(), 0)
  await del.hover()
  await page.mouse.down()
  await page.getByText("Deleted 14 screens").waitFor({ timeout: 1500 })
  await page.mouse.up()
})
await test("destructive: a held Enter key needs the full hold", pc, async (page) => {
  await page.getByRole("button", { name: "Delete screens" }).focus()
  await page.keyboard.down("Enter")
  for (let i = 0; i < 5; i++) await page.keyboard.down("Enter")
  await page.waitForTimeout(200)
  assert.equal(await page.getByText("Deleted 14 screens").count(), 0)
  await page.getByText("Deleted 14 screens").waitFor({ timeout: 1500 })
  await page.keyboard.up("Enter")
})
await test("sheet on PC: focus goes in, Escape closes, focus returns", pc, async (page) => {
  const open = page.getByRole("button", { name: "Open the sheet" })
  await open.click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${shots}/sheet-pc.png` })
  assert.ok(await page.evaluate(() => !!document.activeElement?.closest("dialog")))
  await page.keyboard.press("Escape")
  await page.waitForTimeout(400)
  assert.equal(await page.locator("dialog[open]").count(), 0)
  assert.ok(await open.evaluate((b) => b === document.activeElement))
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), "")
})
await test("sheet on phone: small drag returns, long drag closes", phone, async (page) => {
  await page.getByRole("button", { name: "Open the sheet" }).click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${shots}/sheet-phone.png` })
  const b = await page.locator("dialog[open]").boundingBox()
  const drag = async (d) => {
    await page.mouse.move(150, b.y + 20)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) { await page.mouse.move(150, b.y + 20 + (d * i) / 8); await page.waitForTimeout(25) }
    await page.waitForTimeout(100)
    await page.mouse.up()
    await page.waitForTimeout(500)
  }
  await drag(20)
  assert.equal(Math.round((await page.locator("dialog[open]").boundingBox()).y), Math.round(b.y))
  await drag(200)
  assert.equal(await page.locator("dialog[open]").count(), 0)
})
await test("code sheet opens", phone, async (page) => {
  await page.getByRole("button", { name: "View Approval code" }).click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${shots}/code-phone.png` })
  await noOverflow(page)
  assert.match(await page.locator("dialog pre").first().innerText(), /@\/components\/ui\/status-mark/)
})
await test("microphone level moves the button", pc, async (page) => {
  await page.getByRole("button", { name: "Use my microphone" }).click()
  await page.getByText("Listening to you").waitFor()
  const seen = new Set()
  for (let i = 0; i < 12; i++) { seen.add(await page.locator('#voice-button [data-slot="voice-button"] > span').first().getAttribute("style")); await page.waitForTimeout(100) }
  assert.ok(seen.size > 2, "level never changed")
  await page.getByRole("button", { name: "Stop my microphone" }).click()
})
await test("files can be added and removed", pc, async (page) => {
  const s = page.locator("#prompt-box")
  await s.locator('input[type="file"]').setInputFiles({ name: "brief.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") })
  await s.getByText("brief.pdf").waitFor()
  await s.getByRole("button", { name: "Remove brief.pdf" }).click()
  assert.equal(await s.getByText("brief.pdf").count(), 0)
})
await test("touch: every control is at least 44px tall", phone, async (page) => {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("button, nav a")].filter((b) => b.offsetParent && !b.closest("dialog")).map((b) => [b.getAttribute("aria-label") || b.innerText, b.offsetHeight]).filter(([, h]) => h < 44))
  assert.deepEqual(small, [])
})
await test("slide: a tap or half slide does nothing, a full slide approves", pc, async (page) => {
  const s = page.locator('[data-slot="slide-to-approve"]').first()
  await s.scrollIntoViewIfNeeded()
  const b = await s.boundingBox()
  const slide = async (part) => {
    await page.mouse.move(b.x + 28, b.y + 28)
    await page.mouse.down()
    await page.mouse.move(b.x + 28 + (b.width - 56) * part, b.y + 28, { steps: 12 })
    if (part === 0.5) await s.screenshot({ path: `${shots}/slide.png` })
    await page.mouse.up()
    await page.waitForTimeout(550)
  }
  await page.mouse.click(b.x + b.width - 20, b.y + 28)
  assert.equal(await s.getAttribute("data-done"), "false")
  await slide(0.5)
  assert.equal(await s.getAttribute("data-done"), "false")
  await slide(1)
  assert.equal(await s.getAttribute("data-done"), "true")
})
await test("slide: keyboard needs two presses", pc, async (page) => {
  const s = page.locator('[data-slot="slide-to-approve"]').nth(1)
  await s.getByRole("button").focus()
  await page.keyboard.press("Enter")
  assert.equal(await s.getAttribute("data-done"), "false")
  await page.keyboard.press("Enter")
  assert.equal(await s.getAttribute("data-done"), "true")
})
await test("question: number key picks, own answer works, digits can be typed", pc, async (page) => {
  const s = page.locator("#question")
  await s.getByRole("button", { name: "People new" }).focus()
  await page.keyboard.press("2")
  await s.getByRole("status").getByText("People switching over").waitFor()
  await s.getByRole("button", { name: "Ask again" }).click()
  await s.getByPlaceholder("Someone else").fill("")
  await page.keyboard.type("3 schools")
  await page.keyboard.press("Enter")
  await s.getByRole("status").getByText("3 schools").waitFor()
})
await test("crew: answering clears the blue card", phone, async (page) => {
  await page.locator("#crew").getByRole("button", { name: "Quill" }).click()
  await page.getByRole("button", { name: "Pay for what you use" }).click()
  await page.locator("#crew").getByText("Writing the rest of the page").waitFor()
  await noOverflow(page)
})
await test("context meter: turns blue when full, action clears it", pc, async (page) => {
  const s = page.locator("#context-meter")
  await s.locator('input[type="range"]').fill("142000")
  assert.equal(await s.locator('[data-slot="context-meter"]').getAttribute("data-full"), "true")
  await page.waitForTimeout(800)
  await s.screenshot({ path: `${shots}/meter.png` })
  await s.getByRole("button", { name: /Summarise/ }).click()
  assert.equal(await s.locator('[data-slot="context-meter"]').getAttribute("data-full"), "false")
})
await test("rewind: arrow keys step back, then go back", pc, async (page) => {
  const s = page.locator("#rewind")
  await s.getByRole("slider").focus()
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowLeft")
  await s.getByText("9 steps back").waitFor()
  await s.screenshot({ path: `${shots}/rewind.png` })
  await s.getByRole("button", { name: "Go back here" }).click()
  await s.getByText(", now").waitFor()
})
await test("image reveal: reaches the finished picture", pc, async (page) => {
  await page.locator("#image-reveal").scrollIntoViewIfNeeded()
  await page.waitForTimeout(2600)
  await page.locator("#image-reveal").screenshot({ path: `${shots}/reveal-mid.png` })
  await page.getByRole("button", { name: "Make it again" }).waitFor({ timeout: 9000 })
  await page.waitForTimeout(1200)
  await page.locator("#image-reveal").screenshot({ path: `${shots}/reveal-end.png` })
})
await test("dot text: long text scrolls and stays inside", phone, async (page) => {
  await page.locator("#dot-text-input").fill("The agent finished 14 tasks today")
  const start = await page.locator("#dot-text svg").innerHTML()
  await page.waitForTimeout(400)
  assert.notEqual(await page.locator("#dot-text svg").innerHTML(), start)
  await noOverflow(page)
})
const inert = (l) => l.evaluate((el) => !!el.closest("[inert]"))
for (const [name, opts] of [["pc", pc], ["phone", phone], ["reduced motion", { ...pc, reducedMotion: "reduce" }]])
  await test(`voice pill on ${name}: opens, hears, finishes, returns focus`, opts, async (page) => {
    const s = page.locator("#voice-pill")
    const speak = s.getByRole("button", { name: "Speak" })
    await speak.click()
    await page.waitForTimeout(2600)
    await s.locator('[data-slot="morph"]').screenshot({ path: `${shots}/pill-${name}.png` })
    await noOverflow(page)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Done")
    await s.getByRole("button", { name: "Done" }).click()
    await s.getByText("You said:").waitFor()
    assert.ok(await speak.evaluate((b) => b === document.activeElement))
    await speak.click()
    await page.keyboard.press("Escape")
    await page.waitForTimeout(300)
    assert.equal(await inert(speak), false)
  })
await test("agent island: opens, Escape folds, tapping away folds", pc, async (page) => {
  const s = page.locator("#agent-island")
  const pill = s.locator("button[aria-expanded]")
  await s.getByRole("heading").click()
  await page.waitForTimeout(700)
  // The pill has room for its whole line.
  assert.equal(await pill.locator("span.truncate").evaluate((e) => e.scrollWidth > e.clientWidth), false)
  await pill.click()
  await page.waitForTimeout(700)
  await s.screenshot({ path: `${shots}/island.png` })
  assert.equal(await pill.getAttribute("aria-expanded"), "true")
  await page.keyboard.press("Escape")
  assert.equal(await pill.getAttribute("aria-expanded"), "false")
  await page.waitForTimeout(700)
  await pill.click()
  await s.getByRole("heading").click()
  assert.equal(await pill.getAttribute("aria-expanded"), "false")
})
for (const [name, opts] of [["pc", pc], ["phone", phone]])
  await test(`plus menu on ${name}: opens, arrows move, pick closes`, opts, async (page) => {
    const s = page.locator("#plus-menu")
    await s.getByRole("button", { name: "Add something" }).click()
    await page.waitForTimeout(900)
    await s.screenshot({ path: `${shots}/plus-${name}.png` })
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Enter")
    await s.getByText("Place added").waitFor()
    await noOverflow(page)
  })
await test("effort switch: arrow keys and dragging", pc, async (page) => {
  const s = page.locator("#effort-switch")
  await s.getByRole("radio", { name: "Balanced" }).focus()
  await page.keyboard.press("ArrowRight")
  await s.getByText("Takes its time").waitFor()
  await page.waitForTimeout(700) // The page scrolls smoothly to the focused control.
  const b = await s.locator('[data-slot="effort-switch"] > div').boundingBox()
  await page.mouse.move(b.x + b.width - 20, b.y + 20)
  await page.mouse.down()
  await page.mouse.move(b.x + 20, b.y + 20, { steps: 10 })
  await page.waitForTimeout(90)
  await s.screenshot({ path: `${shots}/effort.png` })
  await page.mouse.up()
  await s.getByText("A fast answer").waitFor()
})
for (const [name, opts] of [["pc", pc], ["phone", phone]])
  await test(`update stack on ${name}: fans out, swipes, clears`, opts, async (page) => {
    const s = page.locator("#update-stack")
    await s.getByText("Train booked").click()
    await page.waitForTimeout(800)
    assert.equal(await s.locator('[data-slot="update-stack"]').getAttribute("data-open"), "true")
    await s.screenshot({ path: `${shots}/stack-${name}.png` })
    const b = await s.locator("li").nth(1).boundingBox()
    const swipe = async (d) => {
      await page.mouse.move(b.x + 100, b.y + 30)
      await page.mouse.down()
      await page.mouse.move(b.x + 100 + d, b.y + 30, { steps: 8 })
      await page.waitForTimeout(120)
      await page.mouse.up()
      await page.waitForTimeout(800)
    }
    await swipe(20)
    assert.equal(await s.locator("li").count(), 4)
    await swipe(170)
    assert.equal(await s.locator("li").count(), 3)
    for (let i = 0; i < 3; i++) {
      await s.getByRole("button", { name: /^Clear/ }).first().click()
      await page.waitForTimeout(700)
    }
    await s.getByText("All caught up").waitFor()
    await noOverflow(page)
  })
for (const scheme of ["light", "dark"])
  await test(`${scheme}: text contrast is at least 4.5`, { ...pc, colorScheme: scheme }, async (page) => {
    await page.waitForTimeout(700) // Colours fade in when the theme is set.
    const bad = await page.evaluate(() => {
      const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
      const over = (stack) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 1, 1); for (const s of stack) { c.fillStyle = s; c.fillRect(0, 0, 1, 1) } return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3) }
      const lum = (r) => { const [a, b, d] = r.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return a * 0.2126 + b * 0.7152 + d * 0.0722 }
      const out = []
      for (const el of document.querySelectorAll("body *")) {
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !el.offsetParent || el.closest(".sr-only,[aria-hidden=true],[inert],dialog,script,style,.invisible,[data-slot=effort-switch] label")) continue
        const stack = []
        for (let e = el; e; e = e.parentElement) stack.unshift(getComputedStyle(e).backgroundColor)
        const bg = over(stack), fg = over([...stack, getComputedStyle(el).color])
        const [a, b] = [lum(bg), lum(fg)].sort((x, y) => y - x)
        const ratio = (a + 0.05) / (b + 0.05)
        if (ratio < 4.5) out.push(`${ratio.toFixed(2)} ${el.innerText.slice(0, 30)}`)
      }
      return [...new Set(out)]
    })
    assert.deepEqual(bad, [])
  })
await browser.close()
console.log(results.join("\n"))
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0)
