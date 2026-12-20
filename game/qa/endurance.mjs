import assert from "node:assert/strict"

export function instrumentRoom(){
 const stats=window.roomStats={connections:0,closes:[],moves:0,peak:0,actions:0,acks:0,duplicates:0,latency:[],peers:0,wrong:0,menus:0,frames:0}
 const sent=new Map(),times=[]
 let id,world
 window.WebSocket=class extends WebSocket{
  constructor(...args){
   super(...args)
   this.addEventListener("open",()=>stats.connections++)
   this.addEventListener("close",e=>stats.closes.push(e.code))
   this.addEventListener("message",e=>{
    const m=JSON.parse(e.data)
    if(m.type==="snapshot"){
     id??=m.state.p.id
     world??=m.state.id
     if(id!==m.state.p.id||id!==document.querySelector('meta[name="lb-player"]').content||world!==m.state.id)stats.wrong++
     stats.id=id;stats.world=world
    }
    if(m.players)stats.peers=m.players.length
    if(m.type==="delta")stats.frames++
    if(m.type==="ack"){
     if(!sent.has(m.seq))stats.duplicates++
     else{stats.latency.push(performance.now()-sent.get(m.seq));sent.delete(m.seq);stats.acks++}
    }
   })
  }
  send(data){
   const m=JSON.parse(data),now=performance.now()
   if(m.type==="input"){
    stats.moves++
    while(times.length&&now-times[0]>=1000)times.shift()
    times.push(now);stats.peak=Math.max(stats.peak,times.length)
   }
   if(m.type==="action"&&!sent.has(m.seq)){sent.set(m.seq,now);stats.actions++}
   super.send(data)
  }
 }
}
export async function runEndurance(clients,errors){
 const baseline=process.argv.includes("baseline")
 const duration=baseline?10000:1800000
 const all=fn=>Promise.all(clients.map(fn))
 await all(p=>p.waitForFunction(()=>roomStats.peers===3))
 const ids=await all(p=>p.evaluate(()=>[roomStats.id,roomStats.world]))
 assert.equal(new Set(ids.map(pair=>pair[0])).size,4)
 assert.equal(new Set(ids.map(pair=>pair[1])).size,1)
 await clients[1].setViewportSize({width:844,height:390})
 if(process.argv.includes("touch-combat")){
  const p=clients[1]
  const session=await p.context().newCDPSession(p)
  const center=async(selector,id)=>{
   const box=await p.locator(selector).boundingBox()
   assert(box)
   return {x:box.x+box.width/2,y:box.y+box.height/2,id}
  }
  const stick=await center("#stick",1),camera={x:420,y:180,id:2}
  const attack=await center(".attack",3),jump=await center(".jump-action",4)
  const touch=(type,touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints})
  const before=await p.evaluate(()=>({...roomStats}))
  await touch("touchStart",[stick,camera])
  const t0=Date.now()
  let nextHit=0
  while(Date.now()-t0<10000){
   const t=Date.now()-t0
   const contacts=[{...stick,x:stick.x+80*Math.sin(t/350),y:stick.y+50*Math.cos(t/350)},{...camera,x:420+120*Math.sin(t/550)}]
   await touch("touchMove",contacts)
   if(t>=nextHit){
    await touch("touchStart",[...contacts,attack,jump])
    await touch("touchEnd",[])
    await touch("touchStart",[stick,camera])
    nextHit=t+900
   }
   await p.waitForTimeout(12)
  }
  await touch("touchEnd",[])
  await p.waitForTimeout(1500)
  const after=await p.evaluate(()=>roomStats)
  console.log("Phone joystick plus camera, attack and jump",after.moves-before.moves,after.peak,after.actions-before.actions,after.acks-before.acks,after.closes)
  assert(after.moves-before.moves>60&&after.peak<=20)
  assert(after.actions-before.actions>=12&&after.acks===after.actions)
  assert.equal(after.closes.length,0)
  await session.detach()
  return
 }
 const start=Date.now()
 await all(async(p,i)=>{
  if(await p.locator("aside [data-do=close]:visible").count())await p.locator("aside [data-do=close]:visible").first().click()
  await p.locator("#stick").waitFor({state:"visible"})
  const box=await p.locator("#stick").boundingBox()
  assert(box)
  const x=box.x+box.width/2,y=box.y+box.height/2
  await p.mouse.move(x,y);await p.mouse.down()
  await p.evaluate(({x,y,i})=>{
   let count=0
   const step=()=>{
    const t=performance.now()/700+i
    window.dispatchEvent(new PointerEvent("pointermove",{pointerId:1,clientX:x+48*Math.cos(t),clientY:y+48*Math.sin(t)}))
    if(window.activeRun)requestAnimationFrame(step)
   }
   window.activeRun=true
   step()
   window.activity=setInterval(()=>{
    count++
    if(document.body.classList.contains("choosing-world"))roomStats.menus++
    document.querySelector(".attack").dispatchEvent(new PointerEvent("pointerdown",{button:0}))
    if(count%5===0)document.querySelector(".jump-action").dispatchEvent(new PointerEvent("pointerdown",{button:0}))
   },800)
  },{x,y,i})
 })
 const report=async()=>console.log("elapsed",Math.round((Date.now()-start)/1000),await all(p=>p.evaluate(()=>{
  const {id,world,latency,...metrics}=roomStats
  return {...metrics,p95:Math.round([...latency].sort((a,b)=>a-b)[Math.floor(latency.length*.95)]||0)}
 })))
 console.log("four authenticated players active")
 while(Date.now()-start<duration){
  await new Promise(resolve=>setTimeout(resolve,Math.min(60000,duration-(Date.now()-start))))
  await report()
 }
 await all(async p=>{await p.evaluate(()=>{window.activeRun=false;clearInterval(window.activity)});await p.mouse.up()})
 await clients[0].waitForTimeout(2000)
 await report()
 if(baseline)return
 for(const p of clients){
  const s=await p.evaluate(()=>roomStats)
  assert.equal(s.acks,s.actions)
  assert.equal(s.wrong+s.duplicates+s.menus,0)
  assert.equal(s.peers,3)
  assert.deepEqual(s.closes,[])
  assert(s.moves>18000&&s.peak<=20&&s.acks>1800)
 }
 assert.deepEqual(errors,[])
}
