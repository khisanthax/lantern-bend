import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {mkdirSync} from 'node:fs'
const mode=process.argv[2]||'chrome'
const b=await (mode==='webkit'?webkit.launch():chromium.launch({channel:mode}))
const origin='http://127.0.0.1:52783'
try{
  const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:mode==='webkit'?2:1})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Shader'))errors.push(m.text())})
  await p.goto(origin);await p.waitForFunction(()=>window.lb&&!lb.view.init)
  mkdirSync('evidence',{recursive:true})
  const button=a=>p.locator('[data-do="'+a+'"]').first()
  for(const [width,height] of [[1366,768],[1024,768],[844,390],[667,375],[390,844],[320,568]]){
    await p.setViewportSize({width,height})
    let rects=await p.evaluate(()=>Object.fromEntries(['.jump-action','.attack','#stick','#quest-tracker','#tools'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return [s,{x:r.x,y:r.y,w:r.width,h:r.height,visible:!!r.width&&!!r.height&&getComputedStyle(e).display!=='none'}]})))
    const j=rects['.jump-action'],a=rects['.attack'];assert(j.w>=48&&j.h>=48);assert(j.x>=0&&j.y>=0&&j.x+j.w<=width&&j.y+j.h<=height)
    const overlap=(x,y)=>y.visible&&x.x<y.x+y.w&&x.x+x.w>y.x&&x.y<y.y+y.h&&x.y+x.h>y.y
    for(const s of ['.attack','#stick','#quest-tracker','#tools'])assert(!overlap(j,rects[s]),JSON.stringify({width,height,s,rects}))
    console.log('layout',width,height,JSON.stringify(j))
  }
  await p.setViewportSize({width:1024,height:768})
  await p.keyboard.press('Space');await p.waitForFunction(()=>lb.g.s.p.jump?.age>=1)
  await p.keyboard.press('Space');await p.waitForFunction(()=>lb.g.s.p.jump?.launches===2)
  await p.waitForFunction(()=>!lb.g.s.p.jump)
  await button('jump').tap();await p.waitForFunction(()=>lb.g.s.p.jump)
  await p.waitForFunction(()=>!lb.g.s.p.jump)
  await p.keyboard.down('Space');await p.waitForFunction(()=>lb.g.s.p.jump);await p.waitForFunction(()=>!lb.g.s.p.jump);await p.waitForTimeout(500);assert(!await p.evaluate(()=>lb.g.s.p.jump));await p.keyboard.up('Space')
  await p.evaluate(async()=>{const {fresh}=await import('/src/sim.ts');const s=fresh('normal');Object.assign(s.p,{x:0,z:-30,f:0});Object.assign(lb.g.s,s);lb.view.init=true})
  if(mode!=='webkit'){
    const session=await p.context().newCDPSession(p),rect=async sel=>p.locator(sel).boundingBox(),stick=await rect('#stick'),jump=await rect('.jump-action'),attack=await rect('.attack')
    const center=(r,id,dx=0)=>({x:r.x+r.width/2+dx,y:r.y+r.height/2,id})
    const move=center(stick,1,stick.width*.31),leap=center(jump,2),hit=center(attack,3),before=await p.evaluate(()=>({x:lb.g.s.p.x,z:lb.g.s.p.z}))
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[move]);await send('touchStart',[move,leap]);await send('touchStart',[move,leap,hit]);await p.waitForFunction(()=>lb.g.s.p.jump&&lb.g.s.p.cool>0);await p.waitForTimeout(120)
    assert(await p.evaluate(before=>Math.hypot(lb.g.s.p.x-before.x,lb.g.s.p.z-before.z)>.1,before))
    await send('touchCancel',[]);await p.waitForFunction(()=>!lb.g.s.p.jump);const stopped=await p.evaluate(()=>({x:lb.g.s.p.x,z:lb.g.s.p.z}));await p.waitForTimeout(300);assert.deepEqual(await p.evaluate(()=>({x:lb.g.s.p.x,z:lb.g.s.p.z})),stopped)
    console.log('Simultaneous joystick, jump, attack and touch cancellation passed')
  }
  await button('homeView').click();await p.mouse.move(600,450);await p.mouse.down();await p.mouse.move(600,290,{steps:12});await p.mouse.up();await p.waitForFunction(()=>lb.view.pitch<.2);await button('homeView').click();await p.waitForFunction(()=>lb.view.camera.type==='OrthographicCamera')
  for(const [room,f,x,z] of [['bedroom',1,-4,-1.25],['ground',0,0,1],['studio',0,6,-10],['wing',0,-6.5,-10],['cellar',-1,0,3],['lookout',2,0,-3],['forest',0,0,75]]){
    await p.evaluate(async({f,x,z})=>{const {fresh}=await import('/src/sim.ts'),{previewHouse}=await import('/src/housing.ts');let s=fresh('normal');for(const id of ['studio','wing','lookout','basement'])s=previewHouse(s,id).state;Object.assign(s.p,{f,x,z});Object.assign(lb.g.s,s);lb.view.init=true;lb.view.focus=null},{f,x,z})
    for(const pitch of [1.18,.62,.44,.42,.25,.08]){
      await p.evaluate(pitch=>{lb.view.pitch=pitch;lb.view.init=true},pitch)
      await p.waitForTimeout(250)
      const result=await p.evaluate(()=>{const v=lb.view,p=lb.g.s.p,hero=v.screen(p,1.2);return {camera:v.camera.type,pos:v.camera.position.toArray(),far:v.camera.far,height:v.height,hero,sky:v.pick(innerWidth/2,0).to}})
      assert(result.pos.every(Number.isFinite),JSON.stringify(result));assert(result.hero.x>=0&&result.hero.x<=1024&&result.hero.y>=0&&result.hero.y<=768,JSON.stringify({room,pitch,result}))
      if(pitch===.08){assert.equal(result.camera,'PerspectiveCamera');assert(result.far<100);await p.screenshot({path:'evidence/camera-'+mode+'-'+room+'.png'});}
      console.log(room,pitch,JSON.stringify(result))
    }
  }
  await p.evaluate(async()=>{const {fresh,Game}=await import('/src/sim.ts');const {prop}=await import('/src/content.ts');const s=fresh('normal');Object.assign(s.p,{x:0,z:-30,f:0});Object.assign(lb.g.s,s);lb.view.pitch=.08;lb.view.yaw=0;lb.view.init=true})
  await p.waitForTimeout(400);const clear=await p.evaluate(()=>({distance:lb.view.camera.position.distanceTo(lb.view.hero.position),y:lb.view.camera.position.y}))
  await p.evaluate(async()=>{const {prop}=await import('/src/content.ts');lb.g.s.items.push(prop('camera-obstruction','bookcase',0,0,-26,2,1,0,1000));lb.view.init=true})
  await p.waitForTimeout(350);const obstructed=await p.evaluate(()=>{const v=lb.view,c=v.camera.position;return {distance:c.distanceTo(v.hero.position),y:c.y,inside:Math.abs(c.x)<1&&Math.abs(c.z+26)<.5&&c.y>0&&c.y<2}});assert(!obstructed.inside);assert(obstructed.distance<clear.distance-.05||obstructed.y>clear.y+.1,JSON.stringify({clear,obstructed}))
  await p.evaluate(()=>{lb.g.s.items=lb.g.s.items.filter(i=>i.id!=='camera-obstruction');lb.view.init=true})
  await p.waitForTimeout(500)
  const sky=await p.evaluate(()=>lb.view.pick(innerWidth/2,0));assert.equal(sky.to,undefined,'unobstructed sky does not produce a walk destination')
  const prior=await p.evaluate(()=>({x:lb.g.s.p.x,z:lb.g.s.p.z}));await p.mouse.click(512,1);await p.waitForTimeout(250);assert.deepEqual(await p.evaluate(()=>({x:lb.g.s.p.x,z:lb.g.s.p.z})),prior)
  await p.evaluate(()=>{lb.view.pitch=.43;lb.view.init=true});await p.waitForTimeout(200);const visibility=await p.evaluate(()=>Array.from({length:50},(_,i)=>lb.view.entryVisible({x:i-25,z:-35},lb.g.s.p)))
  await p.evaluate(()=>{lb.view.pitch=.08;lb.view.init=true});await p.waitForTimeout(200);assert.deepEqual(await p.evaluate(()=>Array.from({length:50},(_,i)=>lb.view.entryVisible({x:i-25,z:-35},lb.g.s.p))),visibility,'new low angle preserves legacy spawn safety footprint')
  await button('homeView').click();await p.waitForFunction(()=>lb.view.camera.type==='OrthographicCamera')
  console.log('Actual camera obstruction, sky click, legacy simulation safety and recenter passed')
  assert.deepEqual(errors,[])
}finally{await b.close()}
