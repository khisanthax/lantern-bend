import type { Input, State } from "./sim"
import type { RoomAction } from "./room"
import type { RoomView,Presence } from "./room"
import { applyRoomDelta, type RoomDelta } from "./room-wire"
import { sharedWire } from "./world-reset"

type Snapshot = RoomView & {type:"snapshot";revision:number}
type Delta = Omit<Snapshot,"state"|"type"|"players"> & {type:"delta";patch:RoomDelta;players?:Presence[]}
type Command = {type:"action";seq:number;action:RoomAction}

/** A shared client never advances the simulation or persists its projection to a local save. */
export class RoomClient {
  private socket?:WebSocket
  private stopped=false
  private connected=false
  identityMismatch=false
  private delay=500
  private attempts=0
  private timer?:ReturnType<typeof setTimeout>
  private wardrobe?:{seq:number,finish:(accepted:boolean)=>void}
  private seq=0
  private number=0
  private pending:Command[]=[]
  private lastInput=""
  private lastAt=-Infinity
  private moving=false
  private movementTimes:number[]=[]
  private nextInput?:Input
  private inputTimer?:ReturnType<typeof setTimeout>
  private actionTimer?:ReturnType<typeof setTimeout>
  private sentSeq=0
  private connectedAt=0
  private resyncAt=-Infinity
  state?:State
  private players:Presence[]=[]
  constructor(readonly id:string,readonly player:string,private update:(message:RoomView)=>void,private status:(message:string,fatal?:boolean)=>void){}
  connect(){
    if(this.stopped||this.socket||document.hidden)return
    clearTimeout(this.timer)
    this.status(this.attempts?"Reconnecting…":"Connecting…")
    const socket=this.socket=new WebSocket(location.origin.replace(/^http/,"ws")+"/world/socket/"+this.id+"?wire="+sharedWire,"lb."+this.player)
    socket.onmessage=event=>{
      if(this.socket!==socket)return
      try{
        const message=JSON.parse(event.data)
        if((message.type==="snapshot"||message.type==="delta")&&message.wire!==sharedWire){this.close();this.status("Shared world updated. Reload the game to connect.",true);return}
        if(message.type==="snapshot"){
          const m=message as Snapshot
          if(m.state.id!==this.id||m.state.p.id!==this.player){this.identityMismatch=true;throw Error("Wrong room")}
          this.state=m.state
          this.players=m.players
          if(!this.connected){
            this.connectedAt=performance.now()
            this.sentSeq=m.ack
            this.connected=true
          }
          this.seq=Math.max(this.seq,m.ack)
          this.pending=this.pending.filter(c=>c.seq>m.ack)
          this.flushActions()
          this.status("Connected")
          this.update(m)
        }else if(message.type==="delta"&&this.state){
          const m=message as Delta
          if(this.state.id!==this.id||this.state.p.id!==this.player||!applyRoomDelta(this.state,m.patch)){this.identityMismatch=true;throw Error("Wrong room")}
          if(m.players)this.players=m.players
          this.update({...m,state:this.state,players:this.players})
        }else if(message.type==="ack"){
          if(this.wardrobe&&message.seq===this.wardrobe.seq)this.wardrobe.finish(message.accepted===true)
          if(Number.isSafeInteger(message.seq))this.pending=this.pending.filter(c=>c.seq>message.seq)
        }else if(message.type==="error")this.status("Action rejected")
      }catch{
        const now=performance.now()
        if(now-this.resyncAt>=1000&&this.send({type:"resync"}))this.resyncAt=now
      }
    }
    socket.onclose=event=>{
      if(this.socket!==socket)return
      this.socket=undefined
      if(this.connected&&performance.now()-this.connectedAt>=10000){this.attempts=0;this.delay=500}
      this.resetTransport()
      if(this.stopped)return
      if((event.code===4003&&event.reason!=="Reconnect")||event.code===4009){
        this.stopped=true
        this.status(event.code===4009?"Your world is open on another device.":"Your shared world access changed.",true)
        return
      }
      this.attempts++
      if(!this.state&&this.attempts>=6&&navigator.onLine){
        this.stopped=true
        this.status("World unavailable.",true)
        return
      }
      if(event.code===1008){this.delay=Math.max(this.delay,2000);this.status("Too many actions · Reconnecting…")}
      else this.status("Connection interrupted · Reconnecting…")
      this.reconnect()
    }
  }
  private reconnect(){
    clearTimeout(this.timer)
    if(this.stopped||document.hidden)return
    this.timer=setTimeout(()=>this.connect(),this.delay*(.8+Math.random()*.4))
    this.delay=Math.min(8000,this.delay*2)
  }
  private send(value:unknown){
    if(this.socket?.readyState!==WebSocket.OPEN||this.socket.bufferedAmount>65536)return false
    this.socket.send(JSON.stringify(value))
    return true
  }
  private flushActions(){
    if(!this.connected||this.actionTimer)return
    const next=this.pending.find(c=>c.seq>this.sentSeq)
    if(!next)return
    if(this.send(next))this.sentSeq=next.seq
    this.actionTimer=setTimeout(()=>{
      this.actionTimer=undefined
      this.flushActions()
    },200)
  }
  action(action:RoomAction){
    if(action.type==="lesson"&&this.pending.some(({action:a})=>a.type==="lesson"&&a.key===action.key))return true
    if(!this.connected||!this.state||this.socket?.readyState!==WebSocket.OPEN||this.pending.length>=32)return false
    const message:Command={type:"action",seq:++this.seq,action}
    this.pending.push(message)
    this.flushActions()
    return true
  }
  equip(look:State["p"]["look"]):Promise<boolean>{
    if(this.wardrobe||!this.action({type:"equip",look}))return Promise.resolve(false)
    return new Promise(resolve=>{
      const timer=setTimeout(()=>finish(false),6000)
      const finish=(ok:boolean)=>{clearTimeout(timer);this.wardrobe=undefined;resolve(ok)}
      this.wardrobe={seq:this.seq,finish}
    })
  }
  async finishActions(){
    const deadline=performance.now()+4000
    while(this.pending.length&&this.connected&&performance.now()<deadline)
      await new Promise(resolve=>setTimeout(resolve,50))
    return this.pending.length===0
  }
  input(input:Input){
    if(!this.connected||!this.state)return
    this.nextInput=input
    const stop=!input.x&&!input.z
    if(stop&&this.moving){
      clearTimeout(this.inputTimer)
      this.inputTimer=undefined
    }
    if(!this.inputTimer)this.flushInput()
  }
  private flushInput(){
    const input=this.nextInput
    if(!input||!this.connected)return
    // Rotated diagonal keys can exceed one on a single axis. Match simulation normalization before wire validation.
    const magnitude=Math.max(1,Math.hypot(input.x,input.z))
    const data={...input,x:Math.round(input.x/magnitude*100)/100,z:Math.round(input.z/magnitude*100)/100,pressure:Math.round((input.pressure??1)*100)/100}
    const sig=JSON.stringify(data),now=performance.now()
    const moving=!!(data.x||data.z)
    // Leave one slot per second for a release. Sample the latest vector on
    // the network clock even when the display runs at 120 Hz.
    while(this.movementTimes.length&&now-this.movementTimes[0]>=1002)this.movementTimes.shift()
    const limit=moving?19:20
    const budgetAt=this.movementTimes.length>=limit?this.movementTimes[this.movementTimes.length-limit]+1002:0
    const remaining=Math.max(budgetAt,!moving&&this.moving?0:this.lastAt+50)-now
    if(remaining<=0){
      if(sig!==this.lastInput||now-this.lastAt>=250){
        if(this.send({type:"input",number:++this.number,input:data})){
          this.movementTimes.push(now)
          this.lastAt=now
          this.lastInput=sig
          this.moving=moving
        }
      }
      this.nextInput=undefined
      return
    }
    this.inputTimer=setTimeout(()=>{
      this.inputTimer=undefined
      this.flushInput()
    },Math.ceil(remaining))
  }
  private resetTransport(){
    this.wardrobe?.finish(false)
    clearTimeout(this.inputTimer)
    clearTimeout(this.actionTimer)
    this.inputTimer=this.actionTimer=undefined
    this.nextInput=undefined
    this.connected=false
    this.lastInput=""
    this.moving=false
  }
  suspend(){
    this.input({x:0,z:0,pressure:0})
    const socket=this.socket
    this.socket=undefined
    this.resetTransport()
    socket?.close(1000,"Suspended")
    clearTimeout(this.timer)
    this.lastInput=""
  }
  resume(){this.connect()}
  close(){this.stopped=true;this.suspend()}
}
