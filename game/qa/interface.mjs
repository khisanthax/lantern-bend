import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
const before = process.argv.includes("before"),
  tablet = process.argv.includes("webkit"),
  full = process.argv.includes("full")
const out = "evidence/minimal/"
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
  await p.goto("http://127.0.0.1:" + (before ? 5176 : 5177) + "/")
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
  const inspect = async (label) => {
    if (before) return
    const issues = await p.evaluate(() =>
      [...document.querySelectorAll("button,aside,.bar,.stats,.time,.slot,.hint")]
        .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden")
        .flatMap((e) => {
          const text = e.innerText.trim(),
            r = e.getBoundingClientRect()
          return (e.matches("button") && !e.closest("#quest-tracker") && text && !/^[\p{L}]+$/u.test(text)) ||
            e.scrollWidth > e.clientWidth + 2 ||
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            (!e.closest("aside") && (r.top < -1 || r.bottom > innerHeight + 1))
            ? [
                e.dataset.do || e.className,
                text.slice(0, 32),
                [r.x, r.right, e.scrollWidth, e.clientWidth].map(Math.round),
              ]
            : []
        }),
    )
    if (issues.length) errors.push([label, issues])
    const duplicate = await p.evaluate(() => {
      const set = new Set()
      return [...document.querySelectorAll("aside button[data-do]")].some((b) => {
        if (!b.getClientRects().length) return false
        const key = b.dataset.do + " " + b.innerText.trim()
        if (set.has(key)) return true
        set.add(key)
        return false
      })
    })
    if (duplicate) errors.push("Repeated action " + label)
  }
  if (!process.argv.includes("measure"))
    for (const [width, height] of full
      ? [
          [1366, 768],
          [1280, 720],
          [1024, 768],
          [768, 1024],
          [390, 844],
          [844, 390],
          [375, 667],
        ]
      : [[p.viewportSize().width, p.viewportSize().height]]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(200)
      const capture = width === (tablet ? 1024 : 1366)
      await inspect("hud " + width)
      if (capture) await shot("Play")
      for (const k of ["menu", "look", "room", "bag", "craftMenu", "map"]) {
        await tap(k)
        await inspect(k + width)
        if (capture) await shot(k)
        if (!before && k === "menu") {
          await tap("username")
          await inspect("name" + width)
        }
        if (!before && k === "bag") {
          const next = await p.evaluate(() => (lb.g.s.p.held === "axe" ? "bat" : "axe"))
          await tap("item-" + next)
          await inspect(next + width)
          await tap("equip")
          assert.equal(await p.evaluate(() => lb.g.s.p.held), next)
        }
        if (!before && k === "map") {
          await tap("pin-1")
          await inspect("track" + width)
          await tap("nearby")
          await inspect("nearby" + width)
        }
        if (!before && k === "room") {
          await tap("move")
          await inspect("move" + width)
        }
        if (await p.locator("aside:visible").count()) await tap("close")
      }
    }
  if (!before && full) {
    await p.setViewportSize({ width: 1024, height: 768 })
    await p.evaluate(() => {
      const s = lb.g.s,
        i = s.items.find((i) => i.id === "cupboard")
      Object.assign(s.p, { x: i.x, z: i.z + 1, f: 0, path: [], intent: "", food: 40, water: 40 })
      Object.assign(s.p.bag, { wood: 4, fiber: 2 })
      lb.cmd({ type: "use", id: i.id })
    })
    await p.waitForSelector('[data-do="take-sugar"]')
    await inspect("storage")
    await shot("Storage")
    await tap("take-sugar")
    assert.equal(await p.evaluate(() => lb.g.s.p.bag.sugar), 1)
    await tap("store-sugar")
    assert.equal(await p.evaluate(() => lb.g.s.storage.sugar), 2)
    await tap("close")
    await tap("bag")
    await tap("item-meal")
    await inspect("meal")
    await shot("Selection")
    await tap("eat")
    assert.equal(await p.evaluate(() => lb.g.s.p.bag.meal), 1)
    await tap("bag")
    await tap("item-clean_water")
    await tap("drink")
    assert.equal(await p.evaluate(() => lb.g.s.p.bag.clean_water), 1)
    await tap("craftMenu")
    await tap("plan-bat")
    await inspect("bat")
    await tap("plan-slow_mat")
    await tap("craft")
    await p.waitForSelector(".making progress")
    const cancel = await p.locator('[data-do="cancel"]:visible').first().elementHandle()
    await p.waitForTimeout(320)
    assert(await cancel.evaluate((e) => e.isConnected))
    await tap("cancel")
    assert.deepEqual(await p.evaluate(() => [lb.g.s.craft, lb.g.s.p.bag.wood, lb.g.s.p.bag.fiber]), [0, 4, 2])
    await tap("map")
    await tap("nearby")
    await inspect("downstairs")
    await tap("close")
    await p.evaluate(() => (lb.g.s.p.dead = 100))
    await p.waitForSelector(".making")
    await inspect("respawn")
    console.log("Storage, use, recipe selection, reservation refund, nearby and respawn checked")
  }
  assert.deepEqual(errors, [])
  console.log("Interface passed")
} finally {
  await browser.close()
}
