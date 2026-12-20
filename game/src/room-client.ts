import type { Action, Input, State } from "./sim"
import type { RoomView,Presence } from "./room"
import { applyRoomDelta, type RoomDelta } from "./room-wire"
import { sharedWire } from "./world-reset"

type Snapshot = RoomView & {type:"snapshot";revision:number}
type Delta = Omit<Snapshot,"state"|"type"|"players"> & {type:"delta";patch:RoomDelta;players?:Presence[]}
type Command = {type:"action";seq:number;action:Action}

/** A shared client never advances the simulation or persists its projection to a local save. */
export class RoomClient {
  private socket?:WebSocket
  private stopped=false
  private connected=false
  private delay=500
  private attempts=0
  private timer?:ReturnType<typeof setTimeout>
  private seq=0
  private number=0
  private pending:Command[]=[]
  private lastInput=""
  private lastAt=0
  state?:State
  private players:Presence[]=[]
  constructor(readonly id:string,readonly player:string,private update:(message:RoomView)=>void,private status:(message:string,fatal?:boolean)=>void){}
  connect(){
    if(this.stopped||this.socket||document.hidden)return
    this.status(this.attempts?"Reconnecting…":"Connecting…")
    const socket=this.socket=new WebSocket(location.origin.replace(/^http/,"ws")+"/world/socket/"+this.id+"?wire="+sharedWire)
    socket.onmessage=event=>{
      if(this.socket!==socket)return
      try{
        const message=JSON.parse(event.data)
        if((message.type==="snapshot"||message.type==="delta")&&message.wire!==sharedWire){this.close();this.status("Shared world updated. Reload the game to connect.",true);return}
        if(message.type==="snapshot"){
          const m=message as Snapshot
          if(m.state.id!==this.id||m.state.p.id!==this.player)throw Error("Wrong room")
          this.state=m.state
          this.players=m.players
          this.connected=true
          this.delay=500
          this.attempts=0
          this.seq=Math.max(this.seq,m.ack)
          this.pending=this.pending.filter(c=>c.seq>m.ack)
          for(const c of this.pending)this.send(c)
          this.status("Connected")
          this.update(m)
        }else if(message.type==="delta"&&this.state){
          const m=message as Delta
          applyRoomDelta(this.state,m.patch)
          if(m.players)this.players=m.players
          this.update({...m,state:this.state,players:this.players})
        }else if(message.type==="ack"){
          if(Number.isSafeInteger(message.seq))this.pending=this.pending.filter(c=>c.seq>message.seq)
        }else if(message.type==="error")this.status("Action rejected")
      }catch{
        this.send({type:"resync"})
      }
    }
    socket.onclose=event=>{
      if(this.socket!==socket)return
      this.socket=undefined
      this.connected=false
      this.lastInput=""
      if(this.stopped)return
      if(event.code===4003||event.code===4009){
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
    this.timer=setTimeout(()=>this.connect(),this.delay)
    this.delay=Math.min(8000,this.delay*2)
  }
  private send(value:unknown){
    if(this.socket?.readyState!==WebSocket.OPEN||this.socket.bufferedAmount>65536)return false
    this.socket.send(JSON.stringify(value))
    return true
  }
  action(action:Action){
    if(!this.connected||!this.state||this.socket?.readyState!==WebSocket.OPEN||this.pending.length>=32)return false
    const message:Command={type:"action",seq:++this.seq,action}
    if(!this.send(message)){this.seq--;return false}
    this.pending.push(message)
    return true
  }
  async finishActions(){
    const deadline=performance.now()+4000
    while(this.pending.length&&this.connected&&performance.now()<deadline)
      await new Promise(resolve=>setTimeout(resolve,50))
    return this.pending.length===0
  }
  input(input:Input){
    if(!this.connected||!this.state)return
    const data={...input,x:Math.round(input.x*100)/100,z:Math.round(input.z*100)/100,pressure:Math.round((input.pressure??1)*100)/100}
    const sig=JSON.stringify(data),now=performance.now()
    if(sig===this.lastInput&&now-this.lastAt<250)return
    if(this.send({type:"input",number:++this.number,input:data})){this.lastInput=sig;this.lastAt=now}
  }
  suspend(){
    this.input({x:0,z:0,pressure:0})
    const socket=this.socket
    this.socket=undefined
    this.connected=false
    socket?.close(1000,"Suspended")
    clearTimeout(this.timer)
    this.lastInput=""
  }
  resume(){this.connect()}
  close(){this.stopped=true;this.suspend()}
}
