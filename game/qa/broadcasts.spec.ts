import test from "node:test"
import assert from "node:assert/strict"
import {fresh,Game,validate} from "../src/sim"
import {kit} from "../src/workshop"
import {day,T,B} from "../src/content"
import {relevant} from "../src/radio"
import {seedSites} from "../src/forage"
import {SharedGame,createArchive,readArchive} from "../src/room"
import {broadcasts} from "../src/broadcasts.private"
function sample(){
 const s=fresh("normal")
 seedSites(s)
 s.p.xp.quest_radio=1
 s.p.bag.clean_water=0
 s.carry="shelf"
 s.day=3;s.time=day-T*Math.max(...B.clock.waveWarningsBeforeDusk)
 return s
}
for(let cue=2;cue<=8;cue++)test("broadcast eligibility and personal receipt "+cue,()=>{
 const s=sample(),p=s.p
 assert.ok(relevant(s,cue))
 const track=broadcasts[cue]
 assert.equal(track.lines[0][0],0)
 for(const [i,[at,text]] of track.lines.entries()){
   assert.ok(at<track.seconds&&text.length>0&&(!i||at>track.lines[i-1][0]))
 }
 delete p.xp.quest_radio
 assert(!relevant(s,cue))
 p.xp.quest_radio=1
 if(cue===3||cue===7)assert(!relevant(s,cue,true))
 if(cue===8)s.time=day
 else p.xp["done_"+["","","stairs","window","gather","cook","scrap","upgrade"][cue]]=1
 assert(!relevant(s,cue))
 const game=new Game(fresh("normal"))
 const action={type:"broadcast" as const,cue}
 game.command(action)
 assert(!game.s.p.xp.radio_last)
 game.s.p.xp.quest_radio=1
 game.command(action)
 const seq=game.s.seq
 game.command(action)
 assert.equal(game.s.seq,seq)
 assert.equal(validate(structuredClone(game.s),"normal").p.xp.radio_last,cue)
})
test("instructions never direct players to unavailable supplies or completed work",()=>{
 const s=sample()
 kit(s).practiceHp=[0,0,0]
 assert(!relevant(s,2))
 s.carry="sofa"
 assert(!relevant(s,3))
 kit(s).depleted.supply_starter_yard_wood=4
 for(const i of s.items)if(i.kind==="supply_wood"&&i.id.startsWith("supply_home_"))kit(s).depleted["used_"+i.id]=400
 assert(!relevant(s,4))
 s.p.bag.clean_water=1
 assert(!relevant(s,5))
 kit(s).depleted.supply_abandoned_cars_scrap=4
 assert(!relevant(s,6))
 s.p.bag.nails=1
 assert(!relevant(s,7))
 s.time=day-1-T*Math.max(...B.clock.waveWarningsBeforeDusk)
 assert(!relevant(s,8))
})
test("independent shared broadcasts survive late join, disconnect and room restoration",()=>{
 const owner="A".repeat(26),guest="B".repeat(26)
 const room=new SharedGame(createArchive("W".repeat(26),owner))
 room.connect(owner,"Owner","owner")
 room.archive.people[owner].p.xp.quest_radio=1
 room.receive(owner,{type:"action",seq:1,action:{type:"broadcast",cue:2}})
 room.connect(guest,"Guest","helper")
 assert(!room.archive.people[guest].p.xp.radio_last)
 room.archive.people[guest].p.xp.quest_radio=1
 room.receive(guest,{type:"action",seq:1,action:{type:"broadcast",cue:6}})
 room.disconnect(guest)
 const recovered=new SharedGame(readArchive(room.snapshot()))
 recovered.connect(guest,"Guest","helper")
 assert.equal(recovered.archive.people[owner].p.xp.radio_last,2)
 assert.equal(recovered.archive.people[guest].p.xp.radio_last,6)
 assert(!recovered.archive.people[guest].p.xp.radio_b)
})
