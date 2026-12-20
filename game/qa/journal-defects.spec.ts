import test from "node:test"
import assert from "node:assert/strict"
import { freshLegacy as fresh, Game, get, validate } from "../src/sim"
import {valid,obstacles} from "../src/nav"
import { prop, pos, day } from "../src/content"
import { alignment, layers, maximum, repairInfo,exteriorAlignment,repairDefense } from "../src/defense"
import { kit } from "../src/workshop"

test("wrong exterior type and a duplicate defense cannot occupy the opening",()=>{
 const s=fresh("normal"),g=new Game(s),window=get(s,"window")
 Object.assign(s.p,{f:0,x:-8,z:3.5})
 const gate=prop("made_gate","steel_gate",0,0,0,0,0,0,10000);s.items.push(gate);s.carry=gate.id
 const q=exteriorAlignment(gate,window);assert.equal(g.previewPlacement(q,q.rot),false)
 g.place(q,q.rot);assert.equal(s.carry,gate.id);assert.equal(s.p.xp.done_window,undefined)
 s.items.pop();const bar=prop("made_bar","bars",0,0,0,0,0,0,2500);s.items.push(bar);s.carry=bar.id;g.place(q,q.rot);assert.equal(s.carry,"")
 const second=prop("made_second","steel_bars",0,0,0,0,0,0,5000);s.items.push(second);s.carry=second.id
 assert.equal(g.previewPlacement(q,q.rot),false)
})
test("vertical and horizontal restored collision never overlaps a zombie",()=>{
 for(const id of ["window","back"]){
 const s=fresh("normal"),g=new Game(s),opening=get(s,id)
 opening.hp=0;const kind=id==="window"?"bars":"iron_door"
 const i=prop("made_bar",kind,0,0,0,0,0,0,0);Object.assign(i,exteriorAlignment(i,opening));s.items.push(i)
 Object.assign(s.p,id==="window"?{f:0,x:-8,z:3.5}:{f:0,x:0,z:5.5})
 const u={...pos(i.x+(id==="window"?0:.55),i.z+(id==="window"?.55:0)),id:"mob_0_0",hp:30,max:30,path:[],lane:"patrol" as const,hitAt:0,focus:"",slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:pos(i.x,i.z)}
 s.units=[u];s.p.bag.scrap=40
 assert.ok(valid(0,u,obstacles(s,0,true)))
 assert.match(repairDefense(s,i),/clear/);assert.equal(i.hp,0)
 Object.assign(s.p,id==="window"?{x:-12,z:3.5}:{x:0,z:9});s.p.bag.repair_kit=1;g.command({type:"gear",key:"repair_kit"});assert.equal(i.hp,0);assert.equal(s.p.bag.repair_kit,1)
 }
})
test("both repair paths refuse restoration into a replacement and keep both belongings",()=>{
 const s=fresh("normal"),g=new Game(s),opening=get(s,"window"),shelf=get(s,"shelf")
 Object.assign(shelf,alignment(shelf,opening),{f:0,on:false,hp:0})
 const replacement=prop("replacement_bookcase","bookcase",0,0,0,1.6,.58,0,1000)
 s.items.push(replacement);s.carry=replacement.id
 Object.assign(s.p,{f:0,x:-7.7,z:3.5})
 const q=alignment(replacement,opening);assert.ok(g.previewPlacement(q,q.rot));g.place(q,q.rot)
 s.p.bag.wood=10;s.p.bag.repair_kit=1
 assert.match(repairDefense(s,shelf),/Move the replacement/)
 assert.equal(s.p.bag.wood,10);assert.equal(shelf.hp,0);assert.equal(shelf.on,false)
 g.command({type:"gear",key:"repair_kit"});assert.equal(s.p.bag.repair_kit,1);assert.equal(shelf.hp,0)
 // Move the replacement safely away, then restore the original with the kit.
 Object.assign(replacement,{x:-7,z:5,rot:0})
 g.command({type:"gear",key:"repair_kit"});assert.equal(s.p.bag.repair_kit,0);assert.equal(shelf.hp,1000)
 assert.equal(replacement.hp,1000);assert.equal(shelf.on,true)
})
test("direct projectile through barred breach supplies evidence without hitting through collision",()=>{
 const s=fresh("normal"),g=new Game(s),window=get(s,"window")
 window.hp=0
 const bar=prop("made_bar","bars",0,0,0,0,0,0,2500);Object.assign(bar,exteriorAlignment(bar,window));s.items.push(bar)
 Object.assign(s.p,{f:0,x:-8.5,z:3.5,angle:-Math.PI/2})
 const u={...pos(-12,3.5),id:"mob_0_0",hp:100,max:100,path:[],lane:"patrol" as const,hitAt:0,focus:"patrol",slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:pos(-12,3.5)}
 s.units=[u];kit(s).groups=[];s.explored=true
 g.command({type:"gear",key:"sling"});g.swing()
 assert.ok(u.hp<100&&u.investigate>s.tick);assert.deepEqual(u.noise,pos(-8.5,3.5))
 for(let n=0;n<20;n++)g.tick()
 assert.notEqual(u.focus,"patrol");assert.equal(s.p.hp,100)
})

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
