import assert from "node:assert/strict"
import test from "node:test"
import { fresh, type State } from "../src/sim"
import { moanMix, ZombieVoices } from "../src/moans"

function scene(x:number, count=1){
  const s=fresh("normal")
  Object.assign(s.p,{x:20,z:0})
  s.units=Array.from({length:count},(_,i)=>({x:20+x,z:i*.5,hp:5})) as State["units"]
  return s
}

test("distance, group intensity and camera-relative stereo",()=>{
  const near=moanMix(scene(3),0)!, far=moanMix(scene(48),0)!, group=moanMix(scene(3,6),0)!
  assert(far.level>0 && far.level<near.level/4 && far.interval>near.interval*3)
  assert(group.level>near.level && group.pitch<near.pitch && group.interval<near.interval)
  assert(near.pan>0 && moanMix(scene(3),Math.PI)!.pan<0)
  assert(Math.abs(moanMix(scene(3),Math.PI/2)!.pan)<.001)
  assert.equal(moanMix(scene(56),0),undefined)
  const empty=scene(2)
  empty.units[0].hp=0
  assert.equal(moanMix(empty,0),undefined)
})

test("outdoor voices lose gain and high frequencies inside the house",()=>{
  const s=scene(6)
  // Stay off the interior wall running along z=0.
  Object.assign(s.p,{x:7,z:1})
  s.units[0].z=1
  s.units[0].x=13
  const indoors=moanMix(s,0)!
  assert(indoors.muffled && indoors.level<moanMix(scene(6),0)!.level)
  s.units[0].x=5
  assert.equal(moanMix(s,0)!.muffled,false)
})

test("a stereo-less device falls back to mono and audio failures never interrupt updates",()=>{
  const voices=new ZombieVoices(), s=scene(3)
  let plays=0
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}
  const node={connect:(target:unknown)=>target,disconnect(){},frequency:param,gain:param,Q:{},start(){plays++},stop(){}}
  const device={currentTime:0,createOscillator:()=>node,createGain:()=>node,createBiquadFilter:()=>node}
  const audio=device as unknown as AudioContext
  voices.update(audio,s,0)
  device.currentTime=10
  voices.update(audio,s,0)
  assert.equal(plays,1)
  device.currentTime=20
  device.createGain=()=>{throw Error("Device unavailable")}
  assert.doesNotThrow(()=>voices.update(audio,s,0))
  voices.stop()
})

test("an open doorway transmits sound while a panel or interior wall muffles it",()=>{
  const s=scene(2)
  Object.assign(s.p,{x:0,z:4})
  Object.assign(s.units[0],{x:0,z:9})
  assert.equal(moanMix(s,0)!.muffled,true)
  s.p.z=6
  assert.equal(moanMix(s,0)!.muffled,false)
  s.p.z=4
  s.items.find(i=>i.kind==="door"&&i.z===7)!.hp=0
  assert.equal(moanMix(s,0)!.muffled,false)
  Object.assign(s.p,{x:7,z:1})
  Object.assign(s.units[0],{x:7,z:-1})
  assert.equal(moanMix(s,0)!.muffled,true)
})
