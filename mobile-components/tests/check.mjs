import { chromium, devices } from "playwright-core"
import assert from "node:assert/strict"
const url = process.env.URL ?? "http://localhost:4173/"
const shots = process.env.SHOTS ?? "/tmp/shots"
// ONLY="sheet" runs the checks whose name contains it. PART=1/3 runs every third one.
const only = process.env.ONLY
const [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number)
let count = 0
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/opt/pw-browsers/chromium" })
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
      await page.screenshot({ path: `${shots}/mobile-${name}-${colorScheme}.png`, fullPage: true })
    })

const drag = async (page, x, y, dx, dy, steps = 14) => {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps })
}
/** A real finger, so scrolling and touch-action take part. */
const finger = async (page) => {
  const cdp = await page.context().newCDPSession(page)
  const send = (type, ...points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  return {
    send,
    async drag(x, y, dx, dy, steps = 12) {
      await send("touchStart", [x, y])
      for (let i = 1; i <= steps; i++) { await send("touchMove", [x + (dx * i) / steps, y + (dy * i) / steps]); await wait(page, 12) }
      await send("touchEnd")
    },
  }
}

for (const [kind, options] of [["mouse", pc], ["touch", phone]]) {
  const pull = async (page, x, y, dx, dy) => {
    if (kind === "touch") return (await finger(page)).drag(x, y, dx, dy)
    await drag(page, x, y, dx, dy)
    await page.mouse.up()
  }
  await test(`mini player ${kind}: pull up, throw down`, options, async (page, at) => {
    const s = at("mini-player")
    const p = s.locator("[data-slot=mini-player]")
    const [x, y] = await middle(s.getByRole("button", { name: /Open the player/ }))
    await pull(page, x, y, 0, -330)
    assert.equal(await p.getAttribute("data-open"), "true")
    await wait(page, 900)
    await shot(s, `player-open-${kind}`)
    // The phone is taller than a small screen, so its top may be out of reach.
    const b = await p.boundingBox()
    await pull(page, b.x + b.width / 2, Math.max(60, b.y + 200), 0, 300)
    assert.equal(await p.getAttribute("data-open"), "false")
  })
  await test(`bottom sheet ${kind}: stops, then its list scrolls, then it comes down`, options, async (page, at) => {
    const s = at("bottom-sheet")
    const sheet = s.locator("[data-slot=bottom-sheet]")
    const [x, y] = await middle(s.locator("[role=dialog] p").first())
    await pull(page, x, y, 0, -230)
    assert.equal(await sheet.getAttribute("data-point"), "2")
    await wait(page, 900)
    const list = s.locator("[role=dialog] > div").last()
    const box = await list.boundingBox()
    const [lx, ly] = [box.x + 100, box.y + 300]
    if (kind === "touch") {
      await pull(page, lx, ly, 0, -150)
      await wait(page, 500)
      assert.ok((await list.evaluate((e) => e.scrollTop)) > 60, "the list scrolled")
      assert.equal(await sheet.getAttribute("data-point"), "2")
      await list.evaluate((e) => (e.scrollTop = 0))
    }
    await pull(page, lx, ly, 0, 420)
    assert.notEqual(await sheet.getAttribute("data-point"), "2")
  })
  await test(`swipe row ${kind}: open, full swipe, undo, mark read`, options, async (page, at) => {
    const s = at("swipe-row")
    const rows = s.locator("[data-slot=swipe-row]")
    const [x, y] = await middle(rows.nth(0))
    await pull(page, x + 60, y, -100, 0)
    await wait(page, 700)
    assert.ok((await rows.nth(0).getByRole("button", { name: "Delete" }).boundingBox()).width > 60)
    await shot(s, `swipe-open-${kind}`)
    const [x2, y2] = await middle(rows.nth(1))
    await pull(page, x2 + 120, y2, -250, 0)
    await wait(page, 700)
    assert.equal(await rows.count(), 5)
    await s.getByRole("button", { name: "Undo" }).click()
    assert.equal(await rows.count(), 6)
    await wait(page, 300)
    const [x3, y3] = await middle(rows.nth(0))
    await pull(page, x3 - 110, y3, 250, 0)
    await wait(page, 500)
    assert.equal(await rows.nth(0).getByText("Unread", { exact: true }).last().isVisible(), true)
  })
  await test(`pull refresh ${kind}: short pull does nothing, long pull refreshes`, options, async (page, at) => {
    const s = at("pull-refresh")
    const status = s.locator("[data-slot=pull-refresh] [role=status]")
    const [x, y] = await middle(s.getByText("Live now"))
    await pull(page, x, y, 0, 50)
    assert.equal(await status.textContent(), "")
    await wait(page, 700)
    await pull(page, x, y, 0, 260)
    assert.equal(await status.textContent(), "Refreshing")
    await wait(page, 700)
    await shot(s, `refresh-${kind}`)
    await wait(page, 1700)
    assert.equal(await status.textContent(), "Up to date")
    assert.match(await s.innerText(), /149/)
  })
  await test(`photo viewer ${kind}: open, swipe, zoom, drop`, options, async (page, at) => {
    const s = at("photo-viewer")
    const v = s.locator("[data-slot=photo-viewer]")
    await s.getByRole("button", { name: "Oranges in deep shadow" }).click()
    await wait(page, 180)
    await shot(s, `photo-fly-${kind}`)
    await wait(page, 800)
    let [x, y] = await middle(v)
    await pull(page, x + 60, y, -200, 0)
    await wait(page, 900)
    assert.match(await v.getAttribute("aria-label"), /red wall/)
    await shot(s, `photo-open-${kind}`)
    const zoom = () => v.locator("[aria-hidden=false] img").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
    if (kind === "touch") {
      const f = await finger(page)
      await f.send("touchStart", [x - 20, y], [x + 20, y])
      for (let i = 1; i < 10; i++) await f.send("touchMove", [x - 20 - i * 6, y], [x + 20 + i * 6, y])
      await f.send("touchEnd")
    } else await page.mouse.dblclick(x, y)
    await wait(page, 600)
    assert.ok((await zoom()) > 2, "zoomed in")
    if (kind === "touch") { await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y) } else await page.mouse.dblclick(x, y)
    await wait(page, 600)
    assert.equal(await zoom(), 1)
    await pull(page, x, y, 0, 220)
    await wait(page, 700)
    assert.equal(await v.isVisible(), false)
    assert.match(await focused(page), /red wall/)
  })
  await test(`day picker ${kind}: opens, moves a week, picks`, options, async (page, at) => {
    const s = at("day-picker")
    const d = s.locator("[data-slot=day-picker]")
    const [x, y] = await middle(d.locator("[aria-pressed=true]"))
    await pull(page, x, y, 0, 190)
    assert.equal(await d.getAttribute("data-open"), "true")
    await wait(page, 700)
    await shot(s, `days-open-${kind}`)
    await pull(page, x, y + 100, 0, -220)
    assert.equal(await d.getAttribute("data-open"), "false")
    await wait(page, 700)
    const b = await d.boundingBox()
    await pull(page, b.x + 220, y, -170, 0)
    await wait(page, 700)
    const day = d.locator("[aria-pressed]:not([inert] *)").nth(3)
    const name = await day.getAttribute("aria-label")
    await day.click()
    assert.equal(await d.locator("[aria-pressed=true]").getAttribute("aria-label"), name)
  })
  await test(`level slider ${kind}: drag and overshoot`, options, async (page, at) => {
    const slider = at("level-slider").getByRole("slider", { name: "Brightness" })
    const [x, y] = await middle(slider)
    await pull(page, x, y, 0, 60)
    const low = Number(await slider.getAttribute("aria-valuenow"))
    assert.ok(low > 35 && low < 60, `${low}`)
    await pull(page, x, y, 0, -230)
    assert.equal(await slider.getAttribute("aria-valuenow"), "100")
    await wait(page, 900)
    assert.equal(await slider.evaluate((e) => e.style.transform), "")
  })
  await test(`wheel picker ${kind}: spin`, options, async (page, at) => {
    const wheel = at("wheel-picker").getByRole("listbox", { name: "Hour" })
    const [x, y] = await middle(wheel)
    await pull(page, x, y, 0, -100)
    await wait(page, 1300)
    const hour = Number(await wheel.locator("[aria-selected=true]").textContent())
    assert.ok(hour >= 8, `${hour}`)
    assert.equal(await wheel.evaluate((e) => Math.abs(e.scrollTop % 48) < 1), true, "it rests on a choice")
  })
  await test(`tab bar ${kind}: slide and tap`, options, async (page, at) => {
    const bar = at("tab-bar").locator("[data-slot=tab-bar]")
    const [x, y] = await middle(bar)
    await pull(page, x - 100, y, 200, 0)
    assert.equal(await bar.locator("[aria-current]").getAttribute("aria-label"), "You")
    await bar.getByRole("button", { name: "Today" }).click()
    assert.equal(await bar.locator("[aria-current]").getAttribute("aria-label"), "Today")
  })
  await test(`press menu ${kind}: hold, slide to a reaction, let go`, options, async (page, at) => {
    const s = at("press-menu")
    const note = s.getByRole("button", { name: /Found the wall/ })
    const [x, y] = await middle(note)
    const f = kind === "touch" ? await finger(page) : null
    if (f) await f.send("touchStart", [x, y])
    else { await page.mouse.move(x, y); await page.mouse.down() }
    await wait(page, 1000)
    await shot(s, `press-${kind}`)
    const [rx, ry] = await middle(s.getByRole("button", { name: "React with 🔥" }))
    if (f) { await f.send("touchMove", [(x + rx) / 2, (y + ry) / 2]); await f.send("touchMove", [rx, ry]); await f.send("touchEnd") }
    else { await page.mouse.move(rx, ry, { steps: 5 }); await page.mouse.up() }
    await wait(page, 500)
    assert.match(await note.textContent(), /🔥/)
    assert.equal(await s.getByRole("menu").count(), 0)
  })
  await test(`stretch header ${kind}: stretches, then folds`, options, async (page, at) => {
    const s = at("stretch-header")
    const header = s.locator("header")
    const high = async () => (await header.boundingBox()).height
    const [x, y] = await middle(header)
    if (kind === "mouse") {
      await drag(page, x, y, 0, 160)
      assert.ok((await high()) > 420)
      await page.mouse.up()
      await wait(page, 900)
    }
    assert.ok(Math.abs((await high()) - 370) < 2)
    await s.locator("[data-slot=stretch-header] > div").first().evaluate((e) => (e.scrollTop = 420))
    await wait(page, 200)
    assert.equal(Math.round(await high()), 106)
    await shot(s, `header-folded-${kind}`)
  })
}
await test("amount pad: type, limit, clear, pay", pc, async (page, at) => {
  const s = at("amount-pad")
  await s.getByRole("button", { name: "5", exact: true }).click()
  await wait(page, 500)
  assert.match(await s.locator("[role=status]").first().textContent(), /more than you have/)
  await s.getByRole("button", { name: "Decimal point" }).click()
  await page.keyboard.type("755")
  assert.match(await s.locator("[role=status]").first().textContent(), /1,250\.75$/)
  await wait(page, 500)
  await shot(s, "amount")
  const [x, y] = await middle(s.getByRole("button", { name: "Delete" }))
  await page.mouse.move(x, y)
  await page.mouse.down()
  await wait(page, 700)
  await page.mouse.up()
  assert.equal(await s.getByRole("button", { name: "Pay", exact: true }).isDisabled(), true)
  await s.getByRole("button", { name: "8", exact: true }).click()
  await s.getByRole("button", { name: /^Pay ₹8/ }).click()
  await wait(page, 900)
  await shot(s, "amount-sent")
  assert.match(await s.innerText(), /Kabir has your ₹8/)
})
await test("tab bar: folds, opens on tap", pc, async (page, at) => {
  const s = at("tab-bar")
  const bar = s.locator("[data-slot=tab-bar]")
  await s.getByRole("button", { name: /Fold it/ }).click()
  await wait(page, 900)
  assert.equal(Math.round((await bar.boundingBox()).width), 64)
  await bar.getByRole("button", { name: "Today" }).click()
  await wait(page, 900)
  assert.ok((await bar.boundingBox()).width > 260)
})
for (const [kind, options] of [["mouse", pc], ["touch", phone], ["still", { ...phone, reducedMotion: "reduce" }]])
  await test(`tab bars ${kind}: every tab in every bar can be picked`, options, async (page, at) => {
    for (const id of ["tab-bar", "notch-bar", "split-bar", "spotlight-bar", "turn-bar", "create-bar"]) {
      const bar = at(id).locator(`[data-slot=${id}]`)
      const names = (await bar.locator("button:not([inert] *)").evaluateAll((all) => all.map((e) => e.getAttribute("aria-label") ?? e.textContent))).filter((n) => n !== "Create")
      assert.ok(names.length >= 4, id)
      for (const n of names) {
        const b = bar.getByRole("button", { name: n.split(",")[0] })
        const box = await b.boundingBox()
        assert.ok(box.width >= 44 && box.height >= 44, `${id} ${n} is big enough to press`)
        if (options === pc) await b.click()
        else await b.tap()
        assert.match(await b.getAttribute("aria-current"), /page/, `${id} ${n}`)
        assert.equal(await bar.locator("[aria-current]").count(), 1)
      }
      await wait(page, 900)
      await shot(at(id), `${id}-${kind}`)
    }
  })
await test("create bar: keyboard opens it, picks, and Escape gives focus back", pc, async (page, at) => {
  const s = at("create-bar")
  const plus = s.locator("[data-slot=create-bar] [aria-expanded]")
  await plus.focus()
  await page.keyboard.press("Enter")
  await wait(page, 700)
  assert.equal(await plus.getAttribute("aria-expanded"), "true")
  await shot(s, "create-open")
  await page.keyboard.press("Escape")
  assert.equal(await plus.getAttribute("aria-expanded"), "false")
  assert.equal(await plus.evaluate((e) => e === document.activeElement), true)
  await page.keyboard.press("Enter")
  await s.getByRole("button", { name: "Photo" }).focus()
  await page.keyboard.press("Enter")
  assert.equal(await s.getByRole("status").textContent(), "Camera, action")
})
for (const [kind, options] of [["mouse", pc], ["touch", phone], ["still", { ...pc, reducedMotion: "reduce" }]])
  await test(`paid ${kind}: all three finish, play again, and the receipt tears`, options, async (page, at) => {
    for (const [id, sum] of [["paid-dots", "₹1,250"], ["paid-receipt", "₹840"], ["paid-coin", "₹5,000"]]) {
      const s = at(id)
      await s.scrollIntoViewIfNeeded()
      await s.getByText(sum).first().waitFor()
      const again = s.getByRole("button", { name: "Play it again" })
      await again.click()
      await wait(page, kind === "still" ? 400 : 3300)
      await shot(s, `${id}-${kind}`)
      const [btn, inner] = [await again.boundingBox(), await s.locator(`[data-slot=${id}]`).boundingBox()]
      assert.ok(btn.y + btn.height <= inner.y + inner.height, `${id} fits its phone`)
    }
    const [x, y] = await middle(at("paid-receipt").getByText("Cardamom bun"))
    if (options === phone) await (await finger(page)).drag(x, y, 0, 230)
    else { await drag(page, x, y, 0, 230); await page.mouse.up() }
    await wait(page, 900)
    assert.equal(await at("paid-receipt").locator("[data-slot=paid-receipt]").getAttribute("data-torn"), "true")
    await at("paid-receipt").getByRole("button", { name: "Print another" }).click()
    await wait(page, 300)
    assert.equal(await at("paid-receipt").locator("[data-slot=paid-receipt]").getAttribute("data-torn"), "false")
  })
await test("keyboard: every component works without a pointer", { ...pc, reducedMotion: "reduce" }, async (page, at) => {
  const wheel = at("wheel-picker").getByRole("listbox", { name: "Hour" })
  await wheel.focus()
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown")
  assert.equal(await wheel.locator("[aria-selected=true]").textContent(), "10")
  await at("press-menu").getByRole("button", { name: /Borrowed it/ }).focus()
  await page.keyboard.press("Enter")
  assert.match(await focused(page), /Reply/)
  await page.keyboard.press("Escape")
  await wait(page, 100)
  assert.match(await focused(page), /Borrowed it/)
  await at("photo-viewer").getByRole("button", { name: "Oranges in deep shadow" }).focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowRight")
  assert.match(await at("photo-viewer").locator("[data-slot=photo-viewer]").getAttribute("aria-label"), /red wall/)
  await page.keyboard.press("Escape")
  await at("mini-player").getByRole("button", { name: /Open the player/ }).focus()
  await page.keyboard.press("Enter")
  assert.equal(await at("mini-player").locator("[data-slot=mini-player]").getAttribute("data-open"), "true")
  await page.keyboard.press("Escape")
  assert.match(await focused(page), /Open the player/)
  await at("bottom-sheet").getByRole("button", { name: "Make the sheet bigger" }).focus()
  await page.keyboard.press("Enter")
  assert.equal(await at("bottom-sheet").locator("[data-slot=bottom-sheet]").getAttribute("data-point"), "2")
  const picked = at("day-picker").locator("[data-slot=day-picker] [aria-pressed=true]")
  const before = await picked.getAttribute("aria-label")
  await picked.focus()
  await page.keyboard.press("ArrowDown")
  assert.notEqual(await picked.getAttribute("aria-label"), before)
  assert.equal(await picked.evaluate((e) => e === document.activeElement), true)
  const slider = at("level-slider").getByRole("slider", { name: "Warmth" })
  await slider.focus()
  await page.keyboard.press("End")
  assert.equal(await slider.getAttribute("aria-valuenow"), "100")
  const remove = at("swipe-row").getByRole("button", { name: "Archive" }).first()
  await remove.focus()
  await page.keyboard.press("Enter")
  assert.equal(await at("swipe-row").locator("[data-slot=swipe-row]").count(), 5)
})
console.log(results.join("\n"))
await browser.close()
if (results.some((r) => r.startsWith("FAIL"))) process.exit(1)
