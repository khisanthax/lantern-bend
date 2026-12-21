import * as THREE from "three"
import {avatar,releaseGeometry,type Style} from "./art"
import {colors,hairColors,irises,lips,skins,firstLook,type Look} from "./content"
import "./creator.css"

type Option=[string,Partial<Look>,string?]
type Group=[string,Option[]]
const list=(key:keyof Look,labels:string[],palette?:string[]):Option[]=>labels.map((name,i)=>[name,{[key]:i},palette?.[i]])
const dyes=["Ink","Chestnut","Copper","Honey","Midnight","Silver","Plum","Ocean"]
const hues=["Coral","Gold","Blue","Plum","Jade","Cream","Berry","Navy"]
const groups:Group[]=[
 ["Skin",list("skin",["Light","Peach","Honey","Warm","Brown","Deep"],skins)],
 ["Face",list("face",["Classic","Round","Oval"])],
 ["Eyes",list("eyes",["Round","Wide","Tall"])],
 ["Iris",list("iris",["Dark","Amber","Blue","Green","Violet"],irises)],
 ["Brows",list("brow",["Soft","Bold","Thick"])],
 ["Brow tint",list("browTint",dyes,hairColors)],
 ["Nose",list("nose",["Button","Wide","Long"])],
 ["Smile",list("mouth",["Small","Grin","Full"])],
 ["Lip tint",list("lip",["Cocoa","Cherry","Rose","Rust"],lips)],
 ["Freckles",list("spots",["Clear","Specks"])],
 ["Hair",["Short","Crop","Long","Buns","Straight","Waves","Curls","Ponytail","Bangs","Braids"].map((name,i)=>[name,{hair:i<4?i:0,locks:i>3&&i<9?i-3:0,details:i===9?8:0}])],
 ["Hair tint",list("dye",dyes,hairColors)],
 ["Tops",["Knit","Star","Stripes","T-shirt","Long sleeve","Hoodie","Jacket","Dress","Plaid","Pine","Sunset"].map((name,i)=>[name,{top:i<3?i:0,cut:i>=3&&i<=7?i-2:0,details:[1,64,128][i-8]||0}])],
 ["Top tint",list("shirt",hues,colors)],
 ["Bottoms",[["Jeans",{bottom:0,details:0}],["Shorts",{bottom:1,details:0}],["Skirt",{bottom:2,details:0}],["Pants",{bottom:0,details:256}],["Cuffs",{bottom:1,details:2}]]],
 ["Leg tint",list("pants",hues,colors)],
 ["Shoes",["Sneakers","Boots","Sparkle","Rain","High tops"].map((name,i)=>[name,{shoe:i<3?i:0,details:i===3?4:i===4?512:0}])],
 ["Shoe tint",list("feet",hues,colors)],
 ["Extras",list("accessory",["None","Bow","Cap","Bear","Flowers"])],
 ["Glasses",[["None",{details:0}],["Round",{details:16}]]],
 ["Scarf",[["None",{details:0}],["Mint",{details:32}]]]
]
const masks:Record<string,number>={Hair:8,Tops:193,Bottoms:258,Shoes:516,Glasses:16,Scarf:32}
const tabs=["Face","Hair","Clothes","Extras"],starts=[0,10,12,18,groups.length]
const presets=(girl:boolean)=>[0,1,2,3].map(i=>({...firstLook,skin:[1,4,2,5][i],dye:[1,0,2,3][i],hair:girl?[3,2,0,1][i]:[0,1,0,2][i],locks:girl?[0,0,4,2][i]:[5,3,0,1][i],accessory:girl?[1,4,0,3][i]:[0,2,3,0][i],cut:[0,3,4,1][i],shirt:(girl?[0,4,2,3]:[2,1,4,6])[i],brow:0,spots:1}))
export function creator(style:Style,initial:Look,first:boolean,save:(look:Look)=>Promise<void>,cancel:()=>void){
 const d=document.createElement("dialog")
 d.className="portrait-studio"
 d.setAttribute("aria-label","Create a character")
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})
 document.body.append(d)
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,20)
 const sun=new THREE.DirectionalLight(0xffe9d0,2.05)
 sun.position.set(3,5,4)
 scene.add(sun,new THREE.HemisphereLight(0xfff9ef,0xffdfbf,1.8))
 let picked=0
 let current={...initial},base={...initial},stage=first?0:2,girl=false,group=first?0:12,yaw=0,busy=false,frame=0
 let model:ReturnType<typeof avatar>|undefined
 const cache=new Map<string,HTMLCanvasElement>()
 const pending:(()=>void)[]=[]
 function pump(){
   frame=0
   const task=pending.shift()
   if(task){task();frame=requestAnimationFrame(pump)}
 }
 function paint(canvas:HTMLCanvasElement,l:Look,zoom:boolean,angle:number,live=false){
   const mesh=live&&model?model:avatar(style,l)
   if(live)model=mesh
   mesh.rotation.y=angle
   const ratio=canvas.width/canvas.height,h=Math.max(zoom?.59:1.06,(zoom?.68:.59)/ratio)
   Object.assign(camera,{left:-h*ratio,right:h*ratio,top:h,bottom:-h})
   camera.position.set(0,zoom?1.43:.97,5)
   camera.updateProjectionMatrix()
   renderer.setSize(canvas.width,canvas.height,false)
   scene.add(mesh);renderer.render(scene,camera);scene.remove(mesh)
   const ctx=canvas.getContext("2d")!
   ctx.clearRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(renderer.domElement,0,0)
   if(!live)releaseGeometry(mesh)
 }
 function preview(){
   const canvas=d.querySelector("canvas.live") as HTMLCanvasElement|null
   if(!canvas)return
   canvas.width=Math.min(720,Math.max(1,canvas.clientWidth*1.5))
   canvas.height=Math.min(840,Math.max(1,canvas.clientHeight*1.5))
   paint(canvas,current,group<10,yaw,true)
 }
 const observer=new ResizeObserver(preview)
 function dispose(){
   observer.disconnect();cancelAnimationFrame(frame);pending.length=0
   if(model)releaseGeometry(model)
   renderer.dispose();renderer.forceContextLoss();cache.clear();d.close();d.remove()
 }
 function button(root:HTMLElement,label:string,action:()=>void,selected=false,id=""){
   const b=document.createElement("button")
   b.textContent=label;b.type="button";if(root.classList.contains("starters"))b.ariaLabel=label
   if(id)b.dataset.do=id
   if(selected)b.setAttribute("aria-pressed","true")
   b.onclick=()=>{if(!busy)action()}
   root.append(b)
   return b
 }
 function picture(b:HTMLElement,l:Look,zoom=false,large=false){
   const c=document.createElement("canvas"),size=large?260:112
   c.width=c.height=size;b.prepend(c)
   const key=JSON.stringify([l,zoom,size])
   const copy=()=>c.getContext("2d")!.drawImage(cache.get(key)!,0,0)
   if(cache.has(key))copy()
   else{
    pending.push(()=>{
     paint(c,l,zoom,0)
     if(cache.size>=120)cache.delete(cache.keys().next().value!)
     cache.set(key,c)
    })
    if(!frame)frame=requestAnimationFrame(pump)
   }
 }
 function apply(l:Look,i:number,patch:Partial<Look>){
   const name=groups[i][0],next={...l,...patch}
   if(patch.details!==undefined)next.details=((l.details||0)&~masks[name])|patch.details
   if(name==="Bottoms"&&l.cut===5)next.cut=0
   if(name==="Top tint")next.details=(l.details||0)&~192
   if(name==="Leg tint")next.details=(l.details||0)&~256
   if(name==="Shoe tint")next.details=(l.details||0)&~516
   if(name==="Tops"&&patch.details)next.top=l.top
   if(i<10)next.brow??=0
   return next
 }
 function back(){
   if(busy)return
   if(stage>0&&first){stage--;draw()}
   else{dispose();cancel()}
 }
 function draw(){
   pending.length=0;observer.disconnect()
   if(model){releaseGeometry(model);model=undefined}
   d.replaceChildren()
   d.dataset.screen=String(17+stage)
   if(stage<2){
    const h=document.createElement("h1");h.textContent=stage?"Pick a starting look":"Choose your character";d.append(h)
    const row=document.createElement("div");row.className="starters";d.append(row)
    if(stage===0)for(const g of [false,true])picture(button(row,g?"Girl":"Boy",()=>{if(girl!==g)picked=0;girl=g;stage=1;draw()}),presets(g)[0],false,true)
    else presets(girl).forEach((look,i)=>picture(button(row,["Maple","Pine","River","Dusk"][i],()=>{picked=i;if(JSON.stringify(base)!==JSON.stringify(look)){current={...look};base={...look}}stage=2;draw()}),look,false,true))
    button(d,"Back",back)
    if(stage){
      const choice=presets(girl)[picked]
      row.children[picked].classList.add("picked")
      button(d,"Play",async()=>{
        busy=true
        try{await save({...choice,details:choice.details??0});dispose()}
        catch{busy=false;current={...choice};base={...choice};stage=2;draw();d.querySelector("output")!.textContent="Couldn’t save. Check your connection and try Done again."}
      }).className="preset-play"
    }
    return
   }
   d.innerHTML='<div class="studio"><div class="portrait"><canvas class="live" tabindex="0" aria-label="Drag or press left and right to turn"></canvas><div></div></div><div class="features"><nav></nav><section></section><article></article></div></div><div class="finish"></div><output></output>'
   const get=(q:string)=>d.querySelector<HTMLElement>(q)!
   const rotate=(a:number)=>{yaw+=a;preview()}
   const live=get(".live")
   let x=0
   live.onpointerdown=e=>{live.setPointerCapture(e.pointerId);x=e.clientX}
   live.onpointermove=e=>{if(live.hasPointerCapture(e.pointerId)){rotate((e.clientX-x)*.025);x=e.clientX}}
   live.onkeydown=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight")rotate(e.key==="ArrowLeft"?-.4:.4)}
   button(get(".portrait div"),"↶",()=>rotate(-.55)).ariaLabel="Turn left"
   button(get(".portrait div"),"↷",()=>rotate(.55),false,"turn").ariaLabel="Turn right"
   observer.observe(live)
   const tab=starts.findIndex(x=>x>group)-1
   tabs.forEach((name,i)=>picture(button(get("nav"),name,()=>{group=starts[i];draw()},tab===i),current,i<2))
   for(let i=starts[tab];i<starts[tab+1];i++)button(get("section"),groups[i][0],()=>{group=i;draw()},group===i)
   const options=get("article")
   const [name,choices]=groups[group]
   choices.forEach(([title,patch,tint],i)=>{
     const next=apply(current,group,patch)
     const selected=Object.entries(patch).filter(([k])=>!(name==="Tops"&&patch.details&&k==="top")).every(([k,v])=>k==="details"?((current.details||0)&masks[name])===v:(current[k as keyof Look]??(k==="spots"?1:k==="browTint"?current.dye:0))===v)
     const b=button(options,title,()=>{current=next;const scroll=options.scrollTop,outer=get(".features").scrollTop;draw();get(".features").scrollTop=outer;get("article").scrollTop=scroll;get("article").querySelectorAll("button")[i].focus({preventScroll:true})},selected)
     if(name==="Tops"&&i===(current.top+1)%3){
       b.dataset.do="cycle-top"
     }
     if(name==="Top tint")b.dataset.do="set-shirt-"+i
     if(name==="Extras"&&i===(current.accessory+1)%5)b.dataset.do="cycle-accessory"
     if(patch.details)b.dataset.do="detail-"+Math.log2(patch.details)
     if(tint){const chip=document.createElement("i");chip.style.backgroundColor=tint;b.prepend(chip)}
     picture(b,next,group<10||group>=18&&group!==20)
   })
   const footer=get(".finish")
   button(footer,"Back",back,false,"close")
   button(footer,"Randomize",()=>{current=groups.reduce((v,[,opts],i)=>apply(v,i,opts[Math.floor(Math.random()*opts.length)][1]),{...base});draw()})
   button(footer,"Reset",()=>{current={...base};yaw=0;draw()})
   button(footer,"Done",async()=>{
     busy=true
     try{await save({...current,details:current.details??0});dispose()}catch{get("output").textContent="Couldn’t save. Check your connection and try Done again.";busy=false}
   },true,"wear")
 }
 d.oncancel=e=>{e.preventDefault();back()}
 d.onkeydown=e=>e.stopPropagation()
 d.onclick=e=>e.stopPropagation()
 d.showModal();draw()
 return dispose
}
