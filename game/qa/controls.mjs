// Run with npm run dev in a second window. Playwright uses a new disposable browser.
import { chromium } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
fs.mkdirSync("evidence", { recursive: true })
const browser = await chromium.launch({
  channel: process.argv.includes("chrome") ? "chrome" : undefined,
  args: ["--enable-unsafe-swiftshader"],
})
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.setDefaultTimeout(25000)
  const wait = async (fn) => page.waitForFunction(fn)
  const tap = async (id) =>
    page
      .locator('[data-do="' + id + '"]:visible')
      .first()
      .tap()
  const here = async (p) => page.evaluate((p) => lb.view.screen(p, 0), p)
  const shoot = async (name) => page.screenshot({ path: "evidence/" + name + ".jpg", quality: 94 })
  const origin=process.env.LB_QA_ORIGIN||'http://127.0.0.1:5177/'
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d{4,5}\/?$/)
  await page.goto(origin)
  await wait(() => window.lb?.view.items.size > 0)
  // This historical course verifies an existing pre-Moonlight save. Keep
  // its exact placement and navigation assertions; the new layout has its own QA.
  await page.evaluate(async()=>{const {freshLegacy}=await import('/src/sim.ts');Object.assign(lb.g.s,freshLegacy('normal'));delete lb.g.s.layout;lb.view.init=true;await lb.save()})
  await page.keyboard.down("ArrowLeft")
  await wait(() => lb.g.s.p.x < -4.15)
  await page.keyboard.up("ArrowLeft")
  const span = await page.evaluate(() => lb.view.zoom)
  await page.mouse.move(700, 380)
  await page.mouse.wheel(0, -60)
  await page.waitForFunction((before) => lb.view.zoom < before, span)
  const beforePinch = await page.evaluate(() => [lb.g.s.seq, lb.g.s.p.x, lb.g.s.p.z, lb.g.s.p.cool])
  const afterWheel = await page.evaluate(() => lb.view.zoom)
  const touch = await page.context().newCDPSession(page)
  const gesture = (type, gap) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: gap
        ? [
            { x: 550 - gap, y: 320, id: 0 },
            { x: 550 + gap, y: 320, id: 1 },
          ]
        : [],
    })
  await gesture("touchStart", 65)
  await gesture("touchMove", 92)
  await gesture("touchEnd", 0)
  await touch.detach()
  await page.waitForFunction((before) => lb.view.zoom < before, afterWheel)
  assert.deepEqual(
    await page.evaluate(() => [lb.g.s.seq, lb.g.s.p.x, lb.g.s.p.z, lb.g.s.p.cool]),
    beforePinch,
  )
  console.log("Wheel and two-finger zoom passed without a game action")
  await tap("map")
  await tap("nearby")
  await tap("center")
  await tap("room")
  await tap("move")
  await tap("move-bag0")
  await tap("rotate")
  const spot = await here({ x: -3.25, z: -4.5 })
  await page.touchscreen.tap(spot.x, spot.y)
  await tap("confirm")
  await wait(() => lb.g.s.items.find((i) => i.id === "bag0").x === -3.25)
  await tap("close")
  await tap("menu")
  await tap("music")
  await tap("quiet")
  await tap("save")
  await page.waitForTimeout(600)
  await page.reload()
  await wait(() => window.lb?.g.s.items.find((i) => i.id === "bag0").rot === 3)
  await wait(() => lb.view.items.has("bag0"))
  await page.waitForTimeout(650)
  const seat = await page.evaluate(() =>
    lb.view.screen(
      lb.g.s.items.find((i) => i.id === "bag0"),
      0.52,
    ),
  )
  await page.touchscreen.tap(seat.x, seat.y)
  await wait(() => lb.g.s.p.seat === "bag0")
  await shoot("seated")
  await tap("interact")
  await wait(() => !lb.g.s.p.seat)
  await tap("stairs")
  await wait(() => lb.g.s.p.f === 0)
  await tap("map")
  await tap("nearby")
  await tap("cupboard")
  await page.locator("[data-do=take-berry]").waitFor()
  for (let i = 0; i < 3; i++) await tap("take-berry")
  await tap("close")
  await tap("map")
  await tap("nearby")
  await tap("stove")
  await tap("plan-meal")
  await tap("make-meal")
  await wait(() => lb.g.s.p.bag.meal === 3 && lb.g.s.p.bag.berry === 0)
  await tap("bag")
  await shoot("inventory")
  await tap("item-meal")
  await tap("eat")
  await wait(() => lb.g.s.p.bag.meal === 2)
  await tap("run")
  await tap("map")
  await tap("nearby")
  await tap("back")
  await wait(() => lb.g.s.p.z > 7.5)
  await tap("run")
  await tap("map")
  await tap("nearby")
  await tap("block")
  await wait(() => lb.view.span > 121)
  await shoot("street")
  for (const [width, height] of [
    [320, 700],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(350)
    const issues = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("#hud button,#deck button,#stick")].filter(
        (b) => b.offsetHeight,
      )
      return buttons
        .filter((b) => {
          const r = b.getBoundingClientRect()
          const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          return (
            r.width < 47.9 ||
            r.height < 47.9 ||
            r.left < 0 ||
            r.right > innerWidth + 0.5 ||
            r.bottom > innerHeight + 0.5 ||
            !b.contains(el)
          )
        })
        .map((b) => b.dataset.do)
    })
    console.log("Touch targets", width, height, issues)
    assert.deepEqual(issues, [])
  }
  assert.deepEqual(errors, [])
  console.log("Control pass complete")
} finally {
  await browser.close()
}
