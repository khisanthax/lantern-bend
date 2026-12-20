import test from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, get, validate } from "../src/sim"
import {
  alignment,
  exteriorAlignment,
  exteriorKinds,
  heavyKinds,
  maximum,
  layers,
  repairDefense,
  repairInfo,
} from "../src/defense"
import { prop, pos, dist } from "../src/content"
import { obstacles, valid } from "../src/nav"
import { kit } from "../src/workshop"
import { furnishing } from "../src/furniture"

for (const kind of heavyKinds)
  for (const target of ["window", "back", "front"])
    test(kind + " at " + target, () => {
      const s = fresh("normal"),
        g = new Game(s)
      // Isolated cleared ground room. Keep real walls, doors, stairs, and spawn.
      for (const i of s.items) if (i.f === 0 && i.w && !["stairs", "locked"].includes(i.kind)) i.on = false
      const opening = get(s, target),catalog=furnishing(kind)
      const i = prop(
        catalog?"free_999":"made_fixture",
        kind,
        0,
        0,
        2,
        catalog?.w??(kind === "sofa" ? 3 : kind === "table" ? 2.3 : 1.6),
        catalog?.d??(kind === "table" ? 1.3 : 0.58),
        0,
        maximum(kind),
      )
      s.items.push(i)
      kit(s).defenseItems?.push(i.id)
      const q = alignment(i, opening)
      Object.assign(
        s.p,
        target === "window" ? { x: -7.7, z: 3.5, f: 0 } : { x: 0, z: Math.sign(opening.z) * 4.4, f: 0 },
      )
      s.carry = i.id
      assert.ok(g.previewPlacement(q, q.rot), kind + " " + target)
      g.place(q, q.rot)
      assert.equal(s.carry, "")
      assert.equal(dist(i, q), 0)
      assert.equal(layers(s, opening).at(-1)?.id, i.id)
      assert.equal(valid(0, i, obstacles(s, 0, true)), false)
      i.hp = maximum(kind) - 201
      s.p.bag.wood = 3
      assert.equal(repairInfo(s, i).cost, 3)
      assert.equal(repairDefense(s, i), "Repaired")
      assert.equal(s.p.bag.wood, 0)
      const saved = validate(s, "normal")
      assert.equal(get(saved, i.id).hp, maximum(kind))
    })

test("two openable gates have a real escape path, occupied gate cannot close",()=>{
 const s=fresh("normal"),g=new Game(s)
 for(const i of s.items)if(i.f===0&&i.w&&!["stairs","locked"].includes(i.kind))i.on=false
 for(const id of ["back","front"]){
 const opening=get(s,id),i=prop("made_gate_"+id,"steel_gate",0,0,0,0,0,0,10000)
 s.items.push(i);s.carry=i.id
 Object.assign(s.p,{f:0,x:0,z:Math.sign(opening.z)*5})
 const q=exteriorAlignment(i,opening)
 assert.ok(g.previewPlacement(q,q.rot))
 g.place(q,q.rot);assert.equal(s.carry,"")
 }
 Object.assign(s.p,{f:0,x:0,z:-5.7})
 g.command({type:"use",id:"made_gate_front"})
 for(let j=0;j<200&&s.p.path.length;j++)g.tick()
 assert.equal(s.work!.depleted.made_gate_front,1)
 const gate=get(s,"made_gate_front")
 g.command({type:"walk",to:pos(0,-9)})
 for(let j=0;j<300&&s.p.path.length;j++)g.tick()
 assert.ok(s.p.z<-8)
 Object.assign(s.p,{x:gate.x,z:gate.z});s.p.intent=gate.id;g.arrive()
 assert.equal(s.work!.depleted.made_gate_front,1)
})

for (const kind of exteriorKinds)
  test(kind + " actual layer alignment and repair", () => {
    const s = fresh("normal"),
      g = new Game(s)
    for (const i of s.items) if (i.f === 0 && i.w && !["stairs", "locked"].includes(i.kind)) i.on = false
    const opening = get(s, /door|gate/.test(kind) ? "back" : "window")
    const i = prop("made_metal", kind, 0, 0, 2, 0, 0, 0, maximum(kind))
    s.items.push(i)
    kit(s).defenseItems?.push(i.id)
    Object.assign(s.p, opening.kind === "window" ? { x: -8, z: 3.5, f: 0 } : { x: 0, z: 5, f: 0 })
    s.carry = i.id
    const q = exteriorAlignment(i, opening)
    assert.ok(g.previewPlacement(q, q.rot))
    g.place(q, q.rot)
    assert.equal(s.carry, "")
    assert.equal(layers(s, opening)[0]?.id, i.id)
    assert.equal(valid(0, i, obstacles(s, 0, true)), false)
    i.hp = maximum(kind) - 501
    s.p.bag.scrap = 6
    assert.equal(repairDefense(s, i), "Repaired")
    assert.equal(s.p.bag.scrap, 0)
  })
