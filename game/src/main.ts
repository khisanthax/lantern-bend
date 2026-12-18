import "@fontsource/nunito/latin-800.css"
import "@fontsource/nunito/latin-900.css"
import "@fontsource/fraunces/latin-700.css"
import "./style.css"
import {createElement,Shirt,Armchair,Backpack,Axe,Hammer,Swords,Sun,Moon,Menu,Map as MapIcon,Plus,Minus,X,Heart,Zap,ChevronRight,House,Palette,RotateCw,Lamp,Coins,Save,Play,Footprints,Star,Undo2} from "lucide"
import {Game,fresh,get,range,apply,validate,home,type Slot,type Action,type State} from "./sim"
import {day,cycle,T,dist,label,colors,hairColors,skins,pos,type Point,type Look} from "./content"
import {View} from "./view"
import {store} from "./store"
const $=(id:string)=>document.querySelector<HTMLElement>(id)!
const hud=$("#hud"),aside=$("aside"),canvas=document.querySelector("canvas")!,toast=$("#toast")
const icons={Shirt,Armchair,Backpack,Axe,Hammer,Swords,Sun,Moon,Menu,Map:MapIcon,Plus,Minus,X,Heart,Zap,ChevronRight,House,Palette,RotateCw,Lamp,Coins,Save,Play,Footprints,Star,Undo2}
type Icon=keyof typeof icons
const ico=(i:Icon)=>createElement(icons[i]).outerHTML
const btn=(id:string,name:string,icon?:Icon,css="")=>'<button class="'+css+'" data-do="'+id+'">'+(icon?ico(icon):"")+name+'</button>'
const square=(id:string,name:string,i:Icon)=>'<button title="'+name+'" aria-label="'+name+'" data-do="'+id+'">'+ico(i)+'</button>'
const clock=(ticks:number)=>{const n=Math.ceil(ticks/T);return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
const say=(msg:string)=>{toast.textContent=msg;toast.hidden=false;clearTimeout(timeout);timeout=window.setTimeout(()=>toast.hidden=true,3200)}
let timeout=0,panel="",zoomBefore=10.2,style=localStorage.lbStyle,quiet=localStorage.lbQuiet==="1",recovery=false,saving="Local",elapsed=0,lastSave=0,rot=0,ghost:Point|null=null
toast.hidden=true
let slot:Slot=localStorage.lbSlot==="practice"?"practice":"normal"
let s:State=fresh(slot)
try{s=(await store.load(slot))||s}catch{recovery=true}
const g=new Game(s)
const view=new View(canvas,s,style==="Storybook"?style:"Blocky")
view.reduced=localStorage.lbReduced==="1"||matchMedia("(prefers-reduced-motion: reduce)").matches
const keys=new Set<string>()
function cmd(action:Action){apply(g,{action,seq:s.seq+1,tick:s.tick,actor:s.p.id});events()}
function use(id:string){view.focus=null;cmd({type:"use",id})}
function events(){
 for(const ev of g.events.splice(0)){
 if(ev.text){say(ev.text);if(ev.text.startsWith("Knock")||ev.text.startsWith("Bonk"))tone()}
 if(ev.panel)open(ev.panel)
 }
}
let audio:AudioContext|undefined
function tone(){
 if(quiet)return
 try{audio??=new AudioContext();const o=audio.createOscillator(),gain=audio.createGain()
 o.frequency.value=177;gain.gain.value=.065;gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.145)
 o.connect(gain).connect(audio.destination);o.start();o.stop(audio.currentTime+.15)}catch{}
}
async function save(){
 if(recovery)return
 try{saving="Saving";await store.save(s);saving="Saved";lastSave=performance.now()}catch{saving="Save failed";say("Can't save here · Export from Menu")}
}
async function switchWorld(to:Slot,reset=false){
 if(reset&&!confirm("Start over in this slot? Export first to keep a copy."))return
 await save()
 try{
 const loaded=reset?undefined:await store.load(to)
 slot=to;localStorage.lbSlot=slot;s=g.s=loaded||fresh(to);recovery=false
 view.focus=null;view.zoom=10.2;view.init=true;ghost=null;close(false)
 if(s.paused)open("room")
 say(slot==="practice"?"Local practice · Bring the shelf downstairs":"Day "+s.day+" · Welcome home");await save()
 }catch{slot=to;recovery=true;open("recovery")}
}
function close(resume=true){
 if(panel==="look"){view.preview=null;view.focus=null;view.zoom=zoomBefore}
 panel="";aside.hidden=true
 if(s.paused&&resume)cmd({type:"resume"})
}
const fields:Record<string,string[]>={hair:["Fringe","Curls","Long","Buns"],top:["Cozy knit","Star sweater","Stripes"],bottom:["Jeans","Shorts","Skirt"],shoe:["Trainers","Boots","Sparkles"]}
function open(name:string){
 if(recovery)name="recovery"
 if(panel==="look"&&name!=="look")close(false)
 if(name==="look"||name==="room"){
 if(!s.paused)cmd({type:"pause"})
 if(!s.paused)return
 if(name==="look"&&panel!=="look"){
 zoomBefore=view.zoom;view.zoom=4.55;view.preview={...s.p.look};view.turn=0
 const p=get(s,s.p.seat)||s.p,d=innerWidth<690?0:1.04
 view.focus=innerWidth<620?pos(p.x+1.85,p.z+1.85):pos(p.x+d,p.z-d)
 }
 }
 panel=name;aside.hidden=false;keys.clear();renderPanel()
}
function renderPanel(){
 const p=s.p,l=view.preview||p.look
 const choices=(field:keyof Look,title:string)=>'<div class="choice">'+title+btn("cycle-"+field,fields[field][l[field]],"ChevronRight")+'</div>'
 const swatches=(field:keyof Look,cs:string[])=>'<div class="swatches">'+cs.map((c,j)=>'<button aria-label="'+field+' color '+(j+1)+'" data-do="set-'+field+'-'+j+'" style="--c:'+c+'" class="'+(j===l[field]?"chosen":"")+'"></button>').join("")+'</div>'
 const heading=(title:string)=>'<header><h1>'+title+'</h1>'+square("close","Close","X")+'</header>'
 let html=""
 if(panel==="menu")html=heading("Lantern Bend")+'<p>On this device · '+(slot==="practice"?"Night 3 practice":"Personal world")+'</p>'+btn("close","Continue","Play","primary")+btn("normal","New World","Sun")+btn("practice","Try Night 3","Moon")+
 (slot==="practice"?btn("retry","Restart Night 3")+btn("return","Return to personal world","House"):"")+btn("save","Save now","Save")+btn("backup","Recover previous save","Undo2")+btn("export","Export this world")+btn("import","Import saved world")+btn("swap","Art · "+view.style,"Palette")+btn("quiet","Quiet mode · "+(quiet?"On":"Off"))+btn("reduced","Reduced motion · "+(view.reduced?"On":"Off"))+'<p>Tap to walk or use an object. WASD or arrows to walk, Shift to run, E to interact, Space to swing. R rotates furniture. Esc cancels.</p>'
 if(panel==="recovery")html='<h1>Save needs attention</h1><p>Your current save is untouched. Restore an earlier revision or import a local backup.</p>'+btn("backup","Previous save")+btn("import","Import")
 if(panel==="look")html=heading("Wardrobe")+'<p>Time paused · Free starter looks</p><strong>Skin tone</strong>'+swatches("skin",skins)+choices("hair","Hair")+swatches("dye",hairColors)+choices("top","Top")+swatches("shirt",colors)+choices("bottom","Bottom")+swatches("pants",colors)+choices("shoe","Shoes")+swatches("feet",colors)+'<footer>'+square("turn","Turn preview","RotateCw")+btn("wear","Wear it","Star","primary")+'</footer>'
 if(panel==="room")html=heading("My room")+'<p>Time paused · Makeover time</p>'+["moon","stars","lamp","rug"].map(id=>btn("toggle-"+id,(get(s,id).on?"Hide ":"Add ")+label[id],id==="moon"?"Moon":id==="lamp"?"Lamp":"Star")).join("")+btn("move","Move a piece","Armchair")+btn("undo","Undo last edit","Undo2")+btn("close","Done","Play","primary")
 if(panel==="move")html=heading("Move a piece")+s.items.filter(i=>["seat","lamp","rug","bookcase"].includes(i.kind)&&i.f===p.f&&i.on).map(i=>btn("move-"+i.id,i.kind==="seat"?["Plum beanbag","Honey beanbag","Blue beanbag","Rose beanbag"][Number(i.id.at(-1))]:label[i.kind],"Armchair")).join("")
 if(panel==="bag")html=heading("Backpack")+'<p>Health '+p.hp+' · Food '+Math.ceil(p.food)+' · Water '+Math.ceil(p.water)+'</p><div class="grid">'+Object.entries(p.bag).map(([id,n])=>'<span>'+id.replaceAll("_"," ")+' <b>'+n+'</b></span>').join("")+'</div>'+btn("eat","Eat a meal","Heart")+btn("drink","Use cup")+btn("craftMenu","Make a slow mat","Hammer")+btn("repair","Repair glass · 1 wood")
 if(panel==="craft")html=heading("Slow mat")+'<p>Halves a walker’s speed for 5 seconds. Lasts 10 uses.</p><p>Wood '+p.bag.wood+' / 2   ·   Fiber '+p.bag.fiber+' / 1</p>'+btn("craft","Weave · 3 seconds","Hammer","primary")+btn("mat","Place by kitchen · "+p.bag.slow_mat,"Footprints")+btn("tree","Find a tree","Axe")+btn("fiber","Gather fiber")
 if(panel==="map")html=heading("Bluebell Lane")+'<p>Tap a destination to walk there.</p>'+btn("stairs",p.f?"Go downstairs":"Go upstairs","House")+(p.f?btn("bed","Go to bed","Moon")+btn("shelf","Carry bookcase","Armchair"):btn("window","Kitchen window","Star")+btn("back","Back yard","Sun")+btn("front","Front door")+btn("tree","Chop a tree","Axe")+btn("fiber","Find fiber"))+btn("floor","View whole floor","Map")+btn("block","View the block","Map")+btn("center","Follow player","Footprints")
 aside.innerHTML=html;aside.dataset.panel=panel
}
function nearest(kind?:string){
 return s.items.filter(i=>i.f===s.p.f&&i.on&&i.id!==s.carry&&i.gone<0&&(kind?i.kind===kind:!["rug","moon","stars","locked"].includes(i.kind))).sort((a,b)=>dist(s.p,a)-dist(s.p,b))[0]
}
function doAction(key:string){
 const p=s.p,l=view.preview,parts=key.split("-"),field=parts[1] as keyof Look
 if(parts[0]==="cycle"&&l){l[field]=(l[field]+1)%fields[field].length;renderPanel();return}
 if(parts[0]==="set"&&l){l[field]=Number(parts[2]);renderPanel();return}
 if(parts[0]==="toggle"){cmd({type:"toggle",id:field});renderPanel();return}
 if(parts[0]==="move"&&field){cmd({type:"carry",id:field});if(s.carry){rot=get(s,s.carry).rot;close(false)}return}
 switch(key){
 case "bag":case "room":case "menu":case "look":case "map":case "move":open(key);break
 case "craftMenu":open("craft");break
 case "close":close();break
 case "return":switchWorld("normal");break
 case "normal":switchWorld("normal",true);break
 case "practice":switchWorld("practice");break
 case "retry":switchWorld("practice",true);break
 case "save":save().then(()=>say(saving));close();break
 case "export":{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:"application/json"}));a.download="Lantern-Bend-"+slot+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);break}
 case "import":$("#file").click();break
 case "backup":store.load(slot,true).then(restore).catch(()=>say("Backup unavailable"));break
 case "wear":if(l){cmd({type:"equip",look:l});close();say("Outfit saved!")}break
 case "turn":view.turn+=Math.PI/2;break
 case "undo":cmd({type:"undo"});renderPanel();break
 case "quiet":quiet=!quiet;localStorage.lbQuiet=+quiet;renderPanel();break
 case "reduced":view.reduced=!view.reduced;localStorage.lbReduced=+view.reduced;renderPanel();break
 case "swap":view.swap(s);localStorage.lbStyle=view.style;say(view.style);if(panel)renderPanel();break
 case "plus":zoom(.78);break
 case "minus":zoom(1.28);break
 case "center":case "block":case "floor":close();view.focus=key==="floor"?pos(0,0):null;view.zoom=key==="block"?155:key==="floor"?24:10.2;break
 case "stairs":close();use(p.f?"stairs-up":"stairs-down");break
 case "bed":case "window":case "shelf":case "front":case "back":close();use(key);break
 case "tree":case "fiber":close();if(p.f){say("Go downstairs to reach the yard");break}use(nearest(key)?.id);break
 case "interact":if(p.seat)cmd({type:"stand"});else use(nearest()?.id);break
 case "cancel":ghost=null;cmd({type:"cancel"});close();break
 case "rotate":rot=(rot+1)%4;break
 case "confirm":if(ghost){cmd({type:"place",to:ghost,rot});if(!s.carry){ghost=null;close()}}else say("Tap a spot first");break
 case "swing":case "eat":case "drink":case "mat":case "craft":case "dusk":case "repair":close();cmd({type:key});break
 }
}
function restore(data?:State){
 if(!data)return say("No previous save available")
 if(confirm("Replace this slot with the selected revision?")){
 s=g.s=data;recovery=false;localStorage.lbSlot=slot;close(false);if(s.paused)open("room");save()
 }
}
const file=document.querySelector("input")!
file.onchange=async()=>{try{restore(validate(JSON.parse(await file.files![0].text()),slot))}catch{say("Invalid save or wrong slot")}file.value=""}
document.addEventListener("click",e=>{const key=(e.target as HTMLElement).closest("button")?.dataset.do;if(key)doAction(key)})
function zoom(m:number){view.zoom=Math.max(4,Math.min(164,view.zoom*m));view.focus=null}
const touches=new Map<number,Point>()
let pinch=false,start=0
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,pos(e.clientX,e.clientY));start=performance.now();pinch=touches.size>1}
canvas.onpointermove=e=>{
 if(touches.size===2&&touches.has(e.pointerId)){const [a,b]=[...touches.values()];touches.set(e.pointerId,pos(e.clientX,e.clientY));const [c,d]=[...touches.values()];zoom((dist(a,b)||1)/(dist(c,d)||1))}
}
canvas.onpointercancel=e=>touches.delete(e.pointerId)
canvas.onpointerup=e=>{
 touches.delete(e.pointerId);if(pinch||recovery)return
 if(panel){close();return}
 const {id,to}=view.pick(e.clientX,e.clientY)
 if(view.zoom>50){const i=s.items.find(i=>i.kind==="locked"&&Math.abs(i.x-to.x)<=10&&Math.abs(i.z-to.z)<=10)
 view.focus=i?pos(i.x,i.z+(i.rot?-7:7)):to;view.zoom=19;if(i)say("Locked home · Bluebell Lane");return}
 view.focus=null
 if(id?.startsWith("stairs")||id==="window"){use(id);return}
 if(s.carry){ghost=to;say("Tap Place to confirm");return}
 if(id==="hero"){open("look");return}
 if(id&&view.actors.has(id)){cmd({type:"swing"});return}
 const obj=id&&get(s,id)
 if(obj&&performance.now()-start>420){cmd({type:"carry",id});return}
 if(obj&&obj.kind!=="rug"){use(obj.id);return}
 cmd({type:"walk",to})
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0015))}
window.onresize=()=>view.resize()
window.onkeydown=e=>{
 if(e.code==="Escape"){if(!recovery){if(panel)close();else doAction("cancel")}return}
 if(panel)return
 if(e.code==="Space"){e.preventDefault();cmd({type:"swing"})}
 if(e.code==="KeyE"&&!e.repeat)doAction("interact")
 if(e.code==="KeyR"&&!e.repeat)doAction("rotate")
 keys.add(e.code)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
let last=performance.now(),acc=0,html="",lastHUD=0
document.addEventListener("visibilitychange",()=>{last=performance.now();if(document.hidden)save()})
window.addEventListener("pagehide",()=>save())
const quick=[["look","Look","Shirt"],["room","Room","Armchair"],["tree","Chop","Axe"],["craftMenu","Craft","Hammer"],["bag","Bag","Backpack"],["swing","Swing","Swords"]] as const
function update(){
 const p=s.p,night=s.time>=day,next=s.day+(3-s.day%3)%3+(night&&s.day%3===0?3:0)
 const near=nearest(),hint=p.seat?btn("interact","Stand up","Footprints"):s.carry?btn("rotate","Rotate","RotateCw")+btn("confirm","Place","Armchair","primary")+btn("cancel","Cancel","X"):s.craft?btn("cancel","Weaving "+clock(s.craft)+" · Cancel"):!p.dressed&&!s.wave?btn("look","Pick a look","Shirt","primary"):near&&dist(p,near)<range(near)?btn("interact",label[near.kind]||near.kind,"Footprints"):btn("map","Walk to…","Map")
 const status=s.paused?"Time paused":s.wave?"Wave · "+(s.units.length+s.reserve)+" left · "+clock(s.wave):(night?"Dawn ":"Dusk ")+clock((night?cycle:day)-s.time)+" · Wave "+next
 const task=slot!=="practice"||s.carry||s.wave||s.paused?"":s.day===3&&s.time<day?
 (p.f&&get(s,"shelf").f===1?btn("shelf","Carry bookcase","Armchair"):
 !p.f&&p.bag.wood<2&&!s.craft&&!p.bag.slow_mat&&!s.items.some(i=>i.kind==="slow_mat")?btn("tree","Chop a tree","Axe"):
 !p.f&&p.bag.slow_mat?dist(p,get(s,"window"))<2?btn("mat","Place mat","Footprints"):btn("window","To the window","Star"):
 !p.f&&!s.craft&&!s.items.some(i=>i.kind==="slow_mat")?btn("craftMenu","Craft slow mat","Hammer"):""):
 night&&p.f?btn("bed","Sleep","Moon"):""
 const life='<div class="meter">'+ico("Heart")+'<i><u style="width:'+p.hp+'%"></u></i>'+p.hp+'</div><div class="meter">'+ico("Zap")+'<i><u style="width:'+p.energy+'%"></u></i>'+Math.ceil(p.energy)+'</div>'
 const h='<div class="stats pane">'+life+'<small>'+ico("Coins")+p.gold+' &nbsp; '+ico("House")+s.house+'</small></div><div class="time pane"><div>'+ico(night?"Moon":"Sun")+' Day '+s.day+' <span>·</span> '+(p.f?"Upstairs":home(p)?"Downstairs":"Bluebell Lane")+'</div><small>'+status+'</small></div>'+
 '<div class="menu">'+btn("menu","Menu","Menu")+square("map","Walk and map","Map")+'<small>'+saving+'</small></div>'+
 '<div class="side">'+square("plus","Zoom in","Plus")+square("minus","Zoom out","Minus")+square("swap","Switch art style","Palette")+'</div>'+
 '<div class="slot">'+(slot!=="practice"?btn("practice","Try Night 3","Moon"):s.time<day&&s.day===3?btn("dusk","Ready for dusk","Moon"):"")+'<small>'+(slot==="practice"?"Local practice":"Lantern Bend")+'</small></div>'+
 '<div class="bottom"><div class="hint">'+(task||hint)+'</div><div class="bar pane">'+quick.map(([id,name,i])=>btn(id,name,i)).join("")+'</div></div>'+
 '<div class="travel">'+(s.carry==="shelf"&&!p.f?btn("window","Barricade","Star","primary"):btn("stairs",p.f?"Downstairs":"Upstairs","House"))+'</div>'
 if(h!==html){
 const copy=document.createElement("div");copy.innerHTML=h
 if(!html)hud.innerHTML=h
 else Array.from(copy.children).forEach((el,i)=>{if(hud.children[i].innerHTML!==el.innerHTML)hud.children[i].innerHTML=el.innerHTML})
 html=h
 }
 const tags:string[]=[]
 function tag(q:Point,y:number,name:string){const c=view.screen(q,y);tags.push('<span style="left:'+c.x+'px;top:'+c.y+'px">'+name+'</span>')}
 if(s.carry&&ghost)tag(ghost,.2,"Place here · "+rot*90+"°")
 if(view.zoom<40){
 for(const u of s.units)if(view.actors.get(u.id)?.visible)tag(u,2,(u.hitAt&&u.hitAt-s.tick<13?"! ":"")+u.hp+" ♥")
 if(!p.f&&(s.wave||slot==="practice")){
 const gl=get(s,"window"),sh=get(s,"shelf")
 tag(gl,2.9,"★ Glass "+gl.hp+(sh.f===0?" · Shelf "+sh.hp:""))
 if(s.wave)tag(get(s,"back"),2.3,"Door "+get(s,"back").hp)
 }
 for(const m of view.items.values())if(m.visible&&m.userData.fallback)tag(m.position,1.4,"Missing model")
 }
 $("#labels").innerHTML=tags.join("")
}
function frame(t:number){
 const dt=Math.min(.5,(t-last)/1000);last=t
 const down=(...a:string[])=>+a.some(key=>keys.has(key))
 const dx=down("KeyD","ArrowRight")-down("KeyA","ArrowLeft"),dy=down("KeyS","ArrowDown")-down("KeyW","ArrowUp")
 if(dx||dy)view.focus=null
 if(!document.hidden&&!recovery){acc+=dt;while(acc>=1/T){g.tick({x:dx+dy,z:dy-dx,sprint:!!down("ShiftLeft","ShiftRight")});acc-=1/T;elapsed++}}
 events()
 if(g.changed||t-lastSave>5000&&saving!=="Saving"){g.changed=false;save()}
 view.ghost=ghost;view.rot=rot
 view.draw(s,dt,t)
 if(t-lastHUD>80){update();lastHUD=t}
 requestAnimationFrame(frame)
}
if(recovery)open("recovery");else if(s.paused)open("room")
if(import.meta.env.DEV)Object.assign(window,{lb:{g,view,cmd,save}})
requestAnimationFrame(frame)


