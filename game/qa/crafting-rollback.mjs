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
    const { fresh, Game: Old } = await import("/past/src/sim.ts")
    const { store: now } = await import("/src/store.ts")
    const { Game } = await import("/src/sim.ts")
    const { seedSites } = await import("/src/forage.ts")
    const { kit } = await import("/src/workshop.ts")
    const logs = []
    const { fresh: current } = await import("/src/sim.ts")
    const { day } = await import("/src/content.ts")
    const { stops } = await import("/src/district.ts")
    for (const active of [false, true]) {
      const s = current("normal"),
        g = new Game(s)
      Object.assign(s.p, { ...stops.find((q) => q.name === "School"), f: 0 })
      g.explore()
      if (s.units.length !== 30) throw Error("Need a full roaming fixture")
      s.day = 3
      s.time = day - 1
      if (active) {
        s.time = day
        g.startWave()
      }
      const ids = s.units.map((u) => u.id).join()
      await now.save(s)
      if ((await now.load("normal")).units.map((u) => u.id).join() !== ids)
        throw Error("New crowd projection lost order")
      const back = await old.load("normal"),
        legacy = new Old(back)
      for (let i = 0; i < 20; i++) legacy.tick()
      if (back.units.length > 30 || !back.wave) throw Error("Unsafe legacy wave size")
      await old.save(back)
      const resumed = await old.load("normal"),
        forward = await now.load("normal")
      if (!resumed.wave || !forward.wave || !forward.work?.groups?.length)
        throw Error("Missing wave after rollback")
      new Game(forward).tick()
      await now.save(forward)
      await old.load("normal")
      logs.push(["crowd", active, "passed"])
    }
    for (const slot of ["normal", "practice"]) {
      const original = fresh(slot)
      original.p.gold = 32
      await old.save(original)
      let s = await now.load(slot)
      const { prop } = await import("/src/content.ts")
      const chair = prop("made_chair", "armchair", 1, -5, -1, 1, 1)
      chair.owner = s.p.id
      s.p.seat = chair.id
      s.items.push(chair)
      await now.save(s)
      await now.save(s)
      for (const prev of [true, false]) {
        if ((await old.load(slot, prev)).p.seat) throw Error("legacy seat")
        if ((await now.load(slot, prev)).p.seat !== chair.id) throw Error("chair lost")
      }
      new Game(s).stand()
      seedSites(s)
      Object.assign(s.p.bag, { forge: 1, large_pack: 1, iron_shield: 1 })
      Object.assign(kit(s), { pack: "large_pack", wear: { arms: "iron_shield" } })
      const node = s.items.find((i) => i.kind === "supply_iron" && i.id.includes("rocky"))
      node.gone = s.day
      kit(s).depleted[node.id] = s.day + 5
      kit(s).quick[9] = "forge"
      const g = new Game(s)
      g.command({ type: "furnish", id: "forge" })
      if (!s.carry) throw Error("placement setup")
      await now.save(s)
      await now.save(s)
      const exact = await now.load(slot)
      if (!exact.carry || exact.p.bag.forge) throw Error("placement not preserved")
      const back = await old.load(slot)
      if (back.carry || back.p.bag.forge !== 1) throw Error("wrong refund")
      const legacy = new Old(back)
      back.p.bag.large_pack = 0
      back.storage.large_pack = 1
      back.p.bag.iron_shield = 0
      back.storage.iron_shield = 1
      for (let j = 0; j < 2; j++) {
        legacy.dawn()
        back.tick++
        back.p.gold++
        await old.save(back)
      }
      for (const previous of [true, false]) {
        const result = await now.load(slot, previous)
        if (
          result.p.gold !== (previous ? 33 : 34) ||
          result.work?.quick[9] !== "forge" ||
          result.p.bag.forge !== 1 ||
          result.work.pack ||
          result.work.wear.arms ||
          !result.storage.large_pack ||
          result.items.find((i) => i.id === node.id).gone < 0
        )
          throw Error("continuity " + slot + " " + previous)
        logs.push([slot, previous, "passed"])
      }
    }
    return logs
  })
  assert.deepEqual(result, [
    ["crowd", false, "passed"],
    ["crowd", true, "passed"],
    ["normal", true, "passed"],
    ["normal", false, "passed"],
    ["practice", true, "passed"],
    ["practice", false, "passed"],
  ])
  console.log(result)
} finally {
  await prior.close()
  await browser.close()
}
