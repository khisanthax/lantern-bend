import { z } from "zod"
import { zombieHit, Game, action, makeoverReason, fresh, downstairsStart, restoreStarterSlingshot, get, home, player, schema, validate, restriction, range, type Action, type Player, type State, type Input } from "./sim"
import { type Floor, type Box, type Item, pos, near, dist, day, bounds } from "./content"
import { kit, newKit, workshop } from "./workshop"
import { furnishing,pendingFree,storedFurniture,validFreeFurniture } from "./furniture"
import { validateLayoutItems,validateLayoutPlayer } from "./house"
import {housesEnabled} from "./house-release"

export const roomRole = z.enum(["owner", "builder", "helper"])
export type RoomRole = z.infer<typeof roomRole>
export const playerId = z.string().regex(/^[A-Z2-9]{26}$/)
export const worldId = playerId
export const roomAction=z.union([action,
  z.strictObject({type:z.literal("makeover-request")}),
  z.strictObject({type:z.literal("makeover-vote"),ballot:z.string().min(1).max(80),approve:z.boolean()}),
  z.strictObject({type:z.literal("makeover-resume"),ballot:z.string().min(1).max(80)}),
])
export type RoomAction=z.infer<typeof roomAction>
export type MakeoverView={phase:"idle"|"voting"|"active"|"resuming";ballot:string;requestedBy:string;deadline:number;remaining:number;approved:string[];eligible:boolean;reason:string}
const inputSchema = z.object({ x: z.number().min(-1).max(1), z: z.number().min(-1).max(1), pressure: z.number().min(0).max(1).optional(), sprint: z.boolean().optional() })
export const roomMessage = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("input"), number: z.int().nonnegative(), input: inputSchema }),
  z.strictObject({ type: z.literal("action"), seq: z.int().positive(), action:roomAction }),
  z.strictObject({ type: z.literal("resync") }),
])
export type RoomMessage = z.infer<typeof roomMessage>
const event = z.object({hit:zombieHit.optional(),text:z.string(),panel:z.string().optional(),item:z.object({id:z.string(),kind:z.string()}).optional()})
type Event = z.infer<typeof event>
const personalSchema = z.object({
  p: player,
  carry: z.string(),
  paused: z.boolean(),
  craft: z.int().nonnegative(),
  order: z.string(),
  discovered: schema.shape.discovered,
  work: workshop,
  station: z.string(),
  ack: z.int().nonnegative(),
  receipts: z.array(z.object({seq:z.int().positive(),accepted:z.boolean()})).max(128),
})
export type Personal = z.infer<typeof personalSchema>
const archiveSchema = z.object({
  version:z.union([z.literal(1),z.literal(2)]),
  id:worldId,
  owner:playerId,
  state:schema,
  people:z.record(playerId,personalSchema),
  itemOwners:z.record(z.string(),playerId),
  revision:z.int().nonnegative(),
})
export type RoomArchive = z.infer<typeof archiveSchema>
type Work=NonNullable<State["work"]>
const worldWork = (work:Work) => ({practiceHp:work.practiceHp,depleted:work.depleted,groups:work.groups,nextBurst:work.nextBurst,defenseItems:work.defenseItems})
function personalWork(work:Work):Work {
  const {practiceHp,depleted,groups,nextBurst,defenseItems,...rest}=work
  return {...rest,depleted:{},nextBurst:0}
}
function takePersonal(s:State,station="",previous?:Personal):Personal {
  return {p:s.p,carry:s.carry,paused:s.paused,craft:s.craft,order:s.order,discovered:s.discovered,
    work:personalWork(kit(s)),station,ack:previous?.ack??0,receipts:previous?.receipts??[]}
}
const noInput:Input={x:0,z:0}
type Connection={role:RoomRole;name:string;input:Input;inputAt:number;number:number;events:Event[];sprinting:boolean;exhausted:boolean}
type Shot={from:{x:number;z:number};to:{x:number;z:number};f:Floor;tick:number}
export type Presence={
  id:string;name:string;x:number;z:number;f:Floor;angle:number;look:Player["look"];stair:Player["stair"];jump?:Player["jump"];dead:number;cool:number;seat:string;carry:string;held:string;wear:Work["wear"];pack:string;shot?:Shot
}
export type RoomView={
  state:State;players:Presence[];role:RoomRole;station:string;ack:number;events:Event[];sprinting:boolean;exhausted:boolean;
  shot?:Shot;makeover?:MakeoverView
}

// A room seed is an explicitly confirmed owner-created local world. This is the
// only import point; subsequent authority accepts commands, never client state.
export function createArchive(id:string,owner:string,copy?:unknown):RoomArchive {
  worldId.parse(id);playerId.parse(owner)
  const s=copy===undefined?fresh("normal",id,owner):validate(copy,"normal")
  if(!housesEnabled&&s.layout)throw Error("Expanded house copies are paused until construction returns")
  if(new Set(s.items.map(i=>i.id)).size!==s.items.length || new Set(s.units.map(u=>u.id)).size!==s.units.length)throw Error("Duplicate world identities")
  const previous=s.p.id,oldWorld=s.id
  s.id=id;s.slot="normal";s.p.id=owner
  s.paid=s.paid.map(key=>key.startsWith(oldWorld+"-")?id+key.slice(oldWorld.length):key)
  s.p.path=[];s.p.intent="";s.paused=false;s.undo=null;delete s.p.jump
  for(const i of s.items) if(i.owner===previous)i.owner=owner
  for(const u of s.units)u.credit=u.credit.map(a=>a===previous?owner:a).filter(a=>a===owner)
  if(s.p.seat&&!s.items.some(i=>i.id===s.p.seat&&i.owner===owner))s.p.seat=""
  if(s.carry&&!s.items.some(i=>i.id===s.carry))throw Error("Invalid carry")
  return {version:s.layout?2:1,id,owner,state:s,people:{[owner]:takePersonal(s)},itemOwners:{},revision:0}
}
export function readArchive(value:unknown):RoomArchive {
  const a=archiveSchema.parse(value)
  if((a.version===2)!==!!a.state.layout)throw Error("Invalid room layout version")
  validateLayoutItems(a.state,a.state.items);validateLayoutPlayer(a.state,a.state.p)
  if(a.state.id!==a.id||a.state.slot!=="normal"||!a.people[a.owner]||a.state.items.some(i=>!validFreeFurniture(i)))throw Error("Invalid room archive")
  for(const [id,p] of Object.entries(a.people)){
    validateLayoutPlayer(a.state,p.p)
    if(p.p.id!==id||p.p.seat&&!a.state.items.some(i=>i.id===p.p.seat&&i.owner===id)||p.carry&&!a.state.items.some(i=>i.id===p.carry))throw Error("Invalid personal record")
  }
  const carries=Object.values(a.people).map(p=>p.carry).filter(Boolean)
  if(new Set(carries).size!==carries.length)throw Error("Duplicate carried object")
  for(const i of a.state.items)if(furnishing(i.kind)&&i.gone===pendingFree&&!carries.includes(i.id))i.gone=storedFurniture
  return a
}

/** Single mutable simulation with a scoped player view. The time, world items,
 * enemies, seed, rewards, house gold and device state are never actor copies. */
export class SharedGame {
  readonly game:Game
  private current:string
  private sharedWork:ReturnType<typeof worldWork>
  private audience:string|null=null
  readonly online=new Map<string,Connection>()
  private readonly sleepVotes=new Set<string>()
  private readonly pendingReturns=new Set<string>()
  private readonly shots=new Map<string,NonNullable<RoomView["shot"]>>()
  private makeover:Omit<MakeoverView,"remaining"|"eligible"|"reason">={phase:"idle",ballot:"",requestedBy:"",deadline:0,approved:[]}
  private makeoverNow=0
  private nextMakeoverAt=0
  private changed=false
  constructor(readonly archive:RoomArchive){
    this.current=archive.owner
    for(const [id,personal] of Object.entries(archive.people))if(personal.carry)this.pendingReturns.add(id)
    const work=kit(archive.state)
    // A pre-practice server can save a newly joined actor's empty workshop
    // as the current state. Recover only this world's validated mirrored HP.
    if(!work.practiceHp){
      const copies=Object.values(archive.people).flatMap(member=>member.work.practiceHp?[member.work.practiceHp]:[])
      if(copies.length)work.practiceHp=[0,1,2].map(i=>Math.min(...copies.map(hp=>hp[i])))
    }
    this.sharedWork=worldWork(work)
    this.game=new Game(archive.state)
    this.select(this.current,true)
    const g=this.game
    g.room={
      impact:hit=>{
        for(const [id,c] of this.online){
          if(dist(this.archive.people[id].p,hit)>46)continue
          c.events.push({text:"",hit})
          if(c.events.length>64)c.events.shift()
        }
      },
      players:()=>this.players(),
      housingActors:()=>Object.values(this.archive.people).map(m=>m.p),
      housingCarries:()=>Object.entries(this.archive.people).filter(([id])=>id!==this.current).map(([,m])=>m.carry).filter(Boolean),
      withPlayer:(id,visit)=>this.withPlayer(id,visit),
      playerKit:id=>id===this.current?kit(g.s):archive.people[id]?.work,
      itemOwner:id=>Object.hasOwn(archive.itemOwners,id)?archive.itemOwners[id]:archive.owner,
      canPlace:(box,f,actor)=>this.canPlace(box,f,actor),
      sleep:()=>this.voteSleep(),
      authorize:a=>this.authorize(a),
    }
    g.entryVisible=q=>this.players().some(p=>!p.f&&!p.dead&&dist(q,p)<16)
    g.note=(text,panel,item)=>{
      for(const [id,c] of this.online){
        if(this.audience&&this.audience!==id)continue
        c.events.push({text,panel,...(item?{item:{id:item.id,kind:item.kind}}:{})})
        if(c.events.length>64)c.events.shift()
      }
    }
  }
  private collect(){
    const s=this.game.s
    this.sharedWork=worldWork(kit(s))
    this.archive.people[this.current]=takePersonal(s,this.game.station,this.archive.people[this.current])
    if(this.game.shot){
      const {from,to,f,tick}=this.game.shot
      this.shots.set(this.current,{from,to,f,tick})
      this.game.shot=undefined
    }
  }
  private select(id:string,first=false){
    if(!first)this.collect()
    const p=this.archive.people[id]
    if(!p)throw Error("Absent room player")
    const s=this.game.s
    this.current=id
    Object.assign(s,{p:p.p,carry:p.carry,paused:p.paused,craft:p.craft,order:p.order,discovered:p.discovered,
      work:{...p.work,...this.sharedWork},undo:null})
    this.game.station=p.station
    this.syncPresence()
  }
  private syncPresence(){
    const s=this.game.s
    s.roomCarried=Object.values(this.archive.people).map(p=>p.carry).filter(Boolean)
    s.roomPlayers=this.players().map(({id,x,z,f,dead})=>({id,x,z,f,dead}))
  }
  private withPlayer<T>(id:string,visit:()=>T):T|undefined{
    if(!this.archive.people[id])return
    const before=this.current,audience=this.audience
    if(before!==id)this.select(id)
    this.audience=id
    try{return visit()}finally{
      this.collect()
      if(before!==id)this.select(before)
      this.audience=audience
      this.syncPresence()
    }
  }
  private players(){return [...this.online.keys()].map(id=>this.archive.people[id].p)}
  private canPlace(box:Box,f:Floor,id:string){
    if(this.players().some(p=>p.id!==id&&p.f===f&&!p.dead&&near(p,box)))return false
    // Another carry retains its original placement as a reserved return location.
    return !Object.entries(this.archive.people).some(([other,m])=>{
      if(other===id||!m.carry)return false
      const i=get(this.game.s,m.carry)
      return i?.on&&i.f===f&&near(i,box,Math.max(i.w,i.d)/2)
    })
  }
  private canReturn(id:string):boolean{
    const carried=this.archive.people[id]?.carry,i=carried&&get(this.game.s,carried)
    if(!i||!i.on||!i.w)return true
    const box=bounds(i)
    return !this.players().some(p=>p.id!==id&&!p.dead&&p.f===i.f&&near(p,box))&&(i.f===1||!this.game.s.units.some(u=>u.hp>0&&near(u,box)))
  }
  private resolveReturns(){
    for(const id of this.pendingReturns){
      if(!this.canReturn(id))continue
      this.withPlayer(id,()=>{const carried=this.game.s.carry;if(carried){this.game.cancelWork();if(!get(this.game.s,carried))delete this.archive.itemOwners[carried]}})
      this.pendingReturns.delete(id)
      this.changed=true
    }
  }
  private makeoverSafety(){
    for(const id of this.online.keys()){
      const why=this.withPlayer(id,()=>makeoverReason(this.game.s))
      if(why)return why
    }
    return this.online.size?"":"Join the world again"
  }
  private clearMakeover(){
    this.makeover={phase:"idle",ballot:"",requestedBy:"",deadline:0,approved:[]}
    if(this.game.makeover){
      for(const [id,c] of this.online){this.withPlayer(id,()=>this.game.endMakeover());c.input=noInput;c.sprinting=false;c.exhausted=false}
      this.sleepVotes.clear()
    }
    this.game.makeover=false;this.changed=true
  }
  private resumeMakeover(now:number){
    if(this.makeover.phase!=="active")return
    this.makeover.phase="resuming";this.makeover.deadline=now+3000
    for(const [id,c] of this.online){const p=this.archive.people[id].p;p.path=[];p.intent="";if(p.stair)p.stair.direction=0;c.input=noInput}
    this.changed=true
  }
  private membershipChanged(now=Date.now()){
    if(this.makeover.phase==="voting")this.clearMakeover()
    else this.resumeMakeover(now)
  }
  private updateMakeover(now:number){
    this.makeoverNow=now
    if(this.makeover.phase==="voting"&&(now>=this.makeover.deadline||this.makeoverSafety()))this.clearMakeover()
    if(this.makeover.phase==="resuming"&&now>=this.makeover.deadline)this.clearMakeover()
  }
  private controlMakeover(id:string,a:Exclude<RoomAction,Action>,now:number){
    this.updateMakeover(now)
    if(a.type==="makeover-request"){
      if(this.makeover.phase!=="idle"||now<this.nextMakeoverAt||this.makeoverSafety())return false
      this.nextMakeoverAt=now+30000
      this.makeover={phase:"voting",ballot:crypto.randomUUID(),requestedBy:id,deadline:now+30000,approved:[id]}
    }else{
      if(a.ballot!==this.makeover.ballot)return false
      if(a.type==="makeover-resume"){
        if(this.makeover.phase!=="active")return false
        this.resumeMakeover(now);return true
      }
      if(this.makeover.phase!=="voting")return false
      if(!a.approve){this.clearMakeover();return true}
      if(!this.makeover.approved.includes(id))this.makeover.approved.push(id)
    }
    if(this.makeover.approved.length===this.online.size){
      if(this.makeoverSafety()){this.clearMakeover();return false}
      this.makeover.phase="active";this.makeover.deadline=0;this.sleepVotes.clear()
      for(const [actor,c] of this.online){this.withPlayer(actor,()=>this.game.beginMakeover());c.input=noInput;c.sprinting=false;c.exhausted=false}
    }
    this.changed=true;return true
  }
  private makeoverView(now=this.makeoverNow||Date.now()):MakeoverView{
    const reason=this.makeover.phase==="idle"?this.makeoverSafety():""
    return {...this.makeover,approved:[...this.makeover.approved],remaining:Math.max(0,Math.ceil((this.makeover.deadline-now)/1000)),eligible:this.makeover.phase==="idle"&&!reason&&now>=this.nextMakeoverAt,reason:reason||(this.makeover.phase==="idle"&&now<this.nextMakeoverAt?"Wait briefly before requesting again":"")}
  }
  private authorize(a:Action):string|undefined {
    const c=this.online.get(this.current)
    if(!c)return "Join the world again"
    const s=this.game.s
    if(this.makeover.phase==="resuming")return "Resuming in three seconds"
    if(a.type==="dusk")return "Shared worlds use the normal clock"
    if(s.paused&&["equip","toggle","carry","place","free-furnish","furniture-remove","furniture-discard","furniture-damage","furniture-repair"].includes(a.type)&&restriction(s,a.type==="equip"))return restriction(s,a.type==="equip")
    if(a.type==="undo")return "Shared edits are already saved. Move or repair to change them."
    if(a.type==="carry"||a.type==="toggle"||a.type==="use"||a.type==="furniture-remove"||a.type==="furniture-discard"||a.type==="furniture-damage"||a.type==="furniture-repair"){
      const i=get(s,a.id)
      if(!i)return "That object is unavailable"
      if(s.roomCarried?.includes(i.id))return "Another player is carrying this"
      if(a.type==="use"&&i.owner&&i.owner!==s.p.id&&["seat","armchair"].includes(i.kind))return "This seat is taken"
    }
    if(a.type==="equip"&&restriction(s,true))return restriction(s,true)
    if(a.type==="cancel"&&s.carry){
      if(!this.canReturn(this.current))return "Wait until the original spot is clear"
    }
    // Device or storage interaction is performed by the same simulation's
    // same-floor proximity checks. Inventory is never sourced from another actor.
  }
  connect(id:string,name:string,role:RoomRole){
    playerId.parse(id);roomRole.parse(role)
    if(this.online.size>=4&&!this.online.has(id))throw Error("Room is full")
    this.membershipChanged()
    if(!this.archive.people[id]){
      const seed=fresh("normal",this.archive.id,id)
      const point=downstairsStart(this.game.s,Object.values(this.archive.people).map(({p})=>p))
      if(!point)throw Error("No safe spawn position")
      Object.assign(seed.p,point)
      this.archive.people[id]=takePersonal(seed)
    }
    this.withPlayer(id,()=>restoreStarterSlingshot(this.game.s))
    const p=this.archive.people[id].p
    this.game.clearRoomRoute(id)
    p.path=[];p.intent=""
    if(p.stair)p.stair.direction=0
    this.online.set(id,{name,role:role==="owner"?"owner":"builder",input:noInput,inputAt:0,number:-1,events:[],sprinting:false,exhausted:false})
    this.pendingReturns.delete(id)
    this.resolveReturns()
    this.syncPresence()
    this.changed=true
  }
  updateMember(id:string,name:string,role:RoomRole){
    const c=this.online.get(id)
    if(c){
      if(c.role!==(role==="owner"?"owner":"builder"))this.membershipChanged()
      c.name=name;c.role=role==="owner"?"owner":"builder"
      this.pendingReturns.delete(id)
      this.resolveReturns()
    }
  }
  disconnect(id:string,checkVote=true){
    if(!this.online.has(id))return
    this.membershipChanged()
    this.withPlayer(id,()=>{
      const s=this.game.s
      s.p.path=[];s.p.intent="";s.paused=false;s.undo=null;delete s.p.jump
      this.game.stand()
      if(s.p.stair)s.p.stair.direction=0
      delete s.p.jump

    })
    this.online.delete(id)
    if(this.archive.people[id].carry)this.pendingReturns.add(id)
    this.resolveReturns()
    if(this.pendingReturns.has(id))this.game.note("Furniture is waiting to return · Move clear of its original spot")
    this.game.clearRoomRoute(id)
    this.shots.delete(id)
    this.sleepVotes.delete(id)
    this.syncPresence()
    this.changed=true
    if(checkVote)this.checkSleep()
  }
  receive(id:string,message:unknown,now:number=Date.now()){
    const c=this.online.get(id)
    if(!c)return {accepted:false}
    this.updateMakeover(now)
    const msg=roomMessage.safeParse(message)
    if(!msg.success)return {accepted:false}
    if(msg.data.type==="resync")return {accepted:true}
    if(msg.data.type==="input"){
      if(msg.data.number<=c.number)return {accepted:false}
      c.number=msg.data.number;c.inputAt=now;c.input=msg.data.input
      if(Math.hypot(c.input.x,c.input.z)>0)this.sleepVotes.delete(id)
      return {accepted:true}
    }
    const {seq,action:command}=msg.data
    const m=this.archive.people[id]
    if(seq<=m.ack)return m.receipts.find(r=>r.seq===seq)??{accepted:false,seq:m.ack}
    if(seq!==m.ack+1)return {accepted:false,seq:m.ack}
    this.sleepVotes.delete(id)
    const control=command.type==="makeover-request"||command.type==="makeover-vote"||command.type==="makeover-resume"
    const accepted=control?this.controlMakeover(id,command,now):this.withPlayer(id,()=>{
      const s=this.game.s,before=s.seq,carried=s.carry
      this.game.command(command)
      if(s.layout)this.archive.version=2
      const finished=s.seq!==before
      if(finished&&(command.type==="furnish"||command.type==="free-furnish")&&!carried&&s.carry===(command.type==="furnish"?"made_":"free_")+s.seq&&get(s,s.carry))this.archive.itemOwners[s.carry]=id
      if(carried&&!get(s,carried))delete this.archive.itemOwners[carried]
      if(command.type==="furniture-discard"&&!get(s,command.id))delete this.archive.itemOwners[command.id]
      if(finished&&command.type==="mat"&&get(s,"mat"+s.seq)?.kind==="slow_mat")this.archive.itemOwners["mat"+s.seq]=id
      return finished
    })??false
    const current=this.archive.people[id]
    const receipt={seq,accepted}
    current.ack=seq;current.receipts.push(receipt)
    if(current.receipts.length>128)current.receipts.shift()
    this.changed=true
    return receipt
  }
  private voteSleep(){
    this.game.s.p.path=[]
    this.game.s.p.intent=""
    this.online.get(this.current)!.input=noInput
    this.sleepVotes.add(this.current)
    const total=this.online.size
    this.game.note("Waiting for friends to sleep · "+this.sleepVotes.size+"/"+total)
    this.checkSleep()
  }
  private checkSleep(){
    for(const id of this.sleepVotes){
      const p=this.archive.people[id]?.p
      const s=this.game.s
      if(!p||!this.online.has(id)||p.dead||p.stair||p.jump||s.time<day||s.wave||!s.items.some(i=>(i.kind==="bed"||furnishing(i.kind)?.shape==="bed")&&i.on&&i.hp>0&&i.f===p.f&&dist(i,p)<=range(i)))this.sleepVotes.delete(id)
    }
    if(this.online.size&&this.sleepVotes.size===this.online.size){
      for(const id of this.online.keys())this.withPlayer(id,()=>this.game.healSleep())
      this.game.dawn()
      this.sleepVotes.clear()
      this.changed=true
    }
  }
  step(now=Date.now()){
    this.updateMakeover(now)
    if(!this.online.size)return false
    const g=this.game
    if(this.makeover.phase==="active"||this.makeover.phase==="resuming"){
      if(this.makeover.phase==="active")for(const [id,c] of this.online)this.withPlayer(id,()=>{
        g.tickMakeover(now-c.inputAt<=750?c.input:noInput);c.sprinting=false;c.exhausted=false
      })
      this.resolveReturns();this.collect();this.changed ||= g.changed
      return this.changed
    }
    this.game.changed=false
    const first=this.online.keys().next().value as string
    this.select(first)
    for(const id of this.online.keys())this.withPlayer(id,()=>g.awardPlayer())
    this.audience=null
    if(g.advanceClock()){
      for(const [id,c] of this.online)this.withPlayer(id,()=>{
        if(g.s.paused&&restriction(g.s,false)){g.s.paused=false;g.note(restriction(g.s,false));this.changed=true}
        g.tickPlayer(now-c.inputAt<=750?c.input:noInput)
        c.sprinting=g.isSprinting;c.exhausted=g.sprintExhausted
      })
      this.audience=null
      g.tickWorld()
    }
    this.checkSleep()
    this.collect()
    this.resolveReturns()
    this.changed ||= g.changed
    return this.changed
  }
  durableKey(){
    const s=this.game.s
    return JSON.stringify([s.day,s.time>=day,!!s.wave,s.house,s.paid.length,...[...this.online.keys()].map(id=>{
      const {p,craft,carry,discovered}=this.archive.people[id]
      return [id,p.bag,p.xp,p.gold,!!p.dead,p.f,!!craft,carry,discovered]
    })])
  }
  snapshot(){
    this.collect()
    const ids=new Set(this.game.s.items.map(i=>i.id))
    for(const id of Object.keys(this.archive.itemOwners))if(!ids.has(id))delete this.archive.itemOwners[id]
    const {roomCarried,roomPlayers,...state}=this.game.s
    const copy=structuredClone({...this.archive,state})
    // The previous build selects the owner's workshop when opening a room.
    // Mirror the extension there for a compatible rollback, never as live authority.
    if(state.work?.practiceHp)for(const person of Object.values(copy.people))
      person.work.practiceHp=[...state.work.practiceHp]
    return copy
  }
  markSaved(revision:number){this.archive.revision=revision;this.changed=false;this.game.changed=false}
  view(id:string):RoomView {
    const c=this.online.get(id)
    if(!c)throw Error("Disconnected")
    return this.withPlayer(id,()=>{
      const s=this.game.s,players:Presence[]=[]
      for(const [other,presence] of this.online){
        if(other===id)continue
        const m=this.archive.people[other],p=m.p
        const held=m.work.weapon||p.held||"bat"
        const shot=this.shots.get(other)
        players.push({id:other,name:presence.name,x:p.x,z:p.z,f:p.f,angle:p.angle,look:{...p.look},stair:p.stair?{...p.stair}:undefined,...(p.jump?{jump:{...p.jump}}:{}),dead:p.dead,cool:p.cool,seat:p.seat,carry:m.carry,held:p.bag[held]?held:"",wear:m.work.wear,pack:m.work.pack,...(shot&&s.tick-shot.tick<5?{shot}:{})})
      }
      const {groups,...work}=kit(s)
      const state=structuredClone({...s,work,undo:null,roomPlayers:undefined,
        items:s.items.filter(i=>i.f||Math.abs(i.x)<(s.layout?19:12)&&Math.abs(i.z)<(s.layout?16:16)||dist(i,s.p)<=160||i.id===s.carry),
        units:s.units.filter(u=>dist(u,s.p)<=110||u.wave&&home(s.p))})
      const shot=this.shots.get(id)
      return {state,players,makeover:this.makeoverView(),role:c.role,station:this.game.station,ack:this.archive.people[id].ack,events:c.events.splice(0),sprinting:c.sprinting,exhausted:c.exhausted,...(shot&&s.tick-shot.tick<5?{shot}:{})}
    })!
  }
}
