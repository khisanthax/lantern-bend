import assert from "node:assert/strict"
import {build} from "esbuild"
import {existsSync} from "node:fs"
import {join,resolve} from "node:path"

const previous=process.env.LB_QA_PREVIOUS_SOURCE
assert(previous&&existsSync(join(previous,"game/src/sim.ts")),"Provide the verified prior checkout")
async function modules(dir){
  const clockExports=dir===previous?"export {day,cycle} from './game/src/content';":"export {day,cycle,ticksUntilDawn as remaining} from './game/src/content';"
  const {outputFiles}=await build({
    absWorkingDir:resolve(dir),stdin:{contents:'export * from "./game/src/sim"; export * from "./game/src/room"; '+clockExports,resolveDir:resolve(dir),sourcefile:"night-rollback-entry.ts",loader:"ts"},
    bundle:true,platform:"node",format:"esm",write:false,target:"node24",
  })
  return import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"))
}
const old=await modules(previous),next=await modules(process.cwd())
assert.equal(next.day,old.day)
assert.equal(next.cycle,old.cycle)
const fixture=old.fresh("normal")
fixture.time=old.day+12001;fixture.day=4
fixture.p.gold=17;fixture.p.bag.wood=5
const upgraded=new next.Game(next.validate(JSON.parse(JSON.stringify(fixture)),"normal"))
assert.equal(upgraded.s.time,fixture.time)
assert.equal(next.remaining(upgraded.s.time),6000)
upgraded.advanceClock()
const rolled=new old.Game(old.validate(JSON.parse(JSON.stringify(upgraded.s)),"normal"))
assert.equal(rolled.s.time,fixture.time+2)
rolled.advanceClock()
const returned=next.validate(JSON.parse(JSON.stringify(rolled.s)),"normal")
assert.equal(returned.time,fixture.time+3)
assert.deepEqual(returned.p.bag,fixture.p.bag)
assert.equal(returned.p.gold,17)
const id="W".repeat(26),owner="A".repeat(26),guest="B".repeat(26)
const room=new old.SharedGame(old.createArchive(id,owner,fixture))
room.connect(owner,"Owner","owner");room.connect(guest,"Guest","helper")
const original=room.snapshot()
const newer=new next.SharedGame(next.readArchive(original))
newer.connect(owner,"Owner","owner");newer.connect(guest,"Guest","helper")
newer.step(1000)
const older=new old.SharedGame(old.readArchive(newer.snapshot()))
older.connect(owner,"Owner","owner");older.connect(guest,"Guest","helper")
older.step(1050)
const restored=new next.SharedGame(next.readArchive(older.snapshot()))
assert.equal(restored.archive.id,id)
assert.equal(restored.archive.owner,owner)
assert.deepEqual(Object.keys(restored.archive.people).sort(),[owner,guest])
assert.equal(restored.game.s.time,fixture.time+3)
console.log("Prior personal and multi-member room saves upgraded, rolled back, continued and re-upgraded; coordinate, owner, members and inventory retained.")
