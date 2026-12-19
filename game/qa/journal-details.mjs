import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
const mode = process.argv[2] || "chrome"
const b = await (mode === "webkit" ? webkit.launch() : chromium.launch({ channel: mode }))
try {
  const p = await b.newPage({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    deviceScaleFactor: mode === "webkit" ? 2 : 1,
  })
  await p.goto("http://127.0.0.1:" + (Number(process.env.LB_QA_PORT) || 5199))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  const quests = await p.evaluate(async () => (await import("/src/journal.ts")).quests)
  const tap = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .tap()
  await tap("journal")
  for (const q of quests) {
    const state = await p.evaluate(
      (id) => ({ completed: !!lb.g.s.p.xp["done_" + id], req: lb.g.s.p.xp }),
      q.id,
    )
    const tab = state.completed
      ? "Completed"
      : q.prerequisites.every((id) => state.req["done_" + id])
        ? "Active"
        : "Upcoming"
    await tap("jtab-" + tab)
    await p.locator("aside [data-do='jdetail-" + q.id + "']").tap()
    const detail = p.locator("aside .quest-detail")
    await detail.waitFor()
    const text = await detail.innerText()
    assert.ok(
      text.includes(q.title) &&
        text.includes(q.objective) &&
        text.includes(q.location) &&
        text.includes(String(q.reward) + " XP") &&
        text.includes(q.guidance),
      q.id,
    )
    assert.equal(
      Number(await detail.locator("progress").getAttribute("max")),
      Object.values(q.requirements).reduce((a, b) => a + b),
    )
    if (tab === "Active") {
      await tap("jtrack-" + q.id)
      assert.equal(await p.evaluate((id) => lb.g.s.p.xp["track_" + id], q.id), 1)
      await tap("jtrack-" + q.id)
      assert.equal(await p.evaluate((id) => lb.g.s.p.xp["track_" + id] || 0, q.id), 0)
    }
  }
  await tap("close")
  for (const [width, height] of [
    [320, 700],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(200)
    const tracker = p.locator("#quest-tracker")
    assert.ok(await tracker.isVisible())
    const collapse = tracker.locator('[data-do="jcollapse"]')
    await collapse.tap()
    await p.waitForFunction(()=>document.querySelectorAll("#quest-tracker .quest-track-row").length===0)
    await collapse.tap()
    await p.waitForFunction(()=>document.querySelectorAll("#quest-tracker .quest-track-row").length===3)
    await tracker.locator(".quest-track-row button").last().scrollIntoViewIfNeeded()
    const button = tracker.locator(".quest-track-row button").last()
    await button.tap()
    assert.ok(await p.locator("aside .quest-detail").isVisible())
    await tap("close")
  }
  console.log(mode, "30 journal details and tracker at five sizes passed")
} finally {
  await b.close()
}
