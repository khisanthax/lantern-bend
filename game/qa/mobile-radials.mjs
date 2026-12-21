import assert from "node:assert/strict"
import { chromium, webkit } from "playwright"
import { mkdirSync } from "node:fs"

const origin=process.env.LB_QA_ORIGIN||"http://127.0.0.1:5177"
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d{4,5}$/)
const mode=process.argv.includes("webkit")?"webkit":"chromium"
mkdirSync("evidence",{recursive:true})
const browser=await (mode==="webkit"?webkit:chromium).launch(mode==="webkit"?{}:{channel:"chrome"})
const center=async locator=>{
  const box=await locator.boundingBox();assert(box)
  return {x:box.x+box.width/2,y:box.y+box.height/2}
}
const step=async p=>p.waitForTimeout(350)
try{
  let context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  let p=await context.newPage()
  const errors=[]
  p.on("pageerror",e=>errors.push(e.message))
  await context.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
  await p.goto(origin)
  await p.waitForFunction(()=>window.lb?.view.items.size>0)
  let main=p.getByRole("button",{name:"Actions",exact:true})
  let equipment=p.getByRole("button",{name:/^Equipment ·/})
  let wheel=p.locator(".touch-wheel:not([hidden])")
  const action=key=>wheel.locator('[data-radial-action="'+key+'"]')
  const panel=key=>p.locator('aside[data-panel="'+key+'"]:not([hidden])')
  async function choose(launcher,key){await launcher.tap();await wheel.waitFor();await action(key).tap()}
  async function closePanel(){
    const close=p.locator('aside:not([hidden]) header [data-do="close"]')
    await close.waitFor()
    await close.tap()
    await p.locator("aside[hidden]").waitFor({state:"attached",timeout:5000})
  }
  await main.waitFor()
  assert.equal(await p.locator("#tools").isVisible(),false)
  assert.equal(await p.locator("#quest-tracker").isVisible(),false)
  for(const [key,screen] of [["bag","bag"],["craftMenu","craft"],["room","room"],["look","look"],["journal","journal"]]){
    await choose(main,key)
    if(key==="look"){
      const studio=p.locator("dialog.portrait-studio")
      await studio.getByRole("button",{name:"Back",exact:true}).tap()
      await studio.waitFor({state:"hidden"})
      continue
    }
    await panel(screen).waitFor()
    if(key==="bag"){await panel(screen).getByText(/My Gold/).waitFor();await panel(screen).getByText(/House Gold/).waitFor()}
    if(key==="room"){await panel(screen).locator('[data-do="move"]').first().tap();await panel("move").waitFor()}
    await closePanel()
  }
  await choose(main,"radial-camera")
  for(const key of ["homeView","plus","minus","swap","floor","block","center"])assert.equal(await action(key).count(),1)
  await action("plus").tap()
  const zoomed=await p.evaluate(()=>lb.view.zoom)
  await choose(main,"radial-camera");await action("minus").tap()
  assert(await p.evaluate(()=>lb.view.zoom)>zoomed)
  const art=await p.evaluate(()=>lb.view.style)
  await choose(main,"radial-camera");await action("swap").tap()
  await p.waitForFunction(art=>lb.view.style!==art,art)
  await choose(main,"radial-camera");await action("swap").tap()
  await choose(main,"radial-camera");await action("floor").tap()
  await p.waitForFunction(()=>lb.view.zoom===24)
  await choose(main,"radial-camera");await action("block").tap()
  await p.waitForFunction(()=>lb.view.zoom===123)
  await choose(main,"radial-camera");await action("center").tap()
  await p.waitForFunction(()=>lb.view.zoom<123)
  await choose(main,"radial-camera");await action("homeView").tap()
  await p.locator('#hud [data-do="map"]').tap()
  await p.locator('aside [data-do="nearby"]').tap()
  for(const key of ["floor","block","center"])assert.equal(await p.locator('aside [data-do="'+key+'"]').isVisible(),false)
  await closePanel()
  await equipment.tap()
  assert.equal(await wheel.locator(".wheel-options button").count(),10)
  assert(await wheel.locator(".wheel-options button").evaluateAll(buttons=>buttons.every(b=>b.getBoundingClientRect().width>=48&&b.getBoundingClientRect().height>=48)))
  await action("axe").tap()
  await p.waitForFunction(()=>lb.g.s.p.held==="axe")
  await equipment.tap();await action("bat").tap()
  await p.waitForFunction(()=>lb.g.s.p.held==="bat")
  await p.keyboard.press("Digit2")
  await p.waitForFunction(()=>lb.g.s.p.held==="axe")
  const assignments=await p.evaluate(()=>{lb.g.s.p.food=50;lb.g.s.p.water=50;return [...lb.g.s.work.quick]})
  for(let i=0;i<10;i++){
    await equipment.tap()
    const slot=wheel.locator(".wheel-options button").nth(i)
    assert.match(await slot.getAttribute("aria-label"),new RegExp("^Slot "+((i+1)%10)+" "))
    const key=assignments[i],available=key&&await p.evaluate(key=>lb.g.s.p.bag[key]>0,key)
    await slot.tap()
    if(!available||key==="raw_water"){await panel("bag").waitFor();await closePanel()}
    else if(["bat","axe","cup"].includes(key))await p.waitForFunction(key=>lb.g.s.p.held===key,key)
    else if(/sling|bow/.test(key))await p.waitForFunction(key=>lb.g.s.work.weapon===key,key)
  }
  assert.deepEqual(await p.evaluate(()=>lb.g.s.work.quick),assignments)
  await choose(equipment,"axe")
  await equipment.tap();await wheel.getByRole("button",{name:"Cancel radial menu"}).tap()
  assert.equal(await wheel.count(),0)
  await main.tap();await p.keyboard.press("Escape");assert.equal(await wheel.count(),0)
  await main.tap()
  const outside=await p.evaluate(()=>{
    const r=document.querySelector(".touch-wheel").getBoundingClientRect()
    for(let y=160;y<innerHeight-180;y+=30)for(let x=15;x<innerWidth-15;x+=30)
      if((x<r.left||x>r.right||y<r.top||y>r.bottom)&&document.elementFromPoint(x,y)?.tagName==="CANVAS")return {x,y}
  })
  assert(outside,"a gameplay tap outside the wheel exists")
  await p.touchscreen.tap(outside.x,outside.y)
  assert.equal(await wheel.count(),0)
  assert.equal(await p.locator("aside:not([hidden])").count(),0)
  await p.locator('#hud [data-do="menu"]').tap()
  await p.locator('aside [data-do="drawer5"]').tap()
  await p.locator('aside [data-do="drawer8"]').tap()
  await p.locator('aside [data-do="touchOpacity"]').tap()
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector("#touch-layer")).getPropertyValue("--idle-alpha").trim()),"0.25")
  await p.locator('aside [data-do="touchHUD"]').tap()
  await p.locator('aside [data-do="touchHUD"]').tap()
  await closePanel()
  assert.equal(await p.locator("#tools").isVisible(),true)
  await p.locator('#hud [data-do="menu"]').tap()
  await p.locator('aside [data-do="drawer5"]').tap()
  await p.locator('aside [data-do="drawer8"]').tap()
  await p.locator('aside [data-do="touchHUD"]').tap()
  await closePanel()
  await main.waitFor()

  // Disposable fixture at an open clearing isolates real pointer travel from
  // furniture collision. Movement and combat input still use the actual UI.
  await p.evaluate(()=>{Object.assign(lb.g.s.p,{x:50,z:90,f:0,path:[],intent:""});lb.g.s.units=[];lb.g.s.work.groups=[];lb.view.init=true})
  const stick=p.locator("#stick")
  const at=await center(stick),size=(await stick.boundingBox()).width
  const pos=()=>p.evaluate(()=>({x:lb.g.s.p.x,z:lb.g.s.p.z}))
  const moved=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  if(mode==="chromium"){
    const cdp=await context.newCDPSession(p)
    const touch=(type,points)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points})
    await touch("touchStart",[{id:1,...at}])
    const initial=await pos()
    await touch("touchMove",[{id:1,x:at.x+size*.34*.10,y:at.y}])
    await step(p)
    assert(moved(initial,await pos())>.008,"10% travel responds beyond the new dead zone")
    const far={id:1,x:350,y:350}
    await touch("touchMove",[far])
    const before=await pos();await p.waitForTimeout(550)
    assert(moved(before,await pos())>.3,"pointer crossing joystick bounds keeps moving")
    await p.evaluate(()=>window.dispatchEvent(new Event("resize")))
    const resize=await pos();await step(p)
    assert(moved(resize,await pos())>.15,"browser viewport resize must not cancel held joystick")
    const attack=await center(p.locator("#combat-controls .attack"))
    const jump=await center(p.locator("#combat-controls .jump-action"))
    const camera={id:4,x:245,y:240}
    await touch("touchStart",[far,{id:2,...attack}])
    await p.waitForFunction(()=>lb.g.s.p.cool>0)
    await touch("touchStart",[far,{id:2,...attack},{id:3,...jump}])
    await p.waitForFunction(()=>!!lb.g.s.p.jump)
    const yaw=await p.evaluate(()=>lb.view.yaw)
    await touch("touchStart",[far,{id:2,...attack},{id:3,...jump},camera])
    await touch("touchMove",[far,{id:2,...attack},{id:3,...jump},{...camera,x:camera.x-40}])
    await p.waitForFunction(yaw=>Math.abs(lb.view.yaw-yaw)>.05,yaw)
    await touch("touchEnd",[])
    await p.waitForTimeout(1100)
    const stopped=await pos();await step(p);assert(moved(stopped,await pos())<.05,"release stops movement")
    await touch("touchStart",[{id:1,...at}]);await touch("touchMove",[far])
    await touch("touchCancel",[]);await p.waitForTimeout(200)
    const cancelled=await pos();await step(p);assert(moved(cancelled,await pos())<.05,"cancel stops movement")
    await touch("touchStart",[{id:1,...at}]);await touch("touchMove",[far])
    await p.evaluate(()=>window.dispatchEvent(new Event("blur")))
    await touch("touchEnd",[])
    const blurred=await pos();await step(p);assert(moved(blurred,await pos())<.05,"focus loss stops movement")
    await cdp.detach()
    // Use a fresh touch context after multi-touch cancellation so that the
    // browser's synthetic compatibility-click state cannot affect the next test.
    await context.close()
    context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    await context.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
    p=await context.newPage()
    p.on("pageerror",e=>errors.push(e.message))
    await p.goto(origin);await p.waitForFunction(()=>window.lb?.view.items.size>0)
    main=p.getByRole("button",{name:"Actions",exact:true});equipment=p.getByRole("button",{name:/^Equipment ·/});wheel=p.locator(".touch-wheel:not([hidden])")
    await main.waitFor()
    const gestures=await context.newCDPSession(p)
    const slide=(type,points)=>gestures.send("Input.dispatchTouchEvent",{type,touchPoints:points})
    // Hold the launcher, slide to a target and release. Center hold cancels.
    const launch=await center(main)
    await slide("touchStart",[{id:5,...launch}]);await wheel.waitFor()
    const bag=await center(action("bag"))
    await slide("touchMove",[{id:5,...bag}]);await slide("touchEnd",[])
    await panel("bag").waitFor();await p.waitForTimeout(200);await closePanel()
    await slide("touchStart",[{id:5,...launch}]);await p.waitForTimeout(350);await slide("touchEnd",[])
    assert.equal(await wheel.count(),0)
    await gestures.detach()
  }else{
    // WebKit Windows simulates touch activation and pointer capture via mouse;
    // it does not expose Chromium's native multitouch dispatch API.
    await p.mouse.move(at.x,at.y);await p.mouse.down()
    await p.mouse.move(350,350);const before=await pos();await p.waitForTimeout(500)
    assert(moved(before,await pos())>.15)
    await p.mouse.up();await p.waitForTimeout(200)
    const stopped=await pos();await step(p);assert(moved(stopped,await pos())<.05)
  }
  console.log(mode,"radial actions, keyboard, preferences and pointer tests passed")
  await p.locator('#hud [data-do="menu"]').tap()
  await p.locator('aside [data-do="drawer2"]').tap()
  await p.locator('aside [data-do="drawer4"]').tap()
  await p.locator('aside [data-do="practice"]').tap()
  await p.waitForFunction(()=>lb.g.s.slot==="practice")
  if(await panel("room").isVisible())await closePanel()
  const primary=p.locator(".touch-primary button")
  await primary.filter({hasText:/Carry/}).tap()
  await p.evaluate(()=>{const g=lb.g;for(let i=0;i<900&&g.s.p.path.length;i++)g.tick()})
  await p.waitForFunction(()=>lb.g.s.carry==="shelf")
  const furniture=p.getByRole("button",{name:"Furniture actions"})
  await choose(furniture,"rotate")
  await choose(furniture,"cancel")
  await p.waitForFunction(()=>!lb.g.s.carry)
  await primary.filter({hasText:/Carry/}).tap()
  await p.evaluate(()=>{const g=lb.g;for(let i=0;i<900&&g.s.p.path.length;i++)g.tick()})
  await p.waitForFunction(()=>lb.g.s.carry==="shelf")
  await furniture.tap()
  await wheel.getByRole("button",{name:"Downstairs"}).tap()
  await p.evaluate(()=>{const g=lb.g;for(let i=0;i<900&&(g.s.p.path.length||g.s.p.stair);i++)g.tick()})
  await p.waitForFunction(()=>lb.g.s.p.f===0&&!lb.g.s.p.stair)
  // The accelerated stair ticks finish before the next HUD refresh.
  await p.locator('.travel [data-do="barricade"]').first().waitFor({state:"attached"})
  await choose(furniture,"barricade")
  await p.evaluate(()=>{const g=lb.g;for(let i=0;i<900&&g.s.p.path.length;i++)g.tick()})
  assert(await p.evaluate(()=>{
    const notice=document.querySelector("#toast")
    return notice.hidden||notice.classList.contains("reason")||notice.getBoundingClientRect().top<innerHeight*.3
  }),"Placement feedback must stay in the compact top rail")
  await p.screenshot({path:`evidence/radial-placement-${mode}.png`})
  await primary.filter({hasText:"Place"}).tap()
  await p.waitForFunction(()=>!lb.g.s.carry&&lb.g.s.items.find(i=>i.id==="shelf").f===0)
  const previousHP=await p.evaluate(()=>{const i=lb.g.s.items.find(i=>i.id==="shelf");i.hp-=100;lb.g.s.p.bag.wood=2;return i.hp})
  await primary.filter({hasText:"Repair"}).tap()
  await p.waitForFunction(hp=>lb.g.s.items.find(i=>i.id==="shelf").hp>hp,previousHP)
  console.log(mode,"actual furniture move, rotate, cancel, carry, barricade, place and repair verified")
  for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024]]){
    await p.setViewportSize({width,height})
    await main.waitFor()
    await p.screenshot({path:`evidence/radial-${mode}-${width}x${height}.png`})
    await equipment.tap()
    assert.equal(await wheel.locator(".wheel-options button").count(),10)
    assert(await wheel.locator(".wheel-options button").evaluateAll(buttons=>buttons.every(b=>{
      const r=b.getBoundingClientRect();return r.width>=48&&r.height>=48&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
    })))
    assert(await wheel.evaluate(el=>{
      const a=el.getBoundingClientRect()
      return Array.from(document.querySelectorAll("#stick,#combat-controls button")).every(button=>{
        const b=button.getBoundingClientRect()
        return !b.width||a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom
      })
    }),"Open equipment wheel leaves movement and combat controls accessible")
    await p.screenshot({path:`evidence/radial-equipment-${mode}-${width}x${height}.png`})
    await wheel.getByRole("button",{name:"Cancel radial menu"}).tap()
  }
  await p.setViewportSize({width:1280,height:800})
  await p.locator("#touch-layer").waitFor({state:"hidden"})
  await p.locator("#tools").waitFor()
  assert.deepEqual(errors,[])
  console.log(mode,"radial menus, opacity and fallback, keyboard equipment, pointer travel and adaptive screen layouts passed")
  await context.close()
}finally{await browser.close()}
