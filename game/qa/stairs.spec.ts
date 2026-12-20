import { test } from "node:test"
import assert from "node:assert/strict"
import { flight, landing, dist, rise, socket, T } from "../src/content"
import { Game, freshLegacy as fresh, get, validate } from "../src/sim"
import { model, releaseGeometry } from "../src/art"

function until(g: Game, done: () => boolean) {
  for (let i = 0; i < 600 && !done(); i++) g.tick()
  assert(done(), JSON.stringify(g.s.p))
}
for (const slot of ["normal", "practice"] as const) {
  test(slot + " · manual steps, stop, reverse, save on a tread and carry both ways", () => {
    const g = new Game(validate(JSON.parse(JSON.stringify(fresh(slot))), slot))
    g.command({ type: "use", id: "shelf" })
    until(g, () => g.s.carry === "shelf")
    g.command({ type: "use", id: "stairs-up" })
    until(g, () => !!g.s.p.stair)
    let p = g.s.p
    assert.equal(dist(p, landing[1]), 0)
    const start = g.s.tick
    for (let i = 0; i < 28; i++) {
      const last = { ...p },
        u = p.stair!.progress
      g.tick({ x: 0, z: 1 })
      const t = p.stair!.progress
      assert(t < u)
      assert(dist(p, flight(t)) < 0.0001)
      assert(Math.abs(Math.hypot(dist(p, last), rise * (u - t)) - 1.8 / T) < 0.0001)
      assert.equal(p.f, 1)
    }
    const stop = p.stair!.progress
    g.tick()
    g.command({ type: "cancel" })
    g.command({ type: "place", to: socket, rot: 1 })
    for (let i = 0; i < 10; i++) g.tick()
    assert.equal(g.s.tick, start + 39)
    assert.equal(stop, p.stair!.progress)
    g.s = validate(structuredClone(g.s), slot)
    p = g.s.p
    assert.equal(stop, p.stair!.progress)
    g.command({ type: "climb", direction: 1 })
    until(g, () => !p.stair)
    assert.equal(p.f, 1)
    assert.equal(dist(p, landing[1]), 0)
    // Step onto the top landing and off the bottom with directional input only.
    for (let i = 0; i < 68; i++) g.tick({ x: 0, z: 1 })
    assert.equal(p.f, 0)
    assert(p.z > landing[0].z)
    for (let i = 0; i < 80; i++) g.tick({ x: 0, z: -1 })
    assert.equal(p.f, 1)
    assert(p.z < landing[1].z)
    assert.equal(g.s.carry, "shelf")
    g.command({ type: "use", id: "stairs-up" })
    until(g, () => p.f === 0)
    assert.equal(g.s.carry, "shelf")
    g.command({ type: "use", id: "window" })
    until(g, () => !g.s.carry)
    assert.equal(g.s.items.filter((i) => i.id === "shelf").length, 1)
    assert.equal(dist(get(g.s, "shelf"), socket), 0)
    assert.equal(get(g.s, "shelf").hp, 1000)
  })
}
test("earlier stair approach re-routes to an actual landing, blocked exit cancels safely", () => {
  const g = new Game(fresh("normal")),
    p = g.s.p
  Object.assign(p, { x: -0.75, z: -1.5, intent: "stairs-up" })
  g.tick()
  assert.equal(p.f, 1)
  assert(p.path.length)
  until(g, () => !!p.stair)
  const bad = structuredClone(g.s)
  bad.p.z += 1
  assert.throws(() => validate(bad, "normal"), /stair/)
  until(g, () => p.f === 0)
  Object.assign(get(g.s, "bag0"), landing[1])
  g.command({ type: "use", id: "stairs-down" })
  assert(!p.stair)
  assert(!p.path.length)
  assert.equal(p.f, 0)
})
test("timed wave keeps running on a stationary stair and through a mid-flight restore", () => {
  const g = new Game(fresh("practice"))
  g.command({ type: "dusk" })
  g.command({ type: "use", id: "stairs-up" })
  until(g, () => !!g.s.p.stair && g.s.p.stair.progress < 0.5)
  const tick = g.s.tick,
    wave = g.s.wave
  g.s = validate(JSON.parse(JSON.stringify(g.s)), "practice")
  assert(g.s.p.stair!.direction < 0)
  g.command({ type: "climb", direction: 0 })
  for (let n = 0; n < 30; n++) g.tick()
  assert.equal(g.s.tick, tick + 30)
  assert.equal(g.s.wave, wave - 30)
  assert.equal(g.s.units.length, 6)
  g.command({ type: "walk", to: landing[0] })
  until(g, () => g.s.p.f === 0)
})
test("all full-height tree variants and both flights have finite model attributes", () => {
  const s = fresh("practice")
  for (const style of ["Storybook", "Blocky"] as const) {
    for (const item of [
      get(s, "stairs-down"),
      get(s, "stairs-up"),
      ...Array.from({ length: 6 }, (_, i) => ({ ...get(s, "pine"), id: "T" + i })),
    ]) {
      const m = model(item, style, s.day)
      for (const a of Object.values(m.geometry.attributes)) assert(a.array.every(Number.isFinite))
      releaseGeometry(m)
    }
  }
})
