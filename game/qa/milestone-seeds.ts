import {fresh,Game,validate,type Action} from '../src/sim'
import {quests} from '../src/journal'
import {dist} from '../src/content'
import assert from "node:assert/strict"

import fs from "node:fs"
// Produce disposable checkpoints via normal commands. The browser route must earn
// each target *after* import, through rendered controls. Never use real saves.
fs.mkdirSync(".work/milestone",{recursive:true})
for(const branch of ["door","forest","timber","school"]){
const initial=fresh("normal")
const g=new Game(initial),s=g.s,p=s.p
const tick=(n=1)=>{for(let i=0;i<n;i++)g.tick()}
const cmd=(a:Action,n=1)=>{
 g.command(a)
 tick(n)
 for(let i=0;i<6000&&(p.path.length||p.stair||p.intent||s.craft);i++)tick()
}
const use=(id:string)=>{tick(p.cool);cmd({type:'use',id});tick(21)}
const walk=(x:number,z:number)=>{cmd({type:'walk',to:{x,z}});tick(21)}
const make=(id:string,station?:string)=>cmd({type:'make',id,station})
walk(-4,-2)
for(const key of ["zoom","rotate","radio"] as const)cmd({type:"lesson",key})
cmd({type:"journal-view",page:"bag"});cmd({type:"journal-view",page:"inspect",key:"bat"});cmd({type:"lesson",key:"journal"})
const snapshot=(label:string)=>{
 const xp=quests.filter(q=>!p.xp["done_"+q.id]).map(q=>q.id)
 console.log(label,s.day,s.time,s.wave,p.x,p.z,p.f,p.held,p.xp.quest_wave_death,xp.join(" "))
 assert.ok(xp.length>0)
 validate(structuredClone(s),"normal")
 fs.writeFileSync(".work/milestone/"+label+".json",JSON.stringify(s))
}
use("cupboard");cmd({type:"transfer",key:"meal",take:false});use("stove");use("window");use("bench")
cmd({type:"hold",tool:"bat"});cmd({type:"swing"},16);cmd({type:"gear",key:"sling"});walk(5,1.8);cmd({type:"swing"},18)
use("window");cmd({type:"hold",tool:"bat"})
for(let j=0;j<5;j++)cmd({type:"smash"},16)
cmd({type:"gear",key:"sling"});if(branch==="door")snapshot("cover");cmd({type:"swing"},20)
use("stairs-down")
for(const q of [[-4,-2],[5,-4],[-5,2]]){walk(q[0],q[1]);cmd({type:"swing"},21)}
use("bed");cmd({type:"pause"});cmd({type:"equip",look:p.look});cmd({type:"resume"});use("shelf");use("stairs-up");use("window");cmd({type:"lesson",key:"map"})
walk(0,7.8)
const supply=(location:string,k:string)=>use("supply_"+location+"_"+k)
for(const k of ["wood","fiber","stone"])supply("starter_yard",k)
make("pick");cmd({type:"hold",tool:"axe"})
use("cupboard");for(const key of ["stone","fiber","pick"])cmd({type:"transfer",key,take:false})
for(let i=0;i<3;i++)use("pine")
use("berries");supply(branch==="school"?"residential_gardens":"home_east","berry");use("stream")
use("stove");make("clean_water","stove");make("meal","stove");cmd({type:"eat"});cmd({type:"drink"})
make("slow_mat");use("window");cmd({type:"mat"});make("bat");tick(25)
use("cupboard")
for(const key of ["berry","resin","fiber","meal"])cmd({type:"transfer",key,take:false})
for(const key of ["pick"])cmd({type:"transfer",key,take:true})
if(branch==="door"){snapshot("door");continue}
use("sofa");use("front")
if(branch==="forest"){
 supply("residential_gardens","wood");walk(26,8);walk(36,8)
 walk(26,8);walk(16,8);walk(0,8);supply("starter_yard","scrap")
 use("window");cmd({type:"hold",tool:"bat"})
 for(let j=0;j<5;j++)cmd({type:"smash"},16)
 cmd({type:"gear",key:"sling"});cmd({type:"swing"},20)
}
if(branch!=="forest"){
 supply("residential_gardens","wood")
 walk(26,8);walk(36,8)
}
supply("abandoned_cars","scrap");supply("residential_salvage","scrap")
use("bench");make("nails","bench");cmd({type:"upgrade",id:"tool_rack",station:"bench"})
use("cupboard");for(const key of ["nails","fiber","clean_water"])cmd({type:"transfer",key,take:false})
if(branch==="forest"){walk(0,34);snapshot("forest");continue}
walk(0,46);walk(16,62)
for(const id of s.items.filter(i=>i.kind==="tree"&&dist(i,p)<35).slice(0,2).map(i=>i.id))for(let j=0;j<3;j++){if(branch==="timber"&&j===2&&p.xp.quest_tree===2)snapshot("timber");use(id)}
if(branch==="timber"){walk(23,74);snapshot("iron");continue}
supply("rocky_forest","iron")
use("bench");make("sewing_table","bench");tick(40)
for(const [x,z] of [[-36,8],[-36,13],[-36,34],[-45,42],[-45,52]])walk(x,z)
for(let j=1;j<=14;j++){if(j===14)snapshot("school");walk(-32*j,52+8*j)}
cmd({type:"travel",name:"Home"},40)
use("stairs-down");use("bed")
for(let j=0;j<160000&&!p.xp.done_wave;j++){
 if(s.wave===20*16&&!p.dead&&!p.xp.quest_wave_death){snapshot("sunrise");break}
 tick()
}
break
}