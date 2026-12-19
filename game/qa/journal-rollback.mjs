import { chromium, webkit } from "playwright"
import { createServer } from "vite"
import assert from "node:assert/strict"
assert.ok(process.argv[2], "Supply the verified previous game directory")
const browser = await (process.argv.includes("webkit") ? webkit : chromium).launch()
const prior = await createServer({
  root: process.argv[2],
  configFile: false,
  server: { port: 5194, host: "127.0.0.1", strictPort: true, hmr: false },
  cacheDir: process.cwd() + "/.work/old-cache",
})
try {
  await prior.listen()
  const p = await browser.newPage()
  const base = "http://127.0.0.1:" + (Number(process.env.LB_QA_PORT) || 5197)
  await p.route(base + "/isolated", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<meta name="lb-player" content="AAAAAAAAAAAAAAAAAAAAAAAAAA">',
    }),
  )
  await p.route(base + "/past/**", async (r) => {
    const url = r
      .request()
      .url()
      .replace(base + "/past", "http://127.0.0.1:5194")
    const response = await r.fetch({ url })
    const body = (await response.text())
      .replaceAll('"/src/', '"/past/src/')
      .replaceAll('"/content/', '"/past/content/')
      .replaceAll('"/@', '"/past/@')
      .replaceAll('"/.work/', '"/past/.work/')
      .replaceAll('"/node_modules/', '"/past/node_modules/')
    await r.fulfill({ response, body })
  })
  await p.goto(base + "/isolated")
  const result = await p.evaluate(async () => {
    const { store: old } = await import("/past/src/store.ts")
    const { fresh, Game: Old, get: oldGet } = await import("/past/src/sim.ts")
    const { store: now } = await import("/src/store.ts")
    const { Game, get } = await import("/src/sim.ts")
    const { prop } = await import("/past/src/content.ts")
    const result = []
    for (const slot of ["normal", "practice"]) {
      const prior = fresh(slot)
      prior.p.gold = 84
      prior.p.bag.wood = 8
      prior.undo = { items: structuredClone(prior.items), look: prior.p.look }
      await old.save(prior)
      await old.save(prior)
      const upgraded = await now.load(slot),
        g = new Game(upgraded)
      if (
        upgraded.p.bag.sling !== 1 ||
        get(upgraded, "back").hp !== 250 ||
        upgraded.undo.items.find((i) => i.id === "back").hp !== 250
      )
        throw Error("upgrade")
      g.command({ type: "hold", tool: "bat" })
      g.command({ type: "gear", key: "sling" })
      g.swing()
      const xp = upgraded.p.xp.survivor
      get(upgraded, "back").hp = 65
      await now.save(upgraded)
      await now.save(upgraded)
      for (let j = 0; j < 2; j++) {
        const back = await old.load(slot),
          leg = new Old(back)
        Object.assign(back.p, { f: 0, x: 0, z: 5.5 })
        leg.command({ type: "repair" })
        back.p.gold++
        back.tick++
        if (!j) back.items.push(prop("made_legacy", "bookcase", 1, 5, 3, 1.6, 0.58, 0, 120))
        await old.save(back)
      }
      for (const previous of [true, false]) {
        const resumed = await now.load(slot, previous)
        if (
          resumed.p.gold !== (previous ? 85 : 86) ||
          resumed.p.xp.survivor !== xp ||
          resumed.p.bag.sling !== 1 ||
          get(resumed, "back").hp !== (previous ? 95 : 100) ||
          get(resumed, "made_legacy").hp !== 1000
        )
          throw Error(
            "rollback progress " +
              slot +
              " " +
              previous +
              " " +
              JSON.stringify([
                resumed.p.gold,
                resumed.p.xp.survivor,
                resumed.p.bag.sling,
                get(resumed, "back").hp,
                get(resumed, "made_legacy")?.hp,
                resumed.p.bag.wood,
              ]),
          )
        if (resumed.p.bag.wood !== (previous ? 7 : 6)) throw Error("legacy repair cost")
        result.push([slot, previous, "passed"])
      }
      const forward = await now.load(slot)
      await now.save(forward)
      const back = await old.load(slot)
      if (back.p.xp.survivor !== xp || back.p.gold !== 86) throw Error("second rollback")
    }
    return result
  })
  assert.equal(result.length, 4)
  console.log(result)
} finally {
  await prior.close()
  await browser.close()
}
