import assert from "node:assert/strict"
import test from "node:test"
import {fresh,Game,get,validate} from "../src/sim"
import {available,kit,capacity,packs,catalog} from "../src/workshop"
import {weapon,gearSlot,deployable} from "../src/gear"
import {pos,prop,day} from "../src/content"
import {model} from "../src/art"
import {packWorld,readWorld} from "../src/townSave"
import {runDevices} from "../src/mechanisms"

for(const r of available)test("output interaction "+r.output,()=>{
 const s=fresh("normal"),g=new Game(s),p=s.p,k=r.output
 p.bag[k]=1
 if(deployable(k)){
 g.command({type:"furnish",id:k})
 assert.ok(s.carry)
 assert.equal(p.bag[k],0)
 const item=get(s,s.carry)
 for(const style of ["Blocky","Storybook"] as const){
 const mesh=model(item,style,s.day)
 assert.ok(mesh.geometry.attributes.position.count>0)
 mesh.geometry.dispose()
 }
 g.command({type:"cancel"});g.command({type:"cancel"})
 assert.equal(p.bag[k],1)
 g.command({type:"furnish",id:k})
 for(let x=-2;x<=2&&s.carry;x++)for(let z=-2;z<=2&&s.carry;z++){
 const q=pos(p.x+x,p.z+z)
 if(g.previewPlacement(q,0))g.place(q,0)
 }
 assert.equal(s.carry,"",k)
 const restored=readWorld(packWorld(s),"normal")
 assert.equal(restored.p.bag[k],0)
 assert.equal(restored.items.at(-1)?.kind,k==="chair"?"seat":k)
 assert.equal(restored.items.at(-1)?.on,true)
 return
 }
 if(k==="slow_mat"){
 Object.assign(p,{f:0,x:-8.5,z:3.5});g.command({type:"mat"})
 assert.equal(s.items.at(-1)?.charges,10)
 }else if(["bat","axe","cup"].includes(k)){
 g.command({type:"hold",tool:k as "bat"|"axe"|"cup"});assert.equal(p.held,k)
 }else if(catalog.some(t=>k in t.inputs)&&r.station!=="stove"){
 assert.ok(catalog.some(t=>t.inputs[k]>0))
 }else{
 Object.assign(p,{hp:25,food:10,energy:10,water:10})
 if(k==="mallet"||k==="repair_kit"){
 Object.assign(p,{x:0,z:5.5,f:0});get(s,"back").hp=30;p.bag.wood=2
 }
 if(k==="antidote")kit(s).buffs.upset=500
 g.command({type:"gear",key:k})
 if(weapon(k))assert.equal(kit(s).weapon,k)
 else if(gearSlot(k))assert.equal(kit(s).wear[gearSlot(k)],k)
 else if(packs[k])assert.equal(capacity(s),packs[k])
 else if(k==="repair_kit"||k==="mallet")assert.equal(get(s,"back").hp,100)
 else{
 assert.equal(p.bag[k],0)
 assert.ok(p.hp>25||p.energy>10||p.food>10||p.water>10||Object.keys(kit(s).buffs).length||k==="antidote"&&!kit(s).buffs.upset)
 }
 }
 validate(s,"normal")
})
test("defensive device charges and intervals survive reload",()=>{
 const s=fresh("practice"),g=new Game(s)
 s.time=day;g.startWave()
 const u=s.units[0]
 const trap=prop("made_test","spike_strip",0,u.x,u.z)
 trap.charges=2;s.items.push(trap)
 runDevices(g);assert.ok(u.hp<30);assert.equal(trap.charges,1)
 const after=new Game(readWorld(packWorld(s),"practice"))
 runDevices(after);assert.equal(get(after.s,trap.id).charges,1)
 after.s.tick+=20;runDevices(after);assert.equal(get(after.s,trap.id).charges,0)
})