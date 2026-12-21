import test from "node:test"
import assert from "node:assert/strict"
import {Game,fresh,validate} from "../src/sim"
import {upstairsResidents} from "../src/upstairs"
import {kit} from "../src/workshop"
function climb(g:Game,id:string){
 g.command({type:"use",id})
 for(let n=0;n<1200&&(g.s.p.path.length||g.s.p.intent||g.s.p.stair);n++)g.tick()
}
for(const pickup of [true,false])for(const cleared of [true,false])test("stairs and radio pickup="+pickup+" targets cleared="+cleared,()=>{
 const g=new Game(fresh("normal")),s=g.s
 if(cleared)kit(s).practiceHp=[0,0,0]
 const take=()=>g.command({type:"lesson",key:"radio"})
 if(pickup)take()
 assert.equal(!!s.p.xp.quest_radio,pickup)
 assert.equal(s.p.xp.radio_warned,undefined)
 climb(g,"stairs-down")
 assert.equal(s.p.f,1)
 assert.equal(!!s.p.xp.radio_warned,!pickup)
 take()
 assert.equal(!!s.p.xp.quest_radio,pickup)
 assert.equal(upstairsResidents(s).length,cleared?0:3)
 const next=new Game(validate(JSON.parse(JSON.stringify(s)),"normal"))
 climb(next,"stairs-up")
 assert.equal(next.s.p.f,0)
 assert.equal(!!next.s.p.xp.radio_warned,!pickup)
 assert.equal(!!next.s.p.xp.quest_radio,pickup)
})
