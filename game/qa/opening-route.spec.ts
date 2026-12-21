import {fresh,Game,validate,type Action} from '../src/sim'
import {quests} from '../src/journal'
import {dist} from '../src/content'
import test from "node:test"
import assert from "node:assert/strict"

test("fresh solo character earns all 50 credits through normal commands, including out-of-order cover and survival",()=>{
const s=fresh("normal"),g=new Game(s),p=s.p
const tick=(n=1)=>{for(let i=0;i<n;i++)g.tick()}
const cmd=(a:Action,n=1)=>{
 g.events=[];g.command(a);tick(n)
 for(let i=0;i<6000&&(p.path.length||p.stair||p.intent||s.craft);i++)g.tick()
}
const use=(id:string)=>{tick(p.cool);cmd({type:'use',id});tick(21)}
const walk=(x:number,z:number)=>{cmd({type:'walk',to:{x,z}});tick(21)}
const make=(id:string,station?:string)=>cmd({type:'make',id,station})
walk(-4,-2)
for(const key of ["zoom","rotate","radio"] as const)cmd({type:"lesson",key})
cmd({type:"journal-view",page:"bag"});cmd({type:"journal-view",page:"inspect",key:"bat"});cmd({type:"lesson",key:"journal"})
use("cupboard");cmd({type:"transfer",key:"meal",take:false});use("stove");use("window");use("bench")
cmd({type:"hold",tool:"bat"});cmd({type:"swing"},16);cmd({type:"gear",key:"sling"});walk(5,1.8);cmd({type:"swing"},18)
use("window");cmd({type:"hold",tool:"bat"})
for(let j=0;j<5;j++)cmd({type:"smash"},16)
cmd({type:"gear",key:"sling"});cmd({type:"swing"},20)
use("stairs-down")
for(const q of [[-4,-2],[5,-4],[-5,2]]){walk(q[0],q[1]);cmd({type:"swing"},21)}
use("bed");cmd({type:"pause"});cmd({type:"equip",look:p.look});cmd({type:"resume"});use("shelf");use("stairs-up");use("window");cmd({type:"lesson",key:"map"})
walk(0,7.8)
const supply=(location:string,k:string)=>use("supply_"+location+"_"+k)
for(const k of ["wood","fiber","stone"])supply("starter_yard",k)
make("pick");cmd({type:"hold",tool:"axe"})
use("cupboard");for(const key of ["stone","sling","fiber","pick"])cmd({type:"transfer",key,take:false})
for(let i=0;i<3;i++)use("pine")
use("berries");supply("residential_gardens","berry");use("stream")
use("stove");make("clean_water","stove");make("meal","stove");cmd({type:"eat"});cmd({type:"drink"})
make("slow_mat");use("window");cmd({type:"mat"});make("bat");tick(25)
use("sofa");use("front")
use("cupboard")
for(const key of ["berry","resin","fiber","meal"])cmd({type:"transfer",key,take:false})
for(const key of ["sling","pick"])cmd({type:"transfer",key,take:true})
supply("residential_gardens","wood")
walk(26,8);walk(36,8)
supply("abandoned_cars","scrap");supply("residential_salvage","scrap")
use("bench");make("nails","bench");cmd({type:"upgrade",id:"tool_rack",station:"bench"})
use("cupboard");for(const key of ["sling","nails","fiber","clean_water"])cmd({type:"transfer",key,take:false})
walk(0,46);walk(16,62)
for(const id of s.items.filter(i=>i.kind==="tree"&&dist(i,p)<35).slice(0,2).map(i=>i.id))for(let j=0;j<3;j++)use(id)
supply("rocky_forest","iron")
use("bench");make("sewing_table","bench");tick(40)
for(const [x,z] of [[-36,8],[-36,13],[-36,34],[-45,42],[-45,52]])walk(x,z)
for(let j=1;j<=14;j++)walk(-32*j,52+8*j)
cmd({type:"travel",name:"Home"},40)
use("stairs-down");use("bed")
for(let j=0;j<160000&&!p.xp.done_wave;j++)g.tick()
use("stairs-up");use("window");cmd({type:"repair"});tick(45)
assert.equal(quests.length,50)
for(const q of quests)assert.equal(p.xp["done_"+q.id],1,q.id)
validate(structuredClone(s),"normal")
})
