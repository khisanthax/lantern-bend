import assert from "node:assert/strict"
import { chromium } from "playwright"
import fs from "node:fs"
import { join } from "node:path"
const browser = await chromium.launch({ channel: "chrome" })
try {
  const base = "http://127.0.0.1:5177/"
  const p = await browser.newPage()
  let seen = 0
  p.on("request", (r) => {
    if (r.url().includes("/qa/town/")) seen++
  })
  await p.route(base + "test**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<!doctype html><head><meta name="lb-player" content="AAAAAAAAAAAAAAAAAAAAAAAAAA"></head>',
    }),
  )
  await p.goto(base + "test?stream=1")
  assert.equal(await p.evaluate(async () => (await import("/src/district.ts")).streaming), true)
  console.log("Player context uses town")
  const folder = process.argv[2]
  const html = fs.readFileSync(join(folder, "index.html"), "utf8")
  const js = fs.readFileSync(join(folder, html.match(/src="([^"]+.js)"/)[1]), "utf8")
  assert(!js.includes("lantern-stream") && !js.includes("/qa/town/"))
  const keys = JSON.parse(fs.readFileSync("game/src/town.json", "utf8")).tiles
  for (const key of keys)
    assert.deepEqual(
      JSON.parse(fs.readFileSync(join(folder, "assets/road_" + key + ".js"), "utf8")),
      JSON.parse(fs.readFileSync("game/qa/town/" + key + ".json", "utf8")),
    )
  const q = await browser.newPage()
  const release = "http://127.0.0.1:49183/"
  await q.route("**/*", (r) => {
    const u = new URL(r.request().url())
    assert.equal(u.origin + "/", release)
    const f = u.pathname === "/" ? "/index.html" : u.pathname
    if (!f.startsWith("/assets/") && f !== "/index.html") return r.fulfill({ status: 404 })
    return r.fulfill({ path: join(folder, f) })
  })
  q.on("request", (r) => {
    if (r.url().includes("/qa/town/")) seen++
  })
  const sections = new Set()
  q.on("response", (r) => {
    if (r.url().includes("/assets/road_") && r.ok()) sections.add(r.url())
  })
  await q.goto(release)
  await q.waitForSelector("#hud button")
  assert.deepEqual(await q.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)), [
    "lantern-bend-v1",
  ])
  await q.locator('[data-do="map"]').first().click()
  await q.locator(".district-map").waitFor()
  await q.waitForTimeout(1000)
  assert(sections.size > 0 && sections.size <= 9)
  assert.equal(seen, 0)
  console.log("Compiled town requests nearby assets and uses normal saves")
} finally {
  await browser.close()
}
