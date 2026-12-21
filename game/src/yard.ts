import {T,prop,dist,type Item} from "./content"
import {obstacles,route,valid} from "./nav"
import type {State} from "./sim"

// Two independent patches per material. Quarter units keep the 12.5 scrap
// increment exact while inventory transfers remain integer-only.
export const yardMax:Record<string,number>={wood:200,stone:120,fiber:120,scrap:100,berry:80,resin:40}
export const interval=600*T
export const yardPrefix="supply_home_"
export const yardSite=(i:Item)=>i.id.startsWith(yardPrefix)
export function seedYard(s:State){
 if(s.slot!=="normal")return
 const boxes=obstacles(s,0)
 const origin={x:0,z:7.8}
 for(const side of [-1,1]){
  let index=0
  for(const key of Object.keys(yardMax)){
   const id=yardPrefix+(side<0?"west_":"east_")+key
   const x=side*(2.3+index%3*3.2),z=8.8+Math.floor(index/3)*3.3
   index++
   const existing=s.items.find(i=>i.id===id)
   if(existing?valid(0,existing,boxes)&&!s.items.some(i=>i!==existing&&!i.f&&i.on&&dist(i,existing)<1.45):s.items.length>=1000)continue
   for(let j=0;j<180;j++){
    const a=j*2.4,r=Math.sqrt(j)*.72
    const item=prop(id,"supply_"+key,0,Math.round((x+r*Math.cos(a))*2)/2,Math.round((z+r*Math.sin(a))*2)/2)
    if(item.z<8||item.z>12.5||Math.abs(item.x)>16||Math.abs(item.x)<1.4||!valid(0,item,boxes))continue
    if(s.items.some(i=>!i.f&&i.on&&dist(i,item)<1.45))continue
    if(!route(0,origin,item,boxes,1.4,1000))continue
    if(existing){existing.x=item.x;existing.z=item.z}else s.items.push(item)
    break
   }
  }
 }
}
function inventory(s:State,i:Item){
 const max=yardMax[i.kind.slice(7)]*2
 const d=s.work?.depleted
 const at=d?.["next_"+i.id]||0
 const elapsed=at&&s.tick>=at?1+Math.floor((s.tick-at)/interval):0
 const debt=Math.max(0,(d?.["used_"+i.id]||0)-elapsed*max/4)
 return {left:Math.floor((max-debt)/4),debt,next:debt&&at?at+elapsed*interval:s.tick+interval}
}
export function stock(s:State,i:Item){
 return inventory(s,i).left
}
export function withdraw(s:State,i:Item,n:number){
 const {left,debt,next}=inventory(s,i)
 if(!s.work||n<=0||!Number.isInteger(n)||n>left)return false
 s.work.depleted["used_"+i.id]=debt+n*4
 s.work.depleted["next_"+i.id]=next
 return true
}
export const readySite=(s:State,i:Item)=>i.on&&i.gone<0&&(yardSite(i)?stock(s,i)>0:(s.work?.depleted[i.id]||0)<=s.day)
const goals:Record<string,string>={pine:"tree",timber:"tree",gather:"wood",resin:"resin",stone:"stone",fiber:"fiber",berries:"berry",garden:"berry",water:"raw_water",scrap:"scrap",mine:"iron"}
export const supplyGoal=(id:string)=>Object.hasOwn(goals,id)
export function nearestSupply(s:State,id:string,patchOnly=false){
 const k=goals[id]
 if(!k)return
 const candidates=s.items.filter(i=>(!patchOnly||yardSite(i))&&!i.f&&(k==="tree"&&i.kind==="tree"||i.kind==="supply_"+k||k==="raw_water"&&i.kind==="well")&&readySite(s,i)&&(id!=="garden"||i.id.includes("residential_gardens"))&&(id!=="mine"||i.id.includes("rocky_forest")))
 candidates.sort((a,b)=>dist(a,s.p)-dist(b,s.p))
 if(s.p.f)return candidates[0]
 const boxes=obstacles(s,0)
 return candidates.find(i=>dist(i,s.p)>45||!!route(0,s.p,i,boxes,1.45,3500))
}
