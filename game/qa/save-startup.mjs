import assert from "node:assert/strict"
import { chromium, webkit } from "playwright"

const engine = process.argv[2] === "webkit" ? webkit : chromium
const browser = await engine.launch()
const origin = "http://127.0.0.1:52781/"
try {
  const context = await browser.newContext()
  const holder = await context.newPage()
  await holder.route(origin + "save-fixture", route => route.fulfill({ contentType: "text/html", body: "<p>Disposable save fixture</p>" }))
  await holder.goto(origin + "save-fixture")
  await holder.evaluate(async () => {
    const { freshLegacy } = await import("/src/sim.ts")
    const { store } = await import("/src/store.ts")
    const state = freshLegacy("normal")
    state.p.gold = 37
    await store.save(state)
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("lantern-bend-v1")
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const tx = db.transaction("worlds", "readwrite")
    const table = tx.objectStore("worlds")
    window.releaseHold = false
    const hold = () => {
      if (!window.releaseHold) table.get("normal").onsuccess = hold
    }
    await new Promise(resolve => { table.get("normal").onsuccess = () => { hold(); resolve() } })
  })
  const page = await context.newPage()
  await page.goto(origin, { waitUntil: "commit" })
  await page.getByRole("heading", { name: "Loading your world…" }).waitFor()
  await page.getByRole("heading", { name: "Save needs attention" }).waitFor({ timeout: 25000 })
  assert.equal(await page.getByText("Your current save is untouched.", { exact: false }).isVisible(), true)
  assert.equal(await page.getByRole("button", { name: "Previous save" }).count(), 0)
  await holder.evaluate(() => { window.releaseHold = true })
  await page.getByRole("button", { name: "Reload" }).click()
  await page.waitForFunction(() => window.lb && !lb.view.init)
  assert.equal(await page.evaluate(() => lb.g.s.p.gold), 37)
  // Queue a write behind a real transaction and release the lock only after
  // the deadline. A failed write must not commit later.
  await holder.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("lantern-bend-v1")
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const tx = db.transaction("worlds", "readwrite"), table = tx.objectStore("worlds")
    window.releaseHold = false
    const hold = () => { if (!window.releaseHold) table.get("normal").onsuccess = hold }
    await new Promise(resolve => { table.get("normal").onsuccess = () => { hold(); resolve() } })
  })
  const timedOut = await page.evaluate(async () => {
    const draft = structuredClone(lb.g.s)
    draft.p.gold = 999
    try { await lb.store.save(draft); return false } catch { return true }
  })
  assert.equal(timedOut, true)
  await holder.evaluate(() => { window.releaseHold = true })
  const retained = await holder.evaluate(async () => {
    const { store } = await import("/src/store.ts")
    return (await store.load("normal")).p.gold
  })
  assert.equal(retained, 37)
  await page.evaluate(async () => {
    await lb.save()
    const store = lb.store
    const original = store.save.bind(store)
    window.writeAttempts = 0
    store.save = (...args) => { window.writeAttempts++; return original(...args) }
  })
  await holder.evaluate(async () => {
    const { store } = await import("/src/store.ts")
    const current = await store.load("normal")
    current.p.gold = 42
    await store.save(current)
  })
  assert.equal(await page.evaluate(() => lb.save()), false)
  assert.equal(await page.locator("#toast").textContent(), "Another tab saved this world. Export from Menu before reloading.")
  await page.evaluate(() => { lb.g.changed = true })
  await page.waitForTimeout(5500)
  assert.equal(await page.evaluate(() => window.writeAttempts), 1)
  await page.reload()
  await page.waitForFunction(() => window.lb && !lb.view.init)
  assert.equal(await page.evaluate(() => lb.g.s.p.gold), 42)
  console.log("Blocked read: visible loading and recovery, reload preserves world; timed-out write did not commit; stale save rejected once, no repeated writes, newer revision preserved")
} finally {
  await browser.close()
}
