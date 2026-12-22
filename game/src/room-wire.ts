import type { State } from "./sim"
import type { RoomView } from "./room"

type ID = {id:string}
type RecordDelta<T extends ID> = {insert:T[];update:{id:string;patch:FieldDelta<T>}[];remove:string[]}
type FieldDelta<T extends object>={set:Partial<T>;remove:(keyof T)[]}
export type RoomDelta = {
  fields: FieldDelta<State>
  player: FieldDelta<State["p"]>
  work: FieldDelta<NonNullable<State["work"]>>
  items: RecordDelta<State["items"][number]>
  units: RecordDelta<State["units"][number]>
}
function same(a:unknown,b:unknown):boolean{
 if(a===b)return true
 if(!a||!b||typeof a!=="object"||typeof b!=="object")return false
 const left=a as Record<string,unknown>,right=b as Record<string,unknown>
 const keys=Object.keys(left)
 return keys.length===Object.keys(right).length&&keys.every(key=>Object.prototype.hasOwnProperty.call(right,key)&&same(left[key],right[key]))
}
const fields=<T extends object>(old:T,next:T):FieldDelta<T>=>{
 const set:Partial<T>={},remove:(keyof T)[]=[]
 for(const key of Object.keys(next) as (keyof T)[])if(!same(old[key],next[key])){if(next[key]===undefined)remove.push(key);else set[key]=next[key]}
 for(const key of Object.keys(old) as (keyof T)[])if(!(key in next))remove.push(key)
 return {set,remove}
}
function records<T extends ID>(old:T[],next:T[]):RecordDelta<T>{
 const previous=new Map(old.map(value=>[value.id,value])),present=new Set(next.map(value=>value.id))
 const insert:T[]=[],update:RecordDelta<T>["update"]=[]
 for(const value of next){
  const before=previous.get(value.id)
  if(!before){insert.push(value);continue}
  if(same(before,value))continue
  const patch=fields(before,value)
  if(Object.keys(patch.set).length||patch.remove.length)update.push({id:value.id,patch})
 }
 return {insert,update,remove:old.filter(value=>!present.has(value.id)).map(value=>value.id)}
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
function apply<T extends object>(target:T,part:FieldDelta<T>){
 for(const key of part.remove)delete target[key]
 Object.assign(target,part.set)
}
function applyRecords<T extends ID>(rows:T[],delta:RecordDelta<T>){
 const removed=new Set(delta.remove),updates=new Map(delta.update.map(x=>[x.id,x.patch]))
 const result=rows.filter(row=>!removed.has(row.id))
 for(const row of result){const patch=updates.get(row.id);if(patch)apply(row,patch)}
 return [...result,...delta.insert]
}
export function applyRoomDelta(state:State,delta:RoomDelta){
 // A room delta never transfers world or player ownership. Check before
 // changing even one field of the projection already held by the renderer.
 const {fields,player}=delta
 if("id" in fields.set||"p" in fields.set||fields.remove.includes("id")||fields.remove.includes("p")||
    "id" in player.set||player.remove.includes("id"))return false
 apply(state,delta.fields)
 apply(state.p,delta.player)
 apply(state.work!,delta.work)
 if(delta.items.insert.length||delta.items.update.length||delta.items.remove.length)state.items=applyRecords(state.items,delta.items)
 if(delta.units.insert.length||delta.units.update.length||delta.units.remove.length)state.units=applyRecords(state.units,delta.units)
 return true
}
