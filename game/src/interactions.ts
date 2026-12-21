import "./interactions.css"
import {dist,label,type Item} from "./content"
import {furnishing,furnitureName} from "./furniture"
import {stations,storageKinds,friendly} from "./workshop"
import {device} from "./mechanisms"
import {openableDefense} from "./defense"
import {radioPosition,type State} from "./sim"
import type {View} from "./view"

export const interactionSymbols:Record<string,string>={
  workbench:"Hammer",forge:"Anvil",stove:"CookingPot",sewing_table:"Scissors",
  engineering_table:"Settings",apothecary_table:"FlaskConical",
  bed:"BedDouble",wardrobe:"Shirt",seat:"Armchair",armchair:"Armchair",
  well:"Droplet",sink:"Droplet",water_filter:"Droplet",reading_lamp:"Lamp",
  remote_switch:"Zap",door:"DoorClosed",gate:"DoorClosed",stairs:"Footprints",window:"Square",
}
export function interactionSymbol(i:Item){
  if(storageKinds.includes(i.kind))return "Box"
  const shape=furnishing(i.kind)?.shape
  if(shape==="bed"||shape==="wardrobe")return interactionSymbols[shape]
  return interactionSymbols[i.kind]||(stations.has(i.kind)?"Hammer":openableDefense(i.kind)?"Shield":device(i.kind)?"Zap":undefined)
}

export class InteractionMarkers {
  private root=document.createElement("div")
  private buttons=new Map<string,HTMLButtonElement>()
  private next=0
  private world=""
  constructor(private icon:(name:string)=>string,private use:(id:string)=>void){
    this.root.className="interaction-markers"
    this.root.setAttribute("aria-label","Nearby interactive objects")
    document.body.append(this.root)
  }
  update(s:State,view:View,hidden:boolean,now:number){
    if(hidden||s.p.dead||s.p.stair||view.zoom>=40||s.carry){
      this.root.hidden=true
      return
    }
    if(now<this.next)return
    this.next=now+100
    this.root.hidden=false
    if(this.world!==s.id){this.world=s.id;this.root.replaceChildren();this.buttons.clear()}
    const used=new Set<string>()
    const selected:{item:Item;point:{x:number;y:number}}[]=[]
    const points:{x:number;y:number}[]=[]
    const reserved=Array.from(document.querySelectorAll<HTMLElement>("#hud button,#stick,#combat-controls button,#touch-layer button,#quest-tracker")).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==="visible").map(el=>el.getBoundingClientRect())
    const nearby=s.items.filter(i=>i.f===s.p.f&&i.on&&i.gone<0&&i.hp>0&&
      !s.roomCarried?.includes(i.id)&&dist(i,s.p)<Math.min(8,view.span)&&
      view.items.get(i.id)?.visible&&view.items.get(i.id)?.userData.interactive&&interactionSymbol(i))
      .sort((a,b)=>dist(a,s.p)-dist(b,s.p))
    const actor=view.screen(s.p,1.5)
    if(s.slot==="normal"&&!s.p.f&&!s.p.xp.quest_radio)points.push(view.screen(radioPosition(s),.8-view.height))
    for(const i of nearby){
      const point=view.screen(i, i.kind==="stairs"?1:i.kind==="door"||i.kind==="window"?2.6:1.7)
      if(point.x<28||point.y<75||point.x>innerWidth-28||point.y>innerHeight-100)continue
      if(reserved.some(box=>point.x+18>box.left&&point.x-18<box.right&&point.y+18>box.top&&point.y-18<box.bottom))continue
      if(Math.hypot(point.x-actor.x,point.y-actor.y)<47||points.some(p=>Math.hypot(p.x-point.x,p.y-point.y)<49))continue
      points.push(point);used.add(i.id);selected.push({item:i,point})
    }
    // Read all projected positions and hit tests before mutating the DOM.
    for(const {item:i,point} of selected){
      let button=this.buttons.get(i.id)
      const name=furnitureName(i,label[i.kind]||friendly(i.kind))
      if(!button){
        button=document.createElement("button")
        button.type="button";button.className="interaction-marker"
        button.dataset.object=i.id
        button.innerHTML=this.icon(interactionSymbol(i)!)
        button.onclick=()=>this.use(i.id)
        this.buttons.set(i.id,button);this.root.append(button)
      }
      if(button.title!==name){button.title=name;button.setAttribute("aria-label","Use "+name)}
      const left=Math.round(point.x-24)+"px",top=Math.round(point.y-24)+"px"
      if(button.style.left!==left)button.style.left=left
      if(button.style.top!==top)button.style.top=top
      button.hidden=false
    }
    for(const [id,button] of this.buttons){
      if(!used.has(id))button.hidden=true
      if(!s.items.some(i=>i.id===id)){button.remove();this.buttons.delete(id)}
    }
  }
}
