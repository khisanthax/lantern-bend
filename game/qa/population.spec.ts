import {test} from "node:test"
import assert from "node:assert/strict"
import {Game,freshLegacy as fresh,validate,get} from "../src/sim"
import {T,B,pos,day,dist} from "../src/content"
import {stops} from "../src/district"
import {capped,seedGroups,yard,stream} from "../src/population"
import {obstacles,valid} from "../src/nav"
import {startOrder} from "../src/workshop"
import data from "../src/workshop.private.json"
test("zone ownership counts street within block and respects group sizes",()=>{
 const groups=seedGroups()
 for(const [zone,[lo,hi]] of Object.entries(data.Population.targets)){
 const n=groups.filter(g=>zone==="block_including_streets"?["street","block"].includes(g.zone):g.zone===zone).reduce((sum,g)=>sum+g.size,0)
 assert.ok(n>=lo&&n<=hi,zone)
 }
 for(const [lo,hi] of Object.values(data.Population.groups))assert.ok(groups.some(g=>g.size>=lo&&g.size<=hi))
})
test("active groups avoid landings, retire once, persist and respect speed caps",()=>{
 const s=fresh("normal"),g=new Game(s)
 Object.assign(s.p,{f:0,...stops.find(x=>x.name==="School")})
 g.explore()
 assert.ok(s.units.length>0)
 const u=s.units[0]
 g.damage(u,90)
 const saved=validate(s,"normal"),sim=new Game(saved)
 assert.ok(capped(1e6)*T<=3.3&&capped(1e6)*T<B.player.sprint)
 for(let t=0;t<400;t++){
 const before=new Map(saved.units.map(v=>[v.id,pos(v.x,v.z)]))
 sim.tick()
 for(const v of saved.units){
 assert.notEqual(v.id,u.id)
 const prev=before.get(v.id)
 if(prev)assert.ok(dist(prev,v)*T<=3.300001)
 else assert.ok(!yard(v)&&dist(v,saved.p)>11.8)
 }
 }
})
test("lost sight keeps only witnessed coordinates, expires and clears attack",()=>{
 const s=fresh("normal"),g=new Game(s)
 Object.assign(s.p,{f:0,x:0,z:18});g.explore()
 s.work!.groups=[]
 const u=s.units[0];s.units=[u];Object.assign(u,pos(0,20))
 g.tick();assert.equal(u.focus,"player")
 const last=pos(s.p.x,s.p.z)
 Object.assign(s.p,{x:-4,z:-1.25,f:1})
 g.tick();assert.deepEqual(u.noise,last)
 for(let j=0;j<13*T;j++)g.tick()
 assert.equal(u.focus,"patrol");assert.equal(u.hitAt,0)
})
for(const [index,total] of [12,18,24,32,40,50,50].entries())test("solo wave "+(index+1)*3,()=>{
 const s=fresh("practice"),g=new Game(s)
 s.day=(index+1)*3;s.time=day;g.startWave()
 assert.equal(s.units.length+s.reserve,total)
 const seen=new Set<string>()
 for(let step=0;step<3600&&s.wave;step++){
 for(const u of [...s.units]){assert.ok(!seen.has(u.id));seen.add(u.id);g.damage(u,100)}
 g.tick()
 }
 assert.equal(seen.size,total);assert.equal(s.wave,0)
 g.finish()
 assert.equal(s.paid.length,1);assert.equal(s.house,total*10+18)
})
test("death while crafting keeps inputs and grants full safe interval",()=>{
 const s=fresh("practice"),g=new Game(s)
 s.time=day;g.startWave()
 Object.assign(s.p,{f:0,x:0,z:10,hp:1});s.p.bag.wood=3
 Object.assign(s.units[0],{x:0,z:11,focus:"player",hitAt:1})
 startOrder(s,"bat")
 g.tick()
 assert.equal(s.p.dead,100);assert.equal(s.craft,0)
 for(let i=0;i<100;i++)g.tick()
 assert.equal(s.p.shield,200);assert.equal(s.p.hp,100)
 assert.equal(s.p.bag.wood,3);assert.equal(s.p.bag.bat,1)
 assert.ok(valid(1,s.p,obstacles(s,1)))
})