import test from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, get } from "../src/sim"
import { T, B, pos, prop, landing, day } from "../src/content"
import { quests, completed } from "../src/journal"
import { catalog, kit, startOrder, settle, capacity } from "../src/workshop"
import { seedSites } from "../src/forage"
import { alignment, maximum, behind } from "../src/defense"

const complete = (g: Game, id: string) =>
  assert.equal(
    completed(
      g.s,
      quests.find((q) => q.id === id)!,
    ),
    true,
    id,
  )
function stage(g: Game, x: number, z: number, f: 0 | 1) {
  Object.assign(g.s.p, { x, z, f, path: [], intent: "", cool: 0 })
}
function use(g: Game, id: string) {
  g.command({ type: "use", id })
  for (let n = 0; n < 1600 && (g.s.p.path.length || g.s.p.intent || g.s.p.stair); n++) g.tick()
}
test("real simulation events for room, stair, dress, food, bed, station and defense", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  for (let i = 0; i < T; i++) g.tick()
  stage(g, 3, -1, 1)
  for (let i = 0; i < T + 1; i++) g.tick()
  stage(g,-6,3,1);for(let i=0;i<T;i++)g.tick()
  complete(g, "welcome")
  g.command({ type: "eat" })
  g.command({ type: "drink" })
  complete(g, "care")
  g.command({ type: "pause" })
  g.command({ type: "equip", look: { ...s.p.look, top: 1 } })
  g.command({ type: "resume" })
  complete(g, "look")
  stage(g, -7, -3, 1)
  use(g, "bed")
  complete(g, "rest")
  stage(g, landing[1].x, landing[1].z, 1)
  use(g, "stairs-up")
  assert.equal(s.p.f, 0)
  use(g,"stairs-down")
  complete(g, "stairs")
  stage(g, 4.7, 4.2, 0)
  use(g, "bench")
  complete(g, "workshop")
  stage(g, -8.5, 3.5, 0)
  use(g, "window")
  complete(g, "inspect")
})
test("actual successful gathering and repeat depletion feed quest counters", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  kit(s).minimum = 32
  kit(s).groups = []
  s.explored = true
  seedSites(s)
  for (const key of ["wood", "fiber", "stone", "berry", "raw_water"]) {
    const sites = s.items.filter((i) => i.kind === "supply_" + key)
    for (const i of sites.slice(0, key === "stone" ? 2 : key === "berry" ? 3 : 1)) {
      stage(g, i.x, i.z + 0.7, 0)
      const old = s.p.bag[key] || 0
      s.p.intent = i.id
      g.arrive()
      g.tick()
      assert.ok(s.p.bag[key] > old, key)
      const n = s.p.bag[key]
      s.p.cool = 0
      s.p.intent = i.id
      g.arrive()
      assert.equal(s.p.bag[key], n)
    }
  }
  const bush = s.items.find((i) => i.kind === "berry")!
  stage(g, bush.x + 1, bush.z, 0)
  s.p.intent = bush.id
  g.arrive()
  g.tick()
  complete(g, "gather")
  complete(g, "stone")
  complete(g, "berries")
  complete(g, "water")
  stage(g, 0, 60, 0)
  for (let i = 0; i < 2 * T; i++) g.tick()
  complete(g, "forest")
  for (const tree of s.items.filter((i) => i.kind === "tree" && i.id.startsWith("grove_")).slice(0, 3)) {
    stage(g, tree.x + 1, tree.z, 0)
    for (let j = 0; j < 3; j++) {
      s.p.cool = 0
      s.p.intent = tree.id
      g.arrive()
    }
    assert.equal(tree.gone, s.day)
  }
  g.tick()
  complete(g, "timber")
})
test("crafting events count successful orders and station types independently", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  const recipes = ["pick","nails","bat", "clean_water", "meal", "thread", "cloth", "sling", "slow_mat", "small_pack"]
  kit(s).minimum = 32
  const stationIds: Record<string, string> = { workbench: "bench", stove: "stove" }
  for (const k of ["sewing_table", "forge", "engineering_table", "apothecary_table"]) {
    const i = prop("fixture_" + k, k, 0, 1, -5, 1.2, 1.2)
    s.items.push(i)
    stationIds[k] = i.id
  }
  for (const output of recipes) {
    const r = catalog.find((r) => r.output === output)!
    const station = r.station === "hands" ? undefined : get(s, stationIds[r.station])
    if (station) stage(g, station.x, station.z + 1.4, 0)
    else stage(g, -4, -1, 1)
    Object.assign(s.p.bag, r.inputs)
    s.p.xp[r.skill] = 425
    assert.match(startOrder(s, r.output, station?.id), /^Making/)
    assert.match(settle(s), /ready/)
    g.tick()
  }
  for (const id of ["hand", "weapon", "boil", "cook", "trade"]) complete(g, id)
  const upgrade = catalog.find((r) => r.opens && r.station === "workbench" && r.level === 1)!
  const bench = get(s, "bench")
  stage(g, bench.x, bench.z - 1.4, 0)
  Object.assign(s.p.bag, upgrade.inputs)
  s.p.xp[upgrade.skill] = 425
  assert.match(startOrder(s, upgrade.output, bench.id, true), /^Making/)
  settle(s)
  g.tick()
  complete(g, "upgrade")
  stage(g, -8.5, 3.5, 0)
  g.command({ type: "mat" })
  complete(g, "trap")
})
test("carry, window and door placement use existing validation, cover shot, combat and repair", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  const shelf = get(s, "shelf")
  stage(g, shelf.x, shelf.z + 1.3, 1)
  g.command({ type: "carry", id: "shelf" })
  assert.equal(s.carry, shelf.id)
  stage(g, -8, 3.5, 0)
  const q = alignment(shelf, get(s, "window"))
  g.place(q, q.rot)
  assert.equal(s.carry, "")
  complete(g, "move")
  complete(g, "window")
  const sofa = get(s, "sofa")
  stage(g, sofa.x, sofa.z + 1.7, 0)
  g.command({ type: "carry", id: sofa.id })
  assert.equal(s.carry, sofa.id)
  stage(g, 0, 4.8, 0)
  const door = alignment(sofa, get(s, "back"))
  g.place(door, door.rot)
  assert.equal(s.carry, "")
  complete(g, "door")
  // Remove the furniture so this practice shot has a legitimate clear opening.
  stage(g, -8, 3.5, 0)
  g.command({ type: "carry", id: shelf.id })
  assert.equal(s.carry, shelf.id)
  for (let x = -8; x <= -5 && s.carry; x += 0.5)
    for (let z = 1; z <= 5 && s.carry; z += 0.5)
      if (g.previewPlacement(pos(x, z), 0) && Math.abs(z - 3.5) > 1.2) g.place(pos(x, z), 0)
  assert.equal(s.carry, "")
  get(s, "window").hp = 0
  stage(g, -8, 3.5, 0)
  s.p.angle = -Math.PI / 2
  g.command({ type: "gear", key: "sling" })
  g.swing()
  complete(g, "cover")
  s.p.bag.wood = 4
  g.command({ type: "repair" })
  complete(g, "repair")
  stage(g, 50, 90, 0)
  kit(s).groups = []
  s.explored = true
  for (let i = 0; i < 3; i++) {
    const u = {
      ...pos(50, 94),
      id: "mob_0_" + i,
      hp: 30,
      max: 30,
      path: [],
      lane: "patrol" as const,
      hitAt: 0,
      focus: "",
      slow: 0,
      wave: false,
      credit: [],
      hurt: 0,
      investigate: 0,
      noise: pos(50, 94),
    }
    s.units.push(u)
    s.p.angle = 0
    for (let n = 0; n < 6 && s.units.includes(u); n++) {
      s.p.cool = 0
      g.swing()
    }
    assert.ok(!s.units.includes(u))
  }
  assert.equal(s.p.xp.done_kill,1)
  stage(g, -4, -1, 1)
  s.day = 3
  s.time = day
  g.startWave()
  while (s.wave) g.tick()
  complete(g, "wave")
})
