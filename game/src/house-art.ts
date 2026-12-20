import * as THREE from "three"
import { Art, dark, oak, cream, gold, type Style } from "./art"
import { finish } from "./paint"
import { pos, rise, near, type Box, type Floor, type Point } from "./content"
import { decorativeWindows, floorAreas, floorVoids, layoutWalls, flights, hasModule, contains, type Property } from "./house"

export const floorIndex=(f:Floor)=>f===-1?3:f
export const floorAt=(index:number):Floor=>index===3?-1:index as Floor
const rows=(a:Art,r:Box,holes:Box[])=>{
 const left=r.x-r.w/2,right=r.x+r.w/2,back=r.z-r.d/2,front=r.z+r.d/2
 for(let z=back;z<front-.001;z+=.35){
  const depth=Math.min(.35,front-z),mid=z+depth/2
  let spans:[[number,number]]|[number,number][]=[[left,right]]
  for(const h of holes){
   if(mid+depth/2<=h.z-h.d/2||mid-depth/2>=h.z+h.d/2)continue
   spans=spans.flatMap(([lo,hi])=>{const x=h.x-h.w/2,u=h.x+h.w/2;return hi<=x||lo>=u?[[lo,hi]] as [number,number][]:[...(lo<x?[[lo,x]]:[]),...(hi>u?[[u,hi]]:[])] as [number,number][]})
  }
  for(const [lo,hi] of spans){
   const width=hi-lo;if(width<.02)continue
   a.box("#38241e",(lo+hi)/2,-.14,mid,width,.24,depth)
   for(let x=lo;x<hi-.001;x+=3.5){const w=Math.min(3.5,hi-x);a.surface=finish.timber;a.box(a.soft?["#80523b","#956648","#885f48"][Math.abs(Math.round(z*3+x))%3]:"#c08d5d",x+w/2,-.035,mid,w-.012,.07,depth-.012);a.surface=null}
  }
 }
}
const siteFence=(w:Box)=>Math.abs(w.x)>=17.9||Math.abs(w.z+15)<.01||Math.abs(w.z-13)<.01||Math.abs(w.x)>10.1&&Math.abs(w.z+4)<.01
function window(a:Art,w:Box){
 const side=w.w===0
 const width=Math.max(w.w,w.d)
 const b=a.box
 const rect=(c:string,y:number,h:number,pad=0)=>b(c,w.x,y,w.z,side?.24+pad:width+pad,h,side?width+pad:.24+pad)
 rect(cream,1.7,1.58,.15);a.surface=finish.glass;rect("#7197a1",1.7,1.34);a.surface=null
 for(const y of [1.06,1.7,2.34])rect(dark,y,.06,.17)
 b(dark,w.x,1.7,w.z,side?.24:.09,1.42,side?.09:.24)
}
export function moonInterior(style:Style,s:Property,f:Floor):THREE.Mesh{
 const a=new Art(style)
 for(const r of floorAreas(s,f))rows(a,r,floorVoids(s,f))
 if(f===1||f===0){const tile=f===1?{x:0,z:4.7,w:5.8,d:4.45}:{x:4.75,z:5.1,w:3.25,d:3.45};for(let x=tile.x-tile.w/2;x<tile.x+tile.w/2-.05;x+=.46)for(let z=tile.z-tile.d/2;z<tile.z+tile.d/2-.05;z+=.46)a.box((Math.round(x*2)+Math.round(z*2))%2?"#81a6ad":"#b2c7c5",x+.21,.006,z+.21,.42,.015,.42)}
 const result=a.mesh()
 for(const w of layoutWalls(s,f)){
  const garden=f===0&&siteFence(w)
  if(garden)continue
  const rail=(f===1&&w.w<.25&&Math.abs(w.x-1)<1.2&&w.z>-4.8&&w.z<0)||(f===2&&w.w<.25&&w.z<-8)
  const full=new Art(style),short=new Art(style),height=rail?.95:2.87
  full.surface=rail?finish.timber:finish.print
  const color=rail?"#825037":f===-1?"#6c7070":f===2?"#476a72":f===1&&w.x>2&&w.z>0?"#906b5b":f===1&&Math.abs(w.x)<3.2&&w.z>2.3?"#7198a3":f===1&&w.x>2&&w.z<0?"#536d59":"#555564"
  const horizontal=w.w>w.d,center=horizontal?w.x:w.z,length=horizontal?w.w:w.d
  const cuts=decorativeWindows(s,f).filter(win=>horizontal?win.d===0&&Math.abs(win.z-w.z)<.01:win.w===0&&Math.abs(win.x-w.x)<.01).map(win=>({win,from:Math.max(center-length/2,(horizontal?win.x-win.w/2:win.z-win.d/2)),to:Math.min(center+length/2,(horizontal?win.x+win.w/2:win.z+win.d/2))})).filter(q=>q.to>q.from).sort((a,b)=>a.from-b.from)
  const piece=(lo:number,hi:number,y:number,h:number)=>{
   if(hi-lo<.001)return
   const mid=(lo+hi)/2;full.box(color,horizontal?mid:w.x,y,horizontal?w.z:mid,horizontal?hi-lo:w.w,h,horizontal?w.d:hi-lo)
  }
  let start=center-length/2
  for(const cut of cuts){piece(start,cut.from,height/2,height);piece(cut.from,cut.to,.35,.7);piece(cut.from,cut.to,2.76,.25);start=cut.to}
  piece(start,center+length/2,height/2,height)
  full.surface=null;full.box(oak,w.x,height+.03,w.z,w.w+.06,.12,w.d+.06)
  short.box("#825037",w.x,.15,w.z,w.w,.3,w.d)
  const high=full.mesh(),base=short.mesh()
  high.userData.wall=w;high.userData.rail=rail
  for(const cut of cuts){
   const windowArt=new Art(style);windowArt.window(0,0,false,false);const mesh=windowArt.mesh()
   mesh.position.set(cut.win.x,0,cut.win.z);mesh.rotation.y=horizontal?0:Math.PI/2;mesh.scale.x=(cut.to-cut.from)/2.16
   high.add(mesh)
  }
  result.add(base,high)
 }
 if(f===1){const map=new Art(style),b=map.box;b(dark,-7.65,2.22,.16,1.84,1.04,.12);b(cream,-7.65,2.22,.24,1.66,.86,.035);for(let i=0;i<5;i++)b(i%2?"#7b9873":"#9a8f67",-8.25+i*.29,2.22,.27,.045,.76,.025,0,0,.12*Math.sin(i));for(let i=0;i<3;i++)b("#b58e65",-7.65,1.94+i*.27,.29,1.45,.035,.022);b("#d77342",-7.1,2.5,.32,.1,.12,.03);result.add(map.mesh())}
 return result
}
export function moonGrounds(style:Style,s:Property){
 const a=new Art(style),b=a.box
 a.surface=finish.slate
 for(const [x,z,w,d] of [[-.8,-11,2,8],[0,10,2,6],[0,-14.15,25,1.5],[-12,-4,1.5,20],[12,-4,1.5,20],[-12.2,10.98,5.6,3.05],[-4.9,8.7,7.5,1.4],[.3,8.7,1.4,3.4]])b("#b9a27d",x,.005,z,w,.06,d)
 a.surface=null
 for(const w of layoutWalls(s,0)){
  const external=siteFence(w)
  if(!external)continue
  const h=w.z===-15?.9:1.8,along=w.w>w.d,len=Math.max(w.w,w.d),n=Math.ceil(len/.48)
  for(let j=0;j<n;j++){
   const t=(j+.5)*len/n-len/2;b(w.z===-15?"#b6a88d":"#845641",w.x+(along?t:0),h/2,w.z+(along?0:t),along?.33:.13,h,along?.13:.33)
  }
  for(const y of [h*.3,h*.72])b("#604033",w.x,y,w.z,w.w+.02,.14,w.d+.02)
 }
 // Porch and weatherproof rear canopy retain clear entrance underneath.
 b("#926243",-.8,.08,-8.05,4.8,.16,2.25)
 for(const x of [-3.05,1.45]){
  b("#5c392a",x,1.5,-9.05,.18,3,.18)
  a.surface=finish.flame;b("#ffd392",x,2.57,-8.83,.24,.36,.24);a.surface=null
 }
 if(!hasModule(s,"lookout")){a.surface=finish.shingle;b("#304354",-.8,3.05,-8.13,5,.3,2.5);a.surface=null}
 b("#9a713e",0,2.77,7.5,3.2,.19,1)
 if(hasModule(s,"basement")){
  b("#9a7850",-1.7,.04,7.8,1.5,.14,1.4)
  for(const x of [-2.52,-.88]){
   for(let z=8.45;z<11.8;z+=.45)b("#654437",x,.52,z,.12,1.04,.12)
   b("#654437",x,1,10.13,.13,.1,3.4)
  }
 }
 return a.mesh()
}
export function moonExterior(style:Style,s:Property){
 const a=new Art(style),b=a.box
 for(const f of [0,1,2] as Floor[])for(const r of floorAreas(s,f)){
  const y=f*rise,skin=f===2?"#496c73":r.z<-7&&r.x>1?"#597e69":r.z<-7?"#567987":"#a9784a"
  b("#635546",r.x,y+.19,r.z,r.w,.38,r.d)
  a.surface=finish.timber
  for(let n=0;n<13;n++)b(skin,r.x,y+.38+n*.212,r.z,r.w+.025,.205,r.d+.025)
  a.surface=null
 }
 const roof=(x:number,z:number,w:number,d:number,y:number,c:string)=>{
  a.surface=finish.shingle
  for(const dir of [-1,1])b(c,x,y+.95,z+dir*d*.26,w+.65,.28,d*.59,dir*.34)
  a.surface=null
 }
 if(hasModule(s,"lookout")){roof(-8,-3,4,8,6.45,"#304354");roof(8,-3,4,8,6.45,"#304354");roof(0,4,20,6,6.45,"#304354")}else roof(0,0,20,14,6.45,"#304354")
 if(hasModule(s,"studio")){for(const sign of [-1,1]){const z=-10+sign*1.5;a.surface=finish.glass;b("#7fabaf",6,4.23,z,8.3,.16,3.45,sign*.34);a.surface=null;for(let j=0;j<9;j++)b("#315c4f",2+j,4.29,z,.095,.09,3.48,sign*.34)}b("#315c4f",6,4.8,-10,8.5,.15,.16)}
 if(hasModule(s,"wing")){roof(-6.7,-10,6.6,6,3.28,"#465a80");b("#69879e",-6.8,.36,-13.35,2.8,.7,.7);for(let i=0;i<3;i++){b(cream,-7.7+i*.9,1.7,-13.71,.88,1.6,.14);a.surface=finish.glass;b("#80b3ca",-7.7+i*.9,1.7,-13.81,.72,1.37,.058);a.surface=null}b("#465a80",-6.8,2.58,-13.35,3.05,.21,.92)}
 if(hasModule(s,"lookout")){roof(0,-3,12,8,9.65,"#486572");roof(-.8,-10,4.8,6,9.65,"#4b6573");a.surface=finish.glass;b("#77a2ad",0,11,-3,3.5,.65,1.7);a.surface=null;for(const x of [-1.75,0,1.75])b(dark,x,11,-3,.12,.7,1.8);b("#385a67",0,11.4,-3,3.8,.18,1.9);for(const x of [-3.9,3.9]){b("#547782",x,9.98,-5.9,1.4,1.1,1);b(cream,x,10,-6.45,.86,.72,.12);b("#82adba",x,10,-6.53,.67,.55,.05);b("#385a67",x,10.6,-5.9,1.7,.2,1.2)}}
 b("#664538",-5,7.8,1,1.2,2.5,1.3);b(dark,-5,9.1,1,1.45,.23,1.5)
 const result=a.mesh()
 for(const f of [0,1,2] as Floor[])for(const w of decorativeWindows(s,f)){const a=new Art(style);window(a,w);const m=a.mesh();m.position.y=f*rise;result.add(m)}
 return result
}
export function updateMoonWalls(mesh:THREE.Mesh,player:Point,yaw:number){
 const dx=Math.sin(yaw),dz=Math.cos(yaw)
 for(const child of mesh.children){
  const w=child.userData.wall as Box|undefined
  if(!w||child.userData.rail)continue
  const x=w.x-player.x,z=w.z-player.z
  // Cut down only a wall that intersects the camera ray in front of the player.
  const across=Math.abs(x*dz-z*dx),ahead=x*dx+z*dz
  child.visible=!(ahead>-.08&&ahead<14&&across<Math.abs(w.w*dz)/2+Math.abs(w.d*dx)/2+1.4)
 }
}
