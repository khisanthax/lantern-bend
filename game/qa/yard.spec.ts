import test from "node:test"
import assert from "node:assert/strict"
import {Game,fresh,validate,get,type Action} from "../src/sim"
import {T} from "../src/content"
import {SharedGame,createArchive,readArchive} from "../src/room"
import {stock,interval,seedYard,yardSite,yardMax,nearestSupply} from "../src/yard"
import {seedSites} from "../src/forage"
import {moduleIds} from "../src/house"
function run(g:Game,a:Action){
 const s=g.s,p=s.p,start=s.tick
 g.command(a)
 do{g.tick()}while((p.path.length||p.intent||s.craft)&&s.tick-start<1000)
 const seconds=(s.tick-start)/T
 for(let i=0;i<20;i++)g.tick()
 return seconds
}
for(const expanded of [false,true])test("walk from spawn to every replenished patch, expanded="+expanded,()=>{
 const results:Record<string,number>={}
 for(const side of ["west","east"])for(const key of [...Object.keys(yardMax),"water"]){
  const s=fresh("normal"),g=new Game(s)
  if(expanded)for(const choice of moduleIds)g.command({type:"house-build",choice,revision:s.layout!.revision})
  if(expanded)assert.equal(s.layout?.modules.length,4)
  seedSites(s)
  const id=key==="water"?"stream":"supply_home_"+side+"_"+key
  const i=get(s,id)
  assert.ok(i,id)
  const k=key==="water"?"raw_water":key
  const before=s.p.bag[k]||0
  results[side+key]=run(g,{type:"use",id})
  assert.ok(s.p.bag[k]>before,id+" "+g.events.at(-1)?.text)
  assert.ok(results[side+key]<=15,id)
  if(key==="water"){run(g,{type:"use",id});assert.equal(s.p.bag.raw_water,before+2)}
 }
 console.log("Spawn walk seconds",expanded,JSON.stringify(results))
})
test("depletion, targeting, old worlds and quarter-day refills",()=>{
 let g=new Game(fresh("normal"))
 run(g,{type:"walk",to:{x:0,z:8}})
 const s=g.s
 assert.equal(s.items.filter(yardSite).length,12)
 for(const [k,n] of Object.entries(yardMax))assert.equal(s.items.filter(i=>yardSite(i)&&i.kind==="supply_"+k).reduce((a,i)=>a+stock(s,i),0),n)
 const id="supply_home_east_scrap"
 const i=get(s,id)
 run(g,{type:"use",id})
 assert.equal(nearestSupply(s,"scrap")?.id,id)
 const started=s.work!.depleted["next_"+id]-interval
 for(let n=1;n<10;n++){
  if(n%4===0){
   run(g,{type:"use",id:"cupboard"})
   for(let j=0;j<20;j++)run(g,{type:"transfer",key:"scrap",take:false})
  }
  run(g,{type:"use",id})
 }
 assert.equal(stock(s,i),0)
 assert.notEqual(nearestSupply(s,"scrap")?.id,id)
 const count=s.p.bag.scrap
 run(g,{type:"use",id});assert.equal(s.p.bag.scrap,count)
 for(let j=1;j<=4;j++){
   g=new Game(validate(structuredClone(g.s),"normal"))
   const v=g.s
   while(v.tick<started+j*interval-1)g.tick()
   assert.equal(stock(v,get(v,id)),Math.floor((j-1)*12.5))
   g.tick()
   assert.equal(stock(v,get(v,id)),Math.floor(j*12.5))
 }
 const old=structuredClone(g.s)
 old.items=old.items.filter(i=>!yardSite(i))
 const furniture=structuredClone(old.items)
 const migrated=new Game(validate(old,"normal"))
 seedYard(migrated.s)
 assert.deepEqual(migrated.s.items.filter(i=>!yardSite(i)),furniture)
 assert.equal(migrated.s.items.filter(yardSite).length,12)
})
test("four simultaneous players gather and craft with authoritative controls",()=>{
 const ids=["A","B","C","D"].map(x=>x.repeat(26))
 let r=new SharedGame(createArchive("W".repeat(26),ids[0]))
 const connect=()=>ids.forEach((id,j)=>r.connect(id,"Player "+j,j?"builder":"owner"))
 connect()
 const all=(action:Action)=>{
  for(const id of ids)r.receive(id,{type:"action",seq:r.archive.people[id].ack+1,action})
  for(let n=0;n<1200;n++){
   r.step()
   if(ids.every(id=>{const m=r.archive.people[id];return !m.p.intent&&!m.p.path.length&&!m.craft}))break
  }
  for(let n=0;n<20;n++)r.step()
 }
 const use=(id:string)=>all({type:"use",id})
 all({type:"walk",to:{x:0,z:8}})
 for(const k of ["wood","fiber","stone"])use("supply_home_east_"+k)
 all({type:"make",id:"pick"})
 all({type:"make",id:"slow_mat"})
 all({type:"make",id:"bat"})
 for(const id of ids)assert.equal(r.archive.people[id].p.bag.pick,1,JSON.stringify(r.archive.people[id].p.bag))
 use("cupboard")
 for(const key of ["stone","fiber","slow_mat","wood","pick"])for(let n=0;n<6;n++)all({type:"transfer",key,take:false})
 for(const k of ["scrap","berry","resin"])use("supply_home_west_"+k)
 use("stream")
 use("stove");all({type:"make",id:"clean_water",station:"stove"});all({type:"make",id:"meal",station:"stove"})
 use("bench");all({type:"make",id:"nails",station:"bench"})
 const name="supply_home_west_scrap",time=r.game.s.work!.depleted["next_"+name]
 const left=stock(r.game.s,get(r.game.s,name))
 assert.equal(left,30)
 for(const id of ids)r.disconnect(id)
 r=new SharedGame(readArchive(r.snapshot()));connect()
 assert.equal(r.game.s.work!.depleted["next_"+name],time)
 assert.equal(stock(r.game.s,get(r.game.s,name)),left)
 for(const id of ids){
  const p=r.archive.people[id].p
  for(const q of ["gather","fiber","stone","hand","weapon","scrap","berries","water","boil","cook","trade"])assert.equal(p.xp["done_"+q],1,q+" "+JSON.stringify(p.bag))
  assert.equal(p.bag.resin,2)
  assert.equal(p.bag.nails,3)
 }
})

test("tracked resources before exit and custom furniture keep stock and identity",()=>{
 const s=fresh("normal"),g=new Game(s)
 g.command({type:"journal-track",id:"scrap"})
 const i=nearestSupply(s,"scrap",true)!
 assert.ok(i)
 run(g,{type:"use",id:i.id})
 run(g,{type:"walk",to:{x:0,z:4}})
 g.command({type:"pause-room"})
 g.command({type:"free-furnish",id:"fence_fern"})
 const id=s.carry
 assert.ok(id)
 const to={x:i.x,z:i.z}
 g.command({type:"place",to,rot:0})
 assert.ok(!s.carry,g.events.at(-1)?.text)
 g.command({type:"resume"})
 const loaded=new Game(validate(structuredClone(s),"normal")).s
 assert.equal(get(loaded,id).x,to.x)
 assert.equal(get(loaded,id).z,to.z)
 const patch=get(loaded,i.id)
 assert.ok(Math.hypot(patch.x-to.x,patch.z-to.z)>=1.45)
 assert.equal(stock(loaded,patch),45)
 run(new Game(loaded),{type:"use",id:i.id})
 assert.equal(stock(loaded,patch),40)
})
