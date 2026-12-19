import type { State } from "./sim"
import type { RoomView } from "./room"

type ID = {id:string}
type RecordDelta<T extends ID> = {upsert:T[];remove:string[]}
type FieldDelta<T extends object>={set:Partial<T>;remove:(keyof T)[]}
export type RoomDelta = {
  fields: FieldDelta<State>
  player: FieldDelta<State["p"]>
  work: FieldDelta<NonNullable<State["work"]>>
  items: RecordDelta<State["items"][number]>
  units: RecordDelta<State["units"][number]>
}
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const fields=<T extends object>(old:T,next:T):FieldDelta<T>=>{
 const set:Partial<T>={},remove:(keyof T)[]=[]
 for(const key of Object.keys(next) as (keyof T)[])if(!same(old[key],next[key])){if(next[key]===undefined)remove.push(key);else set[key]=next[key]}
 for(const key of Object.keys(old) as (keyof T)[])if(!(key in next))remove.push(key)
 return {set,remove}
}
function records<T extends ID>(old:T[],next:T[]):RecordDelta<T>{
 const previous=new Map(old.map(value=>[value.id,value])),present=new Set(next.map(value=>value.id))
 return {upsert:next.filter(value=>!same(previous.get(value.id),value)),remove:old.filter(value=>!present.has(value.id)).map(value=>value.id)}
}
export function compactView(view:RoomView):RoomView {
 const s=view.state
 // Renderers need the next waypoint and whether movement is pending, not an
 // authoritative actor's entire path across a district.
 s.p.path=s.p.path.slice(0,2)
 for(const u of s.units)u.path=u.path.slice(0,1)
 return view
}
export function diffView(old:RoomView,next:RoomView):RoomDelta{
 const {p:op,work:ow,items:oi,units:ou,...a}=old.state
 const {p:np,work:nw,items:ni,units:nu,...b}=next.state
 return {fields:fields(a,b),player:fields(op,np),work:fields(ow!,nw!),items:records(oi,ni),units:records(ou,nu)}
}
function applyRecords<T extends ID>(rows:T[],delta:RecordDelta<T>){
 const removed=new Set(delta.remove),updates=new Map(delta.upsert.map(x=>[x.id,x]))
 return [...rows.filter(x=>!removed.has(x.id)&&!updates.has(x.id)),...delta.upsert]
}
export function applyRoomDelta(state:State,delta:RoomDelta){
 const apply=<T extends object>(target:T,part:FieldDelta<T>)=>{for(const key of part.remove)delete target[key];Object.assign(target,part.set)}
 apply(state,delta.fields)
 apply(state.p,delta.player)
 apply(state.work!,delta.work)
 if(delta.items.upsert.length||delta.items.remove.length)state.items=applyRecords(state.items,delta.items)
 if(delta.units.upsert.length||delta.units.remove.length)state.units=applyRecords(state.units,delta.units)
}
