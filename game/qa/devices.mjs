import { chromium, webkit } from "playwright"
import { previewOrigin, enterPreview } from "./access.mjs"
import { resolve, join } from "node:path"
import { mkdirSync, mkdtempSync, rmSync } from "node:fs"
import assert from "node:assert/strict"

const target = process.argv[2] || "msedge",
  tablet = target === "webkit"
assert(["msedge", "chrome", "webkit"].includes(target))
const local = process.argv.includes("review")
const origin = local ? "http://127.0.0.1:4277/" : previewOrigin()
const folder = resolve(".work")
mkdirSync(folder, { recursive: true })
const profile = mkdtempSync(join(folder, "check-browser-"))
const viewport = tablet ? { width: 1024, height: 768 } : { width: 1366, height: 768 }
const opts = {
  viewport,
  headless: true,
  hasTouch: true,
  isMobile: tablet,
  deviceScaleFactor: tablet && !process.argv.includes("1x") ? 2 : 1,
  ...(tablet ? {} : { channel: target, args: ["--enable-unsafe-swiftshader"] }),
}
let c, p
const errors = []
async function launch() {
  c = await (tablet ? webkit : chromium).launchPersistentContext(profile, opts)
  p = c.pages()[0] || (await c.newPage())
  p.setDefaultTimeout(40000)
  p.on("pageerror", (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.notes = []
    if (typeof AudioContext === "undefined") return
    const create = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function (...args) {
      window.musicContext = this
      window.notes.push(this.state)
      return create.apply(this, args)
    }
  })
  const res = await p.goto(origin, { waitUntil: "domcontentloaded" })
  // WebKit can revalidate its cached loopback page on profile restart.
  if (local) assert([200, 304].includes(res.status()), `Unexpected local response ${res.status()}`)
  else if (res.status() === 401) {
    await enterPreview(p)
  }
  await button("look").waitFor()
  console.log(
    target,
    "launch",
    res.status(),
    await p.evaluate(() => [
      innerWidth,
      innerHeight,
      devicePixelRatio,
      document.querySelector("canvas").getContext("webgl2") !== null,
    ]),
  )
}
const button = (id) => p.locator('[data-do="' + id + '"]:visible').first()
const tap = async (id) => (tablet ? button(id).tap() : button(id).click())
const save = async () => {
  await tap("menu")
  await tap("save")
  await p.locator(".menu small").filter({ hasText: "Saved" }).waitFor()
  await p.waitForTimeout(700)
}
const seconds = async () => {
  // The player guard hides the document while suspended. Read the paused clock without unhiding it.
  const m = (await p.locator(".time small").textContent()).match(/(\d+):(\d+)/)
  assert(m, "Missing game clock")
  return Number(m[1]) * 60 + Number(m[2])
}
async function sample(label) {
  const v = await p.evaluate(async () => {
    const canvas = document.querySelector("canvas")
    const start = performance.now()
    let last = start,
      frames = 0
    while (last < start + 6000) {
      last = await new Promise((r) => requestAnimationFrame(r))
      frames++
    }
    return { fps: Math.round((10000 * frames) / (last - start)) / 10, buffer: [canvas.width, canvas.height] }
  })
  console.log(target, label, v)
}
async function controls() {
  const layout = await p.evaluate(() =>
    [...document.querySelectorAll("#hud button")]
      .filter((b) => b.offsetWidth > 0)
      .filter((b) => {
        const r = b.getBoundingClientRect()
        return (
          r.width < 47.9 ||
          r.height < 47.9 ||
          r.right > innerWidth + 0.5 ||
          r.bottom > innerHeight + 0.5 ||
          !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        )
      })
      .map((b) => b.dataset.do),
  )
  assert.deepEqual(layout, [])
  const id = local ? null : await p.locator('meta[name="lb-player"]').getAttribute("content")
  if (!local) assert(/^[A-Z2-9]{26}$/.test(id))
  const slot = local ? "normal" : id + ":normal"
  const exported = () =>
    p.evaluate(
      async (slot) =>
        new Promise((ok, no) => {
          const db = indexedDB.open("lantern-bend-v1")
          db.onsuccess = () => {
            const read = db.result.transaction("worlds").objectStore("worlds").get(slot)
            read.onsuccess = () => {
              const w = read.result
              ok([w.p.x, w.p.z])
              db.result.close()
            }
            read.onerror = no
          }
        }),
      slot,
    )
  await save()
  const old = await exported()
  if (tablet) {
    await p.waitForTimeout(650)
    // At span 13.056 this targets open boards at (-3.25, -4.5).
    // The previous pixel now lands on the bedroom partition.
    await p.touchscreen.tap(675, 455)
    await p.waitForTimeout(1700)
    console.log("Walk status", await p.locator("#toast").textContent())
  } else {
    await p.keyboard.down("ArrowLeft")
    await p.waitForTimeout(550)
    await p.keyboard.up("ArrowLeft")
  }
  await p.waitForTimeout(1100)
  await save()
  assert.notDeepEqual(await exported(), old)
  console.log("Movement and touch targets passed")
  if (!tablet) {
    const client = await c.newCDPSession(p)
    const touch = (type, gap) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: gap
          ? [
              { x: 550 - gap, y: 310, id: 0 },
              { x: 550 + gap, y: 310, id: 1 },
            ]
          : [],
      })
    const shot = async () => p.screenshot({ clip: { x: 450, y: 210, width: 340, height: 200 } })
    const before = await shot()
    await touch("touchStart", 55)
    await touch("touchMove", 120)
    await touch("touchEnd", 0)
    await p.waitForTimeout(950)
    const zoom = await shot()
    assert(!zoom.equals(before))
    await p.mouse.move(700, 315)
    await p.mouse.wheel(0, 340)
    await p.waitForTimeout(800)
    assert(!zoom.equals(await shot()))
    console.log("Touch pinch and mouse wheel changed the rendered view")
  }
  await tap("menu")
  assert.match(await button("music").getAttribute("aria-label"), /Music · On/)
  await tap("close")
  const audioAvailable = await p.evaluate(() => typeof AudioContext !== "undefined")
  if (audioAvailable) {
    await p.waitForFunction(() => window.notes.includes("running"))
    console.log("Audio oscillators active")
  } else console.log("Audio unverified. This engine has no Web Audio API.")
  if (!tablet) {
    const cdp = await c.newCDPSession(p)
    const page2 = await c.newPage()
    await page2.bringToFront()
    const before = await seconds()
    await p.evaluate(() => {
      window.events = []
      for (const name of ["visibilitychange", "freeze", "resume"])
        document.addEventListener(name, () => window.events.push([name, document.visibilityState]))
    })
    await cdp.send("Page.setWebLifecycleState", { state: "frozen" })
    await new Promise((r) => setTimeout(r, 4200))
    await cdp.send("Page.setWebLifecycleState", { state: "active" })
    await p.bringToFront()
    await p.waitForTimeout(500)
    const delta = before - (await seconds())
    console.log("Foreground clock change over 4.2 s frozen", delta)
    await page2.close()
    const events = await p.evaluate(() => window.events)
    console.log("Lifecycle", events)
    if (events.some(([event]) => event === "freeze")) assert(delta <= 2)
    else console.log("Lifecycle not delivered by this browser backend")

    // Headless tabs may both stay visible. Drive the event separately from the native test.
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true })
      document.dispatchEvent(new Event("visibilitychange"))
    })
    if (!local) assert(!(await button("look").isVisible()))
    const paused = await seconds()
    if (audioAvailable) await p.waitForFunction(() => window.musicContext.state === "suspended")
    await p.waitForTimeout(3000)
    assert.equal(await seconds(), paused)
    await p.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event("visibilitychange"))
    })
    await button("look").waitFor()
    if (audioAvailable) await p.waitForFunction(() => window.musicContext.state === "running")
    await p.waitForTimeout(2200)
    assert((await seconds()) < paused)
    console.log("Simulated visibility change paused and resumed the clock and audio")
    const lose = await p.evaluate(() => {
      const canvas = document.querySelector("canvas")
      window.driverTest = canvas.getContext("webgl2").getExtension("WEBGL_lose_context")
      if (!window.driverTest) return false
      canvas.addEventListener("webglcontextlost", () => (window.lost = true), { once: true })
      canvas.addEventListener("webglcontextrestored", () => (window.restored = true), { once: true })
      window.driverTest.loseContext()
      return true
    })
    if (lose) {
      await p.waitForFunction(() => window.lost)
      const frozen = await seconds()
      await p.waitForTimeout(2200)
      assert.equal(await seconds(), frozen)
      await p.evaluate(() => window.driverTest.restoreContext())
      await p.waitForFunction(() => window.restored)
      await p.waitForTimeout(2300)
      assert((await seconds()) < frozen)
      console.log("WebGL context loss froze the clock and restoration resumed it")
    }
  }
  {
    const before = await seconds()
    await p.goto("about:blank")
    await p.waitForTimeout(4200)
    await p.goBack()
    await button("look").waitFor()
    console.log("Away and back clock change", before - (await seconds()))
    assert(before - (await seconds()) <= 3)
  }
  const previous = await p.evaluate(() => window.notes.length)
  await tap("look")
  if (audioAvailable) await p.waitForFunction((n) => window.notes.length > n, previous)
  await tap("cycle-top")
  assert.match(await p.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
  await tap("wear")
  await save()
  await save()
  await c.close()
  await launch()
  await tap("look")
  assert.match(await p.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
  await tap("close")
  if (!local) assert((await p.locator('meta[name="lb-player"]').getAttribute("content")) === id)
  console.log("Browser restart retained the star sweater")
  await save()
  await save()
  const favicon = await p.locator("link[rel=icon]").getAttribute("href")
  assert(favicon.startsWith("/assets/lantern-"))
  await p.goto(origin + favicon.slice(1))
  // Corrupt only this disposable profile's current revision and require the UI to recover its backup.
  await p.evaluate(
    (slot) =>
      new Promise((ok, no) => {
        const db = indexedDB.open("lantern-bend-v1")
        db.onsuccess = () => {
          const tx = db.result.transaction("worlds", "readwrite")
          tx.objectStore("worlds").put({ invalid: true }, slot)
          tx.oncomplete = () => {
            db.result.close()
            ok()
          }
          tx.onabort = no
        }
      }),
    slot,
  )
  await p.goto(origin)
  await p.getByText("Save needs attention").waitFor()
  p.once("dialog", (d) => {
    console.log("Confirmed restoring the backup")
    return d.accept()
  })
  await tap("backup")
  await p.waitForTimeout(1500)
  console.log(
    "After restoring",
    await p.locator("aside:visible h1").allTextContents(),
    await p.locator("#toast").innerText(),
  )
  if (await button("close").isVisible()) await tap("close")
  await tap("look")
  assert.match(await p.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
  await tap("close")
  console.log("Previous revision restored from a corrupt current save")
}
try {
  await launch()
  if (process.argv.includes("bench")) {
    await p.waitForTimeout(3400)
    await sample("bedroom")
    await tap("practice")
    await tap("dusk")
    await tap("stairs")
    await p.locator(".time").filter({ hasText: "Downstairs" }).waitFor()
    await p.waitForTimeout(3000)
    await sample("wave")
  } else await controls()
  assert.deepEqual(errors, [])
  console.log(target, "PASS")
} finally {
  await c?.close()
  if (resolve(profile).startsWith(join(folder, "check-browser-")))
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
}
