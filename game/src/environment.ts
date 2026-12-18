import {Art,dark,oak,maple,cream,gold,type Style} from "./art"
import {walls} from "./content"
import type {State} from "./sim"
function house(a:Art,x:number,z:number,k:number,s:number){
 const b=a.box,c=["#516baf","#924942","#5a907e","#ca7532","#756395"][k%5]
 b("#e6b478",x,2.76,z,19.96,5.6,13.97)
 for(const t of [-1,1]){
 b(c,x,6.83,z+t*3.69,21.67,.51,8.75,.389*t)
 b(cream,x,5.36,z+t*7,20,.264,.47)
 for(const j of [-7,-4,4,7])for(const y of [1.5,4.15]){
 b("#fff1a4",x+j,y,z+t*7.06,1.66,1.66,.17)
 b(dark,x+j,y,z+t*7.19,.1,1.66,.15)
 b(dark,x+j,y,z+t*7.19,1.66,.11,.15)
 b("#ffe7a4",x+t*10.02,y,z+j*.71,.15,1.61,1.5)
 }
 }
 b(oak,x,1.34,z+s*7.04,2.045,2.67,.287)
 b(c,x,3.14,z+s*8,5.32,.28,2.81,.164*s)
 b("#934d39",x-5,7.54,z+1,1.27,2.56,1.41)
 for(const j of [-1,1])b(cream,x+j*2.33,1.5,z+s*9,.21,3,.2)
}
export function exterior(style:Style){
 const a=new Art(style);house(a,0,0,0,-1);return a.mesh()
}
export function landscape(style:Style,s:State){
 const a=new Art(style),b=a.box
 b("#83a35d",9,-.26,0,370,.33,320)
 b("#736f76",18,-.079,-21,220,.08,12)
 for(let j=-75;j<120;j+=6)b("#f1ce87",j,-.028,-21,2.77,.03,.18)
 for(const t of [-1,1])b("#d3b69b",18,-.057,-21+t*7,220,.082,2.1)
 let k=0
 for(const i of [...s.items.filter(x=>x.kind==="locked"),{x:0,z:0,rot:2}]){
 const {x,z}=i,t=i.rot?-1:1
 b(k%2?"#a4b968":"#9eb966",x,-.133,z,35.62,.121,28)
 b("#e3bb87",x,-.05,z+t*11,2.64,.058,8)
 for(const n of [-1,1]){
 b("#cb954e",x+n*9,-.004,z-13*t,14.9,.64,.16)
 for(let j=2;j<17;j+=1.2)b("#f2c17a",x+n*j,.324,z-13*t,.151,.932,.19)
 for(let j=-2;j<3;j++)a.leaf(j%2?"#62964f":"#539061",x+n*(6+j*1.42),.36,z+t*8,1.87,1.314,1.29)
 b(dark,x+n*3,1.42,z+t*12,.126,2.84,.126);b(gold,x+n*3,2.935,z+t*12,.453,.651,.46)
 }
 if(x||z)house(a,x,z,(k++%4)+1,t)
 for(const n of [-1,1]){
 for(let j=0;j<7;j++){
 const xx=x+n*(1.9+j*.77),zz=z+9.33*t
 a.leaf(j%2?"#557338":"#658643",xx,.17,zz,.8,.54,.65)
 a.disc(j%3?"#ffdb75":"#f58271",xx,.47,zz,.29,.155)
 }
 for(let j=0;j<5;j++)b(j%2?"#dabe95":"#f1d29c",x+n*1.1,-.009,z+t*(8+j*1.26),.5,.074,.98)
 }
 }
 for(let j=0;j<1500;j++){
 const x=Math.sin(j*565)*79+16,z=Math.cos(j*491)*49
 if((Math.abs(z)<7||Math.abs(z+42)<7)&&Math.abs(x-Math.round(x/36)*36)<10||Math.abs(z+21)<8)continue
 for(let d=0;d<3;d++)b(["#8ca34b","#d0bd63","#718e4c"][d],x+d*.095,.006,z,.093,.218,.066,0,j,d*.4-.4)
 }
 for(let j=0;j<510;j++){
 const x=Math.sin(j*778)*63,z=Math.cos(j*91)*38
 if(z< -14&&z> -28||Math.abs(z)<7&&Math.abs(x)<10)continue
 b(j%3?"#ddae4b":"#e88c3a",x,-.011,z,.174,.031,.11,0,j)
 }
 return a.mesh()
}
export function interior(style:Style,f:number){
 const a=new Art(style),b=a.box
 const plank=["#c88454","#d28e59","#bc744b","#d68e55","#cd8352","#c67d50"]
 b("#785040",0,-.16,0,20.34,.29,14.34)
 for(let j=0;j<40;j++)for(let k=0;k<6;k++){
 const left=-12+k*4+(j%3)*.84,x=Math.max(-10,left),right=Math.min(10,left+4)
 if(right>x)b(plank[(j*7+k*13+j*k)%6],(x+right)/2,-.035,-6.825+j*.35,right-x-.014,.069,.338)
 }
 for(const t of walls[f]){
 const along=t.w>t.d,high=along?t.z<=-2:t.x< -8&&f===1
 const wall=(c:string,y:number,h:number,pad=0)=>b(c,t.x,y,t.z,t.w+pad,h,t.d+pad)
 const h=high?2.87:.31
 wall(high?"#507b78":"#c38863",h/2,h);wall("#f7d49e",h,.118,.123)
 wall(oak,.119,.24,.085)
 if(high){wall("#9a6043",.364,.37,.049);wall("#e6ac77",.596,.122,.095)}
 }
 if(f){a.window(-6,-6.92);a.window(1.21,-6.92);a.window(6,-6.92)
 for(let i=0;i<26;i++){
 const y=2.626+.132*Math.cos(i*.52),x=-9.78+i*.308
 b("#52382d",x,y,-6.73,.324,.027,.037,0,0,-.21*Math.sin(i*.52));if(i%2===0)a.orb("#ffed83",x,y-.064,-6.717,.113)
 }
 for(let k=0;k<24;k++){
 const z=-6.6+k*.277,y=2.638+.127*Math.sin(k*.55)
 b(dark,-9.792,y,z,.04,.028,.302);if(k%2===0)a.orb("#fff2a3",-9.792,y-.077,z,.12)
 }
 a.plant(-3.12,0,-.67);a.plant(-9.34,0,-5.29);a.plant(3,0,3)
 }else{
 a.window(4,-6.86);a.window(-5,-6.86)
 for(const p of [[-2,-5],[5,-5],[9,5],[-8,6],[-8,-6],[4,-2]])a.plant(p[0],0,p[1])
 for(const [j,c] of ["#38556c","#f0c577","#467584"].entries())b(c,-5.97,.033+j*.007,-3,4.7-j*.25,.016,2.69-j*.25)
 a.lantern(-8.4,0,-4.9)
 for(let j=0;j<10;j++)for(let k=0;k<12;k++)b((j+k)%2?"#dfbc8d":"#f7dcb0",-9.5+j*.75,.009,-2.03+k*.75,.74,.012,.74)
 }
 return a.mesh()
}
