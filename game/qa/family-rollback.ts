import {laneView} from "../src/townSave"
import * as current from "../src/sim"
import assert from "node:assert/strict"
// Extract the reviewed parent as described in docs/playtesting/family-controls.md.
const prior = "../../.work/baseline/game/src/sim.ts"
const { Game, fresh, get, validate }: typeof current = await import(prior)
for (const slot of ["normal", "practice"] as const) {
  const prev = new Game(fresh(slot))
  prev.s.house = 183
  prev.s.p.gold = 72
  prev.s.p.look.accessory = 4
  prev.command({ type: "use", id: "shelf" })
  for (let i = 0; i < 500 && !prev.s.carry; i++) prev.tick()
  prev.command({ type: "use", id: "stairs-up" })
  for (let i = 0; i < 500 && !(prev.s.p.stair && prev.s.p.stair.progress < 0.6); i++) prev.tick()
  assert(prev.s.p.stair)
  get(prev.s, "window").hp = 34
  const old = structuredClone(prev.s)
  const g = new current.Game(current.validate(structuredClone(old), slot))
  assert.deepEqual(laneView(g.s), old)
  g.s.p.look.details = 63
  g.s.p.held = "axe"
  const next = structuredClone(g.s)
  const back = validate(laneView(next), slot)
  assert.deepEqual(back, old)
  const restored = new Game(back)
  for (let i = 0; i < 150 && restored.s.p.stair; i++) restored.tick()
  assert(!restored.s.p.f && !restored.s.p.stair)
  assert.equal(restored.s.carry, "shelf")
  assert.deepEqual(current.validate(structuredClone(next), slot), next)
  console.log(
    slot,
    "exact round trip, older engine resumes and lands, new overlay and equipment survive current reader",
  )
}
