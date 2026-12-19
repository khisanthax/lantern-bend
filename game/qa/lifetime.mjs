// Track retained objects separately from normal frame timing. Forced collection can stall.
import { chromium } from "playwright"
import assert from "node:assert/strict"
const b = await chromium.launch({ channel: "chrome" })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  const client = await p.context().newCDPSession(p)
  await client.send("Performance.enable")
  await p.addInitScript(() => (localStorage.lbSlot = "practice"))
  await p.goto("http://127.0.0.1:" + (Number(process.env.LB_QA_PORT) || 5177) + "/")
  await p.waitForFunction(() => window.lb?.view.items.size)
  await p.evaluate(() => {
    const { g } = lb
    Object.assign(g.s.p, { x: -7, z: 3, f: 0 })
    g.command({ type: "dusk" })
  })
  // Compare the same rendered scene. Cold swaps while the camera crosses floors
  // and the first attack enters view upload new geometry even without a style change.
  await p.waitForFunction(
    () =>
      lb.g.s.tick >= 72 &&
      lb.g.s.wave > 0 &&
      lb.g.s.units.length === 6 &&
      Math.abs(lb.view.at.x + 7) < 0.001 &&
      Math.abs(lb.view.at.z - 3) < 0.001,
  )
  let expected
  for (let batch = 0; batch < 20; batch++) {
    await p.evaluate(async () => {
      const { view, g } = lb
      for (let j = 0; j < 6; j++) {
        const before = JSON.stringify(g.s)
        view.swap(g.s)
        if (JSON.stringify(g.s) !== before) throw Error("simulation mutated")
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      }
    })
    await client.send("HeapProfiler.collectGarbage")
    const { metrics } = await client.send("Performance.getMetrics")
    const sizes = await p.evaluate(() => {
      const { view } = lb,
        gl = view.renderer.getContext()
      return {
        ...view.renderer.info.memory,
        children: view.scene.children.length,
        alive: !gl.isContextLost(),
      }
    })
    assert(sizes.alive)
    if (batch === 1) expected = sizes
    if (batch > 1) assert.deepEqual(sizes, expected)
    console.log(
      JSON.stringify({
        swaps: 6 * (batch + 1),
        ...sizes,
        ...Object.fromEntries(
          metrics
            .filter((m) => ["JSHeapUsedSize", "JSEventListeners", "Nodes"].includes(m.name))
            .map((m) => [m.name, m.value]),
        ),
      }),
    )
  }
} finally {
  await b.close()
}
