import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
const engine = process.argv[2] || "chrome"
const b = engine === "webkit" ? await webkit.launch() : await chromium.launch({ channel: engine })
try {
  const p = await b.newPage({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    deviceScaleFactor: engine === "webkit" ? 2 : 1,
  })
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  await p.goto("http://127.0.0.1:" + (Number(process.env.LB_QA_PORT) || 5199))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  const tap = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .tap()
  await tap("journal")
  assert.match(await p.locator("aside").innerText(), /Survivor.s Journal/)
  await tap("jdetail-bag")
  await tap("jtrack-bag")
  await tap("close")
  await tap("bag")
  await tap("item-bat")
  await tap("close")
  await p.waitForFunction(() => lb.g.s.p.xp.done_bag)
  await p.locator("#quest-reward").filter({hasText:"What\u0027s in My Bag?"}).waitFor()
  await p.keyboard.press("1")
  await p.waitForFunction(() => lb.g.s.p.xp.done_bat)
  await p.keyboard.press("7")
  await p.waitForFunction(() => lb.g.s.work.weapon === "sling")
  await tap("swing")
  await p.waitForFunction(() => lb.g.s.p.xp.done_aim)
  await tap("journal")
  await tap("jtab-Completed")
  assert.match(await p.locator("aside").innerText(), /Take Aim/)
  assert.match(await p.locator("aside").innerText(), /40\/775 XP/)
  await tap("close")
  await p.locator('[data-do="jcollapse"]').tap()
  await p.evaluate(() => lb.save())
  await p.reload()
  await p.waitForFunction(() => window.lb && !lb.view.init)
  assert.equal(await p.evaluate(() => lb.g.s.p.xp.quest_collapsed), 1)
  assert.equal(await p.evaluate(() => lb.g.s.p.xp.survivor), 40)
  assert.equal(await p.evaluate(()=>lb.g.s.p.xp.journal_tab),2)
  await tap("journal")
  await p.screenshot({ path: "evidence/journal-" + engine + ".jpg" })
  assert.deepEqual(errors, [])
  console.log(engine, "journal, tracker, bag, bat, sling, save and reload passed")
} finally {
  await b.close()
}
