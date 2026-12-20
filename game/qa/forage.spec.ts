import {test} from "node:test"
import assert from "node:assert/strict"
import {Game,freshLegacy as fresh,get,validate} from "../src/sim"
import {sites,seedSites} from "../src/forage"
import {stops} from "../src/district"
import {dist} from "../src/content"
import {valid,obstacles} from "../src/nav"
import {catalog} from "../src/workshop"
import data from "../src/workshop.private.json"
test("each supply site has an approach, real interaction and persistent cooldown",()=>{
 const counts=new Map<string,number>()
 for(const site of sites){
 const s=fresh('normal'),g=new Game(s),p=s.p
 seedSites(s)
 const k=site.kind.slice(7),i=get(s,site.id)
 const start=stops.slice().sort((a,b)=>dist(a,site)-dist(b,site))[0]
 Object.assign(p,{x:start.x,z:start.z,f:0})
 assert.ok(valid(0,p,obstacles(s,0)),site.id)
 p.bag.pick=1
 const n=p.bag[k]||0
 g.command({type:"use",id:site.id})
 for(let j=0;j<1600&&p.intent;j++)g.tick()
 assert.ok(p.bag[k]>n,site.id+" "+g.events.at(-1)?.text)
 const copy=validate(s,"normal")
 seedSites(copy)
 const b=new Game(copy),q=get(copy,i.id)
 assert.equal(q.gone,s.day)
 b.command({type:"use",id:q.id})
 assert.equal(copy.p.bag[k],p.bag[k])
 assert.equal(copy.items.filter(t=>t.id===q.id).length,1)
 const expiry=copy.work!.depleted[q.id]
 Object.assign(copy.p,{x:-4,z:-1.25,f:1})
 while(copy.day<expiry){assert.equal(q.gone,s.day);b.dawn()}
 assert.equal(q.gone,-1)
 counts.set(k,1+(counts.get(k)||0))
 }
 for(const k of Object.keys(data.Sources))assert.ok((counts.get(k)||0)>=2,k)
 assert.equal(counts.size,18)
})
test("empty inventory dependency closure includes every recipe, station, rank and tool",()=>{
 const have=new Set<string>(),done=new Set<string>(),levels=new Map([["hands",0]]),skills=new Set<string>()
 for(let i=0;i<185;i++){
 for(const site of sites){
 if(site.kind==="supply_raw_water"&&!have.has("cup"))continue
 if(site.kind==="supply_resin"&&!have.has("axe"))continue
 if(site.id.includes("rocky_forest")&&!have.has("pick"))continue
 have.add(site.kind.slice(7))
 }
 for(const r of catalog){
 if((levels.get(r.station)??-1)<r.level||!Object.keys(r.inputs).every(k=>have.has(k))||r.minRank&&!skills.has(r.skill))continue
 skills.add(r.skill);done.add(r.id)
 if(r.opens)levels.set(r.station,Math.max(levels.get(r.station)!,r.opens[1]))
 else {have.add(r.output);if(!levels.has(r.output))levels.set(r.output,1)}
 }
 }
 assert.deepEqual(catalog.filter(r=>!done.has(r.id)).map(r=>r.output),[])
})