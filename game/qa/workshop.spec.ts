import test from "node:test";
import assert from "node:assert/strict";
import { freshLegacy as fresh, validate, Game } from "../src/sim";
import { prop, T, B } from "../src/content";
import {
  catalog,
  level,
  settle,
  startOrder,
  kit,
  capacity,
  bind,
  changePack,
} from "../src/workshop";
import { packWorld, readWorld, snapshot } from "../src/townSave";
import source from "../src/workshop.private.json";
test("catalog counts and station gates", () => {
  assert.equal(new Set(catalog.map((r) => r.output)).size, 185);
  assert.equal(catalog.filter((r) => r.opens).length, 12);
  for (const [i, k] of [
    "hands",
    "workbench",
    "stove",
    "sewing_table",
    "forge",
    "engineering_table",
    "apothecary_table",
  ].entries())
    assert.equal(
      catalog.filter((r) => r.station === k).length,
      [15, 35, 25, 30, 30, 30, 20][i],
    );
});
for (const [index, r] of catalog.entries())
  test("order " + r.id, () => {
    const s = fresh("test"),
      p = s.p,
      site = prop("fixture", r.station, 1, p.x + 1, p.z);
    const spec = source.Recipes[index];
    s.storage={};
    if (r.level) s.items.push(site);
    const start = () => startOrder(s, r.output, site.id, !!r.opens);
    for (const k in p.bag) p.bag[k] = 0;
    site.charges = Math.max(0, r.level - 1);
    start();
    assert.equal(s.craft, 0);
    Object.assign(p.bag, spec.inputs);
    if (r.minRank) {
      start();
      assert.equal(s.craft, 0);
    }
    p.xp[r.skill] = B.skills.cumulativeXp[r.minRank];
    if (r.level) {
      site.f = 0;
      start();
      assert.equal(s.craft, 0);
      site.f = 1;
      site.x += 4;
      start();
      assert.equal(s.craft, 0);
      site.x -= 4;
      if (r.level > 1) {
        site.charges--;
        start();
        assert.equal(s.craft, 0);
        site.charges++;
      }
    }
    if (r.opens) {
      startOrder(s, r.output);
      assert.equal(s.craft, 0);
    }
    const before = structuredClone(p.bag);
    start();
    assert.equal(s.craft, spec.seconds * T);
    settle(s, true);
    settle(s, true);
    assert.deepEqual(p.bag, before);
    start();
    start();
    assert.equal(s.craft, spec.seconds * T);
    const restored = readWorld(packWorld(s), "test");
    const g = new Game(restored);
    for (let j = 1; j < spec.seconds * T; j++) g.tick();
    assert.deepEqual(restored.p.bag, before);
    g.tick();
    settle(restored);
    const saved = validate(restored, "test");
    for (const k in spec.inputs) assert.equal(saved.p.bag[k], 0);
    assert.equal(saved.p.xp[r.skill], p.xp[r.skill] + B.skills.recipeXp);
    if (r.opens) {
      assert.equal(level(saved.items.at(-1)!), r.opens[1]);
      assert.ok(!saved.p.bag[r.output]);
    } else assert.equal(saved.p.bag[r.output], spec.quantity);
  });
test("ten bag links, swap, remove and unlimited carrying", () => {
  const s = fresh("normal");
  assert.equal(capacity(s), 10);
  const b = s.p.bag;
  for (const [i, r] of catalog.slice(0, 10).entries()) {
    b[r.output] = 1;
    bind(s, i, r.output);
    assert.equal(kit(s).quick[i], r.output);
  }
  bind(s, 9, "bat");
  assert.equal(kit(s).quick[0], "cloth");
  bind(s, 0, "");
  assert.equal(b.cloth, 1);
  for (const [i, k] of ["small_pack", "medium_pack", "large_pack"].entries()) {
    b[k] = 1;
    changePack(s, k);
    assert.equal(capacity(s), [16, 24, 32][i]);
  }
  changePack(s, "large_pack");
  assert.equal(kit(s).pack, "");
  assert.equal(b.cloth, 1);
  assert.equal(b.large_pack, 1);
  assert.equal(capacity(s), 10);
  delete s.work;
  assert.equal(capacity(s), 16);
});
test("rollback keeps intervening gains, cancels unspent orders and checks ownership", () => {
  const s = fresh("normal");
  s.p.bag.wood = 3;
  startOrder(s, "bat");
  const value = packWorld(s);
  assert.equal(value.townV1.craft, 0);
  value.townV1.p.xp.workshop_stamp = 321;
  const side = snapshot(value.townV1, 321);
  delete value.townV1.work;
  value.townV1.p.gold += 81;
  value.townV1.tick++;
  const next = readWorld(value, "normal", undefined, side);
  assert.equal(next.p.gold, 81);
  assert.equal(next.p.bag.wood, 3);
  assert.equal(next.work?.minimum, 10);
  assert.equal(next.work?.job, undefined);
  const unrelated=readWorld(value, "normal", undefined, { ...side, player: "other" })
  assert.equal(unrelated.work?.minimum,16)
  assert.equal(unrelated.work?.job,undefined)
  assert.deepEqual(unrelated.work?.wear,{})
});

test("undo restores pending placement, cancellation refunds one real item",()=>{
 const s=fresh("normal"),g=new Game(s)
 s.p.bag.forge=1
 g.command({type:"furnish",id:"forge"})
 const id=s.carry
 assert.ok(id)
 const saved=packWorld(s)
 assert.equal(saved.townV1.p.bag.forge,1)
 assert.equal(saved.townV1.carry,"")
 assert.equal(readWorld(saved,"normal").carry,id)
 g.command({type:"pause"})
 for(let x=-8;x<=8&&s.carry;x++)for(let z=-5;z<=5&&s.carry;z++)if(g.previewPlacement({x,z},0))g.place({x,z},0)
 assert.equal(s.carry,"")
 g.command({type:"undo"})
 assert.equal(s.carry,id)
 g.command({type:"cancel"});g.command({type:"cancel"})
 assert.equal(s.p.bag.forge,1)
 assert.ok(!s.items.some(i=>i.id===id))
})
test("repair kits cannot close an occupied entrance",()=>{
 const s=fresh("normal"),g=new Game(s)
 const door=s.items.find(i=>i.id==="back")!
 door.hp=0
 Object.assign(s.p,{x:door.x,z:door.z,f:0})
 s.p.bag.repair_kit=1
 g.command({type:"gear",key:"repair_kit"})
 assert.equal(door.hp,0);assert.equal(s.p.bag.repair_kit,1)
 s.p.z-=1.8
 g.command({type:"gear",key:"repair_kit"})
 assert.equal(door.hp,250);assert.equal(s.p.bag.repair_kit,0)
})

test("refunded placement cannot be duplicated by decoration undo",()=>{
 for(const slot of ["normal","practice"] as const){
 const s=fresh(slot),g=new Game(s)
 s.p.bag.forge=1
 g.command({type:"furnish",id:"forge"})
 g.command({type:"pause"})
 g.command({type:"toggle",id:"lamp"})
 const restored=new Game(readWorld(packWorld(s),slot))
 for(const type of ["cancel","undo","cancel"] as const)restored.command({type})
 assert.equal(restored.s.p.bag.forge,1)
 assert.ok(!restored.s.items.some(i=>i.kind==="forge"))
 }
})
