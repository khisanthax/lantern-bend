import test from "node:test"
import assert from "node:assert/strict"
import {freshLegacy as fresh,Game,get} from "../src/sim"
import {quests,questTotal,record,award,progress,completed,recommended,toggleTrack,stationCredit} from "../src/journal"
import {readWorld,packWorld} from "../src/townSave"
import {maximum,alignment,layers,repairDefense,repairInfo} from "../src/defense"
import {prop,dist} from "../src/content"

test("50 distinct quests with legacy kill credit and exact 775 XP",()=>{
 assert.equal(quests.length,50);assert.equal(new Set(quests.map(q=>q.id)).size,50);assert.equal(questTotal,775)
})
for(const q of quests)test("journal receipts "+q.id,()=>{
 const s=fresh("normal")
 assert.equal(progress(s,q).done,0)
 assert.equal(completed(s,q),false)
 assert.ok(q.location&&q.guidance&&q.objective)
 for(const [target,n] of Object.entries(q.requirements))record(s,target,n)
 award(s)
 assert.equal(completed(s,q),true)
 assert.equal(progress(s,q).done,progress(s,q).total)
 const xp=s.p.xp.survivor
 assert.ok(xp>=q.reward)
 award(s)
 assert.equal(s.p.xp.survivor,xp)
 assert.equal(readWorld(packWorld(s),"normal").p.xp["done_"+q.id],1)
})
test("all rewards once, out of order and distinct stations",()=>{
 const s=fresh("normal")
 for(const q of [...quests].reverse())for(const [key,n] of Object.entries(q.requirements))record(s,key,n)
 record(s,"kill",3);award(s);assert.equal(s.p.xp.survivor,775)
 award(s);assert.equal(s.p.xp.survivor,775)
 const other=fresh("normal")
 stationCredit(other,"stove");stationCredit(other,"stove");stationCredit(other,"forge")
 assert.equal(other.p.xp.quest_station_types,2)
 stationCredit(other,"workbench");assert.equal(other.p.xp.quest_station_types,3);record(other,"nails");award(other);assert.equal(other.p.xp.done_trade,1)
})
test("tracking stays within three and prioritizes defense during waves",()=>{
 const s=fresh("normal")
 assert.deepEqual(recommended(s).map(q=>q.id),["radio"])
 record(s,"radio");award(s)
 for(const q of quests.slice(1,5))toggleTrack(s,q)
 assert.equal(quests.filter(q=>s.p.xp["track_"+q.id]).length,3)
 assert.deepEqual(recommended(s).map(q=>q.id),quests.slice(1,4).map(q=>q.id))
 s.wave=1
 assert.ok(recommended(s).every(q=>q.chapter>=5))
 s.wave=0
 assert.deepEqual(recommended(s).map(q=>q.id),quests.slice(1,4).map(q=>q.id))
})
test("all approved initial durability and layered defense state; repair exact once",()=>{
 const s=fresh("practice"),g=new Game(s)
 assert.equal(get(s,"back").hp,250);assert.equal(get(s,"shelf").hp,1000)
 const window=get(s,"window"),book=get(s,"shelf")
 Object.assign(book,alignment(book,window),{f:0})
 const bar=prop("test_bar","steel_bars",0,-10.5,3.5,0,0,1,5000);s.items.push(bar)
 assert.deepEqual(layers(s,window).map(i=>i.id),[bar.id,window.id,book.id])
 bar.hp=0;window.hp=0;assert.deepEqual(layers(s,window).map(i=>i.id),[book.id])
 book.hp=650;Object.assign(s.p,{x:-8,z:3.5,f:0})
 s.p.bag.wood=4
 assert.equal(repairInfo(s,book).cost,4)
 assert.equal(repairDefense(s,book),"Repaired");assert.equal(book.hp,1000);assert.equal(s.p.bag.wood,0)
 assert.notEqual(repairDefense(s,book),"Repaired")
 book.hp=0;book.on=false
 const loaded=readWorld(packWorld(s),"practice")
 assert.equal(get(loaded,book.id).hp,0)
 assert.ok(loaded.items.some(i=>i.id===book.id))
})
