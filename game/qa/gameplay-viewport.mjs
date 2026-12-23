import {chromium,webkit,devices} from "playwright"
import assert from "node:assert/strict"
const wk=process.argv.includes("webkit"),browser=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
const origin=process.env.LB_VIEWPORT_URL||"http://127.0.0.1:5229/"
const names=wk?["iPad Safari","iPad Home Screen"]:["Android Chrome","Desktop Chrome"]
try{
 for(const name of names){
  const mobile=!name.includes("Desktop")
  const descriptor=wk?devices["iPad (gen 7) landscape"]:devices["Pixel 7"]
  const p=await browser.newPage(mobile?{...descriptor,viewport:wk?{width:1024,height:768}:{width:393,height:851}}:{viewport:{width:1366,height:768}})
  await p.addInitScript(standalone=>{
    sessionStorage.setItem("lb-opening-v2","seen")
    if(standalone)Object.defineProperty(navigator,"standalone",{get:()=>true})
  },name.includes("Home Screen"))
  const errors=[];p.on("pageerror",e=>errors.push(e.message))
  await p.goto(origin)
  await p.waitForFunction(()=>window.lb&&!lb.view.init&&document.documentElement.classList.contains("gameplay-active"))
  const state=()=>p.evaluate(()=>({scale:visualViewport.scale,zoom:lb.view.zoom,x:lb.g.s.p.x,z:lb.g.s.p.z,pitch:lb.view.pitch,yaw:lb.view.yaw,cool:lb.g.s.p.cool,jump:!!lb.g.s.p.jump}))
  const pose=await state()
  const button=id=>p.locator('[data-do="'+id+'"]:visible').first()
  const center=selector=>p.locator(selector).first().evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})
  const bounds=()=>p.evaluate(()=>[...document.querySelectorAll("#stick,.attack,.jump-action,#tools button,#touch-layer .touch-launch")].filter(e=>e.getBoundingClientRect().width&&getComputedStyle(e).visibility!=="hidden").map(e=>{const r=e.getBoundingClientRect(),v=visualViewport;return {visible:r.left>=v.offsetLeft-2&&r.top>=v.offsetTop-2&&r.right<=v.offsetLeft+v.width+2&&r.bottom<=v.offsetTop+v.height+2,name:e.getAttribute("aria-label")}}))
  if(mobile){
   assert.match(await p.locator('meta[name="viewport"]').getAttribute("content"),/maximum-scale=1/)
   const point=await center("#stick")
   const width=await p.evaluate(()=>innerWidth)
   const touches=[{id:1,x:point.x,y:point.y},{id:2,x:width*.42,y:220},{id:3,x:width*.67,y:220}]
   if(!wk){
    const cdp=await p.context().newCDPSession(p)
    const send=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints})
    await send("touchStart",touches)
    await send("touchMove",[{...touches[0],x:point.x+58},{...touches[1],x:width*.34},{...touches[2],x:width*.76}])
    await p.waitForTimeout(600)
    await send("touchEnd",[])
    const after=await state()
    assert.equal(after.scale,1)
    assert(Math.abs(after.zoom-pose.zoom)>0.1)
    assert(Math.hypot(after.x-pose.x,after.z-pose.z)>.1)
    // Two quick native taps on Attack must not magnify the page.
    const attackPoint=await center(".attack")
    for(let i=0;i<2;i++){
      await send("touchStart",[{id:8,...attackPoint}])
      await send("touchEnd",[])
      await p.waitForTimeout(80)
    }
    await p.waitForTimeout(300)
    assert.equal((await state()).scale,1)
    await cdp.send("Input.synthesizePinchGesture",{x:width*.5,y:200,scaleFactor:1.6,gestureSourceType:"touch"})
    assert.equal((await state()).scale,1)
    await p.waitForTimeout(850)
    const attack=await center(".attack"),jump=await center(".jump-action")
    await send("touchStart",[{id:1,...point},{id:4,...attack},{id:5,...jump}])
    await send("touchMove",[{id:1,x:point.x+55,y:point.y},{id:4,...attack},{id:5,...jump}])
    await p.waitForFunction(()=>lb.g.s.p.jump&&lb.g.s.p.cool>0,{},{timeout:3000})
    await p.waitForTimeout(100);await send("touchEnd",[])
    assert.equal((await state()).scale,1)
    await p.waitForTimeout(700)
    const stop=await state()
    await p.waitForTimeout(400)
    const stopped=await state()
    assert(Math.hypot(stop.x-stopped.x,stop.z-stopped.z)<.05)
   }else{
    // WebKit automation cannot originate native multi-contact input.
    // Simulate Pointer Events with explicit synthetic capture stubs.
    await p.evaluate(({touches,width,point})=>{
      for(const el of [document.querySelector("canvas"),document.querySelector("#stick")]){
        el.setPointerCapture=()=>{};el.hasPointerCapture=()=>false
      }
      const stick=document.querySelector("#stick"),canvas=document.querySelector("canvas")
      const fire=(el,type,t)=>el.dispatchEvent(new PointerEvent(type,{pointerId:t.id,clientX:t.x,clientY:t.y,pointerType:"touch",button:0,bubbles:true,cancelable:true}))
      touches.forEach((t,i)=>fire(i?canvas:stick,"pointerdown",t))
      fire(stick,"pointermove",{id:1,x:point.x+55,y:point.y})
      fire(canvas,"pointermove",{id:2,x:width*.34,y:220})
      fire(canvas,"pointermove",{id:3,x:width*.76,y:220})
    },{touches,width,point})
    await p.waitForTimeout(600)
    await p.evaluate(touches=>{
      for(const t of touches)document.querySelector(t.id===1?"#stick":"canvas").dispatchEvent(new PointerEvent("pointerup",{pointerId:t.id,pointerType:"touch",bubbles:true,cancelable:true}))
      const gesture=new Event("gesturestart",{bubbles:true,cancelable:true})
      document.querySelector("canvas").dispatchEvent(gesture)
      if(!gesture.defaultPrevented)throw Error("Safari gesture not cancelled")
    },touches)
    const after=await state()
    assert(Math.abs(after.zoom-pose.zoom)>.1)
    assert(Math.hypot(after.x-pose.x,after.z-pose.z)>.1)
    assert.equal(after.scale,1)
   }
   assert((await bounds()).every(x=>x.visible),JSON.stringify(await bounds()))
   const size=p.viewportSize();await p.setViewportSize({width:size.height,height:size.width})
   await p.waitForTimeout(300)
   assert((await bounds()).every(x=>x.visible),JSON.stringify(await bounds()))
   await button("menu").click()
   await p.waitForFunction(()=>!document.documentElement.classList.contains("gameplay-active"))
   assert(!/maximum-scale/.test(await p.locator('meta[name="viewport"]').getAttribute("content")))
   const notBlocked=await p.evaluate(()=>{const e=new Event("gesturestart",{cancelable:true,bubbles:true});document.querySelector("aside").dispatchEvent(e);return !e.defaultPrevented})
   assert(notBlocked)
   if(!wk){
     const cdp=await p.context().newCDPSession(p)
     await cdp.send("Emulation.setPageScaleFactor",{pageScaleFactor:1.6})
     await p.waitForTimeout(250)
     assert((await state()).scale>1.2)
     await p.keyboard.press("Escape")
     await p.waitForFunction(()=>document.documentElement.classList.contains("gameplay-active"))
     await p.waitForTimeout(350)
     assert((await bounds()).every(x=>x.visible),JSON.stringify(await bounds()))
   }else{
    await button("close").click()
    await p.waitForFunction(()=>document.documentElement.classList.contains("gameplay-active"))
    // Simulate a magnified visual viewport for Safari's fallback. This is
    // geometry evidence, not physical iOS page-scale behaviour.
    await p.evaluate(()=>{
      const v=visualViewport
      const values={scale:1.6,offsetLeft:50,offsetTop:35,width:innerWidth/1.6,height:innerHeight/1.6}
      for(const [key,value] of Object.entries(values))Object.defineProperty(v,key,{configurable:true,get:()=>value})
      v.dispatchEvent(new Event("resize"))
    })
    assert(await p.locator("body").evaluate(e=>e.classList.contains("gameplay-magnified")))
    const recovered=await p.evaluate(async()=>{
      const {canvasPoint}=await import("/src/gameplay-viewport.ts")
      const canvas=document.querySelector("canvas"),rect=canvas.getBoundingClientRect()
      const point=canvasPoint(canvas,rect.left+rect.width*.3,rect.top+rect.height*.7)
      const stick=document.querySelector("#stick"),r=stick.getBoundingClientRect()
      const x=r.left+r.width/2,y=r.top+r.height/2
      const fire=(type,clientX)=>stick.dispatchEvent(new PointerEvent(type,{pointerId:77,clientX,clientY:y,pointerType:"touch",button:0,bubbles:true,cancelable:true}))
      fire("pointerdown",x);fire("pointermove",x+r.width*.34)
      const translate=new DOMMatrix(getComputedStyle(stick.firstElementChild).transform).m41
      return {point,translate,radius:stick.offsetWidth*.34,width:innerWidth,height:innerHeight}
    })
    assert(Math.abs(recovered.point.x-recovered.width*.3)<.1)
    assert(Math.abs(recovered.point.y-recovered.height*.7)<.1)
    assert(Math.abs(recovered.translate-recovered.radius)<1)
    await p.waitForTimeout(250)
    await p.evaluate(()=>document.querySelector("#stick").dispatchEvent(new PointerEvent("pointerup",{pointerId:77,bubbles:true,cancelable:true})))
    assert((await bounds()).every(x=>x.visible),JSON.stringify(await bounds()))
    await p.evaluate(()=>{
      for(const key of ["scale","offsetLeft","offsetTop","width","height"])delete visualViewport[key]
      visualViewport.dispatchEvent(new Event("resize"))
    })
    assert(!await p.locator("body").evaluate(e=>e.classList.contains("gameplay-magnified")))
   }
  }else{
   assert(!/maximum-scale/.test(await p.locator('meta[name="viewport"]').getAttribute("content")))
   await p.mouse.move(600,350);await p.mouse.wheel(0,120)
   await p.waitForFunction(z=>lb.view.zoom!==z,pose.zoom)
   await button("menu").click();await p.waitForFunction(()=>!document.documentElement.classList.contains("gameplay-active"))
  }
  await p.screenshot({path:".work/viewport-"+name.replaceAll(" ","-")+".png"})
  assert.deepEqual(errors,[])
  console.log(name,"PASS",mobile?"gesture, joystick, camera zoom, viewport edges, orientation and menu accessibility":"mouse wheel and menu")
  await p.close()
 }
}finally{await browser.close()}
