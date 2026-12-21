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
  await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
  p.setDefaultTimeout(6000)
  await p.goto("http://127.0.0.1:" + (Number(process.env.LB_QA_PORT) || 5199))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  const quests = await p.evaluate(async () => (await import("/src/journal.ts")).quests)
  const tap = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .tap()
  await p.locator(".table-radio").tap()
  await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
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
    console.log(q.id,tab)
    await tap("jtab-" + tab)
    const choice=p.locator("aside .panel-tile[data-do='jdetail-"+q.id+"']")
    for(let j=0;j<9&&!await choice.count();j++){
      await tap("nextpage").catch(async e=>{console.log(await p.locator("aside").innerText());throw e})
    }
    await choice.tap()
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
    await tap("jgrid")
  }
  // The standard HUD shows tracked objectives. Radial mode intentionally hides the tracker.
  await tap("jtab-Active")
  for(const id of ["walk","camera","bag"]){await tap("jdetail-"+id);await tap("jtrack-"+id);await tap("jgrid")}
  await tap("close")
  assert.equal(await p.locator("#touch-layer").isVisible(),false)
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
    await tracker.waitFor({state:"visible",timeout:15000})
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
  console.log(mode, quests.length,"journal details and tracker at five sizes passed")
} finally {
  await b.close()
}
