import { performance } from "node:perf_hooks"
import { SharedGame, createArchive } from "../src/room"
import { compactView,diffView } from "../src/room-wire"
import { day } from "../src/content"
import { stops } from "../src/district"
const ids=["A","B","C","D"].map(x=>x.repeat(26))
const world="W".repeat(26)
const district=process.argv.includes("district")
const percentile=(values:number[],p:number)=>values.slice().sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(p*values.length))]
for(const count of [1,2,3,4]){
 for(let run=0;run<3;run++){
  const started=performance.now(),g=new SharedGame(createArchive(world,ids[0]))
  for(const id of ids.slice(0,count))g.connect(id,"Fixture",id===ids[0]?"owner":"builder")
  const startup=performance.now()-started
  g.game.s.day=18;g.game.s.time=day-1
  if(district){
   const bases=[stops.find(p=>p.name==="School")!,stops.find(p=>p.name==="Library")!,{x:0,z:85},{x:0,z:10}]
   for(let i=0;i<count;i++)Object.assign(g.archive.people[ids[i]].p,{x:bases[i].x,z:bases[i].z,f:0})
  }
  const views=new Map(ids.slice(0,count).map(id=>[id,compactView(g.view(id))]))
  const frame:number[]=[],wire:number[]=[],bytes:number[]=[],keys:number[]=[]
  let savedKey=g.durableKey(),lastCheckpoint=0,checkpoints=0
  const start=performance.now()
  let peakObservedUnits=0
  for(let n=0;n<600;n++){
   const before=performance.now()
   for(const id of ids.slice(0,count))g.receive(id,{type:"input",number:n,input:{x:0,z:0,pressure:0}},n*50)
   const dirty=g.step(n*50)
   const keyStart=performance.now(),key=g.durableKey()
   keys.push(performance.now()-keyStart)
   if(key!==savedKey||dirty&&n*50-lastCheckpoint>=1000||n*50-lastCheckpoint>=6000){
     checkpoints++;lastCheckpoint=n*50;savedKey=key;g.markSaved(g.archive.revision+1)
   }
   peakObservedUnits=Math.max(peakObservedUnits,g.game.s.units.length)
   frame.push(performance.now()-before)
   if(n%2===0){
    const before=performance.now()
    for(const id of ids.slice(0,count)){
     const next=compactView(g.view(id)),{state,players,...rest}=next,previous=views.get(id)!
     const presence=JSON.stringify(players)===JSON.stringify(previous.players)?{}:{players}
     bytes.push(Buffer.byteLength(JSON.stringify({type:"delta",patch:diffView(previous,next),...presence,...rest})))
     views.set(id,next)
    }
    wire.push(performance.now()-before)
   }
  }
  console.log(JSON.stringify({scenario:district?"district":"home",count,run:run+1,startupMs:startup,totalMs:performance.now()-start,peakObservedUnits,simP50:percentile(frame,.5),simP95:percentile(frame,.95),simP99:percentile(frame,.99),wireP50:percentile(wire,.5),wireP95:percentile(wire,.95),persistenceKeyP95:percentile(keys,.95),checkpoints,payloadMedian:percentile(bytes,.5),bytesPerClientSecond:bytes.reduce((a,b)=>a+b,0)/(count*30),heapUsedMB:process.memoryUsage().heapUsed/1e6}))
 }
}
