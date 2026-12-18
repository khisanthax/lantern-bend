// Full unaccelerated run against the same compiled build and origin as the launcher.
// All actions use visible controls. Observation does not touch the simulation.
import { chromium } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
fs.mkdirSync("evidence", { recursive: true })
fs.mkdirSync(".work", { recursive: true })
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] })
const context = await browser.newContext({
  viewport: { width: 1100, height: 750 },
  hasTouch: true,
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
    if (!r.ok()) errors.push("Failed resource " + r.status())
  })
  const started = Date.now()
  const log = (text) => console.log(Math.floor((Date.now() - started) / 1000), text)
  const tap = async (id) => {
    await page
      .locator('[data-do="' + id + '"]:visible')
      .first()
      .tap()
    log(id)
  }
  const wait = (text) => page.getByText(text, { exact: false }).first().waitFor()
  const shot = (name) => page.screenshot({ path: "evidence/" + name + ".jpg", quality: 94 })
  await page.goto("http://127.0.0.1:4177/")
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
  await wait("Storybook")
  await page.waitForTimeout(600)
  await shot("live-storybook")
  await tap("menu")
  await tap("save")
  await wait("Saved")
  const before = await page.locator(".time small").innerText()
  await page.reload()
  await wait("Wave ·")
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
  if (p) await p.screenshot({ path: "evidence/last-run.jpg" }).catch(() => {})
  await context.close()
  if (p?.video()) fs.writeFileSync(".work/real-video.txt", await p.video().path())
  await browser.close()
}
