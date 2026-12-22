import { test } from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, validate } from "../src/sim"
import { dist, T, pos } from "../src/content"
import { combatRules } from "../src/combat"
import { kit } from "../src/workshop"
import { movement, stickVector } from "../src/controls"
import { packWorld, readWorld } from "../src/townSave"

for (const pressure of [0.25, 0.5, 0.75, 1])
  for (const archetype of [0, 1, 2, 3, 4])
    test("sprint chase " + pressure + " archetype " + archetype, () => {
      const s = fresh("normal"),
        g = new Game(s)
      Object.assign(s.p, { x: 50, z: 90, f: 0 })
      kit(s).groups = []
      s.explored = true
      const u = {
        ...pos(47, 90),
        id: "mob_0_" + archetype,
        hp: 30,
        max: 30,
        path: [],
        lane: "patrol" as const,
        hitAt: 0,
        focus: "player",
        slow: 0,
        wave: false,
        credit: [],
        hurt: 0,
        investigate: 12 * T,
        noise: pos(50, 90),
      }
      s.units = [u]
      const start = pos(s.p.x, s.p.z),
        initial = dist(s.p, u)
      const stick = stickVector(pressure, 0),
        input = movement(stick.x, stick.z, 0)
      for (let i = 0; i < 60; i++) {
        const prev = pos(u.x, u.z)
        g.tick({ ...input, sprint: true })
        assert.ok(dist(prev, u) * T <= 3.000001)
      }
      assert.ok(Math.abs(dist(s.p, start) - 14.4) < 0.0001)
      assert.ok(dist(u, s.p) > initial + 5)
    })
test("stationary sprint preserves stamina, diagonal sprint has same speed", () => {
  const s = fresh("normal"),
    g = new Game(s)
  Object.assign(s.p, { x: 50, z: 90, f: 0 })
  s.explored = true
  kit(s).groups = []
  g.tick({ x: 0, z: 0, sprint: true })
  assert.equal(s.p.energy, 100)
  const start = pos(s.p.x, s.p.z)
  g.tick({ ...movement(0.25, 0.25, Math.PI / 3), sprint: true })
  assert.ok(Math.abs(dist(start, s.p) * T - 4.8) < 1e-6)
})
test("legacy starter entitlement is repaired once across compatible save views", () => {
  const s = fresh("normal")
  assert.equal(s.p.bag.sling, 1)
  delete s.p.bag.sling
  delete s.p.xp.starter_sling_checked
  // Earlier builds could record the receipt even when no sling was present.
  assert.equal(s.p.xp.starter_sling,1)
  const next = validate(s, "normal")
  assert.equal(next.p.bag.sling, 1)
  assert.equal(readWorld(packWorld(next), "normal").p.bag.sling, 1)
  next.p.bag.sling = 0
  assert.equal(readWorld(packWorld(next), "normal").p.bag.sling, 0)
})
test("indoor sound does not reach ground exterior or through floors", () => {
  const s = fresh("normal"),
    g = new Game(s)
  const u = {
    ...pos(0, 8),
    id: "mob_0_0",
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
    noise: pos(0, 8),
  }
  const inside = { ...u, id: "mob_0_1", ...pos(0, 5) }
  s.units = [u, inside]
  for (const radius of Object.values(combatRules.hearing)) {
    Object.assign(s.p, { x: 0, z: 6, f: 1 })
    g.sound(radius, s.p)
    assert.equal(u.investigate, 0)
    assert.equal(inside.investigate, 0)
    Object.assign(s.p, { f: 0 })
    g.sound(radius, s.p)
    assert.equal(u.investigate, 0)
    if (radius >= 1) assert.ok(inside.investigate > 0)
    inside.investigate = 0
  }
  g.sound(6, { ...pos(0, 10), f: 0 })
  assert.ok(u.investigate > 0)
  assert.equal(inside.investigate, 0)
})
for (const key of ["sling", "crossbow", "heavy_crossbow"])
  test("unlimited " + key, () => {
    const s = fresh("normal"),
      g = new Game(s)
    Object.assign(s.p, { x: 50, z: 90, f: 0, angle: 0 })
    s.p.bag[key] = 1
    s.p.bag.stone = 0
    g.command({ type: "gear", key })
    const u = {
      ...pos(50, 94),
      id: "mob_0_0",
      hp: 100,
      max: 100,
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
    s.units = [u]
    for (let n = 0; n < 3; n++) {
      s.p.cool = 0
      g.swing()
    }
    assert.ok(u.hp < 100)
    assert.equal(s.p.bag.stone, 0)
  })
