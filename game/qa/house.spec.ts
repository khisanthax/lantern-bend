import { test } from "node:test"
import assert from "node:assert/strict"
import { Game, freshLegacy as fresh, get, validate, apply } from "../src/sim"
import { day, pos, landing, T, dist } from "../src/content"
import { obstacles, valid } from "../src/nav"
import { localSession, dispatch } from "../src/session"

function advance(g: Game, n: number) {
  for (let j = 0; j < n; j++) g.tick()
}
function reach(g: Game, id: string) {
  g.command({ type: "use", id })
  for (let n = 0; n < 1400 && g.s.p.path.length; n++) g.tick()
  assert.ok(!g.s.p.path.length)
  assert.ok(!g.events.at(-1)?.text.startsWith("No clear path"), id)
}
test("clock repeats at 93 minutes if the attack times out and the player sleeps", () => {
  const g = new Game(fresh("practice")),
    s = g.s
  Object.assign(s.p, pos(-7, -3))
  g.command({ type: "dusk" })
  advance(g, s.wave)
  g.finish()
  assert.equal(s.house, 18)
  for (let n = 0; n < 3; n++) {
    g.command({ type: "sleep" })
    advance(g, day)
  }
  assert.equal(s.tick, 93 * 60 * T)
  assert.equal(s.day, 6)
  assert.equal(s.wave, 3600)
})
test("one versus three attackers, a barricaded kitchen and early victory with the bat", () => {
  for (const count of [1, 3]) {
    const g = new Game(fresh("practice")),
      s = g.s
    g.command({ type: "dusk" })
    s.reserve=0 // isolate exactly one or three attackers throughout
    s.units = s.units.slice(0, count)
    s.units.forEach((u, i) => Object.assign(u, pos(-11, 3 + i * 0.5)))
    const shelf = get(s, "shelf")
    Object.assign(shelf, { x: -9.5, z: 3.5, rot: 1, f: 0 })
    advance(g, 40)
    assert.equal(get(s, "window").hp, 60)
    advance(g, (60 * T) / count - 40)
    assert.equal(get(s, "window").hp, 2 * count)
    g.tick()
    assert.equal(get(s, "window").hp, 0)
    assert.equal(shelf.hp, 1000)
    assert.equal(valid(0, shelf, obstacles(s, 0)), false)
    Object.assign(s.p, { f: 0, x: -12, z: 3.5 })
    for (let j = 0; j < 3 * count; j++) {
      g.command({ type: "swing" })
      advance(g, 14)
    }
    assert.equal(s.wave, 0)
    assert.equal(s.p.gold, 7 * count)
    assert.equal(s.house, 18 + 3 * count)
    assert.ok(shelf.hp > 0)
    Object.assign(s.p, { x: -8.4, z: 3.5 })
    s.p.bag.wood = 3
    for (let j = 0; j < 3; j++) g.command({ type: "repair" })
    assert.equal(get(s, "window").hp, 60)
    assert.equal(s.p.bag.wood, 2)
  }
})
test("movement respects walls, sprint spends energy and stair exits are clear", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  for (let j = 0; j < 70; j++) g.tick({ x: 0, z: 1, sprint: true })
  assert.ok(s.p.z <= -0.47)
  assert.equal(s.p.energy, 65)
  assert.ok(valid(1, s.p, obstacles(s, 1)))
  advance(g, 100)
  assert.equal(s.p.energy, 100)
  reach(g, "stairs-up")
  assert.equal(s.p.f, 0)
  assert.equal(dist(s.p, landing[0]), 0)
  assert.ok(valid(0, s.p, obstacles(s, 0)))
  reach(g, "stairs-down")
  assert.ok(valid(1, s.p, obstacles(s, 1)))
  assert.equal(s.items.filter((i) => i.kind === "locked").length, 7)
})
test("paused move, rotation, invalid placement, undo, cancel and remove decor", () => {
  const g = new Game(fresh("normal")),
    s = g.s
  g.command({ type: "pause" })
  const original = { ...get(s, "bag0") }
  g.command({ type: "carry", id: "bag0" })
  g.command({ type: "place", to: landing[1], rot: 1 })
  assert.equal(s.carry, "bag0")
  g.command({ type: "place", to: pos(-3.25, -4.5), rot: 1 })
  assert.equal(s.carry, "")
  assert.equal(get(s, "bag0").rot, 1)
  assert.equal(get(s, "bag0").x, -3.25)
  g.command({ type: "undo" })
  assert.deepEqual(get(s, "bag0"), original)
  g.command({ type: "carry", id: "bag0" })
  g.command({ type: "cancel" })
  assert.deepEqual(get(s, "bag0"), original)
  g.command({ type: "toggle", id: "stars" })
  assert.equal(get(s, "stars").on, false)
  advance(g, 500)
  assert.equal(s.time, 0)
})
test("cupboard, stove, cooking reservations, interrupted work and timer reload conserve items", () => {
  const g = new Game(fresh("normal")),
    s = g.s,
    b = s.p.bag
  const take = () => g.command({ type: "transfer", take: true, key: "berry" })
  take()
  assert.equal(b.berry, 0)
  reach(g, "stairs-up")
  reach(g, "cupboard")
  for (let j = 0; j < 4; j++) take()
  assert.equal(b.berry, 3)
  assert.equal(s.storage.berry, 0)
  reach(g, "stove")
  g.command({ type: "make", id: "meal" })
  assert.equal(s.craft, 120)
  g.command({ type: "cancel" })
  g.command({ type: "cancel" })
  assert.equal(b.berry, 3)
  assert.equal(b.clean_water, 2)
  g.command({ type: "make", id: "meal" })
  advance(g, 119)
  const restored = new Game(validate(JSON.parse(JSON.stringify(s)), "normal"))
  assert.equal(restored.s.p.bag.meal, 2)
  advance(restored, 121)
  assert.equal(restored.s.p.bag.meal, 3)
  assert.equal(restored.s.p.bag.berry, 0)
  assert.equal(restored.s.p.bag.clean_water, 1)
  reach(restored, "berries")
  assert.ok(restored.s.p.bag.berry >= 2)
  reach(restored, "stone")
  advance(restored, 10)
  assert.equal(restored.s.p.bag.stone, 3)
  reach(restored, "stream")
  assert.equal(restored.s.p.bag.raw_water, 1)
  reach(restored, "stove")
  restored.command({ type: "make", id: "clean_water" })
  advance(restored, 100)
  assert.equal(restored.s.p.bag.clean_water, 2)
})
test("patrol is attracted by noise, paths around obstacles and survives wave cleanup", () => {
  const g = new Game(fresh("practice")),
    s = g.s
  reach(g, "stairs-up")
  reach(g, "pine")
  assert.equal(s.units.length, 0)
  g.command({ type: "walk", to: pos(0, 17) })
  advance(g, 140)
  const u = s.units.find((u) => !u.wave)!
  assert.ok(u)
  s.work!.groups=[] // isolate this patrol from streaming neighbors
  s.units = [u]
  Object.assign(u, { x: -13, z: 17, path: [], focus: "" })
  g.sound(16, s.p)
  advance(g, 12)
  assert.ok(u.investigate > s.tick)
  assert.ok(u.path.length)
  for (let j = 0; j < 100; j++) {
    g.tick()
    assert.ok(valid(0, u, obstacles(s, 0, true)))
  }
  g.command({ type: "dusk" })
  g.finish()
  assert.equal(s.units.length, 1)
  assert.equal(s.units[0].wave, false)
})
test("old saves gain only missing props and retain stable IDs, ownership and appearance", () => {
  const s = fresh("normal")
  const raw = JSON.parse(JSON.stringify(s))
  raw.items = raw.items.filter((i: { id: string }) => !["study", "board", "cabinet", "stream"].includes(i.id))
  delete raw.p.look.accessory
  delete raw.storage
  delete raw.order
  get(raw, "moon").on = true
  const loaded = validate(raw, "normal")
  assert.ok(get(loaded, "moon").on)
  assert.equal(loaded.p.look.accessory, 0)
  assert.ok(get(loaded, "study"))
  assert.deepEqual(validate(loaded, "normal"), loaded)
  assert.throws(() => validate({ ...s, carry: "lost" }, "normal"))
  assert.throws(() => validate({ ...s, items: [...s.items, s.items[0]] }, "normal"))
  assert.throws(() => validate({ ...s, order: "invalid" }, "normal"))
})
test("stale sequence, wrong actor and stale world port cannot write", () => {
  const g = new Game(fresh("normal")),
    port = localSession(g)
  assert.ok(dispatch(port, g, { type: "pause" }))
  assert.ok(!apply(g, { actor: "other", tick: 0, seq: 2, action: { type: "resume" } }))
  assert.ok(!port.send({ actor: "local", tick: 0, seq: 1, action: { type: "resume" } }))
  g.s = fresh("practice")
  assert.ok(!dispatch(port, g, { type: "pause" }))
  assert.ok(!g.s.paused)
})
