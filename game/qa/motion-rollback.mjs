import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {build} from 'esbuild'
const prior=process.env.LB_QA_ROLLBACK_SOURCE
assert(prior&&existsSync(resolve(prior,'game/src/sim.ts')),'verified local previous source required')
async function runtime(root){
 const base=resolve(root,'game/src').replaceAll('\\','/')
 const src=['sim','townSave','housing','room','nav'].map(name=>'export * from '+JSON.stringify(base+'/'+name+'.ts')).join('\n')
 const r=await build({stdin:{contents:src,resolveDir:root,loader:'ts'},bundle:true,format:'esm',platform:'node',target:'node24',write:false})
 return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'))
}
const old=await runtime(prior),next=await runtime(process.cwd()),wire=x=>JSON.parse(JSON.stringify(x))
for(const slot of ['normal','practice']){
 let s=old.fresh(slot)
 for(const id of ['studio','wing','lookout','basement']){const r=old.previewHouse(s,id);assert(r.ok);s=r.state}
 s.p.bag.wood=19;s.p.gold=41;s.house=25
 const before=next.readWorld(wire(old.packWorld(s)),slot)
 const state=new next.Game(before)
 state.command({type:'jump'});for(let i=0;i<4;i++)state.tick()
 assert(before.p.jump);const upgraded=wire(next.packWorld(before))
 const recovered=old.readWorld(upgraded,slot)
 assert.equal(recovered.p.jump,undefined);assert.equal(recovered.p.id,s.p.id);assert.deepEqual(recovered.p.bag,before.p.bag);assert.deepEqual(recovered.layout,before.layout);assert.deepEqual(recovered.items,before.items)
 recovered.p.gold+=3;new old.Game(recovered).tick()
 const restored=next.readWorld(wire(old.packWorld(recovered)),slot)
 assert.equal(restored.p.gold,44);assert.deepEqual(restored.p.bag,before.p.bag);assert.equal(restored.p.id,s.p.id);assert.deepEqual(restored.layout,before.layout)
 console.log(slot,'old save, current airborne save, previous client, continued progress, re-upgrade passed')
}
const user='A'.repeat(26),world='B'.repeat(26),room=new next.SharedGame(next.createArchive(world,user))
room.connect(user,'Fixture','owner');room.receive(user,{type:'action',seq:1,action:{type:'jump'}});room.step(100)
const archive=wire(room.snapshot()),priorRead=old.readArchive(archive),restored=next.readArchive(wire(priorRead))
assert.equal(restored.people[user].p.id,user);assert.equal(restored.state.id,world)
assert.deepEqual(restored.people[user].p.bag,archive.people[user].p.bag)
console.log('shared old archive parser, stable world and personal IDs and possessions passed; actual deployment bridge retains updated server')
