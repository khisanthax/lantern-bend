import {pendingAppearance,restoreAppearance} from "../../game/src/avatar-continuity.ts"
import { SharedGame, createArchive, worldId, playerId, roomRole, roomMessage } from "../../game/src/room.ts"
import { compactView,diffView } from "../../game/src/room-wire.ts"
import { RoomStore,seedDigest } from "./room-store.mjs"
import { worldResetEpoch, sharedWire } from "../../game/src/world-reset.ts"

const reply=(status,body)=>body===undefined?new Response(null,{status}):Response.json(body,{status})
const directory=(env)=>env.PLAYERS.get(env.PLAYERS.idFromName("development-login-v1"))
async function authority(env,attachment){
 const result=await directory(env).fetch("https://directory.invalid/",{method:"POST",body:JSON.stringify({task:"world-lease",data:{world:attachment.world,player:attachment.id,verifier:attachment.verifier}})})
 if(result.status===401||result.status===403)return null
 if(!result.ok)throw Error("Room authorization unavailable")
 const {body:a}=await result.json()
 if(!a||a.id!==attachment.id||a.world!==attachment.world||!roomRole.safeParse(a.role).success)return null
 return a
}
export class SharedRoom {
 constructor(ctx,env){
  this.ctx=ctx;this.env=env;this.store=new RoomStore(ctx.storage)
  this.tail=Promise.resolve();this.sockets=new Map();this.views=new Map();this.rates=new Map()
  this.timer=null;this.busy=false;this.last=0;this.lastCheckpoint=0;this.lastDurableKey="";this.failed=false
 }
 queue(work){
  const result=this.tail.then(work)
  this.tail=result.catch(()=>{})
  return result
 }
 async quiesce(){
  this.stop()
  if(this.game&&this.sockets.size){
   for(const id of this.sockets.keys())this.game.disconnect(id,false)
   await this.persist()
  }
  for(const ws of this.ctx.getWebSockets()){try{ws.close(1012,"Shared worlds paused")}catch{}}
  this.sockets.clear();this.views.clear();this.game=undefined
 }
 async ensure(){
  if(this.env.LB_SHARED_MODE!=="enabled"){await this.quiesce();return}
  if(this.game)return
  const value=await this.store.load()
  if(!value)return
  this.game=new SharedGame(value)
  for(const ws of this.ctx.getWebSockets()){
   if(ws.readyState!==1)continue
   const info=ws.deserializeAttachment()
   if(info?.wire!==sharedWire||!info.world||info.world!==value.id){ws.close(1012,"Reconnect");continue}
   if(this.sockets.has(info.id)){ws.close(4009,"Another device joined");continue}
   let a
   try{a=await authority(this.env,info)}catch{ws.close(1012,"Reconnect");continue}
   if(!a){ws.close(4003,"Access changed");continue}
   this.game.connect(a.id,a.name,a.role)
   restoreAppearance(this.game.archive.people[a.id].p,a.look)
   this.sockets.set(a.id,{ws,info,lastCheck:Date.now(),window:0,hits:0})
   this.sendSnapshot(a.id)
  }
  if(this.sockets.size)this.start()
 }
 async fetch(request){
  return this.queue(async()=>{
   try{
    const path=new URL(request.url).pathname
    if(this.env.LB_SHARED_MODE!=="enabled"){await this.quiesce();return reply(404)}
    if(path==="/reset-world"&&request.method==="POST"){
     const {id,owner,epoch}=await request.json()
     if(epoch!==worldResetEpoch||!worldId.safeParse(id).success||!playerId.safeParse(owner).success)return reply(400)
     if(this.store.resetApplied(epoch))return reply(200,{ready:true})
     this.stop()
     for(const ws of this.ctx.getWebSockets()){try{ws.close(4003,"World reset. Reload the game.")}catch{}}
     this.sockets.clear();this.views.clear();this.rates.clear()
     this.game=undefined
     await this.store.reset(createArchive(id,owner),await seedDigest(),epoch)
     this.lastDurableKey="";this.lastCheckpoint=0
     return reply(200,{ready:true})
    }
    if(path==="/online"&&request.method==="GET"&&!this.ctx.getWebSockets().length)return reply(200,{online:[]})
    await this.ensure()
    if(path==="/init-status"&&request.method==="GET"){
     const m=this.store.meta()
     return reply(200,m?{ready:true,id:m.id,seed:m.seed}:{ready:false})
    }
    if(path==="/init"&&request.method==="POST"){
     const a=await request.json()
     if(!worldId.safeParse(a.id).success||!playerId.safeParse(a.owner).success||a.seed!==await seedDigest(a.copy))return reply(400)
     const meta=this.store.meta()
     if(meta)return meta.id===a.id&&meta.owner===a.owner&&meta.seed===a.seed&&this.game?reply(200,{ready:true}):reply(409)
     const archive=createArchive(a.id,a.owner,a.copy)
     archive.revision=1
     await this.store.commit(archive,0,undefined,a.seed)
     this.game=new SharedGame(archive)
     return reply(200,{ready:true})
    }
    if(!this.game||this.failed)return reply(503)
    if(path==="/online"&&request.method==="GET")return reply(200,{online:[...this.sockets.keys()]})
    if(path==="/member-change"&&request.method==="POST"){
     const {id}=await request.json()
     if(this.sockets.has(id))await this.check(id)
     return reply(200,{ok:true})
    }
    if(path!=="/connect"||request.headers.get("Upgrade")?.toLowerCase()!=="websocket")return reply(404)
    const info={id:request.headers.get("x-lb-player"),world:request.headers.get("x-lb-world"),verifier:request.headers.get("x-lb-verifier"),wire:Number(request.headers.get("x-lb-wire"))}
    if(info.wire!==sharedWire||!playerId.safeParse(info.id).success||info.world!==this.game.archive.id||!/^[a-f0-9]{64}$/.test(info.verifier||""))return reply(403)
    const a=await authority(this.env,info)
    if(!a)return reply(403)
    const old=this.sockets.get(a.id)
    if(old){this.sockets.delete(a.id);this.views.delete(a.id);old.ws.close(4009,"Another device joined")}
    if(this.sockets.size>=4)return reply(409)
    const pair=new WebSocketPair(),[client,server]=Object.values(pair)
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment(info)
    this.game.connect(a.id,a.name,a.role)
    restoreAppearance(this.game.archive.people[a.id].p,a.look)
    this.sockets.set(a.id,{ws:server,info,lastCheck:Date.now(),window:0,hits:0})
    try{await this.persist()}catch{this.fail();return reply(503)}
    this.sendSnapshot(a.id)
    if(this.sockets.size===1)this.start()
    const protocol=request.headers.get("Sec-WebSocket-Protocol")
    return new Response(null,{status:101,webSocket:client,headers:protocol?{"Sec-WebSocket-Protocol":protocol}:{}})
   }catch{return reply(503)}
  })
 }
 send(id,data){
  const connection=this.sockets.get(id)
  if(!connection)return
  try{connection.ws.send(JSON.stringify(data))}catch{connection.ws.close(1011,"Reconnect")}
 }
 sendSnapshot(id){
  const view=compactView(this.game.view(id))
  this.views.set(id,view)
  this.send(id,{wire:sharedWire,type:"snapshot",revision:this.game.archive.revision,...view})
 }
 broadcast(){
  for(const id of this.sockets.keys()){
   const previous=this.views.get(id)
   if(!previous){this.sendSnapshot(id);continue}
   const next=compactView(this.game.view(id))
   const {state,players,...rest}=next
   const presence=JSON.stringify(previous.players)===JSON.stringify(players)?{}:{players}
   this.send(id,{wire:sharedWire,type:"delta",revision:this.game.archive.revision,patch:diffView(previous,next),...rest,...presence})
   this.views.set(id,next)
  }
 }
 async persist(receipt){
  const expected=this.game.archive.revision,archive=this.game.snapshot()
  archive.revision=expected+1
  await this.store.commit(archive,expected,receipt)
  this.game.markSaved(archive.revision)
  this.lastDurableKey=this.game.durableKey()
  if(!receipt)this.lastCheckpoint=Date.now()
 }
 async checkBatch(ids){
  if(!ids.length)return
  const entries=ids.map(id=>{const {info}=this.sockets.get(id);return {player:id,verifier:info.verifier}})
  const result=await directory(this.env).fetch("https://directory.invalid/",{method:"POST",body:JSON.stringify({task:"world-lease-batch",data:{world:this.game.archive.id,entries}})})
  if(!result.ok)throw Error("Room authorization unavailable")
  const {body}=await result.json()
  if(!Array.isArray(body?.leases)||body.leases.length!==entries.length)throw Error("Room authorization response")
  let revoked=false
  for(let n=0;n<ids.length;n++){
   const id=ids[n],connection=this.sockets.get(id),a=body.leases[n]
   if(a&&a.id===id&&a.world===this.game.archive.id&&roomRole.safeParse(a.role).success){
    this.game.updateMember(id,a.name,a.role);connection.lastCheck=Date.now()
   }else{
    this.sockets.delete(id);this.views.delete(id);this.game.disconnect(id)
    connection.ws.close(4003,"World access changed")
    revoked=true
   }
  }
  if(revoked)await this.persist()
  if(!this.sockets.size)this.stop()
 }
 async check(id){
  const c=this.sockets.get(id)
  if(!c)return false
  let a
  try{a=await authority(this.env,c.info)}catch{
   c.ws.close(1012,"Reconnect")
   return false
  }
  if(!a){
   this.sockets.delete(id);this.views.delete(id)
   this.game.disconnect(id)
   c.ws.close(4003,"World access changed")
   await this.persist()
   if(!this.sockets.size)this.stop()
   return false
  }
  this.game.updateMember(id,a.name,a.role);c.lastCheck=Date.now();c.accountLook=a.look
  return true
 }
 start(){
  if(this.timer||this.env.LB_SHARED_MODE!=="enabled")return
  this.last=Date.now()
  this.timer=setInterval(()=>{
   if(this.busy||this.failed)return
   this.busy=true
   this.queue(async()=>{
    if(this.env.LB_SHARED_MODE!=="enabled"){await this.quiesce();return}
    if(!this.sockets.size){this.stop();return}
    const now=Date.now()
    await this.checkBatch([...this.sockets.keys()].filter(id=>now-this.sockets.get(id).lastCheck>5000))
    if(!this.sockets.size)return
    const elapsed=Math.max(0,now-this.last)
    const steps=Math.min(5,Math.floor(elapsed/50))
    let dirty=false
    for(let i=0;i<steps;i++)dirty=this.game.step(now)||dirty
    this.last+=steps*50
    // Acknowledged commands already commit the full head. Inventory,
    // rewards, progression and world phase changes commit before broadcast;
    // ordinary continuous damage coalesces into at most one checkpoint/second.
    if(this.game.durableKey()!==this.lastDurableKey||dirty&&now-this.lastCheckpoint>=1000||now-this.lastCheckpoint>=6000)await this.persist()
    if(steps&&(this.game.game.makeover||this.game.game.s.tick%2===0))this.broadcast()
   }).catch(()=>this.fail()).finally(()=>{this.busy=false})
  },50)
 }
 stop(){if(this.timer)clearInterval(this.timer);this.timer=null}
 fail(){
  this.failed=true;this.stop()
  for(const {ws} of this.sockets.values()){try{ws.close(1011,"World paused; reconnect later")}catch{}}
  this.sockets.clear();this.views.clear()
  // Reload durable progress on the next connection. Never acknowledge uncommitted state.
  this.game=undefined;this.failed=false
 }
 webSocketMessage(ws,data){
  return this.queue(async()=>{
   if(this.env.LB_SHARED_MODE!=="enabled"){await this.quiesce();return}
   await this.ensure()
   const info=ws.deserializeAttachment(),id=info?.id,c=this.sockets.get(id)
   if(c&&c.ws!==ws)return ws.close(4009,"Another device joined")
   if(info?.wire!==sharedWire||!c||!this.game||this.failed)return ws.close(1012,"Reconnect")
   if(typeof data!=="string"||data.length>4096)return ws.close(1009,"Message too large")
   const now=Date.now()
   if(now-c.window>=1000){c.window=now;c.hits=0}
   // Bound parsing and protect the room even against malformed traffic.
   // Normal clients coalesce movement. Tolerate short network bursts and
   // older frame-driven clients without charging their commands for movement.
   if(++c.hits>160)return ws.close(1008,"Message flood")
   let raw
   try{raw=JSON.parse(data)}catch{return ws.close(1007,"Invalid data")}
   const parsed=roomMessage.safeParse(raw)
   if(!parsed.success){this.send(id,{type:"error",message:"Invalid action"});return}
   const msg=parsed.data
   if(msg.type==="resync"){
    if(!c.resyncAt||now-c.resyncAt>=1000){c.resyncAt=now;this.sendSnapshot(id)}
    return
   }
   if(msg.type==="input"){
    const elapsed=Math.max(0,now-(c.inputAt??now))
    c.inputs=Math.min(5,(c.inputs??5)+elapsed/50)
    c.inputAt=now
    if(c.inputs<1&&(msg.input.x||msg.input.z))return
    if(c.inputs<1&&c.stopped)return
    c.stopped=!msg.input.x&&!msg.input.z
    c.inputs=Math.max(0,c.inputs-1)
    if(now-c.lastCheck>5000&&!await this.check(id))return
    this.game.receive(id,msg,now)
   }else{
    const rate=this.rates.get(id)||{tokens:8,at:now}
    const tokens=Math.min(8,rate.tokens+Math.max(0,now-rate.at)*.006)
    this.rates.set(id,{tokens:Math.max(0,tokens-1),at:now})
    if(tokens<1)return ws.close(1008,"Action limit")
    if(!await this.check(id))return
    const previous=this.game.archive.people[id].ack
    const receipt=this.game.receive(id,msg,now)
    if(receipt.accepted&&msg.action?.type==="equip"&&this.game.archive.people[id].ack!==previous)
      pendingAppearance(this.game.archive.people[id].p,this.sockets.get(id)?.accountLook)
    if(this.game.archive.people[id].ack!==previous)await this.persist({person:id,seq:receipt.seq,accepted:receipt.accepted})
    this.send(id,{type:"ack",...receipt})
    this.broadcast()
   }
  }).catch(()=>this.fail())
 }
 webSocketClose(ws,code,reason){
  return this.queue(async()=>{
   if(this.env.LB_SHARED_MODE!=="enabled"){await this.quiesce();return}
   await this.ensure()
   const id=ws.deserializeAttachment()?.id,c=this.sockets.get(id)
   try{ws.close(code,reason)}catch{}
   if(!c||c.ws!==ws||!this.game)return
   this.sockets.delete(id);this.views.delete(id)
   this.game.disconnect(id)
   await this.persist()
   if(!this.sockets.size)this.stop()
   else this.broadcast()
  }).catch(()=>this.fail())
 }
 webSocketError(ws){return this.webSocketClose(ws,1011,"Reconnect")}
}
