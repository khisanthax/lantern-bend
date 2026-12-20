import test from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, get } from "../src/sim"
import { day, prop, pos, T, dist } from "../src/content"
import { alignment, maximum, exteriorAlignment } from "../src/defense"
import { kit } from "../src/workshop"

const scenarios = [
  "unprepared",
  "bookcase",
  "multi",
  "traps",
  "reinforced",
  "advanced",
  "starting",
  "ranged",
  "repair",
]
for (const night of [3, 6, 9, 12, 15, 18])
  for (const scenario of scenarios)
    test("survival night " + night + " " + scenario, () => {
      const s = fresh("practice"),
        g = new Game(s)
      s.day = night
      s.time = day
      const glass = get(s, "window"),
        back = get(s, "back"),
        front = get(s, "front"),
        shelf = get(s, "shelf")
      if (["bookcase", "multi", "advanced", "repair"].includes(scenario))
        Object.assign(shelf, { ...alignment(shelf, glass), f: 0 })
      if (["multi", "advanced"].includes(scenario)) {
        const sofa = get(s, "sofa")
        Object.assign(sofa, alignment(sofa, back))
      }
      if (["reinforced", "advanced"].includes(scenario)) {
        for (const [opening, kind] of [
          [glass, scenario === "advanced" ? "steel_bars" : "bars"],
          [back, scenario === "advanced" ? "steel_gate" : "iron_door"],
          [front, scenario === "advanced" ? "steel_gate" : "iron_door"],
        ] as const) {
          const i = prop("fixture_" + opening.id + "_" + kind, kind, 0, opening.x, opening.z, 0, 0)
          Object.assign(i, exteriorAlignment(i, opening))
          i.hp = maximum(kind)
          s.items.push(i)
        }
      }
      if (["traps", "advanced"].includes(scenario)) {
        for (const [j, x, z] of [
          [0, -12, 3.5],
          [1, 0, 9],
          [2, -11, 4],
          [3,0,-9],
        ]) {
          const trap = prop("fixture_trap_" + j, "spike_strip", 0, x, z)
          trap.charges = 10
          s.items.push(trap)
        }
      }
      if (scenario === "ranged" || scenario === "repair" || scenario === "starting") {
        Object.assign(s.p, { f: 0, x: -8, z: 3.5, angle: -Math.PI / 2 })
        if (scenario === "ranged") {
          glass.hp=0
          const bars=prop("fixture_ranged_bars","bars",0,glass.x,glass.z,0,0)
          Object.assign(bars,exteriorAlignment(bars,glass));bars.hp=2500;s.items.push(bars)
          g.command({ type: "gear", key: "sling" })
        }
        if (scenario === "repair") {
          s.p.bag.wood = 20
          kit(s).minimum = 16
        }
        if (scenario === "starting") Object.assign(s.p, { x: 0, z: 5.5, angle: 0 })
      }
      const structures = s.items.filter((i) =>
        ["window", "door", "bookcase", "sofa", "bars", "steel_bars", "iron_door", "steel_gate"].includes(
          i.kind,
        ),
      )
      const initial = Object.fromEntries(structures.map((i) => [i.id, i.hp]))
      let deaths = 0,
        breach: number | null = null,
        previousDead = false,
        minHp = 100
      const actors = new Map<string, string>(),
        wood = s.p.bag.wood
      g.startWave()
      const total = s.reserve + s.units.filter((u) => u.wave).length
      assert.equal(total, [12, 18, 24, 32, 40, 50][night / 3 - 1])
      for (let t = 0; t < 3600 && s.wave; t++) {
        for (const u of s.units)
          if (u.wave)
            actors.set(
              u.id,
              u.lane === "window" ? "window" : Number(u.id.split("-")[1]) % 3 === 0 ? "front" : "back",
            )
        if (scenario === "ranged" || scenario === "starting") {
          const u = s.units.filter((u) => u.wave).sort((a, b) => dist(a, s.p) - dist(b, s.p))[0]
          if (u && !s.p.cool && !s.p.f && !s.p.dead) {
            s.p.angle = Math.atan2(u.x - s.p.x, u.z - s.p.z)
            g.swing()
          }
        }
        if (scenario === "repair" && t % 20 === 0 && !s.p.dead) g.command({ type: "repair" })
        g.tick()
        if (!s.p.hp && !previousDead) deaths++
        previousDead = !!s.p.dead
        minHp = Math.min(minHp, s.p.hp)
        if (breach === null && ((initial.window>0&&glass.hp===0)||back.hp===0||front.hp===0)) breach = t / T
      }
      assert.equal(s.wave, 0)
      assert.equal(s.paid.length, 1)
      assert.ok(actors.size>=6)
      if(scenario==="unprepared")assert.ok(breach!==null&&breach<90)
      if(scenario==="bookcase"||scenario==="multi")assert.ok(shelf.hp>0)
      if(scenario==="reinforced"||scenario==="advanced")assert.ok(glass.hp>0&&back.hp>0&&front.hp>0&&deaths===0)
      if(scenario==="ranged"){assert.equal(s.p.xp.done_cover,1);assert.ok(s.p.gold>0);if(night===3)assert.equal(deaths,0)}
      console.log(
        JSON.stringify({
          night,
          scenario,
          total,
          activated: actors.size,
          window: [...actors.values()].filter((l) => l === "window").length,
          back: [...actors.values()].filter((l) => l === "back").length,
          front: [...actors.values()].filter((l) => l === "front").length,
          breach,
          damage: Object.fromEntries(structures.map((i) => [i.id, initial[i.id] - i.hp])),
          remaining: Object.fromEntries(structures.map((i) => [i.id, i.hp])),
          deaths,
          minHp,
          woodUsed: wood - s.p.bag.wood,
        }),
      )
    })
