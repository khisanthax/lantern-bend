import { test } from "node:test"
import assert from "node:assert/strict"
import { initialYaw, movement, stickVector } from "../src/controls"
import { Game, freshLegacy as fresh, get, validate, restriction, canReachGlass } from "../src/sim"
import { landing, dist } from "../src/content"
import { obstacles, valid } from "../src/nav"
import { avatar, model, releaseGeometry } from "../src/art"

test("dead zone, diagonal clamping and camera-relative travel at all headings", () => {
  assert.deepEqual(stickVector(0.04, 0.01), { x: 0, z: 0 })
  assert.ok(stickVector(0.051,0).x>0)
  assert.ok(stickVector(0.1,0).x>stickVector(0.051,0).x)
  assert.equal(Math.hypot(stickVector(200,0).x,stickVector(200,0).z),1)
  for (let j = 0; j < 32; j++) {
    const yaw = (j * Math.PI) / 16
    const { x, z, pressure } = movement(0, -1, yaw)
    assert(Math.abs(x + Math.sin(yaw)) < 1e-9 && Math.abs(z + Math.cos(yaw)) < 1e-9)
    assert.equal(pressure, 1)
  }
  const d = stickVector(1, 1)
  assert(Math.abs(Math.hypot(d.x, d.z) - 1) < 1e-9)
  const g = new Game(fresh("normal")),
    before = { ...g.s.p }
  g.tick(movement(0.5, 0, initialYaw))
  assert(Math.abs(dist(g.s.p, before) - 0.06) < 1e-9)
  const stop = { ...g.s.p }
  g.tick()
  assert.equal(dist(stop, g.s.p), 0)
})
test("stick enters the flight, coasts zero steps on release and reverses after rotating", () => {
  const g = new Game(fresh("normal")),
    p = g.s.p
  Object.assign(p, landing[1])
  for (let i = 0; i < 10; i++) g.tick(movement(0, 0.5, 0))
  const at = p.stair!.progress
  assert(at < 1)
  g.tick()
  assert.equal(at, p.stair!.progress)
  g.tick(movement(0, 1, Math.PI))
  assert(p.stair!.progress > at)
})
test("wardrobe proximity respects floors, active waves and outdoors", () => {
  const g = new Game(fresh("practice"))
  g.startWave()
  assert.match(restriction(g.s), /ZOMBIE WAVE IN PROGRESS!/)
  g.s.wave = 0
  Object.assign(g.s.units[0], { x: -4, z: -1 })
  assert.equal(restriction(g.s), "")
  g.s.p.f = 0
  assert.match(restriction(g.s), /TOO CLOSE/)
  g.s.p.z = 9
  assert.equal(restriction(g.s), "GO INSIDE TO CHANGE CLOTHES.")
})
test("intentional glass damage has reach, tool, cooldown, persistence and repair checks", () => {
  const g = new Game(fresh("normal")),
    p = g.s.p,
    glass = get(g.s, "window")
  g.command({ type: "smash" })
  assert.equal(glass.hp, 60)
  Object.assign(p, { x: -8.5, z: 3.5, f: 0 })
  assert(canReachGlass(g.s))
  g.command({ type: "hold", tool: "cup" })
  g.command({ type: "smash" })
  assert.equal(glass.hp, 60)
  g.command({ type: "hold", tool: "axe" })
  for (let j = 1; j <= 5; j++) {
    g.command({ type: "smash" })
    g.command({ type: "smash" })
    assert.equal(glass.hp, 60 - j * 12)
    for (let t = 0; t < 14; t++) g.tick()
  }
  const restored = validate(JSON.parse(JSON.stringify(g.s)), "normal")
  assert.equal(get(restored, "window").hp, 0)
  assert.equal(restored.p.held, "axe")
  p.bag.wood = 2
  g.command({ type: "repair" })
  assert.equal(glass.hp, 60)
  assert.equal(p.bag.wood, 1)
})
test("selection never grants missing tools and a bat hit retains its cooldown and damage", () => {
  const g = new Game(fresh("practice")),
    p = g.s.p
  p.bag.axe = 0
  g.command({ type: "hold", tool: "axe" })
  assert.equal(p.held, undefined)
  g.startWave()
  Object.assign(p, { x: -8, z: 2, f: 0 })
  const u = g.s.units[0]
  Object.assign(u, { x: -8, z: 2.8 })
  const hp = u.hp
  g.command({ type: "swing" })
  g.command({ type: "swing" })
  assert.equal(p.cool, 14)
  assert.equal(u.hp, hp - 12)
})
for (const style of ["Storybook", "Blocky"] as const) {
  test(style + " · door frame survives a breach and a repair restores panel and enemy collision", () => {
    const g = new Game(fresh("normal")),
      door = get(g.s, "back")
    for (const hp of [250, 40, 0, 30]) {
      if (hp === 30) {
        Object.assign(g.s.p, { x: 0, z: 5.5, f: 0 })
        g.s.p.bag.wood = 3
        g.command({ type: "repair" })
      } else door.hp = hp
      const m = model(door, style, 1)
      assert.equal(!!m.getObjectByName("leaf"), hp > 0)
      assert(m.geometry.attributes.position.count > 0)
      assert.equal(valid(0, door, obstacles(g.s, 0, true)), !hp)
      assert(valid(0, door, obstacles(g.s, 0)))
      releaseGeometry(m)
    }
  })
  test(style + " · outfit layers render and retain the original appearance indices", () => {
    const s = fresh("normal"),
      look = { ...s.p.look }
    s.p.look.details = 1023
    const saved = validate(JSON.parse(JSON.stringify(s)), "normal")
    assert.deepEqual(saved.p.look, { ...look, details: 1023 })
    const a = avatar(style, look),
      b = avatar(style, saved.p.look)
    assert(b.geometry.attributes.position.count > a.geometry.attributes.position.count)
    releaseGeometry(a)
    releaseGeometry(b)
  })
}
