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
const origin = hosted
  ? previewOrigin()
  : process.argv.includes("review")
    ? "http://127.0.0.1:4277/"
    : "http://127.0.0.1:4177/"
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
  const wait = (text) => page.getByText(text, { exact: false }).filter({ visible: true }).first().waitFor()
  const shot = (name) =>
    page.screenshot({ path: "evidence/" + prefix + name + ".jpg", quality: 94, scale: "css" })
  const arrival = await page.goto(origin)
  if (hosted) {
    assert.equal(arrival.status(), 401)
    await enterPreview(page)
    await page.locator("[data-do=practice]").first().waitFor()
    log("Private page entered " + engine + " " + browser.version())
  }
  // Inspect only this local test context. Hosted player storage remains private.
  const readSlot = (slot) =>
    page.evaluate(
      (key) =>
        new Promise((resolve, reject) => {
          const db = indexedDB.open("lantern-bend-v1")
          db.onerror = () => reject(db.error)
          db.onsuccess = () => {
            const read = db.result.transaction("worlds").objectStore("worlds").get(key)
            read.onerror = () => reject(read.error)
            read.onsuccess = () => resolve(read.result)
            db.result.close()
          }
        }),
      slot,
    )
  await tap("practice")
  await page.locator('[data-do="dusk"]:visible').waitFor()
  const personal = hosted ? undefined : await readSlot("normal")
  if (!hosted) assert.equal(personal?.day, 1)
  await tap("look")
  await tap("cycle-top")
  await page.getByRole("button",{name:"Top tint",exact:true}).tap()
  await tap("set-shirt-4")
  await page.locator(".portrait-studio nav button").last().tap()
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
  await page.locator('[data-do="rotate"]:visible').first().waitFor()
  await tap("stairs")
  await wait("Barricade")
  await tap("barricade")
  await page.waitForFunction(()=>!lb.g.s.p.path.length)
  await tap("confirm")
  await page.waitForFunction(()=>!lb.g.s.carry)
  for (let i = 0; i < 3; i++) {
    await tap("tree")
    await wait(i === 0 ? "Chop! 2" : i === 1 ? "Chop! 1" : "+4 wood")
  }
  await tap("map")
  await tap("nearby")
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
  // Measure real foreground frame cadence without altering the simulation or storing input.
  const watch = () =>
    page.evaluate(() => {
      let last
      const intervals = []
      const frame = (now) => {
        if (last !== undefined) intervals.push(now - last)
        last = now
        request = requestAnimationFrame(frame)
      }
      let request = requestAnimationFrame(frame)
      window.finishSample = () => {
        cancelAnimationFrame(request)
        intervals.sort((a, b) => a - b)
        const n = intervals.length
        const canvas = document.querySelector("canvas")
        return {
          n,
          buffer: [canvas.width, canvas.height],
          fps: Math.round((n * 10000) / intervals.reduce((a, b) => a + b, 0)) / 10,
          p50: intervals[Math.ceil(0.5 * n) - 1],
          p95: intervals[Math.ceil(0.95 * n) - 1],
          stalls: intervals.filter((dt) => dt > 100).length,
        }
      }
    })
  const report = async (label) =>
    log(label + " " + JSON.stringify(await page.evaluate(() => window.finishSample())))
  await tap("dusk")
  await wait("Wave · 6 ·")
  const dusk = Date.now()
  await watch()
  await page.waitForTimeout(13000)
  await report("Storybook before switch")
  await shot("live-defense")
  await tap("swap")
  // The next hit may replace a toast. Inspect the lasting style choice below.
  await page.waitForTimeout(600)
  await shot("live-blocky")
  await tap("menu")
  await page.locator('aside [data-do=swap][aria-label*="Blocky"]').waitFor()
  log("Confirmed Blocky in Menu")
  await tap("save")
  await wait("Saved")
  const before = await page.locator(".time small").innerText()
  await page.reload()
  await wait("Wave ·")
  await tap("menu")
  await page.locator('aside [data-do=swap][aria-label*="Blocky"]').waitFor()
  await tap("close")
  log("Reload " + before + " to " + (await page.locator(".time small").innerText()))
  await watch()
  await page.waitForTimeout(14500)
  await report("Blocky downstairs")
  await shot("breach")
  await tap("stairs")
  await page.locator(".time").filter({ hasText: "Upstairs" }).waitFor()
  await watch()
  await page.locator(".time").filter({ hasText: "Dawn" }).waitFor({ timeout: 250000 })
  await report("Blocky upstairs")
  log("Wave elapsed " + ((Date.now() - dusk) / 1000).toFixed(1) + " s")
  await tap("bed")
  await page.locator(".time").filter({ hasText: "Day 4" }).waitFor()
  await shot("morning")
  assert.ok((await page.locator(".stats").innerText()).includes("18"))
  if (!hosted) {
    await tap("menu")
    await tap("save")
    await wait("Saved")
    const practice = await readSlot("practice")
    assert.equal(practice.day, 4)
    assert.equal(practice.house, 18)
    assert.deepEqual(practice.paid, [practice.id + "-3"])
    assert.deepEqual(await readSlot("normal"), personal)
    log("Verified a single reward and unchanged personal save")
  }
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
