import {gameOutput} from "./mix"
import type { ZombieHit } from "./sim"
import { obstructed } from "./moans"
import type { State } from "./sim"
import type { Item } from "./content"
import { maximum, exteriorKinds, heavyKinds } from "./defense"

type Material = "door" | "window" | "furniture" | "barricade" | "scrape" | "hit" | "down"
type Cue = {material:Material, stage:number, pan:number, gain:number}
type Previous = Pick<Item,"x"|"z"|"hp"|"rot"|"f"|"on"> & { held:boolean, barrier:boolean }

// Observe committed local or replicated state, never predictions or notification strings.
export class DamageMonitor {
  private previous = new Map<string,Previous>()
  private world?:string
  private tick = -1
  reset(){this.previous.clear();this.world=undefined}
  read(s:State,yaw:number){
    const key = JSON.stringify([s.id,s.p.id])
    if(key===this.world && s.tick<this.tick)return []
    if(key!==this.world || s.tick-this.tick>40)this.reset()
    this.world=key
    this.tick=s.tick
    const cues:Cue[]=[]
    const openings=s.items.filter(i=>i.kind==="door"||i.kind==="window")
    const seen=new Set<string>()
    for(const i of s.items){
      const max=maximum(i.kind)
      if(!max)continue
      seen.add(i.id)
      const old=this.previous.get(i.id)
      const held=s.carry===i.id||!!s.roomCarried?.includes(i.id)
      const barrier=exteriorKinds.has(i.kind)||(heavyKinds.has(i.kind)&&openings.some(o=>
        o.f===i.f && Math.hypot(o.x-i.x,o.z-i.z)<2.6))
      const {x,z,hp,rot,f,on}=i
      this.previous.set(i.id,{x,z,hp,rot,f,on,held,barrier})
      if(!old)continue
      const hit=hp<old.hp
      const moved=on&&hp>0&&!held&&(old.held||old.x!==x||old.z!==z||old.rot!==rot||old.f!==f)
      if(!hit&&!moved)continue
      const dx=x-s.p.x,dz=z-s.p.z,r=Math.hypot(dx,dz)
      if(r>46)continue
      const stage=!hit?0:hp===0?3:hp<=max*.25?2:hp<=max*.65?1:0
      const material=!hit?"scrape":i.kind==="window"?"window":i.kind==="door"?"door":
        old.barrier?"barricade":"furniture"
      cues.push({material,stage,pan:.93*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,r),
        gain:(.076+.033*stage)*(f===s.p.f?1:.46)/(1+(r/17)**2)})
    }
    for(const id of this.previous.keys())if(!seen.has(id))this.previous.delete(id)
    return cues.sort((a,b)=>b.stage-a.stage||b.gain-a.gain)
  }
}

// Short mono Foley samples. Synthesize once per variant, then reuse across strikes.
export function sample({material:m,stage:k}:Pick<Cue,"material"|"stage">,variant:number){
  const rate=22050, data=new Float32Array(rate*(k===3?.93:k===2?.65:.46))
  let seed=143+variant*911+k*13
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  function burst(at:number,hz:number,len:number,volume:number,noise:number,bend=0){
    let phase=0,low=0
    const start=Math.floor(rate*at)
    for(let j=start;j<data.length&&j-start<len*rate;j++){
      const t=(j-start)/rate,u=t/len
      phase+=2*Math.PI*hz*(1+u*bend+.04*variant)/rate
      low+=(random()*2-1-low)*Math.min(1,hz/2500)
      data[j]+=volume*Math.min(1,t*900)*(1-u)**2*(Math.sin(phase)*(1-noise)+low*noise*2)
    }
  }
  if(m==="hit"||m==="down"){
    burst(0,128,.16,.72,.4,-.45)
    burst(.02,515,.084,.4,.88,-.35)
    burst(.05,170+variant*9,m==="down"?.68:.21,.52,.12,m==="down"?-.67:.24)
    if(m==="down")burst(.41,94,.34,.54,.54,-.48)
  }else if(m==="scrape"||m==="furniture")for(let j=0;j<8;j++)burst(j*.038,175+random()*100,.12,.36,.72,-.38)
  if(m==="hit"||m==="down")return data.map(x=>Math.tanh(x))
  if(m==="window"){
    burst(0,390,.16,.6,.44)
    for(let j=0;j<[3,6,10,30][k];j++)burst(j*(k===3?.022:.032),850+random()*(750+k*650),.13+random()*.12,.26,.36,-.06)
    if(k>0)burst(.07,3100,.04,.52,.95)
  }else if(m!=="scrape"){
    burst(0,m==="barricade"?76:112,.27,.83,.25,-.52)
    if(m==="door"||m==="barricade"){
      for(let j=0;j<3;j++)burst(.04+j*.042,m==="door"?520:780,.067,.33,.5)
      if(k>0)burst(.08,208,.37,.32,.29,1.1)
    }
    for(let j=0;j<k*k*2;j++)burst(.08+random()*(k===3?.5:.19),780+random()*1200,.05,.49,.91,-.62)
    if(k===3)burst(.46,82,.44,.91,.56,-.45)
  }
  if(k>=2)burst(.31,m==="window"?1560:142,.23,.65,.38,-.31)
  for(let j=0;j<data.length;j++)data[j]=Math.tanh(data[j])*Math.min(1,(data.length-j)/200)
  return data
}

export class BreachAudio {
  private monitor=new DamageMonitor()
  private buffers=new Map<string,AudioBuffer>()
  private playing=new Map<AudioBufferSourceNode,number>()
  private variants=new Map<string,number>()
  private next=0
  stop(){
    this.monitor.reset()
    this.next=0
    for(const source of this.playing.keys()){source.disconnect();source.stop()}
    this.playing.clear()
  }
  impact(a:AudioContext,s:State,yaw:number,hit:ZombieHit){
    const dx=hit.x-s.p.x,dz=hit.z-s.p.z,r=Math.hypot(dx,dz)
    if(r>46)return
    this.play(a,[{material:hit.dead?"down":"hit",stage:hit.dead?3:1,
      pan:.93*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,r),
      gain:(obstructed(s,hit)?.055:.14)/(1+(r/14)**2)}])
  }
  update(a:AudioContext,s:State,yaw:number){
    if(a.currentTime<this.next)return
    this.next=a.currentTime+.05
    this.play(a,this.monitor.read(s,yaw))
  }
  private play(a:AudioContext,cues:Cue[]){
    try{
      for(const cue of cues){
        if(this.playing.size>=3){
          const lower=[...this.playing].find(([,stage])=>stage<cue.stage)
          if(!lower)continue
          lower[0].disconnect()
          lower[0].stop()
          this.playing.delete(lower[0])
        }
        const key=cue.material+cue.stage
        const variant=((this.variants.get(key)??0)+1+Math.floor(Math.random()*2))%3
        this.variants.set(key,variant)
        let buffer=this.buffers.get(key+variant)
        if(!buffer){
          const data=sample(cue,variant)
          buffer=a.createBuffer(1,data.length,22050)
          buffer.getChannelData(0).set(data)
          this.buffers.set(key+variant,buffer)
        }
        const node=a.createBufferSource(),gain=a.createGain(),pan=a.createStereoPanner?.()
        node.buffer=buffer
        node.playbackRate.value=.96+Math.random()*.08
        gain.gain.value=cue.gain
        node.connect(gain)
        if(pan){pan.pan.value=cue.pan;gain.connect(pan).connect(gameOutput(a))}
        else gain.connect(gameOutput(a))
        node.onended=()=>{this.playing.delete(node);node.disconnect();gain.disconnect();pan?.disconnect()}
        node.start()
        this.playing.set(node,cue.stage)
      }
    }catch{this.next=a.currentTime+5}
  }
}
