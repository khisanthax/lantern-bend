import test from "node:test"
import assert from "node:assert/strict"
import { fresh, Game, get, validate } from "../src/sim"
import { prop, pos, day } from "../src/content"
import { alignment, layers, maximum, repairInfo } from "../src/defense"
import { kit } from "../src/workshop"
test("prior paused undo retains proportional durability after migration", () => {
  const s = fresh("normal")
  delete s.work!.defenseItems
  delete s.p.xp.defense_revision
  get(s, "back").hp = 100
  get(s, "shelf").hp = 120
  s.paused = true
  s.undo = { items: structuredClone(s.items), look: s.p.look }
  const state = validate(s, "normal"),
    g = new Game(state)
  assert.equal(get(state, "back").hp, 250)
  g.command({ type: "undo" })
  assert.equal(get(state, "back").hp, 250)
  assert.equal(get(state, "shelf").hp, 1000)
})
test("blocked shot and bare doorway cannot grant protected or aim credit", () => {
  const s = fresh("normal"),
    g = new Game(s)
  Object.assign(s.p, { x: -8.5, z: 3.5, f: 0, angle: -Math.PI / 2 })
  g.command({ type: "gear", key: "sling" })
  const u = {
    ...pos(-12, 3.5),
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
    noise: pos(-12, 3.5),
  }
  s.units = [u]
  g.swing()
  assert.equal(u.hp, 100)
  assert.equal(s.p.xp.done_aim, undefined)
  assert.equal(s.p.xp.done_cover, undefined)
  get(s, "window").hp = 0
  s.p.cool = 0
  g.swing()
  assert.ok(u.hp < 100)
  assert.equal(s.p.xp.done_cover, 1)
  delete s.p.xp.done_cover
  delete s.p.xp.quest_cover
  get(s, "back").hp = 0
  Object.assign(s.p, { x: 0, z: 5.5, angle: 0, cool: 0 })
  Object.assign(u, pos(0, 9))
  g.swing()
  assert.equal(s.p.xp.done_cover, undefined)
})
test("off-center bars do not protect another opening; mallet pays proportional material", () => {
  const s = fresh("normal"),
    g = new Game(s)
  const window = get(s, "window"),
    bar = prop("offside", "steel_bars", 0, -10.5, 6, 0, 0, 1, 5000)
  s.items.push(bar)
  assert.deepEqual(
    layers(s, window).map((i) => i.id),
    ["window"],
  )
  const door = get(s, "back")
  door.hp = 10
  Object.assign(s.p, { x: 0, z: 5.5, f: 0 })
  s.p.bag.mallet = 1
  s.p.bag.wood = 1
  g.command({ type: "gear", key: "mallet" })
  assert.equal(door.hp, 110)
  assert.equal(s.p.bag.wood, 0)
  s.p.bag.wood = 2
  g.command({ type: "gear", key: "mallet" })
  assert.equal(door.hp, 250)
  assert.equal(s.p.bag.wood, 0)
})
test("death during scheduled wave cannot award survived or undamaged preparation", () => {
  const s = fresh("practice"),
    g = new Game(s)
  s.time = day
  g.startWave()
  Object.assign(s.p, { f: 0, x: 0, z: 12, hp: 1 })
  Object.assign(s.units[0], { x: 0, z: 12.6, focus: "player", hitAt: s.tick + 1 })
  g.tick()
  assert.equal(s.p.dead, 100)
  for (let i = 0; i < 100; i++) g.tick()
  assert.equal(s.p.dead, 0)
  g.finish()
  assert.equal(s.p.xp.done_wave, undefined)
  assert.equal(s.p.xp.quest_prepared, undefined)
})
