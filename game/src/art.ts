import * as THREE from "three"
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import {colors,skins,hairColors,type Item,type Look} from "./content"
export type Style="Blocky"|"Storybook"
const box=new THREE.BoxGeometry(),ball=new THREE.SphereGeometry(.5,12,9), poly=new THREE.DodecahedronGeometry(.54), cylinder=new THREE.CylinderGeometry(.5,.5,1,24),cone=new THREE.CylinderGeometry(.32,.5,1,12),twig=new THREE.ConeGeometry(.5,1,8),bevel=new RoundedBoxGeometry(1,1,1,1,.14)
const pattern=new THREE.Shape()
for(let j=0;j<10;j++){const a=j*Math.PI/5,r=j%2?.225:.5;pattern[j?"lineTo":"moveTo"](Math.sin(a)*r,Math.cos(a)*r)}
const starShape=new THREE.ExtrudeGeometry(pattern,{depth:.08,bevelEnabled:false})
const flat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.89})
const ink=new THREE.MeshToonMaterial({vertexColors:true})
const edge=new THREE.LineBasicMaterial({color:0x462036,transparent:true,opacity:.34})
export const oak="#995136",dark="#613329",maple="#d48a49",cream="#ffedc3",gold="#ffcc5c",teal="#297e7b"
export class Art{
 v:number[]=[];n:number[]=[];c:number[]=[]
 soft:boolean
 constructor(public style:Style){this.soft=style==="Storybook"}
 add(g:THREE.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
 const a=g.attributes.position,b=g.attributes.normal,k=new THREE.Color(c),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz))
 const p=new THREE.Vector3()
 for(let i=0;i<(g.index?.count??a.count);i++){
 const j=g.index?g.index.getX(i):i
 p.set(a.getX(j)*w,a.getY(j)*h,a.getZ(j)*d).applyQuaternion(q)
 this.v.push(p.x+x,p.y+y,p.z+z)
 p.set(b.getX(j)/w,b.getY(j)/h,b.getZ(j)/d).normalize().applyQuaternion(q)
 this.n.push(p.x,p.y,p.z);this.c.push(k.r,k.g,k.b)
 }
 }
 box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>this.add(box,c,x,y,z,w,h,d,rx,ry,rz)
 round=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>this.add(bevel,c,x,y,z,w,h,d,rx,ry,rz)
 orb=(c:string,x:number,y:number,z:number,w:number,h=w,d=w)=>this.add(ball,c,x,y,z,w,h,d)
 disc=(c:string,x:number,y:number,z:number,w:number,h:number,d=w)=>this.add(cylinder,c,x,y,z,w,h,d)
 star=(c:string,x:number,y:number,z:number,w:number,rx=0)=>this.add(starShape,c,x,y,z,w,w,w,rx)
 leaf=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>this.add(this.soft?ball:poly,c,x,y,z,w,h,d)
 plant(x:number,y:number,z:number){
 this.add(cone,"#bb5633",x,y+.12,z,.33,.26,.33,Math.PI)
 for(let n=0;n<6;n++)this.leaf(n%2?"#91bd5b":"#478554",x+.14*Math.sin(2*n),y+.33+n*.026,z+.13*Math.cos(2*n),.23,.35,.19)
 }
 lantern(x:number,y:number,z:number){
 this.disc(dark,x,y+.04,z,.37,.08);this.disc(maple,x,y+.32,z,.075,.59)
 this.add(cone,"#ffcf64",x,y+.64,z,.54,.42,.54)
 this.disc(cream,x,y+.45,z,.55,.046);this.orb("#fff4a0",x,y+.8,z,.22)
 }
 window(x:number,z:number,broken=false,crack=false){
 const b=this.box
 if(z!==0)b(dark,x,1.63,z,1.98,1.84,.15)
 if(z!==0)b(broken?"#384858":this.soft?"#84e0db":"#92b7ce",x,1.65,z+.075,1.76,1.68,.06)
 if(z===0){for(let k=-1;k<=1;k+=2)b(this.soft?teal:maple,k*1.036,1.52,0,.174,2.94,.12)}
 if(this.soft){this.orb("#90bdca",x,2.4,z,1.84,.83,.15);this.star(gold,x,2.56,z+.12,.37)}
 for(const i of [-1,0,1]){
 b(cream,x+i*.88,1.61,z+.14,.08,1.73,.07);b(cream,x,1.65+i*.83,z+.14,1.83,.08,.07)
 }
 b(maple,x,.77,z+.19,2.16,.12,.37)
 if(crack||broken){for(let i=0;i<8;i++)b("#39445b",x+.31*Math.sin(i),1.6+.31*Math.cos(i),z+.2,.044,.76,.036,0,0,-i)}
 else for(const sign of [-1,1]){
 for(let j=0;j<3;j++)b(j%2?"#ea995a":"#ffbe78",x+sign*(.91+j*.077),1.65,z+.17+j*.035,.105,1.91,.09,0,0,.06*sign)
 b(gold,x+sign,1.45,z+.28,.31,.122,.13)
 }
 }
 mesh(outline=false){
 const g=new THREE.BufferGeometry()
 for(const [id,src] of [["position",this.v],["normal",this.n],["color",this.c]] as const)g.setAttribute(id,new THREE.Float32BufferAttribute(src,3))
 const m=new THREE.Mesh(g,this.soft?ink:flat);m.castShadow=true;m.receiveShadow=true
 if(this.soft&&outline&&this.v.length<55000)m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,38),edge))
 return m
 }
}
export function avatar(style:Style,l:Look,sit=false,monster=false){
 const a=new Art(style),b=a.round,head=a.soft?a.orb:b
 const skin=monster?"#9bc77a":skins[l.skin],hair=monster?"#3f514e":hairColors[l.dye],shirt=monster?"#8270a6":colors[l.shirt],pants=monster?"#425970":colors[l.pants],shoe=colors[l.feet]
 for(const s of [-1,1]){
 b(pants,s*.137,.32,sit?.23:0,.24,.43,.25,sit?-1.4:0)
 b(l.bottom===1?skin:pants,s*.137,.21,sit?.41:0,.22,.23,.23)
 b(shoe,s*.14,.128,sit?.5:.045,.255,l.shoe===1?.32:.2,.36)
 b(l.shoe===2?gold:cream,s*.14,.058,sit?.51:.055,.26,.065,.38)
 b(shirt,s*.334,.73,monster?.24:0,.183,.445,.26,monster?-1.25:-.15,0,s*.14)
 b(skin,s*.36,monster?.65:.527,monster?.48:.055,.176,.178,.21)
 }
 b(shirt,0,.708,0,.54,.55,.36);b(l.bottom===2?pants:shirt,0,.5,0,l.bottom===2?.66:.55,.12,.38)
 b(cream,0,.98,0,.36,.08,.315)
 if(l.top===1)a.star("#fff3a3",0,.763,.193,.344)
 if(l.top===2)for(const y of [.65,.82])b(cream,0,y,.18,.534,.07,.024)
 head(skin,0,1.292,0,.71,.662,.606)
 for(const sign of [-1,1]){
 a.orb(skin,sign*.35,1.27,0,.125,.161,.11)
 a.orb("#382133",sign*.133,1.307,.3,.076,monster?.118:.1,.053)
 a.orb(cream,sign*.133-.012,1.33,.326,.021)
 a.orb(monster?"#689a60":"#e18068",sign*.212,1.222,.297,.09,.044,.023)
 b("#48232b",sign*.037,1.196,.309,.087,.026,.018,0,0,sign*.32)
 }
 head(hair,0,1.559,-.033,.79,.328,.686)
 b(hair,0,1.31,-.27,.723,l.hair===2?1:.46,.186)
 for(const k of [-1,1])b(hair,k*.321,1.408,0,.109,.232,.55)
 for(let i=-2;i<=2;i++){
 const x=i*.135
 if(l.hair===1||a.soft)a.orb(hair,x,1.584+.025*Math.cos(i),.23,.242,.235,.231)
 else b(hair,x,1.554+.046*Math.sin(i*2),.24,.165,.188,.183,0,0,-.24)
 }
 if(l.hair===3)for(const s of [-1,1])a.orb(hair,s*.35,1.667,-.067,.35)
 if(monster){a.orb("#e18b35",0,1.668,0,.83,.28,.73);b("#679452",0,1.88,0,.105,.2,.11)}
 return a.mesh(true)
}
export function model(i:Item,style:Style,day:number){
 const a=new Art(style),b=a.box,r=a.round,soft=a.soft,w=soft?"#a7644b":oak
 const leg=(x:number,z:number,h:number)=>{for(const t of [-1,1])for(const j of [-1,1])b(dark,x*t,h/2,z*j,.117,h,.117)}
 switch(i.kind){
 case "bed":
 leg(.742,1.052,.64);r(w,0,.32,0,1.63,.38,2.28);r(cream,0,.56,0,1.57,.26,2.19)
 r(w,0,.735,-1.09,1.73,1.055,.135)
 r(maple,0,1.25,-1.09,1.85,.127,.185)
 r("#fff3d2",0,.796,-.726,1.15,.245,.55)
 r("#5662a1",0,.72,.281,1.596,.27,1.66)
 r("#9da6d9",0,.838,-.452,1.63,.12,.24)
 for(let k=-1;k<=1;k++)for(let j=0;j<3;j++)a.star(cream,k*.48,.87,j*.48-.14,.22,-Math.PI/2)
 for(const t of [-1,1])a.orb(gold,t*.771,1.353,-1.09,.16)
 break
 case "bookcase":case "cupboard":case "wardrobe":case "chest":{
 const h=i.kind==="chest"?.86:2.1,books=i.kind==="bookcase",wid=i.w,d=i.d
 if(soft){a.orb(w,0,h,0,wid,.72,d);a.star(gold,0,h+.17,d/2,.32)}
 b(dark,0,h/2,-d*.4,wid,h,.1)
 for(const t of [-1,1]){
 r(w,t*(wid/2-.055),h/2,0,.117,h,d)
 if(!books){
 r(w,t*wid*.24,h/2,.02,wid*.465,h,d)
 r(maple,t*wid*.24,h/2,d*.54,wid*.369,h*.825,.06)
 a.orb(gold,t*.103,h/2,d*.63,.106)
 }
 }
 for(let k=0;k<5;k++){
 const y=k*h/4+.061
 if(k===0||k===4||books)r(k===4?maple:w,0,y,0,wid+.105,.105,d+.106)
 if(books&&k<4)for(let j=0;j<9;j++){
 const ht=.22+.17*Math.abs(Math.cos(k*9+j*4))
 const x=(j-4)*.145
 b(colors[(j+k*5)%8],x,y+ht/2+.064,.035,.124,ht,d*.68)
 b(cream,x,y+.137,.239,.12,.028,.016)
 }
 }
 if(books)a.plant(.48,h+.112,0)
 break}
 case "lamp": r(w,0,.32,0,.67,.63,.67);b(maple,0,.61,0,.7,.105,.7);a.lantern(0,.68,0);break
 case "desk":case "table":case "workbench":case "sink":case "stove":
 leg(i.w*.415,i.d*.38,.818);r(maple,0,.85,0,i.w,.128,i.d)
 if(i.kind==="desk"){a.plant(.62,.908,-.05);a.lantern(-.613,.9,0);b(cream,0,.927,0,.526,.04,.38,0,-.18)}
 if(i.kind==="sink"||i.kind==="stove"){r("#58707a",0,.445,0,i.w,.85,.9);b(cream,0,.9,0,i.w,.12,1);for(const k of [-1,1])a.disc("#314653",k*.348,.98,0,.441,.044)}
 if(i.kind==="table"){a.plant(0,.92,0);a.disc(cream,-.63,.93,.11,.42,.04);a.orb("#cb533d",-.63,1.07,.1,.24)}
 if(i.kind==="workbench"){b(dark,0,1.31,-.4,i.w,.9,.11);for(let j=0;j<7;j++)r(colors[j],(j-3)*.21,1.31,-.3,.13,.51,.12)}
 break
 case "sofa":r(teal,0,.38,0,3,.69,1);r("#3f958b",0,.86,-.39,3,.9,.26);for(const t of [-1,1])r(cream,t,1,0,.51,.567,.21);break
 case "seat":{
 const c=["#ac76c5","#edaf43","#548fc9","#d85f59"][Number(i.id.at(-1))]||teal
 const cushion=soft?a.orb:a.round
 cushion(c,0,.346,0,1.145,.702,1.09);cushion(c,0,.536,-.305,1,.74,.59)
 a.disc(c,0,.53,0,.826,.128)
 a.star(cream,0,.714,.024,.16)
 break}
 case "rug":
 for(const [j,c] of ["#773943","#e1a557","#fae4bd","#ac5f4c","#e6b973","#fbe1ab","#e2b473","#fae4bc"].entries())a.disc(c,0,.014+j*.006,0,4-j*.226,.014)
 for(let j=0;j<32;j++)a.disc(cream,1.73*Math.cos(j*.19635),.05,1.73*Math.sin(j*.19635),.092,.012)
 break
 case "stars":
 r(maple,0,1.893,0,1.81,1.37,.09);b("#353655",0,1.89,.056,1.65,1.22,.04)
 for(let j=-2;j<=2;j++)a.star(gold,j*.314,1.91+Math.sin(j*2)*.22,.095,j===0?.55:.249)
 break
 case "moon":for(let j=-8;j<=8;j++){
 const y=2.49+.218*Math.abs(Math.sin(j*.38))
 b("#703d28",j*.395,y,0,.42,.031,.046)
 if(j%2===0){a.disc(cream,j*.395,y-.1,.09,.053,.236);a.orb(gold,j*.395,y-.32,.112,.29);a.orb("#3a635f",j*.395+.067,y-.26,.167,.242)}
 else a.star(cream,j*.395,y-.106,.072,.163)
 }break
 case "stairs":for(let j=0;j<9;j++){
 const y=i.f?1.18-j*.12:.078+(8-j)*.246
 b(j%2?oak:maple,0,y/2,j*.315-1.27,1.55,y,.32)
 b(cream,.71,y+.37,j*.315-1.27,.082,.76,.088)
 }break
 case "window":a.window(0,0,i.hp===0,i.hp<50);break
 case "gate":case "door":
 for(const k of [-1,1]){b(dark,k,.82,0,.16,1.68,.208);a.lantern(k,1.67,0)}
 if(i.hp){for(let j=-3;j<=3;j++)b(j%2?maple:w,j*.242,.34,0,.225,.65,.135)}
 break
 case "tree":{
 const age=day-i.gone,size=i.gone<0?1:age>=5?.62:age>=2?.29:0
 a.disc(dark,0,.163,0,.73,.33);a.disc(maple,0,.34,0,.61,.018)
 if(!size)break
 a.add(cone,w,0,1.29*size,0,.67*size,2.58*size,.67*size)
 const n=i.id.split("").reduce((v,c)=>v+c.charCodeAt(0),0)
 for(let j=0;j<3;j++){
 const c=["#e08b37","#aa4b35","#e7b43c","#367969","#699649","#ce6738"][n%6]
 if(soft)a.add(twig,c,0,(j*.94+2.65)*size,0,(3.9-j*.61)*size,2.92*size,(3.88-j*.61)*size)
 else a.leaf(c,j===0?-.63*size:j===1?.72*size:0,(2.68+j*.711)*size,0,2.97*size,2.7*size,3.14*size)
 }break}
 case "fiber":case "stone":for(let j=0;j<8;j++)a.leaf(i.kind==="stone"?"#99a2ad":j%2?"#edc865":"#649443",.374*Math.sin(j*4),.251,.332*Math.cos(j*4),.31,i.kind==="stone"?.45:.89,.297);break
 case "slow_mat":b(i.charges?"#31b5a3":"#645d58",0,.066,0,2,.069,2);for(let k=-2;k<=2;k++)b(gold,0,.12,k*.37,1.9,.038,.105);break
 default:r("#de6991",0,.6,0,.75,1.1,.75);a.star(cream,0,.6,.4,.4)
 }
 return a.mesh(true)
}
