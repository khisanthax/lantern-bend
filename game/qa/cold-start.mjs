import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
const before = process.argv.includes("before"),
  tablet = process.argv.includes("webkit"),
  full = process.argv.includes("full")
const out = "evidence/cold/"
fs.mkdirSync(out, { recursive: true })
const browser = tablet ? await webkit.launch() : await chromium.launch({ channel: "chrome" })
const errors = []
try {
  const p = await browser.newPage({
    viewport: tablet ? { width: 1024, height: 768 } : { width: 1366, height: 768 },
    hasTouch: true,
    deviceScaleFactor: tablet ? 2 : 1,
  })
  p.on("pageerror", (e) => errors.push(e.message))
  await p.goto("http://127.0.0.1:" + (Number(process.env.LB_QA_PORT) || (before ? 5176 : 5177)) + "/")
  await p.waitForFunction(() => window.lb && !lb.view.init)
  const shot = async (name) => {
    await p.waitForTimeout(220)
    await p.screenshot({
      path: out + (before ? "Before" : "After") + "-" + (tablet ? "Tablet" : "PC") + "-" + name + ".jpg",
      quality: 85,
      scale: "css",
    })
  }
  const tap = async (key) =>
    p
      .locator('[data-do="' + key + '"]:visible')
      .first()
      .tap({ timeout: 8000 })
  console.log(
    await p.evaluate(() => [
      navigator.maxTouchPoints,
      matchMedia("(pointer: coarse)").matches,
      devicePixelRatio,
      lb.view.renderer.domElement.width,
      lb.view.quality.scale,
      lb.view.mode,
    ]),
  )
  const perf = await p.evaluate(async () => {
    const load = performance.now(),
      frames = []
    let t = await new Promise(requestAnimationFrame)
    for (let i = 0; i < 120; i++) {
      const n = await new Promise(requestAnimationFrame)
      frames.push(n - t)
      t = n
    }
    return {
      load,
      fps: 120000 / frames.reduce((x, y) => x + y),
      p95: frames.sort((x, y) => x - y)[113],
      p50: frames[59],
      p99: frames[118],
      heap: performance.memory?.usedJSHeapSize,
      resources: lb.view.renderer.info.memory,
    }
  })
  await p.evaluate(() => {
    document.addEventListener(
      "pointerdown",
      () => {
        const t = performance.now()
        const monitor = () => {
          if (!document.querySelector("aside").hidden) window.reaction = performance.now() - t
          else requestAnimationFrame(monitor)
        }
        requestAnimationFrame(monitor)
      },
      { once: true, capture: true },
    )
  })
  const start = Date.now()
  await tap("menu")
  await p.waitForSelector("aside header")
  await p.waitForFunction(() => window.reaction > 0)
  console.log("pointer to next menu frame", await p.evaluate(() => window.reaction))
  console.log("menu tap to visible ms", Date.now() - start, perf)
  await tap("close")
  await shot("closed")
  const button = p.locator("#hud [data-do=menu]")
  const stored = await button.elementHandle()
  await p.evaluate(async () => {
    await lb.save()
  })
  await p.waitForTimeout(350)
  console.log("retained menu", await stored.evaluate((el) => el.isConnected))
  await tap("menu")
  await p.waitForSelector("aside header")
  await shot("menu")
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
