import test from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, known, travelReason, validate, get } from "../src/sim"
import { stops } from "../src/district"
import { laneView, packWorld, readWorld } from "../src/townSave"

test("grove depletion, missing tools, unlimited bag and 2/5/10 day regrowth", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  const nodes = s.items.filter((i) => i.id.startsWith("grove_"))
  assert.equal(nodes.length, 148)
  // Leave the new ranged starter in storage during this resource-capacity fixture.
  s.storage.sling=s.p.bag.sling
  s.p.bag.sling=0
  const harvest = (id: string) => {
    s.p.cool = 0
    s.p.intent = id
    g.arrive()
  }
  for (const kind of ["tree", "fiber", "berry", "stone"]) {
    const i = nodes.find((i) => i.kind === kind)!
    Object.assign(s.p, { x: i.x + 1, z: i.z, f: 0 })
    if (kind === "tree") {
      s.p.bag.axe = 0
      harvest(i.id)
      assert.equal(i.hp, 3)
      s.p.bag.axe = 1
      harvest(i.id)
      harvest(i.id)
      assert.equal(i.hp, 1)
    }
    const start = s.p.bag.wood
    s.p.bag.wood = 5000
    harvest(i.id)
    assert.equal(s.p.bag.wood,kind==="tree"?5004:5000)
    s.p.bag.wood = start+(kind==="tree"?4:0)
    assert.equal(i.gone, 1)
    harvest(i.id)
    assert.equal(i.gone, 1)
  }
  assert.equal(s.p.bag.wood, 4)
  assert.equal(s.p.bag.resin, 1)
  assert.equal(s.p.bag.stone, 3)
  assert(s.p.bag.fiber >= 2 && s.p.bag.berry >= 2)
  Object.assign(s.p, { x: 0, z: 10 })
  const saved = readWorld(packWorld(s), "normal"),
    next = new Game(saved)
  for (let day = 1; day <= 10; day++) {
    next.dawn()
    for (const i of nodes.filter((i) => i.gone === 1)) {
      const days = i.kind === "tree" ? 10 : i.kind === "stone" ? 5 : 2
      assert.equal(get(saved, i.id).gone, day >= days ? -1 : 1)
    }
  }
})
test("travel is per world, survives rollback, and cannot bypass active threats or tasks", () => {
  const s = fresh("normal"),
    g = new Game(s)
  s.explored = true
  const q = stops[2]
  assert(!known(s, q.name))
  Object.assign(s.p, { x: q.x + 19, z: q.z, f: 0 })
  g.tick()
  assert(!known(s, q.name))
  s.p.x -= 2
  g.tick()
  assert(known(s, q.name))
  assert(!known(fresh("practice"), q.name))
  const packed = packWorld(s)
  assert.deepEqual(readWorld(packed, "normal"), s)
  const old = laneView(s)
  assert.equal(old.p.z, 10)
  old.tick++
  old.p.gold = 52
  const recovered = readWorld(old, "normal", s)
  assert.equal(recovered.p.gold, 52)
  assert(known(recovered, q.name))
  assert.throws(() => readWorld(packed, "practice"))
  assert.equal(travelReason(s, "Home"), "")
  for (const state of [{ wave: 1 }, { carry: "shelf" }, { craft: 1 }, { paused: true }])
    assert(travelReason({ ...s, ...state }, "Home"))
  assert(travelReason({ ...s, p: { ...s.p, stair: { direction: 0, progress: 0.5 } } }, "Home"))
  g.explore()
  const zombie = s.units[0]
  Object.assign(zombie, { x: s.p.x + 2, z: s.p.z })
  assert(travelReason(s, "Home"))
  Object.assign(zombie, { x: 0, z: 10 })
  const x = s.p.x
  g.command({ type: "travel", name: "Home" })
  assert.equal(s.p.x, x)
  s.units = []
  g.command({ type: "travel", name: "Home" })
  assert.equal(s.p.z, 10)
  assert(known(validate(structuredClone(s), "normal"), q.name))
})
