// Operate every link from the bag without writing to the simulation.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
const channel = process.argv[3] || "chrome"
const browser = await (channel === "webkit" ? webkit.launch() : chromium.launch({ channel }))
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
  p.setDefaultTimeout(8000)
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  const tap = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .tap()
  const link = async (k) => {
    await tap("bag")
    await tap("item-axe")
    await p.locator(".focus-card summary").first().tap()
    await tap(k)
    await tap("close")
  }
  await p.goto("http://127.0.0.1:" + (Number(process.argv[2]) || 5177))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  const bag = await p.evaluate(() => lb.g.s.p.bag)
  for (const width of [320, 390, 480, 523, 768, 1024, 1366]) {
    await p.setViewportSize({ width, height: 768 })
    await p.waitForTimeout(150)
    const rows = await p.locator("#tools button").evaluateAll((items) =>
      items.map((b) => {
        const r = b.getBoundingClientRect()
        return [
          r.width,
          r.height,
          Math.round(r.y),
          b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
        ]
      }),
    )
    assert.equal(rows.length, 10)
    assert.ok(
      rows.every(([w, h, , reachable]) => w >= 47.9 && h >= 47.9 && reachable),
      JSON.stringify([width, rows]),
    )
    const groups = Object.values(Object.groupBy(rows, (r) => r[2]))
    assert.deepEqual(
      groups.map((g) => g.length),
      width < 523 ? [5, 5] : [10],
    )
  }
  for (let i = 0; i < 10; i++) {
    await link("link-" + i)
    assert.equal(await p.evaluate((i) => lb.g.s.work.quick[i], i), "axe")
    const reset = async () => {
      await tap("bat")
      await p.waitForFunction(() => lb.g.s.p.held === "bat")
    }
    await reset()
    await p.keyboard.press(String((i + 1) % 10))
    await p.waitForFunction(() => lb.g.s.p.held === "axe")
    await reset()
    await p.locator("#tools button").nth(i).tap()
    await p.waitForFunction(() => lb.g.s.p.held === "axe")
    await reset()
    await p.locator("#tools button").nth(i).click()
    await p.waitForFunction(() => lb.g.s.p.held === "axe")
  }
  await link("unlink")
  assert.equal(await p.evaluate(() => lb.g.s.work.quick.includes("axe")), false)
  assert.deepEqual(await p.evaluate(() => lb.g.s.p.bag), bag)
  assert.deepEqual(errors, [])
  console.log(channel, "10 slots, seven viewport widths and unlink passed")
} finally {
  await browser.close()
}
