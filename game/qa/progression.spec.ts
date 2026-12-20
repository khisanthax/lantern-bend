import test from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, get, validate } from "../src/sim"
import { B, T, flight, prop, dist, day, pos } from "../src/content"
import {
  catalog,
  kit,
  startOrder,
  settle,
  level,
  stations,
  recipeFor,
  type Recipe,
  capacity,
  slots,
} from "../src/workshop"
import { seedSites, sites, gather } from "../src/forage"
import { protection, takeHit, extraHealth } from "../src/gear"
import { runDevices } from "../src/mechanisms"
import { stream, yard, seedGroups } from "../src/population"
import { obstacles, valid } from "../src/nav"
import { packWorld, readWorld } from "../src/townSave"

// Isolate economy from travel. The test ledger holds only earned surplus.
// Stage approaches and advance days and order timers, never grant XP or ingredients.
test("empty stock reaches every action on earned XP and harvested supplies", () => {
  const s = fresh("normal"),
    p = s.p,
    bag = p.bag
  for (const k in bag) bag[k] = 0
  s.storage = {}
  const ledger: Record<string, number> = {}
  seedSites(s)
  const done = new Set<string>()
  function park() {
    for (const k in bag)
      if (bag[k]) {
        ledger[k] = (ledger[k] || 0) + bag[k]
        bag[k] = 0
      }
  }
  function withdraw(k: string, n: number) {
    assert.ok(ledger[k] >= n, k)
    ledger[k] -= n
    bag[k] = (bag[k] || 0) + n
  }
  function supply(k: string, n: number) {
    while ((ledger[k] || 0) < n) {
      const input = recipeFor(k)
      if (input) {
        produce(input)
        continue
      }
      const sample = sites.find((i) => i.kind === "supply_" + k)!
      const i = get(s, sample.id)
      const tool =
        k === "raw_water" ? "cup" : k === "resin" ? "axe" : i.id.includes("rocky_forest") ? "pick" : ""
      if (tool) {
        supply(tool, 1)
        withdraw(tool, 1)
      }
      s.day = Math.max(s.day, kit(s).depleted[i.id] || 1)
      p.cool = 0
      i.gone = -1
      Object.assign(p, { x: i.x, z: i.z, f: 0 })
      assert.match(gather(s, i), /^\+/)
      park()
    }
  }
  const benches = new Map<string, ReturnType<typeof prop>>()
  function produce(r: Recipe) {
    let bench = benches.get(r.station)
    if (r.level) {
      if (!bench) {
        produce(recipeFor(r.station)!)
        bench = benches.get(r.station)!
      }
      while (level(bench) < r.level)
        produce(catalog.find((x) => x.opens && x.station === r.station && x.level === level(bench!))!)
    }
    while ((p.xp[r.skill] || 0) < B.skills.cumulativeXp[r.minRank]) {
      produce(catalog.find((x) => x.skill === r.skill && !x.minRank && !x.opens)!)
    }
    while (Object.entries(r.inputs).some(([k, n]) => (ledger[k] || 0) < n))
      for (const [k, n] of Object.entries(r.inputs)) supply(k, n)
    for (const [k, n] of Object.entries(r.inputs)) withdraw(k, n)
    assert.ok(slots(bag) <= capacity(s))
    if (bench) Object.assign(p, { x: bench.x, z: bench.z + 1.4, f: 1 })
    assert.match(startOrder(s, r.output, bench?.id, !!r.opens), /^Making/, r.id)
    assert.match(settle(s), /ready/)
    if (stations.has(r.output)) {
      assert.equal(bag[r.output], 1)
      bag[r.output]--
      const desk = prop("crafted_" + r.output, r.output, 1, -6 + 2 * benches.size, 2, 1, 1)
      benches.set(r.output, desk)
      s.items.push(desk)
    }
    done.add(r.id)
    park()
  }
  for (const r of [...catalog].sort((a, b) => a.level - b.level)) if (!done.has(r.id)) produce(r)
  assert.equal(done.size, 185)
  assert.equal(benches.size, 6)
  for (const target of benches.values()) assert.equal(level(target), 3)
})
test("thirty-member drove persists across unloading without instant replacements", () => {
  const s = fresh("normal"),
    g = new Game(s)
  Object.assign(s.p, { x: 50, z: 95, f: 0 })
  kit(s).groups = [{ x: 80, z: 95, size: 30, course: 0, zone: "school", rest: {}, injuries: {} }]
  const boxes = obstacles(s, 0, true)
  stream(s, boxes)
  assert.equal(s.units.length, 30)
  const u = s.units[0],
    hurt = s.units[1]
  g.damage(u, 100)
  g.damage(hurt, 5)
  s.p.x = -80
  stream(s, boxes)
  assert.equal(s.units.length, 0)
  const copy = readWorld(packWorld(s), "normal")
  copy.p.x = 50
  stream(copy, boxes)
  assert.equal(copy.units.length, 29)
  assert.equal(copy.units.find((q) => q.id === hurt.id)?.hp, hurt.hp)
  copy.tick += 181 * T
  stream(copy, boxes)
  assert.equal(copy.units.length, 30)
})

test("raw drinks accumulate risk and an antidote ends the actual penalty", () => {
  const s = fresh("normal"),
    g = new Game(s)
  s.p.water = 0
  s.p.bag.raw_water = 3
  s.p.bag.antidote = 1
  for (let i = 0; i < 3; i++) g.command({ type: "gear", key: "raw_water" })
  assert.equal(s.p.water, 75)
  assert.ok(kit(s).buffs.upset > 0)
  s.p.energy = 0
  g.tick()
  assert.equal(s.p.energy, 0.3)
  g.command({ type: "gear", key: "antidote" })
  assert.equal(kit(s).buffs.upset, undefined)
  assert.equal(s.p.bag.antidote, 0)
})
for (const task of ["combat", "stairs", "harvest", "travel", "furniture", "placement"])
  test("death and reload during " + task, () => {
    const s = fresh("practice"),
      g = new Game(s)
    s.time = day
    g.startWave()
    Object.assign(s.p, { f: 0, x: 0, z: 4, hp: 1, gold: 713 })
    Object.assign(s.p.bag, { large_pack: 1, steel_sword: 1, forge: 1 })
    const before = structuredClone(s.p.bag)
    Object.assign(kit(s), { pack: "large_pack", weapon: "steel_sword" })
    if (task === "stairs") Object.assign(s.p, flight(0.1), { stair: { progress: 0.1, direction: 0 } })
    if (task === "placement") g.command({ type: "furnish", id: "forge" })
    if (task === "furniture") {
      s.carry = "shelf"
      get(s, "shelf").f = 0
    }
    if (task === "harvest" || task === "travel") {
      s.p.path = [pos(0, 5)]
      if (task === "harvest") s.p.intent = "tree"
    }
    Object.assign(s.units[0], { x: s.p.x, z: s.p.z + 0.6, focus: "player", hitAt: 1 })
    g.tick()
    assert.equal(s.p.dead, 100)
    const saved = readWorld(packWorld(s), "practice"),
      next = new Game(saved)
    for (let i = 0; i < 100; i++) next.tick()
    assert.equal(saved.p.f, 1)
    assert.equal(saved.p.hp, 100)
    assert.equal(saved.p.shield, 200)
    assert.equal(saved.carry, "")
    assert.equal(saved.p.stair, undefined)
    assert.equal(saved.p.gold, 713)
    assert.equal(saved.work?.weapon, "steel_sword")
    assert.equal(saved.work?.pack, "large_pack")
    assert.deepEqual(saved.p.bag, before)
    assert.equal(saved.items.filter((i) => i.id === "shelf").length, 1)
    assert.ok(!saved.items.some((i) => i.id.startsWith("made_")))
  })

test("equipment and apothecary ranks progress, temporary health absorbs real hits", () => {
  const s = fresh("normal"),
    g = new Game(s),
    a = kit(s),
    p = s.p
  const equip = (key: string) => {
    p.bag[key] = 1
    g.command({ type: "gear", key })
    return protection(s)
  }
  assert.deepEqual(["cloth_vest", "quilted_vest", "hide_vest", "armored_vest"].map(equip), [1, 2, 3, 4])
  a.wear = {}
  assert.deepEqual(["herbal_paste", "resistance_tonic", "guard_elixir"].map(equip), [1, 2, 3])
  a.buffs = {}
  p.hp = 50
  equip("hearty_stew")
  assert.equal(extraHealth(s), 15)
  takeHit(s)
  assert.equal(p.hp, 50)
  assert.equal(extraHealth(s), 9)
  s.tick += 60 * T
  assert.equal(extraHealth(s), 0)
  equip("wood_sword")
  g.swing()
  const cooldown = p.cool
  p.cool = 0
  equip("bat")
  g.swing()
  assert.ok(p.cool > cooldown)
  seedSites(s)
  const water = s.items.find((i) => i.kind === "supply_raw_water")!
  p.cool = 0
  for (const k in p.bag) p.bag[k] = 0
  p.bag.cup = 1
  gather(s, water)
  assert.equal(p.bag.raw_water, 1)
})
test("spike strip hits across a lane and frost launches before freezing", () => {
  const s = fresh("practice"),
    g = new Game(s)
  s.time = day
  g.startWave()
  const [a, b] = s.units
  Object.assign(a, pos(0.5, 10))
  Object.assign(b, pos(-2, 10))
  const trap = prop("test_pad", "spike_strip", 0, 0, 10)
  trap.charges = 3
  s.items.push(trap)
  runDevices(g)
  assert.ok(a.hp < a.max && b.hp < b.max)
  trap.kind = "frost_pad"
  s.tick += T
  runDevices(g)
  assert.ok((a.pushed || 0) > s.tick && (a.immobilized || 0) > a.pushed!)
  const point = pos(a.x, a.z)
  g.tick()
  assert.ok(dist(point, a) > 0 && dist(point, a) <= 3.3 / T + 0.00001)
  trap.charges = 0
  while (s.tick < a.pushed!) g.tick()
  const frozen = pos(a.x, a.z)
  for (let i = 0; i < T; i++) g.tick()
  assert.equal(dist(frozen, a), 0)
})
test("every group anchor stays out of yard and moves across a quarter hour", () => {
  const s = fresh("normal"),
    boxes = obstacles(s, 0, true)
  const groups = (kit(s).groups = seedGroups(boxes))
  const start = structuredClone(groups)
  assert.ok(groups.every((g) => !yard(g) && valid(0, g, boxes)))
  Object.assign(groups[0], { x: -3.94, z: -5.47 })
  const travelled = groups.map(() => 0)
  for (let i = 0; i < 900; i++) {
    s.tick += T
    stream(s, boxes)
    for (const [j, g] of groups.entries()) {
      assert.ok(!yard(g) && valid(0, g, boxes))
      travelled[j] = Math.max(travelled[j], dist(g, start[j]))
    }
  }
  for (const [j, n] of travelled.entries()) assert.ok(n > 3, j + " moved " + n)
})
test("a scheduled wave never drops the active drove and restores all members on reload", () => {
  const s = fresh("normal"),
    g = new Game(s)
  Object.assign(s.p, { x: 50, z: 95, f: 0 })
  kit(s).groups = [{ x: 80, z: 95, size: 30, course: 0, zone: "school", rest: {}, injuries: {} }]
  g.explore()
  assert.equal(s.units.length, 30)
  s.day = 3
  s.time = day
  g.startWave()
  assert.equal(s.units.length, 36)
  const packed = packWorld(s)
  assert.equal(packed.townV1.units.length, 28)
  assert.deepEqual(readWorld(packed, "normal").units, s.units)
})

test("retain explicit legacy capacity, old links and overflow without repeating a migration", () => {
  const s = fresh("normal")
  delete s.work
  Object.assign(s.p, { capacity: 32, hotbar: ["axe", "bat", "cup", "", "", "meal"] })
  s.p.bag.wood = 660
  const copy = validate(s, "normal")
  assert.equal(capacity(copy), 32)
  assert.equal(copy.work?.quick.length, 10)
  assert.deepEqual(copy.work?.quick.slice(0, 6), ["axe", "bat", "cup", "", "", "meal"])
  assert.deepEqual(readWorld(packWorld(copy), "normal"), copy)
  assert.equal(copy.p.bag.wood, 660)
})
