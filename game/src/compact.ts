import "./compact.css"
import { itemArtwork } from "./item-art"

function sprite(x:number,y:number,w:number,h:number,body="",css=""){
 return '<span aria-hidden="true" class="cut '+css+'" style="aspect-ratio:'+w+'/'+h+';background-size:'+153600/w+'% '+102400/h+'%;background-position:'+100*x/(1536-w)+'% '+100*y/(1024-h)+'%">'+body+'</span>'
}
export function headingArt(index:number,back:string){
 return '<header><button aria-label="Back" data-do="'+back+'">'+sprite(32,34,70,57)+'</button><h1 aria-label="'+["Journal","Equipment","Display","Audio","Controls","Help"][index]+'">'+sprite(index%3*512+104,Math.floor(index/3)*512+32,323,67)+'</h1><button aria-label="Close" data-do="close">'+sprite(435,18,47,48)+'</button></header>'
}
export const phonograph=sprite(37,604,437,245,"","phonograph")
export const slingshotArt=sprite(701,111,136,137)
export function topic(i:number,title:string){
 return '<button class="topic" data-do="help'+i+'" aria-label="'+title+'">'+sprite(1064,[631,744,860][i],431,108)+'</button>'
}
const rows:Record<string,number[]>={
 quality:[1060,114,442,78],swap:[1060,194,442,76],light:[1060,273,442,77],fps:[1060,353,442,78],
 reduced:[547,629,442,76],tips:[547,708,442,76],touchHUD:[547,788,442,80],
 quiet:[39,851,436,70],music:[39,923,436,70]
}
export function setting(id:string,word:string,value:string,_icon?:string){
 if(id==="touchOpacity"){
  const n=[15,25,40].indexOf(parseInt(value))
  return '<div class="opacity-row">'+sprite(548,874,444,105)+'<input aria-label="Opacity" type="range" min="0" max="2" value="'+n+'" aria-valuetext="'+value+'"><button data-do="touchOpacity" aria-label="Cycle opacity">'+value+'</button></div>'
 }
 const [x,y,w,h]=rows[id]
 return '<button class="value-row" data-do="'+id+'" aria-label="'+word+' · '+value+'">'+sprite(x,y,w,h,'<strong>'+value+'</strong>',x===547?"narrow":x===39?"sound":"")+'</button>'
}
const art:Record<string,number>={walk:0,welcome:0,stairs:1,gather:2,stone:6,boil:7,cook:8,axe:3,aim:4,sling:4,bag:5}
export function trackButton(id:string,tracked:boolean){
 return '<button class="gold-track" aria-label="'+(tracked?"Untrack":"Track")+'" data-do="jtrack-'+id+'">'+(tracked?"Untrack":sprite(320,415,157,60))+'</button>'
}
const questItems: Record<string,string> = {cupboard:"cupboard",stove:"stove",workshop:"workbench",bat:"bat",aim:"sling",rest:"bed",sleep:"bed",gather:"wood",fiber:"fiber",stone:"stone",axe:"axe",berries:"berry",water:"raw_water",boil:"clean_water",cook:"meal",trap:"slow_mat",weapon:"bat",scrap:"scrap",trade:"nails",upgrade:"tool_rack",sewing:"sewing_table",timber:"axe",mine:"pick",cover:"sling"}
export function questItemArtwork(key:string) { return itemArtwork(questItems[key] || "") }
export function tile(id:string,title:string,key:string,icon:string,selected:boolean,done:boolean,count:string){
 const illustration = id.startsWith("selectgear-") ? itemArtwork(key) : questItemArtwork(key)
 const i=illustration ? -1 : Object.hasOwn(art,key)?art[key]:-1
 const short:Record<string,string>={aim:"Slingshot",gather:"Wood",stone:"Stone",boil:"Boil water",cook:"Meal",axe:"Axe",radio:"Radio",camera:"Look",journal:"Journal",cupboard:"Cupboard",store:"Store",stove:"Stove",inspect:"Window",workshop:"Bench",bat:"Bat",swing:"Swing",target:"Practice",rest:"Bed",sleep:"Sleep",look:"Outfit",move:"Move",window:"Barricade",map:"Map",exit:"Exit",fiber:"Fiber",hand:"Pick",pine:"Pine",berries:"Berries",water:"Water",care:"Eat",trap:"Mat",weapon:"Spare bat",door:"Door",neighbor:"Neighbor",garden:"Garden",scrap:"Scrap",landmark:"Landmark",trade:"Nails",upgrade:"Upgrade",sewing:"Sewing",forest:"Forest",timber:"Timber",mine:"Mine",cover:"Cover",wave:"Wave",repair:"Repair"}
 const img=illustration||(i<0?icon:sprite([40,189,335,552,701,844][i%6],i<6?111:257,[142,139,140,143,136,142][i%6],137))
 return '<button class="panel-tile" data-do="'+id+'" aria-pressed="'+selected+'" aria-label="'+title+(done?' ✓':' '+count)+'">'+img+(i<0?'<small>'+(id.startsWith('jdetail-')?short[key]||title:title)+'</small>':'')+(done?sprite(22,425,48,46,"","tick"):'<b>'+count+'</b>')+'</button>'
}
export function pages(n:number,total:number){
 return '<div class="pager"><button aria-label="Previous page" data-do="prevpage" '+(!n?"disabled":"")+'>‹</button><span>'+(n+1)+' / '+Math.max(1,Math.ceil(total/6))+'</span><button aria-label="Next page" data-do="nextpage" '+((n+1)*6>=total?"disabled":"")+'>›</button></div>'
}
