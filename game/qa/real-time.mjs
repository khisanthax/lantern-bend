// Full unaccelerated run. Defaults to loopback. The hosted option uses only the development site.
// All actions use visible controls. Observation does not touch the simulation.
import { chromium, webkit } from "playwright"
import { previewOrigin, enterPreview } from "./access.mjs"
import assert from "node:assert/strict"
import fs from "node:fs"
fs.mkdirSync("evidence", { recursive: true })
fs.mkdirSync(".work", { recursive: true })
const hosted = process.argv.includes("hosted")
if (hosted && process.argv.includes("video")) throw Error("Keep player access out of recordings")
const tablet = process.argv.includes("webkit")
const desktop = process.argv.includes("chrome")
const engine = tablet ? "tablet" : desktop ? "desktop" : "chromium"
const origin = hosted ? previewOrigin() : "http://127.0.0.1:4177/"
const prefix = hosted ? "hosted-" + engine + "-" : ""
const browser = tablet
  ? await webkit.launch()
  : await chromium.launch({ channel: desktop ? "chrome" : undefined, args: ["--enable-unsafe-swiftshader"] })
const viewport = tablet
  ? { width: 1024, height: 768 }
  : desktop
    ? { width: 1366, height: 768 }
    : { width: 1100, height: 750 }
const context = await browser.newContext({
  viewport,
  deviceScaleFactor: tablet ? 2 : 1,
  isMobile: tablet,
  hasTouch: !desktop,
  ...(process.argv.includes("video")
    ? { recordVideo: { dir: ".work", size: { width: 1100, height: 750 } } }
    : {}),
})
try {
  const page = await context.newPage()
  page.setDefaultTimeout(25000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("response", (r) => {
    if (
      r.status() >= 400 &&
      !(hosted && r.status() === 401 && [origin, origin + "favicon.ico"].includes(r.url()))
    )
      errors.push("Failed resource " + r.status())
  })
  const started = Date.now()
  const log = (text) => console.log(Math.floor((Date.now() - started) / 1000), text)
  const tap = async (id) => {
    const button = page.locator('[data-do="' + id + '"]:visible').first()
    if (desktop) await button.click()
    else await button.tap()
    log(id)
  }
  const wait = (text) => page.getByText(text, { exact: false }).first().waitFor()
  const shot = (name) =>
    page.screenshot({ path: "evidence/" + prefix + name + ".jpg", quality: 94, scale: "css" })
  const arrival = await page.goto(origin)
  if (hosted) {
    assert.equal(arrival.status(), 401)
    await enterPreview(page)
    await page.locator("[data-do=practice]").first().waitFor()
    log("Private page entered " + engine + " " + browser.version())
  }
  await tap("practice")
  await wait("Ready for dusk")
  await tap("look")
  await tap("cycle-top")
  await tap("set-shirt-4")
  await tap("cycle-accessory")
  await page.waitForTimeout(700)
  await shot("outfit")
  await tap("wear")
  await tap("room")
  await tap("toggle-moon")
  await tap("close")
  await page.waitForTimeout(1300)
  await shot("practice-bedroom")
  await tap("shelf")
  await wait("Rotate")
  await tap("stairs")
  await wait("Barricade")
  await tap("window")
  await wait("Window barricaded")
  for (let i = 0; i < 3; i++) {
    await tap("tree")
    await wait(i === 0 ? "Chop! 2" : i === 1 ? "Chop! 1" : "+4 wood")
  }
  await tap("map")
  await tap("fiber")
  await page
    .locator("#toast")
    .filter({ hasText: /\+\d fiber/ })
    .waitFor()
  await shot("harvest")
  await tap("craftMenu")
  await tap("craft")
  await wait("Mat ready")
  await tap("window")
  await wait("Glass 60/60")
  await tap("mat")
  await wait("Mat placed")
  await tap("dusk")
  await wait("Wave · 6 left")
  const dusk = Date.now()
  await page.waitForTimeout(13000)
  await shot("live-defense")
  await tap("swap")
  // The next hit may replace a toast. Inspect the lasting style choice below.
  await page.waitForTimeout(600)
  await shot("live-storybook")
  await tap("menu")
  await page.locator("aside [data-do=swap]").filter({ hasText: "Storybook" }).waitFor()
  log("Confirmed Storybook in Menu")
  await tap("save")
  await wait("Saved")
  const before = await page.locator(".time small").innerText()
  await page.reload()
  await wait("Wave ·")
  await tap("menu")
  await page.locator("aside [data-do=swap]").filter({ hasText: "Storybook" }).waitFor()
  await tap("close")
  log("Reload " + before + " to " + (await page.locator(".time small").innerText()))
  await page.waitForTimeout(14500)
  await shot("breach")
  await tap("stairs")
  await page.locator(".time").filter({ hasText: "Upstairs" }).waitFor()
  await page.locator(".time").filter({ hasText: "Dawn" }).waitFor({ timeout: 250000 })
  log("Wave elapsed " + ((Date.now() - dusk) / 1000).toFixed(1) + " s")
  await tap("bed")
  await page.locator(".time").filter({ hasText: "Day 4" }).waitFor()
  await shot("morning")
  assert.ok((await page.locator(".stats").innerText()).includes("18"))
  await tap("menu")
  await tap("return")
  await wait("Day 1")
  assert.deepEqual(errors, [])
  log("Natural clock route passed")
} finally {
  const p = context.pages()[0]
  if (p && (!hosted || (await p.locator("#hud").isVisible())))
    await p.screenshot({ path: "evidence/" + prefix + "last-run.jpg" }).catch(() => {})
  await context.close()
  if (p?.video()) fs.writeFileSync(".work/real-video.txt", await p.video().path())
  await browser.close()
}
