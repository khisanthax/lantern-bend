import "./radial-controls.css"

export function automaticRadial(touch: boolean, agent: string, platform: string, points: number, screenWidth: number, screenHeight: number) {
  if (!touch) return false
  if (/iPad|Tablet|Kindle|Silk/i.test(agent) || platform === "MacIntel" && points > 1) return false
  if (/Android/i.test(agent)) return /Mobile/i.test(agent)
  if (/iPhone|iPod|Windows Phone/i.test(agent)) return true
  return Math.min(screenWidth, screenHeight) < 600 && !/Windows|Macintosh|Linux x86/i.test(agent)
}
function phoneDefault() {
  return automaticRadial(matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0,navigator.userAgent,navigator.platform,navigator.maxTouchPoints,screen.width,screen.height)
}
type Wheel = "main" | "equipment" | "context" | "camera"
const modes = ["Automatic", "Radial", "Standard"] as const
const opacities = [15, 25, 40] as const
type Model = {
  hidden: boolean
  carrying: boolean
  main: string
  equipment: string
  equipped: string
  equippedTitle: string
  protectedPoints: {x:number;y:number}[]
  context: string
  camera: string
  primary: string
  progress: string
}

function actions(markup: string) {
  const template = document.createElement("template")
  template.innerHTML = markup
  return Array.from(template.content.querySelectorAll("button")).map(button => {
    button.dataset.radialAction = button.dataset.do
    delete button.dataset.do
    return button
  })
}

export function radialControls(key: string, dispatch: (action: string) => void, glyphs: Record<"main"|"equipment"|"context"|"furniture"|"close", string>) {
  let mode = modes.includes(localStorage[key+"touchHUD"] as typeof modes[number]) ? localStorage[key+"touchHUD"] as typeof modes[number] : "Automatic"
  let opacity = opacities.includes(Number(localStorage[key+"touchOpacity"]) as typeof opacities[number]) ? Number(localStorage[key+"touchOpacity"]) : 15
  const root=document.createElement("div")
  root.id="touch-layer"
  root.innerHTML=`<div class="touch-launchers">
    <button type="button" class="touch-launch" data-wheel="main" data-stage="idle" aria-label="Actions" aria-expanded="false">${glyphs.main}</button>
    <button type="button" class="touch-launch equipped-launch" data-wheel="equipment" data-stage="idle" aria-label="Equipment" aria-expanded="false">${glyphs.equipment}</button>
  </div><div class="touch-context"><div class="touch-progress"></div><div class="touch-primary"></div>
    <button type="button" class="touch-launch secondary-launch" data-wheel="context" data-stage="idle" aria-label="More actions" aria-expanded="false">${glyphs.context}</button>
  </div><div class="touch-wheel" role="group" aria-label="Actions" hidden>
    <button type="button" class="wheel-center" aria-label="Cancel radial menu">${glyphs.close}</button>
    <div class="wheel-options"></div>
  </div>`
  document.body.append(root)
  const wheel=root.querySelector<HTMLElement>(".touch-wheel")!
  const options=root.querySelector<HTMLElement>(".wheel-options")!
  const center=root.querySelector<HTMLButtonElement>(".wheel-center")!
  const launchers=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-wheel]"))
  const main=launchers[0], equipped=launchers[1], secondary=launchers[2]
  const primary=root.querySelector<HTMLElement>(".touch-primary")!
  const progress=root.querySelector<HTMLElement>(".touch-progress")!
  let model:Model={hidden:true,carrying:false,main:"",equipment:"",equipped:"",equippedTitle:"Equipment",protectedPoints:[],context:"",camera:"",primary:"",progress:""}
  let expanded:Wheel|undefined, opener:HTMLButtonElement|undefined, pointer:number|undefined
  let started=0, x=0, y=0, slid=false, highlighted:HTMLButtonElement|undefined
  let suppress:number|undefined
  const cache=new Map<HTMLElement,string>()
  function markup(element:HTMLElement,value:string){
    if(cache.get(element)===value)return
    cache.set(element,value)
    element.innerHTML=value
  }
  function paintMode(){
    const compact=mode==="Radial"||(mode==="Automatic"&&phoneDefault())
    document.body.classList.toggle("mobile-radial",compact)
    if(root.hidden!==(!compact||model.hidden))root.hidden=!compact||model.hidden
    root.style.setProperty("--idle-alpha",String(opacity/100))
    document.body.style.setProperty("--idle-alpha",String(opacity/100))
    if(root.hidden)close()
  }
  function select(button?:HTMLButtonElement){
    if(highlighted!==button){
      highlighted?.classList.remove("wheel-selected")
      highlighted=button
      highlighted?.classList.add("wheel-selected")
    }
  }
  function close(restoreFocus=false){
    const previous=opener, captured=pointer
    pointer=undefined
    if(previous&&captured!==undefined&&previous.hasPointerCapture(captured))previous.releasePointerCapture(captured)
    previous?.setAttribute("aria-expanded","false")
    if(previous)previous.dataset.stage="idle"
    expanded=undefined;opener=undefined
    select()
    wheel.hidden=true
    if(restoreFocus)previous?.focus({preventScroll:true})
  }
  function show(kind:Wheel,source:HTMLButtonElement){
    if(model.hidden||root.hidden)return
    if(opener&&opener!==source)opener.setAttribute("aria-expanded","false")
    expanded=kind;opener=source
    opener.setAttribute("aria-expanded","true")
    opener.dataset.stage="expanded"
    const names={main:model.carrying?"Furniture":"Actions",equipment:"Equipment",context:"More actions",camera:"Camera"}
    wheel.setAttribute("aria-label",names[kind])
    const buttons=actions(model[kind])
    options.replaceChildren(...buttons)
    const bounds=root.getBoundingClientRect(),rect=source.getBoundingClientRect()
    const size=Math.min(model.carrying||bounds.height<=460?240:bounds.width<400?250:280,bounds.width-12,bounds.height-12)
    const radius=size/2-29
    let cx=Math.max(size/2+6,Math.min(bounds.width-size/2-6,rect.left+rect.width/2-bounds.left))
    // Open away from the player and movement deck, anchored near the launcher.
    let cy=Math.max(size/2+6,Math.min(bounds.height-size/2-6,rect.top+rect.height/2-bounds.top-size/2))
    const margin=size/2+6
    const points=model.protectedPoints.filter(point=>point.x>=0&&point.y>=0)
    const controls=Array.from(document.querySelectorAll<HTMLElement>("#stick,#combat-controls button,.touch-primary button")).map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0)
    const clearance=(x:number,y:number)=>{
      const px=x+bounds.left,py=y+bounds.top
      const playerDistances=points.map(point=>Math.hypot(px-point.x,py-point.y)-25)
      const controlDistances=controls.map(r=>Math.hypot(Math.max(r.left-px,0,px-r.right),Math.max(r.top-py,0,py-r.bottom)))
      return Math.min(...playerDistances,...controlDistances,Infinity)
    }
    if(clearance(cx,cy)<margin){
      const candidates=[[cx,cy],[margin,margin],[bounds.width-margin,margin],[margin,bounds.height-margin],[bounds.width-margin,bounds.height-margin],[bounds.width/2,margin]]
      const safe=candidates.filter(([x,y])=>clearance(x,y)>=margin)
      const best=safe.length?safe.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy))[0]:candidates.sort((a,b)=>clearance(b[0],b[1])-clearance(a[0],a[1]))[0]
      ;[cx,cy]=best
    }
    wheel.style.width=wheel.style.height=size+"px"
    wheel.style.left=cx-size/2+"px";wheel.style.top=cy-size/2+"px"
    wheel.classList.toggle("wheel-list",size<235)
    for(const [i,button] of buttons.entries()){
      const angle=i*Math.PI*2/buttons.length-Math.PI/2
      button.style.setProperty("--wheel-x",Math.cos(angle)*radius+"px")
      button.style.setProperty("--wheel-y",Math.sin(angle)*radius+"px")
    }
    wheel.hidden=false
    wheel.dataset.stage="expanded"
  }
  function choose(button:HTMLButtonElement){
    if(button.disabled)return
    const action=button.dataset.radialAction
    if(action==="radial-camera"&&opener){show("camera",opener);return}
    if(!action)return
    close()
    dispatch(action)
  }
  function at(clientX:number,clientY:number){
    const button=document.elementFromPoint(clientX,clientY)?.closest<HTMLButtonElement>("button[data-radial-action]")
    return button&&!button.disabled&&options.contains(button)?button:undefined
  }
  for(const launcher of launchers){
    launcher.addEventListener("pointerdown",e=>{
      if(e.button!==0||pointer!==undefined)return
      e.preventDefault();e.stopPropagation()
      const kind=launcher.dataset.wheel as Wheel
      if(expanded===kind){close();return}
      show(kind,launcher)
      pointer=e.pointerId;started=performance.now();x=e.clientX;y=e.clientY;slid=false
      launcher.dataset.stage="active"
      wheel.dataset.stage="active"
      launcher.setPointerCapture(e.pointerId)
    })
    launcher.addEventListener("pointermove",e=>{
      if(pointer!==e.pointerId)return
      e.preventDefault()
      if(Math.hypot(e.clientX-x,e.clientY-y)>8)slid=true
      launcher.dataset.stage="expanded"
      wheel.dataset.stage="expanded"
      select(at(e.clientX,e.clientY))
    })
    launcher.addEventListener("pointerup",e=>{
      if(pointer!==e.pointerId)return
      e.preventDefault();e.stopPropagation()
      const hit=at(e.clientX,e.clientY),held=performance.now()-started>=250
      pointer=undefined
      if(launcher.hasPointerCapture(e.pointerId))launcher.releasePointerCapture(e.pointerId)
      launcher.dataset.stage="expanded";select()
      wheel.dataset.stage="expanded"
      if(hit)choose(hit)
      else if(slid||held)close()
    })
    launcher.addEventListener("pointercancel",e=>{if(pointer===e.pointerId)close()})
    launcher.addEventListener("lostpointercapture",e=>{if(pointer===e.pointerId)close()})
    launcher.addEventListener("click",e=>{
      e.preventDefault();e.stopPropagation()
      if(e.detail===0&&!root.hidden&&!model.hidden){
        if(expanded===launcher.dataset.wheel)close(true)
        else{show(launcher.dataset.wheel as Wheel,launcher);center.focus()}
      }
    })
  }
  options.addEventListener("click",e=>{
    e.stopPropagation()
    const chosen=(e.target as Element).closest<HTMLButtonElement>("button[data-radial-action]")
    if(chosen)choose(chosen)
  })
  center.onclick=e=>{e.stopPropagation();close(true)}
  primary.onclick=e=>{
    const chosen=(e.target as Element).closest<HTMLButtonElement>("button[data-radial-action]")
    if(chosen){e.stopPropagation();choose(chosen)}
  }
  window.addEventListener("pointerdown",e=>{
    if(root.hidden||model.hidden){if(expanded)close();return}
    if(!expanded||root.contains(e.target as Node))return
    close()
    if((e.target as Element).closest("#stick,#combat-controls"))return
    suppress=e.pointerId
    e.preventDefault();e.stopImmediatePropagation()
    window.setTimeout(()=>{if(suppress===e.pointerId)suppress=undefined},600)
  },true)
  window.addEventListener("click",e=>{
    if(suppress!==undefined&&(e as PointerEvent).pointerId===suppress){
      suppress=undefined;e.preventDefault();e.stopImmediatePropagation()
    }
  },true)
  window.addEventListener("keydown",e=>{
    if(expanded&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close(true)}
  },true)
  window.addEventListener("blur",()=>close())
  window.addEventListener("resize",()=>{close();paintMode()})
  document.addEventListener("visibilitychange",()=>{if(document.hidden)close()})
  paintMode()
  return {
    update(next:Model){
      const changedVisibility=next.hidden!==model.hidden
      if(model.carrying!==next.carrying||changedVisibility)close()
      model=next
      if(changedVisibility)paintMode()
      root.classList.toggle("placing",model.carrying)
      markup(main,model.carrying?glyphs.furniture:glyphs.main)
      const label=model.carrying?"Furniture actions":"Actions"
      if(main.getAttribute("aria-label")!==label)main.setAttribute("aria-label",label)
      markup(equipped,model.equipped||glyphs.equipment)
      if(equipped.getAttribute("aria-label")!==model.equippedTitle)equipped.setAttribute("aria-label",model.equippedTitle)
      if(cache.get(primary)!==model.primary){cache.set(primary,model.primary);primary.replaceChildren(...actions(model.primary))}
      markup(progress,model.progress)
      if(secondary.hidden!==!model.context)secondary.hidden=!model.context
    },
    get enabled(){return mode==="Radial"||mode==="Automatic"&&phoneDefault()},
    get mode(){return mode},
    get opacity(){return opacity+"%"},
    cycleMode(){mode=modes[(modes.indexOf(mode)+1)%modes.length];localStorage[key+"touchHUD"]=mode;paintMode()},
    setOpacity(n:number){if(opacities.some(v=>v===n)){opacity=n;localStorage[key+"touchOpacity"]=String(n);paintMode()}},
    cycleOpacity(){opacity=opacities[(opacities.indexOf(opacity as typeof opacities[number])+1)%opacities.length];localStorage[key+"touchOpacity"]=String(opacity);paintMode()},
  }
}
