import assert from "node:assert/strict"
import {randomBytes} from "node:crypto"
import {PNG} from "pngjs"
import jsQR from "jsqr"
export async function checkAccess({a,newPlayer,mode,origin,button,errors,sustain,swap}){
 const capture=async(p,id)=>{
   if(!process.argv.includes("screens"))return
   const original=p.viewportSize()
   for(const [width,height] of [[1280,720],[320,568],[1024,768],[844,390]]){
     await p.setViewportSize({width,height})
     await p.waitForTimeout(200)
     const result=await p.evaluate(id=>{
       const selector=id===20?"#hud .meter":id<9?".plate":id<17?".lb-plate":"dialog.portrait-studio"
       const plate=document.querySelector(selector)
       const style=plate&&getComputedStyle(plate,id===20?"::before":null)
       const nodes=[...document.querySelectorAll(".mark,.ink-target")].filter(e=>e.getBoundingClientRect().width)
       return {art:!!style?.backgroundImage.includes("/illustrated/"+id+".webp"),overflow:document.documentElement.scrollWidth>innerWidth+1,clipped:nodes.filter(e=>{const r=e.getBoundingClientRect();return r.x< -3||r.right>innerWidth+3}).length}
     },id)
     console.log("visual",id,width,JSON.stringify(result))
     assert.deepEqual(result,{art:true,overflow:false,clipped:0},"screen "+id+" width "+width)
     await p.screenshot({path:".work/screen-"+id+"-"+width+".png",maskColor:"#efd0a1",mask:id>=17?[]:[p.locator('code:visible,.shared-world-settings img:visible,input[type=password]:visible')]})
   }
   await p.setViewportSize(original)
 }
 const press=(p,name)=>p.getByRole("button",{name,exact:true}).first().click()
 const shot=async(p,name)=>{
   await p.waitForTimeout(300)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+name)
   await p.screenshot({path:".work/access-"+mode+"-"+name+"-"+p.viewportSize().width+".jpg",fullPage:true,mask:[p.locator("input,code,.shared-world-settings img")]})
 }
 const connected=p=>p.getByText("Connected",{exact:true}).waitFor({state:"attached",timeout:30000})
 const active=p=>p.evaluate(()=>sessionStorage.getItem(document.querySelector('meta[name="lb-player"]').content+":lb-active-shared"))
 const uid=p=>p.locator('meta[name="lb-player"]').getAttribute("content")
 const password=randomBytes(20).toString("hex")
 const register=async(p,name,link=origin+"/")=>{
  await p.goto(link)
  await p.getByRole("button",{name:"Sign In",exact:true}).waitFor()
  if(p===a){
   await p.evaluate(async()=>{const img=new Image();img.src="/illustrated/1.webp";await img.decode()})
   console.log(mode,"cold landing ms",Date.now()-started)
 }
 await shot(p,"landing")
  if(p===a){
   await capture(p,1)
   await press(p,"Sign In");await capture(p,2)
   await press(p,"Managed Player Login");await capture(p,5)
   await press(p,"Back");await press(p,"Back")
  }
  await press(p,"Create Account")
  await shot(p,"choose-login");if(p===a)await capture(p,3)
  await press(p,"Create Username and Password")
  await p.locator("[name=username]").fill(name)
  await p.getByText("Available ✓").waitFor()
  await p.locator("[name=password]").fill(password)
  await p.getByRole("checkbox",{name:"Show Password"}).check()
  assert.equal(await p.locator("[name=password]").getAttribute("type"),"text")
  await p.getByRole("checkbox",{name:"Show Password"}).uncheck()
  await p.locator("[name=confirmPassword]").fill(password)
  await shot(p,"create");if(p===a)await capture(p,4)
  const t=Date.now()
  await press(p,"Create Account")
  await p.locator("code").waitFor()
  console.log(mode,"registration ms",Date.now()-t)
  const recovery=await p.locator("code").textContent()
  assert(recovery.length>30)
  await shot(p,"recovery");if(p===a)await capture(p,6)
  await press(p,"I’ve saved it")
  return recovery
 }
 await a.setViewportSize({width:320,height:568})
 const started=Date.now()
 const recovery=await register(a,"private_river")
 await button(a,"worlds").waitFor()
 const owner=await uid(a)
 await shot(a,"mode");await capture(a,9)
 await button(a,"worlds").click()
 await a.getByRole("button",{name:"Create a World"}).waitFor();await capture(a,10);await press(a,"Create a World");await capture(a,13)
 await a.getByLabel("Shared world name").fill("Maple Lodge")
 await press(a,"Create")
 await a.getByRole("button",{name:"QR Code"}).waitFor();await capture(a,14);await press(a,"QR Code")
 const img=a.getByAltText("World QR code")
 await img.waitFor()
 await shot(a,"code");await capture(a,15)
 assert.equal(await active(a),null)
 const png=PNG.sync.read(Buffer.from((await img.getAttribute("src")).split(",")[1],"base64"))
 const link=jsQR(new Uint8ClampedArray(png.data),png.width,png.height).data
 assert(link.startsWith(origin+"/#world="))
 const words=await a.locator(".world-code").innerText()
 assert.equal(link,origin+"/#world="+words.replaceAll(" ","-"))
 await a.setViewportSize({width:1024,height:768})
 await press(a,"Back to world")
 await press(a,"Play")
 if(process.argv.includes("screens")){
   const d=a.locator("dialog.portrait-studio")
   await d.waitFor();await capture(a,17);await press(a,"Boy");await capture(a,18);await press(a,"Maple");await capture(a,19);await press(a,"Done")
 }
 await connected(a);await capture(a,20)
 const id=await active(a)
 const b=await newPlayer("second",true)
 await register(b,"second_player",link)
 await b.getByText("Add Maple Lodge to My Worlds?").waitFor()
 await capture(b,11);await press(b,"Add World")
 await b.getByText(/is in My Worlds/).waitFor()
 await shot(b,"my-worlds");await capture(b,12)
 assert.equal(await active(b),null)
 assert.notEqual(await uid(b),owner)
 const t=Date.now()
 await press(b,"Play Maple Lodge");await connected(b)
 assert.equal(await active(b),id)
 console.log(mode,"join with creator ms",Date.now()-t)
 await a.locator(".remote-player-tag").first().waitFor({state:"attached"})
 if(process.argv.includes("compact")){
  for(const [client,ownerRole] of [[a,true],[b,false]]){
   const tap=async k=>button(client,k).click()
   await tap("menu");await tap("drawer2")
   assert.equal(await button(client,"invitefromdrawer").count(),ownerRole?1:0)
   assert.equal(await button(client,"save").count(),0)
   await tap("drawerback");await tap("drawer5");await tap("drawer7")
   await client.locator("aside.compact").waitFor()
   await tap("drawerback");await tap("drawerback")
   await tap("account")
   assert.equal(await button(client,"install").count(),ownerRole?1:0)
   await tap("returnDrawer");await tap("close")
   await connected(client)
   assert.equal(await active(client),id)
   await client.locator(".remote-player-tag").first().waitFor({state:"attached"})
  }
  console.log(mode,"shared menu permissions, standalone visibility and session continuity passed")
 }
 if(sustain){
   const players=[a,b]
   for(const label of ["third","fourth"]){
    const g=await newPlayer(label,label==="fourth")
    await g.getByRole("link",{name:"Continue with Google",exact:true}).first().click();await g.getByText("Fixture Google",{exact:true}).click()
    await button(g,"worlds").click()
    await press(g,"Join a World")
    await g.getByLabel("Three-word world code").fill(words)
    await press(g,"Add World")
    await g.getByText(/is in My Worlds/).waitFor()
    assert.equal(await active(g),null)
    await press(g,"Play Maple Lodge");await connected(g)
    players.push(g)
   }
   await sustain(players,errors)
   return
 }
 if(swap){
   const friend=await uid(b)
   for(const prior of [true,false]){
     await swap(prior)
     await Promise.all([a,b].map(async p=>{
       await p.reload();await connected(p)
       assert.equal(await active(p),id)
       assert.equal(await uid(p),p===a?owner:friend)
       await p.locator(".remote-player-tag").first().waitFor({state:"attached"})
     }))
     if(prior){
       const guest=await newPlayer("recovery-check")
       const username="restore_only"
       const code=await register(guest,username)
       await button(guest,"worlds").waitFor()
       const identity=await uid(guest)
       for(const reset of [false,true]){
         await guest.goto(origin+"/players");await press(guest,"Sign out")
         await press(guest,"Sign In")
         if(reset)await press(guest,"Account Recovery")
         await guest.locator("[name=username]").fill(username)
         if(reset){
           await guest.locator("[name=code]").fill(code)
           await press(guest,"Continue")
           await guest.locator("[name=confirmPassword]").fill(password+"updated")
         }
         await guest.locator("[name=password]").fill(reset?password+"updated":password)
         await press(guest,reset?"Reset password":"Sign In")
         if(reset)await press(guest,"I’ve saved it")
         await button(guest,"worlds").waitFor()
         assert.equal(await uid(guest),identity)
       }
       for(let i=1;i<=8;i++){
         const r=await guest.request.get(origin+"/illustrated/"+i+".webp")
         assert.equal(r.status(),200)
         assert.equal(r.headers()["content-type"],"image/webp")
       }
       console.log("Prior gameplay with current login artwork: fresh account, login, recovery, all eight images passed")
     }
     console.log(mode,prior?"recovery assets":"re-upgrade","two independent sessions retained")
   }
 }
 await b.reload();await connected(b)
 assert.equal(await active(b),id)
 await b.goto(origin+"/players")
 await press(b,"Sign out")
 await press(b,"Sign In")
 await shot(b,"login")
 await b.locator("[name=username]").fill("second_player")
 await b.locator("[name=password]").fill(password)
 const login=Date.now()
 await press(b,"Sign In");await button(b,"worlds").waitFor()
 console.log(mode,"login to modes ms",Date.now()-login)
 const list=Date.now()
 await button(b,"worlds").click()
 await b.getByRole("button",{name:"Play Maple Lodge"}).waitFor()
 console.log(mode,"list ms",Date.now()-list)
 await press(b,"Join a World")
 await b.getByLabel("Three-word world code").fill(words.toUpperCase().replaceAll(" ","-"))
 await press(b,"Add World")
 await b.getByText(/is in My Worlds/).waitFor()
 assert.equal(await b.locator(".world-list-card").count(),1)
 const reconnect=Date.now()
 await press(b,"Play Maple Lodge");await connected(b)
 console.log(mode,"room ms",Date.now()-reconnect,"heap MB",await b.evaluate(()=>performance.memory?.usedJSHeapSize/1e6||"unavailable"))
 await a.goto(origin+"/players");await press(a,"Sign out");await press(a,"Sign In");await press(a,"Account Recovery")
 await a.locator("[name=username]").fill("private_river")
 await capture(a,7);await a.locator("[name=code]").fill(recovery);await press(a,"Continue");await capture(a,8)
 await a.locator("[name=password]").fill(password+"x")
 await a.locator("[name=confirmPassword]").fill(password+"x")
 await press(a,"Reset password");await press(a,"I’ve saved it")
 await button(a,"worlds").waitFor()
 assert.equal(await uid(a),owner)
 if(process.argv.includes("linking")){
   await a.goto(origin+"/players")
   await a.getByRole("link",{name:"Connect Google"}).click()
   await a.locator("[name=password]").fill(password+"x")
   await press(a,"Continue with Google")
   await press(a,"Fixture Google")
   await a.locator('[aria-label="Sign out"]').waitFor()
   await press(a,"Sign out")
   await press(a,"Sign In")
   await a.getByRole("link",{name:"Continue with Google"}).click()
   await press(a,"Fixture Google")
   await button(a,"worlds").waitFor()
   assert.equal(await uid(a),owner)
   await button(a,"worlds").click()
   await press(a,"Manage Maple Lodge")
   await press(a,"Invite")
   const accept=async label=>{
     a.once("dialog",async d=>{assert.match(d.message(),/Change whether|Replace the code/);await d.accept()})
     await press(a,label)
   }
   await accept("Disable new joins")
   await a.getByText(/New joins are off/).waitFor()
   await accept("Regenerate Code")
   await a.getByRole("button",{name:"Enable new joins"}).waitFor()
   await accept("Enable new joins")
   await a.locator(".world-code").waitFor()
   assert.notEqual(await a.locator(".world-code").innerText(),words)
   await press(a,"Manage Access")
   await a.locator('[data-screen="16"]').waitFor();await shot(a,"manage");await capture(a,16)
   const c=await newPlayer("fixture-link")
   await c.getByRole("link",{name:"Continue with Google"}).click()
   await press(c,"Fixture Google")
   await button(c,"worlds").waitFor()
   const cid=await uid(c)
   await c.goto(origin+"/players")
   await c.getByRole("link",{name:"Add a username and password"}).click()
   await press(c,"Fixture Google")
   await c.locator("[name=username]").fill("link_player")
   await c.locator("[name=password]").fill(password)
   await c.locator("[name=confirmPassword]").fill(password)
   await press(c,"Add login")
   await press(c,"I’ve saved it")
   await press(c,"Sign out");await press(c,"Sign In")
   await c.locator("[name=username]").fill("link_player")
   await c.locator("[name=password]").fill(password)
   await press(c,"Sign In")
   await button(c,"worlds").waitFor()
   assert.equal(await uid(c),cid)
   console.log(mode,"verified both directions of account linking and owner code management")
 }
 assert.deepEqual(errors,[])
 console.log(mode,"PASS independent accounts, QR, explicit Play, reconnect, recovery")
}