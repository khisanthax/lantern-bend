import test from "node:test"
import assert from "node:assert/strict"
import {cameraCollision,cameraProfile} from "../src/camera"
const wall={x:4,z:0,w:.2,d:4,base:0,height:3}
test('camera projection parameters are continuous at the original threshold and eye range is device-adaptive',()=>{
 const a=cameraProfile(.43,13.056,false),b=cameraProfile(.4299,13.056,false),c=cameraProfile(.08,13.056,false),d=cameraProfile(.08,13.056,true)
 assert.equal(a.distance,263);assert.equal(a.blend,0);assert.ok(Math.abs(a.distance-b.distance)<.01)
 assert.ok(c.distance>10&&c.distance<12);assert.equal(c.blend,1);assert.equal(c.range,43);assert.equal(d.range,36)
})
test('camera stops before physical wall, furniture, ceiling and below-floor terrain boxes',()=>{
 for(const h of [wall,{x:4,z:0,w:1,d:1,base:0,height:1.8},{x:0,z:0,w:20,d:20,base:3.2,height:.2},{x:0,z:0,w:20,d:20,base:-.2,height:.2}]){
  const ceiling=h.base===3.2,terrain=h.base===-.2
  const limit=cameraCollision({x:0,z:0},1,ceiling||terrain?0:1,ceiling?1:terrain?-1:0,0,10,[h])
  assert.ok(limit<5&&limit>0)
 }
 assert.equal(cameraCollision({x:0,z:0},4,1,0,0,10,[wall]),10)
})
test('camera close to an obstacle stops before its actual volume, not inside the expanded slab',()=>{
 assert.ok(cameraCollision({x:0,z:0},1,1,0,0,9,[{x:.2,z:0,w:.2,d:1,base:0,height:3}])<.1)
 assert.equal(cameraCollision({x:4,z:0},1,1,0,0,9,[wall]),0)
})
