import test from "node:test"
import assert from "node:assert/strict"
import { DamageMonitor,sample } from "../src/breach"
import { fresh } from "../src/sim"
import { maximum } from "../src/defense"

for(const material of ["door","window","barricade","furniture"] as const){
  test(material+" warns on damage and breaks once per replicated transition",()=>{
    const s=fresh("normal"),m=new DamageMonitor()
    const kind=material==="barricade"?"bars":material==="furniture"?"bookcase":material
    const hp=maximum(kind)
    const i={...s.items[0],kind,hp,on:true,x:s.p.x+4,z:s.p.z,f:s.p.f}
    s.items=[i]
    assert.deepEqual(m.read(s,0),[])
    let gain=0
    for(const [stage,fraction] of [.9,.5,.2,0].entries()){
      i.hp=Math.floor(hp*fraction)
      s.tick++
      const [cue]=m.read(s,stage===1?Math.PI:0)
      assert.equal(cue.material,material)
      assert.equal(cue.stage,stage)
      assert(cue.gain>gain && (stage===1?cue.pan<0:cue.pan>0))
      gain=cue.gain
      assert.deepEqual(m.read(structuredClone(s),0),[])
      const variants=[0,1,2].map(n=>sample(cue,n))
      for(const v of variants)assert(v.every(x=>Math.abs(x)<=1)&&v.some(x=>Math.abs(x)>.15))
      assert.notDeepEqual(variants[0],variants[1])
    }
    i.hp=hp
    assert.deepEqual(m.read(s,0),[])
    s.tick++
    i.hp--
    assert.equal(m.read(s,0).length,1)
    s.tick--
    assert.deepEqual(m.read(s,0),[])
    s.id+="other"
    i.hp=0
    assert.deepEqual(m.read(s,0),[])
  })
}
test("shared carry and placement scrape once without damage",()=>{
  const s=fresh("normal"),m=new DamageMonitor()
  const i={...s.items[0],kind:"bookcase",hp:1000,on:true,x:s.p.x,z:s.p.z}
  s.items=[i]
  m.read(s,0)
  s.roomCarried=[i.id]
  assert.deepEqual(m.read(s,0),[])
  s.roomCarried=[]
  i.x++
  assert.equal(m.read(s,0)[0].material,"scrape")
  assert.deepEqual(m.read(s,0),[])
})
