// Offline browser fixture. Only the simulated test origin and a local stand-in for
// the Google SDK are reachable. No production test path, secrets or family IDs.
import { instrumentRoom, runEndurance } from "./endurance.mjs"
import { observeRadio, radioDelivery, checkPlayback, checkListeners } from "./radio-media.mjs"
import { chromium, webkit } from "playwright"
import { generateKeyPair, exportJWK, SignJWT } from "jose"
import { createServer } from "node:https"
import { execFileSync } from "node:child_process"
import { convertV4MiniflareOptions, Miniflare, Response as LocalResponse } from "miniflare"
import { existsSync } from "node:fs"
import { readFileSync, mkdirSync } from "node:fs"
import { join } from "node:path"
import { randomBytes, createHmac } from "node:crypto"
import { build } from "esbuild"
import { bundleLoginWorker } from "../../infrastructure/login/compatible-build.mjs"
import assert from "node:assert/strict"
import { mac } from "../../infrastructure/login/identity.mjs"
import { WebSocketServer } from "ws"
import jsQR from "jsqr"
import { PNG } from "pngjs"

const { outputFiles } = await build({
  entryPoints: ["infrastructure/login/worker.mjs"],
  bundle: true,
  format: "esm",
  target: "es2022",
  write: false,
})
const mode = process.argv.includes("webkit") ? "webkit" : process.argv.includes("edge")?"edge":"chromium"
// Generate an ephemeral loopback certificate entirely in memory. Only the
// disposable, outbound-blocked context below accepts this test certificate.
const bin = join(process.env.ProgramFiles || "", "Git", "usr", "bin", "openssl.exe")
const pem = execFileSync(
  existsSync(bin) ? bin : "openssl",
  [
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-keyout",
    "-",
    "-out",
    "-",
    "-days",
    "1",
    "-subj",
    "/CN=127.0.0.1",
  ],
  { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
)
const server = createServer({ key: pem, cert: pem }, async (req, res) => {
  try {
    assert.equal(req.headers.host, host)
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const result = await mf.dispatchFetch(origin + req.url, {
      method: req.method,
      headers: req.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
      redirect: "manual",
    })
    const headers = Object.fromEntries(result.headers.entries())
    const cookies = result.headers.getSetCookie()
    if (cookies.length) headers["set-cookie"] = cookies
    delete headers["content-length"]
    delete headers["content-encoding"]
    delete headers["transfer-encoding"]
    if (result.status >= 400 && req.url !== "/") console.log("Response", req.url, result.status)
    const payload=Buffer.from(await result.arrayBuffer())
    res.writeHead(result.status, {...headers,"content-length":String(payload.length)})
    res.end(payload)
  } catch {
    res.writeHead(500)
    res.end()
  }
})
server.on("tlsClientError",()=>{})
server.on("connection",socket=>socket.on("error",()=>{}))
await new Promise((ok) => server.listen(0, "127.0.0.1", ok))
const host = "127.0.0.1:" + server.address().port,
  origin = "https://" + host
const dual = process.argv.includes("verify")
const multiplayer = process.argv.includes("multiplayer")
const radioOnly=process.argv.includes("radio-only")
if(radioOnly)assert(multiplayer&&process.argv.includes("radio-test"))
const installation=process.argv.includes("install")
const endurance=process.argv.includes("endurance")
const simplified=process.argv.includes("simplified")
const combat = multiplayer&&process.argv.includes("combat")
const switchSafety = combat&&process.argv.includes("switch-safety")
const furniture = multiplayer&&process.argv.includes("furniture")
const housing=multiplayer&&process.argv.includes("housing")
const accountExpansion=multiplayer&&process.argv.includes("account-expansion")
const bridge=accountExpansion&&process.argv.includes('bridge')
const starterRecovery=multiplayer&&process.argv.includes('starter-recovery')
const markerTest=multiplayer&&process.argv.includes('storage-markers')
let assetDirectory=process.env.LB_QA_ASSETS||'game/dist',workerCode=outputFiles[0].text
const rollbackAssets=process.env.LB_QA_ROLLBACK_ASSETS,rollbackSource=process.env.LB_QA_ROLLBACK_SOURCE
if(starterRecovery){
 assert(rollbackAssets&&existsSync(join(rollbackAssets,'index.html'))&&rollbackSource&&existsSync(join(rollbackSource,'infrastructure/login/worker.mjs')),'verified local preceding build required')
 workerCode=(await build({entryPoints:[join(rollbackSource,'infrastructure/login/worker.mjs')],bundle:true,format:'esm',target:'es2022',write:false})).outputFiles[0].text
 assetDirectory=rollbackAssets
}
if(bridge)assert(rollbackAssets&&existsSync(join(rollbackAssets,'index.html'))&&rollbackSource&&existsSync(join(rollbackSource,'infrastructure/login/room.mjs')),'verified local rollback assets and source required')
const bridgeCode=bridge?await bundleLoginWorker(process.cwd(),rollbackSource):null
if(bridge){assert.notEqual(bridgeCode,workerCode);assert(!bridgeCode.includes('Land first, then try again'));assert(bridgeCode.includes('manager-starting-receipt'))}
const sockets=new WebSocketServer({noServer:true})
server.on("upgrade",async(req,socket,head)=>{
 socket.on("error",()=>{})
 try{
   assert.equal(req.headers.host,host)
   const result=await mf.dispatchFetch(origin+req.url,{method:"GET",headers:req.headers})
   if(result.status!==101||!result.webSocket){console.log("Fixture WebSocket status",result.status);socket.end("HTTP/1.1 "+result.status+" Denied\r\n\r\n");return}
   const worker=result.webSocket
   assert.equal(result.headers.get("Sec-WebSocket-Protocol"),req.headers["sec-websocket-protocol"])
   worker.accept()
   sockets.handleUpgrade(req,socket,head,client=>{
     client.on("message",data=>worker.send(data.toString()))
     worker.addEventListener("message",event=>{if(client.readyState===1)client.send(event.data)})
     client.on("close",(code,reason)=>worker.close(code===1006?1000:code,reason.toString()))
     worker.addEventListener("close",event=>{if(client.readyState===1)client.close(event.code===1006?1000:event.code,event.reason)})
   })
 }catch{socket.destroy()}
})
const gateKey = randomBytes(32)
const oldCode = "Z".repeat(20)
const client = "test-only",
  key = randomBytes(32).toString("hex")
const email = "test" + String.fromCharCode(64) + "example.invalid"
const permit = await mac(key, "permit", email)
const { privateKey, publicKey } = await generateKeyPair("RS256")
const jwk = { ...(await exportJWK(publicKey)), kid: "fixture", alg: "RS256", use: "sig" }
const settings = (stage,sharedMode=multiplayer||installation||simplified?"enabled":"disabled") =>
  convertV4MiniflareOptions({
    modules: true,
    script: workerCode,
    compatibilityDate: "2026-01-01",
    durableObjects: { PLAYERS: { className: "PlayerDirectory", useSQLite: true }, ROOMS:{className:"SharedRoom",useSQLite:true} },
    bindings: {
      LB_PREVIEW_HOST: host,
      LB_ENVIRONMENT: "development",
      LB_MODE: stage,
      LB_SHARED_MODE:sharedMode,
      LB_GATE_KEY: gateKey.toString("hex"),
      LB_CODE_MAC: createHmac("sha256", gateKey)
        .update("family/" + oldCode)
        .digest("hex"),
      LB_LOGIN_KEY: key,
      LB_GOOGLE_CLIENT: client,
      LB_APPROVALS: JSON.stringify({ [permit]: "manager" }),
    },
    outboundService: async (req) => {
      assert.equal(req.url, "https://www.googleapis.com/oauth2/v3/certs")
      return LocalResponse.json({ keys: [jwk] })
    },
    serviceBindings: {
      ASSETS: async (r) => {
        const file = new URL(r.url).pathname
        if (!/^\/(opening\/[a-z0-9-]+\.(?:webp|mp3|mp4|wav)|illustrated\/(?:[1-9]|1\d|20)\.webp|index\.html|manifest\.webmanifest|app-icon-(180|192|512)\.png|assets\/[a-zA-Z0-9_.-]+)$/.test(file))
          return new LocalResponse(null, { status: 404 })
        const type = {
          js: "application/javascript",
          css: "text/css",
          svg: "image/svg+xml",
          html: "text/html",
          woff: "font/woff",
          woff2: "font/woff2",
          mp4:"video/mp4",wav:"audio/wav",mp3:"audio/mpeg",
          webp:"image/webp",png: "image/png",
          webmanifest: "application/manifest+json",
        }[file.split(".").pop()]
        return new LocalResponse(readFileSync(join(assetDirectory===rollbackAssets&&/^\/illustrated\/[1-8]\.webp$/.test(file)?"game/dist":assetDirectory,file)), { headers: { "Content-Type": type } })
      },
    },
  })
// Model an upgrade of the existing manager in a disposable directory.
const mf = new Miniflare(settings(multiplayer||installation||simplified||process.argv.includes("menu-logout")?"players":"verify"))
const errors = []
let browser
const sdk =
  "window.google={accounts:{id:{initialize(c){this.c=c},renderButton(el){const btn=document.createElement('button');btn.textContent='Fixture Google';btn.onclick=async()=>this.c.callback({credential:await window.fixture(this.c.nonce)});el.append(btn)}}}}"
const failRename = new WeakSet()
const identities = new WeakMap()
async function newPlayer(identity = "fixture",standalone=false) {
  const c = await browser.newContext({
    ignoreHTTPSErrors: true,
    // A separate, smaller real touch viewport for four independent software renderers.
    viewport: radioOnly&&process.argv.includes("tablet-compact")?{width:896,height:600}:{width:1024,height:768},
    hasTouch: true,
    isMobile: mode === "webkit",
  })
  if(!process.argv.includes("opening"))await c.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
  if(standalone)await c.addInitScript(()=>Object.defineProperty(navigator,"standalone",{get:()=>true,configurable:true}))
  if(process.argv.includes("radio-test"))await c.addInitScript(observeRadio)
  if(endurance)await c.addInitScript(instrumentRoom)
  if(process.argv.includes("moans"))await c.addInitScript(()=>{
    if(typeof AudioContext==="undefined")return
    const original=AudioNode.prototype.connect
    const targets=new WeakMap()
    const begin=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===22050&&targets.get(targets.get(this)) instanceof StereoPannerNode)voices.impacts++
      return begin.apply(this,args)
    }
    window.voices={impacts:0,played:0,active:0,peak:0}
    AudioNode.prototype.connect=function(node,...args){
      if(node instanceof AudioNode)targets.set(this,node)
      return original.call(this,node,...args)
    }
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){
      const filter=targets.get(this)
      if(this.type==="sawtooth"&&filter instanceof BiquadFilterNode&&targets.get(targets.get(filter)) instanceof StereoPannerNode){
        voices.played++
        voices.peak=Math.max(voices.peak,++voices.active)
        this.addEventListener("ended",()=>voices.active--)
      }
      return start.apply(this,args)
    }
  })
  identities.set(c, identity)
  await c.exposeFunction("fixture", async (nonce) => {
    const sub = identities.get(c)
    return new SignJWT({
      sub,
      email: sub === "fixture" ? email : "another-" + email,
      ...(sub === "fixture" ? { hd: "example.invalid" } : {}),
      email_verified: true,
      nonce,
    })
      .setProtectedHeader({ alg: "RS256", kid: jwk.kid })
      .setAudience(client)
      .setIssuer("https://accounts.google.com")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey)
  })
  await c.route("**/*", async (route) => {
    const r = route.request(),
      url = new URL(r.url())
    if (r.url() === "https://accounts.google.com/gsi/client")
      return route.fulfill({ contentType: "text/javascript", body: sdk })
    if (url.origin !== origin) return route.abort()
    if (url.pathname === "/access/nickname" && r.postDataJSON()?.name && !r.postDataJSON()?.check && failRename.delete(c))
      return route.fulfill({status:503})
    return route.continue()
  })
  c.on("page",page=>{
    page.on("domcontentloaded",()=>{
      if(new URL(page.url()).pathname!=="/")return
      void (async()=>{
        if(process.argv.includes("screens")&&identity==="fixture")return
        if(!(await page.locator("#hud").count()))return
        const studio=page.locator("dialog.portrait-studio")
        const boy=studio.getByRole("button",{name:"Boy",exact:true})
        try{await boy.waitFor({timeout:30000})}catch{return}
        if(page.isClosed())return
        const kind=identity==="fixture"?"Boy":"Girl"
        const capture=process.argv.includes("avatars")
        if(capture){
          assert.equal(await page.locator("#hud").isVisible(),false)
          assert.equal(await page.evaluate(()=>sessionStorage.getItem(document.querySelector('meta[name="lb-player"]')?.content+":lb-active-shared")),null)
          await page.waitForFunction(()=>document.querySelectorAll(".starters canvas").length===2&&[...document.querySelectorAll(".starters canvas")].every(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v)))
          await page.screenshot({path:".work/avatar-start-"+mode+".jpg"})
        }
        await studio.getByRole("button",{name:kind,exact:true}).click()
        if(capture){
          await page.waitForTimeout(700)
          await page.screenshot({path:".work/avatar-presets-"+mode+kind+".jpg"})
        }
        await studio.getByRole("button",{name:"Maple",exact:true}).click()
        if(capture){
          await studio.locator("nav button").nth(0).tap()
          await studio.locator("section button").nth(3).tap()
          await studio.locator("article button").nth(3).tap()
          await page.waitForTimeout(500)
          await page.screenshot({path:".work/avatar-first-face-"+mode+kind+".jpg"})
        }
        await studio.getByRole("button",{name:"Done",exact:true}).click()
        await studio.waitFor({state:"hidden"})
        console.log(mode,"first appearance saved",kind)
      })().catch(e=>{if(!page.isClosed())errors.push(e.message.slice(0,100))})
    })
  })
  const page = await c.newPage()
  page.setDefaultTimeout(15000)
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 100)))
  page.on("console", (e) => {
    if (e.type() === "error" && /refused|policy/i.test(e.text()))
      console.log("Browser security policy error", e.text().slice(0, 120))
  })
  await page.goto(origin + "/players")
  return page
}
const click = async (p, text) => p.locator('[aria-label="'+text+'"]').or(p.getByText(text, {exact:true})).first().click()
const button = (p, cmd) => p.locator('[data-do="' + cmd + '"]:visible'+(cmd==='stairs'?', [data-do="stairs-main"]:visible':'')).first()
async function drawer(p,key){
  const shared=await p.locator('aside h1 img[alt="Shared World"]').count()
  const paths={worlds:[2,3],save:[2,9],quiet:[5,7],practice:[2,4],return:[2,15],transfer:shared?[2]:[2,9,10],import:[2,9,10],install:[]}
  for(const page of paths[key])await button(p,"drawer"+page).click()
  if(key==="install")await button(p,"account").click()
}
const signed = async (p) => {
  const choice=button(p,"single-player")
  await button(p,"look").or(choice).first().waitFor({timeout:45000})
  if(await choice.isVisible()){
    assert.equal(await button(p,"worlds").isVisible(),true)
    await choice.click()
  }
  await button(p,"look").waitFor()
}
async function account(p) {
  await button(p, "menu").click()
  await button(p, "account").click()
  await button(p,"signin-settings").click()
  await p.locator('[aria-label="Sign out"]').waitFor()
}
async function enter(p, words, pass) {
  await p.locator('input[name="words"]').fill(words)
  if (pass) {
    await p.locator('[aria-label="New browser? Enter a setup pass"]:visible').first().click()
    await p.locator('input[name="pass"]').fill(pass)
  }
  await click(p, "Play Lantern Bend")
  await signed(p)
}
try {
  await mf.ready
  browser =
    mode === "webkit"
      ? await webkit.launch()
      : await chromium.launch({
          channel: process.platform === "win32" && !process.argv.includes("software") ? mode==="edge"?"msedge":"chrome" : undefined,
          args: ["--enable-unsafe-swiftshader"],
        })
  const a = await newPlayer(accountExpansion?"scoped-google-host":"fixture")
  await a.getByText("Managed Player Login", { exact: true }).waitFor()
  mkdirSync("evidence", { recursive: true })
  await a.screenshot({ path: "evidence/player-login-" + mode + ".png" })
  async function earlierWorld(p) {
    await p.goto(origin + "/")
    await p.locator("#code").fill(oldCode)
    await p.getByRole("button", { name: "Play Lantern Bend" }).click()
    await signed(p)
    await button(p, "look").click()
    await button(p, "cycle-top").click()
    await button(p, "wear").click()
    await button(p,"menu").click();await drawer(p,"save")
    await button(p, "save").click()
    await p.locator(".menu small").filter({ hasText: "Saved" }).waitFor()
    await p.goto(origin + "/players")
  }
  if (dual) {
    await earlierWorld(a)
    a.once("dialog", async (dialog) => {
      assert.match(dialog.message(), /earlier family preview/)
      await dialog.accept()
    })
  }
  if(process.argv.includes("independent")){
    await (await import("./independent.mjs")).checkAccess({a,newPlayer,mode,origin,button,errors,
      sustain:endurance?runEndurance:null,
      swap:rollbackAssets?async prior=>{
        if(prior){
          assert(rollbackSource&&existsSync(join(rollbackAssets,"index.html")))
          workerCode=await bundleLoginWorker(process.cwd(),rollbackSource)
          assert(workerCode.includes("lb_password_v1")&&workerCode.includes("lb_keys_v1"))
        }else workerCode=outputFiles[0].text
        assetDirectory=prior?rollbackAssets:"game/dist"
        await mf.setOptions(settings("players","enabled"))
      }:null})
  }else{
  if(process.argv.includes("opening")){
    a.on("response",r=>{if(r.url().endsWith("intro.mp4"))console.log("Movie",r.status(),r.headers()["content-type"])})
    await a.addInitScript(()=>{for(const event of ["playing","error","stalled","loadedmetadata","pause"])document.addEventListener(event,e=>{if(e.target instanceof HTMLVideoElement)console.info("Intro",event,e.target.error?.message)},true)})
    a.on("console",e=>{if(e.text().startsWith("Intro"))console.log(e.text())})
  }
  await click(a, "Continue with Google")
  await click(a, "Fixture Google")
  if(process.argv.includes("opening")){
    const movie=a.locator('dialog video[src="/opening/intro.mp4"]')
    await movie.waitFor()
    await a.waitForFunction(()=>{const v=document.querySelector("dialog video");return v&&(v.currentTime>0||!v.nextElementSibling.firstElementChild.hidden)})
    const play=a.getByRole("button",{name:"Play intro"})
    if(await play.isVisible())await play.click()
    await a.waitForFunction(()=>document.querySelector("dialog video")?.currentTime>0)
    await click(a,"Skip")
    await movie.waitFor({state:"detached"})
    console.log("Protected intro playback and skip passed")
  }
  if(!simplified)await signed(a)
  if(process.argv.includes("moans")){
    assert(await a.evaluate(()=>typeof AudioContext!=="undefined"),"Browser lacks Web Audio; moans unverified")
    await button(a,"stairs").click()
    await a.waitForFunction(()=>voices.played>=2)
    assert((await a.evaluate(()=>voices.peak))<=2)
    await button(a,"stairs").click()
    await a.getByText(/Day 1 · Downstairs/).first().waitFor()
    console.log(mode,"solo upstairs voices",await a.evaluate(()=>voices))
  }
  if(process.argv.includes("menu-logout")){
    await button(a,"menu").click()
    if(process.argv.includes("opening")||process.argv.includes("inspector")){
      await button(a,"account").click()
      await button(a,"username").waitFor()
      if(process.argv.includes("inspector")){
        const originalName=await a.locator("#player-tag").textContent()
        await button(a,"support-code").click()
        const display=a.locator("#support-info")
        await display.filter({hasText:/LB-[A-Z2-9]{10}/}).waitFor({timeout:8000})
        const code=(await display.textContent()).match(/LB-([A-Z2-9]{10})/)[1]
        const at=Math.floor(Date.now()/1000)
        const signature=createHmac("sha256",key).update(JSON.stringify(["support-read-v1",host,code,at])).digest("hex")
        const body=JSON.stringify({code,at,signature})
        const response=await mf.dispatchFetch(origin+"/access/support-inspect",{
          method:"POST",headers:{Origin:origin,"Content-Type":"application/json","Content-Length":String(body.length)},body
        })
        assert.equal(response.status,200)
        const report=await response.json()
        assert.equal(report.name,originalName)
        assert.equal(report.method,"google")
        assert.equal(report.label,"match")
        assert.equal(report.mismatch,false)
        assert.equal(report.mode,"solo")
        console.log(mode,"private support code resolved correct disposable Google session")
      }
      await button(a,"close").click()
      await button(a,"menu").click()
      if(multiplayer){
        await drawer(a,"worlds")
        await button(a,"worlds").waitFor()
      }else{
        await button(a,"drawer2").click()
        assert.equal(await button(a,"drawer3").count(),0)
      }
      await button(a,"close").click()
      await button(a,"menu").click()
    }
    const logout=button(a,"logout")
    assert.equal(await logout.innerText().then(t=>t.toLowerCase()),"log out")
    assert(await logout.evaluate(el=>!el.nextElementSibling))
    await logout.click()
    await a.getByRole("button",{name:"Sign In",exact:true}).waitFor()
    assert.equal(await a.evaluate(async()=> (await fetch("/access/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(r=>r.json())).signed),false)
    assert.deepEqual(errors,[])
    console.log(mode,"bottom menu logout verified")
  }else if(simplified){
    const activeWorld=p=>p.evaluate(()=>{const id=document.querySelector('meta[name="lb-player"]')?.content;return id?sessionStorage.getItem(id+":lb-active-shared"):null})
    const connected=async(p,previous)=>{
      if(previous!==undefined)await p.waitForFunction(old=>{const id=document.querySelector('meta[name="lb-player"]')?.content,world=id&&sessionStorage.getItem(id+":lb-active-shared");return !!world&&world!==old},previous,{timeout:30000})
      await p.getByText("Connected",{exact:true}).waitFor({state:"attached",timeout:30000})
    }
    const openMultiplayer=async p=>{await button(p,"menu").click();await drawer(p,"worlds");await button(p,"worlds").click()}
    const create=async(p,name,copy=false)=>{
      const previous=await activeWorld(p)
      await p.getByRole("button",{name:"Create a World",exact:true}).click()
      await p.getByRole("textbox",{name:"Shared world name"}).fill(name)
      if(copy)await p.getByLabel("Copy my personal world").check()
      await p.getByRole("button",{name:"Create",exact:true}).click();await p.getByRole("button",{name:"Play",exact:true}).click();await connected(p,previous)
    }
    const invite=async (p,reusable=false)=>{
      await button(p,"menu").click();await button(p,"account").click()
      await p.getByRole("button",{name:reusable?"Invite":"Managed player invitation",exact:true}).click()
      if(reusable){
        await p.getByRole("button",{name:"QR Code",exact:true}).click()
        await p.getByAltText("World QR code").waitFor()
        const code=await p.locator(".world-code").innerText()
        await click(p,"Back to world");await click(p,"Back")
        return code
      }
      const code=p.locator(".world-code")
      await code.waitFor()
      const value=await code.textContent()
      assert.match(value,/^[a-z]+ [a-z]+ [a-z]+$/)
      await p.getByAltText("Private invitation QR code").waitFor()
      await click(p,"Done")
      return value
    }
    const join=async(p,code)=>{
      const previous=await activeWorld(p)
      await p.getByRole("button",{name:"Join a World",exact:true}).click()
      await p.getByRole("textbox",{name:"Three-word world code"}).fill(code)
      await p.getByRole("button",{name:"Add World",exact:true}).click()
      await p.getByText(/is in My Worlds/).waitFor()
      assert.equal(await activeWorld(p),previous)
      const added=await p.getByText(/is in My Worlds/).innerText()
      await p.getByRole("button",{name:"Play "+added.split(" is in My Worlds")[0],exact:true}).click()
      await connected(p,previous)
    }
    await button(a,"single-player").waitFor()
    await a.screenshot({path:"evidence/startup-choice-"+mode+".png"})
    await button(a,"worlds").click()
    await create(a,"First Neighborhood")
    const firstCode=await invite(a,true)
    const b=await newPlayer("multi-code-friend")
    await click(b,"Continue with Google");await click(b,"Fixture Google")
    await button(b,"worlds").waitFor();await button(b,"worlds").click()
    await join(b,firstCode)
    await a.locator('.remote-player-tag').first().waitFor({state:"attached"})
    console.log(mode,"first world created from startup, existing account joined by three-word code")
    if(process.argv.includes("avatar-outage")){
      const joined=await activeWorld(b)
      await button(b,"look").click()
      await button(b,"cycle-top").click()
      await b.route("**/access/appearance",r=>r.fulfill({status:503}),{times:1})
      await button(b,"wear").click()
      await b.locator(".portrait-studio output").filter({hasText:"Couldn’t save"}).waitFor()
      await b.reload();await connected(b)
      assert.equal(await activeWorld(b),joined)
      await button(b,"look").click()
      assert.equal(await b.locator(".portrait-studio article [aria-pressed=true]").innerText(),"Star")
      await button(b,"wear").click()
      await b.locator(".portrait-studio").waitFor({state:"hidden"})
      console.log(mode,"accepted shared appearance survived failed account write, reconnect and retry")
    }
    if(endurance){
      const clients=[a,b]
      for(const name of ["Cedar Sky","Autumn Lake"]){
        const code=await invite(a)
        const guest=await newPlayer(name,clients.length===3)
        await guest.goto(origin+"/invite")
        await guest.getByLabel("Three-word world invitation code").fill(code)
        await guest.getByRole("button",{name:"Join",exact:true}).click()
        await guest.getByRole("textbox",{name:"Choose your username"}).fill(name)
        await guest.getByText("Name available",{exact:true}).waitFor()
        await guest.locator("input[type=checkbox]").first().check()
        await click(guest,"Join World")
        await guest.getByText("You’re in!",{exact:true}).waitFor()
        await click(guest,"Play")
        await connected(guest,null)
        clients.push(guest)
      }
      if(process.argv.includes("recovery")){
        const [hostPage,friend,child,sibling]=clients
        const ready=async()=>Promise.all(clients.map(p=>p.waitForFunction(()=>roomStats.peers===3&&roomStats.frames>0)))
        await ready()
        const world=await activeWorld(hostPage)
        for(let n=0;n<3;n++){
          await hostPage.evaluate(()=>window.dispatchEvent(new Event("pagehide")))
          await friend.waitForFunction(()=>roomStats.peers===2)
          await hostPage.evaluate(()=>window.dispatchEvent(new Event("pageshow")))
          await ready()
        }
        assert.equal(await activeWorld(hostPage),world)
        const starts=await Promise.all(clients.map(p=>p.evaluate(()=>roomStats.connections)))
        for(const socket of sockets.clients)socket.terminate()
        await Promise.all(clients.map((p,i)=>p.waitForFunction(n=>roomStats.connections>n&&roomStats.peers===3,starts[i])))
        await ready()
        for(const p of clients){
          assert.equal(await activeWorld(p),world)
          assert.equal(await p.evaluate(()=>roomStats.wrong),0)
        }
        const previous=await child.evaluate(()=>roomStats.connections)
        for(const protocol of [undefined,"lb."+"X".repeat(26)]){
          // Only the authenticated identity may replace an existing connection.
          const mismatch=await child.evaluate(async ({world,protocol})=>{
            const url=location.origin.replace(/^http/,"ws")+"/world/socket/"+world+"?wire=3"
            return new Promise(resolve=>{
              const socket=new WebSocket(url,protocol)
              socket.onopen=()=>{socket.close();resolve(true)}
              socket.onclose=()=>resolve(false)
            })
          },{world,protocol})
          assert.equal(mismatch,false)
        }
        assert.equal(await child.evaluate(()=>roomStats.connections),previous)
        const second=await child.context().newPage()
        await second.goto(origin+"/")
        await button(second,"worlds").click()
        await second.getByRole("button",{name:"Play First Neighborhood",exact:true}).click()
        await connected(second)
        await child.waitForFunction(()=>roomStats.closes.includes(4009))
        await second.waitForFunction(()=>roomStats.peers===3&&roomStats.frames>=15)
        for(const p of [hostPage,friend,sibling,second]){
          assert.equal(await activeWorld(p),world)
          assert.equal(await p.evaluate(()=>roomStats.peers),3)
        }
        console.log(mode,"three host suspend/return cycles, simultaneous transport failure, same room recovery, stale identity denial and 4009 same-account replacement verified")
        assert.deepEqual(errors,[])
      }else await runEndurance(clients,errors)
    }else{
    await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
    await a.getByRole("button",{name:"Single Player",exact:true}).click()
    await button(a,"look").waitFor()
    if(await button(a,"close").isVisible())await button(a,"close").click()
    await button(a,"look").click();await button(a,"cycle-top").click();await button(a,"wear").click()
    await openMultiplayer(a)
    await create(a,"Second Neighborhood",true)
    const secondCode=await invite(a,true)
    await openMultiplayer(b);await join(b,secondCode)
    const listing=await b.request.post(origin+"/world/list",{data:{},headers:{Origin:origin}})
    assert.equal(listing.status(),200)
    const joined=await listing.json()
    assert.equal(joined.worlds.length,2)
    assert(joined.worlds.every(w=>w.ownerName&&Number.isInteger(w.online)))
    assert.equal(joined.worlds.find(w=>w.id===joined.lastWorld).name,"Second Neighborhood")
    console.log(mode,"two owned worlds, multiple memberships, owner names, online counts and last played verified")
    await openMultiplayer(b)
    await b.screenshot({path:"evidence/multiplayer-worlds-"+mode+".png"})
    const previousSecond=await activeWorld(b)
    await b.getByRole("button",{name:"Play First Neighborhood",exact:true}).click()
    await connected(b,previousSecond)
    await openMultiplayer(b)
    const previousFirst=await activeWorld(b)
    await b.getByRole("button",{name:"Play Second Neighborhood",exact:true}).click()
    await connected(b,previousFirst)
    await b.route("**/access/profile",route=>route.fulfill({status:503}),{times:1})
    await b.evaluate(()=>window.dispatchEvent(new Event("online")))
    await b.getByText("Connection lost. Reconnecting…",{exact:true}).waitFor()
    assert.equal(await b.evaluate(()=>document.body.style.visibility),"hidden")
    await b.waitForFunction(()=>document.body.style.visibility==="")
    await connected(b)
    console.log(mode,"switching worlds and temporary profile outage recovery verified")
    const third=await invite(a)
    const child=await newPlayer("code-enrolled")
    await child.goto(origin+"/invite")
    await child.getByLabel("Three-word world invitation code").fill(third)
    await child.getByRole("button",{name:"Join",exact:true}).click()
    await child.getByRole("textbox",{name:"Choose your username"}).fill("Code Friend")
    await child.getByText("Name available",{exact:true}).waitFor()
    await child.locator('input[type=checkbox]').first().check()
    await click(child,"Join World")
    await child.getByText("You’re in!",{exact:true}).waitFor()
    assert.equal((await child.locator("code").first().textContent()).split(" ").length,3)
    await click(child,"Play");await connected(child,null)
    await a.locator(".remote-player-tag").filter({hasText:"Code Friend"}).waitFor({state:"attached"})
    await button(child,"menu").click();await drawer(child,"transfer");await button(child,"transfer").click()
    await button(child,"transfer-export").click()
    await child.getByText("No saved worlds in this copy.",{exact:true}).waitFor()
    await child.locator('aside [data-do="menu"]').click();await button(child,"close").click()
    console.log(mode,"new child enrolled from a world code without Google")
    const friendName=await b.locator("#player-tag").textContent()
    await a.route("**/world/members",async route=>{
      const request=route.request().postDataJSON()
      if(request.world===previousSecond)await new Promise(resolve=>setTimeout(resolve,900))
      await route.continue()
    })
    await button(a,"menu").click();await button(a,"account").click()
    await a.getByLabel("World to manage").selectOption({label:"First Neighborhood"})
    await a.locator(".shared-member").filter({hasText:friendName}).waitFor()
    await a.waitForTimeout(1100)
    assert.equal(await a.locator(".shared-member").filter({hasText:friendName}).count(),1)
    await a.unroute("**/world/members")
    const member=a.locator(".shared-member").filter({hasText:friendName})
    await member.getByRole("button",{name:"Remove",exact:true}).waitFor()
    a.once("dialog",dialog=>dialog.accept());await member.getByRole("button",{name:"Remove",exact:true}).click()
    await member.waitFor({state:"detached"})
    await openMultiplayer(b)
    const former=b.locator(".world-list-card").filter({hasText:"First Neighborhood"})
    await former.getByText("World unavailable",{exact:true}).waitFor()
    assert.equal(await former.getByRole("button").count(),0)
    await b.getByRole("button",{name:"Play Second Neighborhood",exact:true}).click()
    await connected(b)
    await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
    await a.getByRole("button",{name:"Single Player",exact:true}).click()
    await button(a,"look").click();assert.match(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(),/star/i)
    await button(a,"close").click()
    assert.deepEqual(errors,[])
    console.log(mode,"startup multiplayer choice, two owned worlds and multiple memberships, authenticated three-word joins, previous-world switching, Google-free code enrollment and unchanged personal appearance passed")
    }
  }else if(installation){
    const readyLocal=async(p,practice=false)=>{
      await p.locator(".slot small").filter({hasText:practice?/^Practice$/:/^Night 3$/}).waitFor()
      await p.waitForFunction(()=>document.querySelector("aside")?.hidden||document.querySelector("aside")?.dataset.panel==="room")
      const roomClose=p.locator('aside[data-panel="room"]:not([hidden]) [data-do="close"]')
      if(await roomClose.isVisible())await roomClose.click()
    }
    await readyLocal(a)
    const manifest=await a.request.get(origin+"/manifest.webmanifest")
    assert.equal(manifest.status(),200)
    const metadata=await manifest.json()
    assert.equal(metadata.start_url,"/");assert.equal(metadata.display,"standalone")
    for(const size of [180,192,512]){
      const image=await a.request.get(origin+"/app-icon-"+size+".png")
      assert.equal(image.status(),200)
      const png=PNG.sync.read(await image.body())
      assert.deepEqual([png.width,png.height],[size,size])
    }
    assert.equal(await a.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute("content"),"yes")
    await button(a,"menu").click();await drawer(a,"install");await button(a,"install").click()
    await a.getByText("Add to Home Screen",{exact:true}).first().waitFor()
    assert.equal(await a.locator(".install-steps li").count(),3)
    await a.screenshot({path:"evidence/install-instructions-"+mode+".png"})
    await a.locator('aside [data-do="menu"]').click();await button(a,"close").click()
    await button(a,"look").click();await button(a,"cycle-top").click();await button(a,"wear").click()
    await button(a,"menu").click();await drawer(a,"practice");await button(a,"practice").click()
    await readyLocal(a,true)
    await button(a,"look").click();await button(a,"cycle-top").click();await button(a,"cycle-top").click();await button(a,"wear").click()
    await button(a,"menu").click();await drawer(a,"return");await button(a,"return").click();await readyLocal(a)
    await button(a,"menu").click();await drawer(a,"transfer");await button(a,"transfer").click()
    const download=a.waitForEvent("download")
    await button(a,"transfer-export").click()
    const copyPath=join(".work","installation-world-copy-"+mode+".private.json")
    await (await download).saveAs(copyPath)
    const sourceId=await a.locator('meta[name="lb-player"]').getAttribute("content")
    const b=await newPlayer("fixture",true)
    await click(b,"Continue with Google");await click(b,"Fixture Google")
    await button(b,"single-player").waitFor()
    assert.equal(await b.locator('meta[name="lb-player"]').getAttribute("content"),sourceId)
    await button(b,"transfer").click()
    await b.screenshot({path:"evidence/standalone-copy-"+mode+".png"})
    assert((await b.locator("#transfer-slots").boundingBox()).height>=48)
    await b.locator("#world-copy-file").setInputFiles(copyPath)
    await button(b,"single-player").waitFor()
    await signed(b);await readyLocal(b)
    await button(b,"look").click()
    assert.match(await b.locator(".portrait-studio article [aria-pressed=true]").innerText(),/star/i)
    await button(b,"close").click()
    await button(b,"menu").click()
    assert.equal(await button(b,"install").count(),0)
    await drawer(b,"practice");await button(b,"practice").click();await readyLocal(b,true)
    await button(b,"look").click()
    assert.match(await b.locator(".portrait-studio article [aria-pressed=true]").innerText(),/stripes/i)
    await button(b,"close").click()
    await button(b,"menu").click();await drawer(b,"return");await button(b,"return").click();await readyLocal(b)
    await button(b,"menu").click();await drawer(b,"transfer");await button(b,"transfer").click()
    await b.locator("#world-copy-file").setInputFiles(copyPath)
    await b.getByText("That world already has a save on this device.",{exact:false}).waitFor()
    await button(b,"returnDrawer").click();await button(b,"close").click()
    await b.setViewportSize({width:768,height:1024})
    await button(b,"jump").waitFor()
    const noOverlap=async p=>p.evaluate(()=>{
      const boxes=selector=>Array.from(document.querySelectorAll(selector)).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==="visible").map(el=>el.getBoundingClientRect())
      const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
      const tracker=boxes("#quest-tracker"),camera=boxes("#hud .side button"),stick=boxes("#deck #stick"),practice=boxes("#hud .slot"),hotbar=boxes("#deck #tools"),combat=boxes("#deck #combat-controls"),launchers=boxes("#touch-layer .touch-launchers"),context=boxes("#touch-layer .touch-context")
      return !tracker.some(a=>camera.some(b=>overlaps(a,b)))&&!practice.some(a=>stick.some(b=>overlaps(a,b)))&&![...hotbar,...launchers,...context].some(a=>[...stick,...combat].some(b=>overlaps(a,b)))
    })
    assert(await noOverlap(b),"Portrait controls and quest tracker must remain separated")
    await b.screenshot({path:"evidence/standalone-portrait-"+mode+".png"})
    await b.setViewportSize({width:390,height:844})
    await button(b,"jump").waitFor()
    await b.locator("#touch-layer:not([hidden])").waitFor()
    await b.getByRole("button",{name:/^Equipment ·/}).tap()
    const slotBoxes=await b.locator(".touch-wheel:not([hidden]) .wheel-options button").evaluateAll(buttons=>buttons.map(button=>({width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height,top:Math.round(button.getBoundingClientRect().top)})))
    assert.equal(slotBoxes.length,10)
    assert(slotBoxes.every(slot=>slot.width>=48&&slot.height>=48))
    assert(new Set(slotBoxes.map(slot=>slot.top)).size>2)
    await b.getByRole("button",{name:"Cancel radial menu"}).tap()
    assert(await noOverlap(b),"Narrow portrait controls must remain separated")
    await b.screenshot({path:"evidence/standalone-phone-"+mode+".png"})
    await b.setViewportSize({width:1024,height:768})
    await button(b,"jump").waitFor()
    assert(await noOverlap(b),"Landscape controls and quest tracker must remain separated")
    await b.screenshot({path:"evidence/standalone-landscape-"+mode+".png"})
    const different=await newPlayer("another-install-user",true)
    await click(different,"Continue with Google");await click(different,"Fixture Google")
    await button(different,"transfer").waitFor();await button(different,"transfer").click()
    await different.locator("#world-copy-file").setInputFiles(copyPath)
    await different.getByText("This world copy belongs to a different account.",{exact:true}).waitFor()
    await different.context().close()
    await button(b,"look").click();await button(b,"cycle-top").click();await button(b,"wear").click()
    await button(b,"menu").click();await drawer(b,"save");await button(b,"save").click()
    await button(b,"menu").click();await drawer(b,"worlds");await button(b,"worlds").click()
    await b.getByRole("button",{name:"Create a World",exact:true}).click()
    await b.getByRole("textbox",{name:"Shared world name"}).fill("Installed Home")
    await b.getByRole("button",{name:"Create",exact:true}).click()
    await b.getByRole("button",{name:"Play",exact:true}).click()
    await b.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    const installedWorld=await b.evaluate(()=>sessionStorage.getItem(document.querySelector('meta[name="lb-player"]').content+":lb-active-shared"))
    assert(installedWorld)
    await button(a,"returnDrawer").click();await button(a,"close").click();await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
    await a.getByRole("button",{name:"Play Installed Home",exact:true}).click()
    await a.waitForFunction(id=>sessionStorage.getItem(document.querySelector('meta[name="lb-player"]').content+":lb-active-shared")===id,installedWorld)
    await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    await b.getByRole("button",{name:"Single Player",exact:true}).waitFor()
    await b.getByRole("button",{name:"Single Player",exact:true}).click()
    await readyLocal(b)
    await button(b,"look").click();assert.match(await b.locator(".portrait-studio article [aria-pressed=true]").innerText(),/stripes/i)
    await button(b,"close").click()
    await b.context().close()
    await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
    await a.getByRole("button",{name:"Single Player",exact:true}).click()
    await readyLocal(a)
    await button(a,"look").click();assert.match(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(),/star/i)
    await button(a,"close").click()
    await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
    await a.getByRole("button",{name:"Play Installed Home",exact:true}).click()
    await a.waitForFunction(id=>sessionStorage.getItem(document.querySelector('meta[name="lb-player"]').content+":lb-active-shared")===id,installedWorld)
    await button(a,"menu").click();await button(a,"account").click()
    await click(a,"Managed player invitation")
    const invitation=await a.locator(".world-code").textContent()
    const managed=await newPlayer("standalone-managed",true)
    await managed.goto(origin+"/invite")
    await managed.getByLabel("Three-word world invitation code").fill(invitation)
    await managed.getByRole("button",{name:"Join",exact:true}).click()
    await managed.getByLabel("Choose your username").fill("Installed Guest")
    await managed.getByText("Name available",{exact:true}).waitFor()
    await managed.locator('input[type=checkbox]').first().check()
    await managed.getByLabel("Remember me for 30 days").check()
    await click(managed,"Join World")
    await managed.getByText("You’re in!",{exact:true}).waitFor()
    const words=await managed.locator("code").first().textContent()
    assert.equal(words.split(" ").length,3)
    await click(managed,"Play")
    await managed.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    await account(managed);await click(managed,"Sign out")
    await enter(managed,words)
    await managed.context().close()
    assert.deepEqual(errors,[])
    console.log(mode,"installation metadata, three private icon sizes, actual two-slot signed copy between isolated browser contexts, destination overwrite and foreign account denial, simulated standalone orientation, independent device saves, shared room identity and managed returning login passed")
  }else if(multiplayer){
    const clients=[a]
    const actions=new Map(),roundTrips=new Map(),actionSent=new Map()
    const frameSample=p=>p.evaluate(()=>new Promise(resolve=>{
      const samples=[];let previous=performance.now(),until=previous+3000
      const frame=t=>{samples.push(t-previous);previous=t;if(t<until)requestAnimationFrame(frame);else{
        samples.sort((a,b)=>a-b)
        const canvas=document.querySelector("canvas"),gl=canvas?.getContext("webgl2"),ext=gl?.getExtension("WEBGL_debug_renderer_info")
        resolve({fps:1000*samples.length/samples.reduce((a,b)=>a+b,0),p50:samples[Math.floor(samples.length*.5)],p95:samples[Math.floor(samples.length*.95)],p99:samples[Math.floor(samples.length*.99)],dpr:devicePixelRatio,resolution:[canvas?.width,canvas?.height],heapMB:performance.memory?.usedJSHeapSize/1e6||null,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):"unavailable"})
      }}
      requestAnimationFrame(frame)
    }))
    if(!radioOnly)console.log(mode,"solo frame sample",await frameSample(a))
    const until=async(fn,description,timeout=30000)=>{
      const end=Date.now()+timeout
      while(Date.now()<end){if(fn())return;await new Promise(resolve=>setTimeout(resolve,100))}
      for(let i=0;i<clients.length;i++){
        const value=actions.get(clients[i])?.state?.p
        if(value){
          console.error("Fixture actor",i,JSON.stringify({x:value.x,z:value.z,f:value.f,stair:value.stair,path:value.path,intent:value.intent,paused:actions.get(clients[i]).state.paused,toast:await clients[i].locator("#toast").textContent().catch(()=>null)}))
          await clients[i].screenshot({path:"evidence/shared-failure-"+mode+"-"+i+".png"}).catch(()=>{})
        }
      }
      throw Error(description)
    }
    const observe=p=>{p.on("websocket",ws=>{if(ws.url().includes("/world/socket/")){
      ws.on("framesent",event=>{try{const m=JSON.parse(event.payload);if(m.type==="action")actionSent.set(p,new Map([...(actionSent.get(p)||[]),[m.seq,performance.now()]]))}catch{}})
      ws.on("framereceived",event=>{
      try{const m=JSON.parse(event.payload);if(m.type==="ack"){
       const pending=actionSent.get(p),at=pending?.get(m.seq)
       if(at!==undefined){roundTrips.set(p,[...(roundTrips.get(p)||[]),performance.now()-at]);pending.delete(m.seq)}
      }if(m.type==="snapshot"||m.type==="delta"){
       const previous=actions.get(p)
       let state=m.state||previous?.state
       if(m.patch&&state){
        for(const [target,delta] of [[state,m.patch.fields],[state.p,m.patch.player],[state.work,m.patch.work]]){for(const k of delta.remove)delete target[k];Object.assign(target,delta.set)}
        for(const key of ["items","units"]){const delta=m.patch[key],rows=new Map(state[key].map(row=>[row.id,row]));for(const id of delta.remove)rows.delete(id);for(const row of delta.insert)rows.set(row.id,row);for(const {id,patch} of delta.update){const row=rows.get(id);for(const k of patch.remove)delete row[k];Object.assign(row,patch.set)}state[key]=[...rows.values()]}
       }
       actions.set(p,{...m,state,players:m.players||previous?.players,frames:(previous?.frames||0)+1,bytes:(previous?.bytes||0)+event.payload.length})
      }}catch{}
    })}})}
    observe(a)
    await a.waitForFunction(()=>document.querySelector("#player-tag")?.textContent!=="Player")
    a.on("dialog",d=>d.accept())
    if(combat||furniture||markerTest||process.argv.includes("permissions")){
      const fixtureModule=await build({entryPoints:["game/src/sim.ts"],bundle:true,format:"esm",platform:"node",target:"node24",write:false})
      const {fresh}=await import("data:text/javascript;base64,"+Buffer.from(fixtureModule.outputFiles[0].contents).toString("base64"))
      const fixture=fresh("normal")
      fixture.p.bag.wood=15
      if(process.argv.includes("permissions"))Object.assign(fixture.storage,{wood:20,scrap:10})
      if(combat){
        Object.assign(fixture,{day:3,time:(1800-75)*20})
        Object.assign(fixture.p,{x:-8.5,z:3.5,f:0,gold:20})
        fixture.p.bag.crossbow=1;fixture.p.bag.slow_mat=1
        if(switchSafety)fixture.p.bag.fiber=2
        fixture.work.quick[6]="crossbow"
      }
      await button(a,"menu").click();await drawer(a,"import")
      const chooser=a.waitForEvent("filechooser")
      await button(a,"import").click()
      await (await chooser).setFiles({name:"fixture-world.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))})
      await a.locator(".time.pane").filter({hasText:combat?"Day 3":"Day 1"}).waitFor()
    }else{
      await button(a,"look").click()
      await button(a,"cycle-top").click()
      await button(a,"wear").click()
    }
    await button(a,"menu").click();await drawer(a,"save")
    await button(a,"save").click()
    await a.locator(".menu small").filter({hasText:"Saved"}).waitFor()
    await button(a,"menu").click()
    await button(a,"account").click()
    await click(a,"Managed player invitation")
    await click(a,"Copy my personal world")
    await click(a,"Create")
    const invites=[], guestWords=[]
    for(let i=1;i<=3;i++){
      await a.getByAltText("Private invitation QR code").waitFor()
      const encoded=await a.getByAltText("Private invitation QR code").getAttribute("src")
      const png=PNG.sync.read(Buffer.from(encoded.split(",")[1],"base64"))
      const decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height)
      assert(decoded?.data.startsWith(origin+"/invite#"))
      invites.push(decoded.data)
      if(i===1){
        const download=a.waitForEvent("download")
        await click(a,"Save QR Image")
        assert.equal((await download).suggestedFilename(),"Lantern-Bend-Invitation.png")
        if(mode!=="webkit"){
          await a.context().grantPermissions(["clipboard-read","clipboard-write"],{origin})
          await click(a,"Copy Invitation Link")
          assert.equal(await a.evaluate(()=>navigator.clipboard.readText()),decoded.data)
        }
      }
      const p=await newPlayer("guest-"+i);observe(p);clients.push(p)
      if(i===1)await p.route("**/world/redeem",async route=>{
        const response=await route.fetch()
        assert.equal(response.status(),200)
        await route.abort()
      },{times:1})
      await p.goto(decoded.data)
      await p.getByRole("textbox",{name:"Choose your username"}).fill("Forest Friend "+i)
      await p.getByText("Name available",{exact:true}).waitFor()
      await p.locator('input[type=checkbox]').first().check()
      if(accountExpansion&&i===1)await p.getByLabel('Remember me for 30 days').check()
      await click(p,"Join World")
      if(i===1){
        await p.getByRole("button",{name:"Retry",exact:true}).waitFor()
        await p.reload()
        await click(p,"Retry")
      }
      await p.getByText("You’re in!",{exact:true}).waitFor()
      assert.equal(await p.locator("code").first().textContent().then(x=>x.split(" ").length),3)
      guestWords.push(await p.locator("code").first().textContent())
      if(accountExpansion&&mode!=="webkit"){
        await p.context().grantPermissions(["clipboard-read","clipboard-write"],{origin});await click(p,"Copy Password");assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),guestWords.at(-1))
      }
      await click(p,"Play")
      await signed(p)
      try{await p.getByText("Connected",{exact:true}).waitFor({state:"attached"})}catch(e){console.log("Fixture room did not connect",await p.locator(".slot").textContent(),await p.locator("#shared-status").textContent().catch(()=>"missing"),errors);await p.screenshot({path:"evidence/moon-shared-connect-failure-"+mode+".png"});throw e}
      if(!combat&&!radioOnly)console.log(mode,i+" connected room players",await Promise.all(clients.slice(1).map(frameSample)))
      await click(a,"Done")
      if(i<3)await click(a,"Managed player invitation")
    }
    await button(a,"returnDrawer").click();await drawer(a,"worlds");await button(a,"worlds").click();await a.locator(".world-list-card button").first().click()
    await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    for(const p of clients)await p.waitForFunction(()=>document.querySelectorAll(".remote-player-tag").length===3)
    assert.equal(new Set(clients.map(p=>actions.get(p).state.p.id)).size,4)
    if(markerTest){
      const allowed=new Set(['workbench','stove','sewing_table','forge','engineering_table','apothecary_table','cupboard','chest','cabinet','crate','large_crate','storage_wall','repair_post'])
      const state=p=>actions.get(p).state
      for(const p of clients){
        if(state(p).p.f!==0){await button(p,'stairs-main').click();await until(()=>state(p).p.f===0&&!state(p).p.stair,'marker test downstairs',45000)}
        const visible=p.locator('.interaction-marker:visible')
        await visible.first().waitFor({timeout:20000})
        const ids=await visible.evaluateAll(nodes=>nodes.map(n=>n.dataset.object))
        assert(ids.every(id=>allowed.has(state(p).items.find(i=>i.id===id)?.kind)))
        const id=ids[0],kind=state(p).items.find(i=>i.id===id).kind
        await visible.first().click()
        const expected=['workbench','stove','sewing_table','forge','engineering_table','apothecary_table'].includes(kind)?kind:'storage'
        await p.locator('aside[data-panel="'+expected+'"]:visible').waitFor({timeout:25000})
        assert.equal(await visible.count(),0)
        await button(p,'close').click()
        console.log(mode,'authenticated player marker categories and opened',expected)
      }
      assert.equal(new Set(clients.map(p=>state(p).id)).size,1)
      assert.deepEqual(errors,[])
      console.log(mode,'four independent players verified exclusive markers and shared interactions')
    }else if(starterRecovery){
      const state=p=>actions.get(p).state, missing=clients.slice(1,3), holder=clients[3]
      const storage=async p=>{
        if(state(p).p.f!==0){await button(p,"stairs-main").click();await until(()=>state(p).p.f===0&&!state(p).p.stair,"downstairs",45000)}
        await button(p,"map").click();await button(p,"nearby").click();await button(p,"cupboard").click()
        await p.locator('aside[data-panel="storage"]:visible').waitFor()
      }
      for(const p of missing){
        await storage(p);await button(p,"store-sling").click()
        await until(()=>!state(p).p.bag.sling,"preceding build stored last slingshot")
        await button(p,"close").click()
      }
      await storage(holder);await button(holder,"take-sling").click()
      await until(()=>state(holder).p.bag.sling===2&&state(holder).storage.sling===1,"existing slingshots moved into shared stock and another legitimate bag")
      await button(holder,"close").click()
      const bagCopies=clients.map(p=>structuredClone(state(p).p.bag)),id=state(a).id
      assetDirectory="game/dist";workerCode=outputFiles[0].text
      await mf.setOptions(settings("players","enabled"))
      for(const p of clients){await p.reload();await signed(p);await p.getByText("Connected",{exact:true}).waitFor({state:"attached"})}
      await until(()=>clients.every((p,i)=>state(p).id===id&&state(p).p.bag.sling===(i===3?2:1)&&state(p).storage.sling===0),"both missing existing players recovered with shared stock first",45000)
      for(const [i,p] of clients.entries())assert.deepEqual(state(p).p.bag,{...bagCopies[i],sling:i===3?2:1})
      for(const p of missing){
        await button(p,"bag").click();await button(p,"item-sling").click()
        assert.match(await p.locator("aside .focus-card").innerText(),/slingshot.*Unlimited shots/is)
        await button(p,"close").click()
        await button(p,"quick-6").click()
        await until(()=>state(p).work.weapon==="sling","equipped restored slingshot via hotbar")
        const stones=state(p).p.bag.stone
        await button(p,"swing").click();await until(()=>state(p).p.cool>0,"actual authoritative slingshot shot")
        assert.equal(state(p).p.bag.stone,stones);assert.equal(state(p).p.bag.sling,1)
        await p.reload();await signed(p);await p.getByText("Connected",{exact:true}).waitFor({state:"attached"})
        await until(()=>state(p).p.bag.sling===1&&state(p).p.xp.starter_sling_checked===1,"durable returning receipt and recovered bag")
      }
      assert.equal(state(holder).p.bag.sling,2)
      assert.equal(state(a).p.bag.sling,1)
      await missing[0].screenshot({path:"evidence/starter-multiplayer-"+mode+".png"})
      console.log(mode,"four existing shared accounts upgraded; both missing slingshots recovered, approved bag art/hotbar, unlimited shot, reconnection and individual inventory counts passed")
      assert.deepEqual(errors,[])
    }else if(process.argv.includes("yard-test")){
      const all=task=>Promise.all(clients.map(task))
      const visit=async key=>all(async p=>{
        await button(p,"map").click()
        await button(p,"nearby").click()
        await button(p,key).click()
      })
      const gathered=(key,n)=>until(()=>clients.every(p=>actions.get(p).state.p.bag[key]>=n),"all four gathered "+key,35000)
      await visit("fiber")
      await until(()=>clients.every(p=>actions.get(p).state.items.some(i=>i.id==="supply_home_west_scrap")),"yard loaded",30000)
      for(const [key,n] of [["wood",10],["stone",6],["scrap",5]]){
        await visit("patch-"+key)
        await gathered(key,n)
      }
      await all(async p=>{
        await button(p,"craftMenu").click()
        await button(p,"plan-pick").click()
        await button(p,"make-pick").click()
      })
      await gathered("pick",1)
      await all(async(p,i)=>{
        if(await button(p,"close").isVisible())await button(p,"close").click()
        await p.screenshot({path:".work/yard-client-"+i+".png"})
      })
      await visit("cupboard")
      await all(async p=>{
        await button(p,"store-pick").click()
        await button(p,"close").click()
      })
      console.log("Four signed players gathered at renewable sites and crafted picks via UI")
    }
    if(markerTest||starterRecovery||process.argv.includes("yard-test"))assert.deepEqual(errors,[])
    else if(process.argv.includes("moans")&&combat){
      // Invitation navigation creates a new document. Unlock each listener by playing.
      await Promise.all(clients.map(p=>button(p,"jump").click()))
      await until(()=>clients.every(p=>actions.get(p).state.wave>0),"shared wave",110000)
      const counts=await Promise.all(clients.map(p=>p.evaluate(()=>voices.played)))
      await Promise.all(clients.map((p,i)=>p.waitForFunction(n=>voices.played>=n+2,counts[i],{timeout:40000})))
      for(const p of clients)assert((await p.evaluate(()=>voices.peak))<=2)
      await Promise.all(clients.map(p=>p.waitForFunction(()=>voices.impacts>=2,null,{timeout:60000})))
      console.log(mode,"four active wave listeners",await Promise.all(clients.map(p=>p.evaluate(()=>voices))))
      assert.deepEqual(errors,[])
    }else if(process.argv.includes("radio-test")){
      await radioDelivery(clients,origin,assetDirectory)
      await Promise.all(clients.map(p=>p.locator(".table-radio").waitFor()))
      await Promise.all(clients.slice(0,2).map(async p=>{
        await p.waitForFunction(()=>window.radioMedia?.src.endsWith("/contact.wav")&&!radioMedia.paused&&radioMedia.currentTime>0,null,{timeout:45000})
        await p.locator(".table-radio").click()
      }))
      await until(()=>clients.slice(0,2).every(p=>actions.get(p).state.p.xp.quest_radio===1),"two pickups",15000)
      for(const p of clients.slice(2))assert(!actions.get(p).state.p.xp.quest_radio)
      // Pickups during the table call must finish before approaching the landing.
      await Promise.all(clients.slice(0,2).map(p=>p.waitForFunction(()=>radioMedia.paused&&document.querySelector(".radio-line").hidden)))
      await Promise.all(clients.slice(0,2).map(p=>checkPlayback(p,"contact.wav")))
      await a.waitForTimeout(3600)
      const heard=clients.map(p=>{
        const clips=new Set()
        p.on("response",r=>{const name=new URL(r.url()).pathname.split("/").at(-1);if(r.ok()&&["cue2.wav","stairs.mp3"].includes(name))clips.add(name)})
        return clips
      })
      // Observe the transient cue during ascent, before waiting for the slowest arrival.
      await Promise.all([
        ...clients.slice(2).map(async(p,i)=>{
          await p.locator(".radio-line").filter({hasText:"Pick up the radio downstairs"}).waitFor({timeout:45000})
          // Preserve compositor time for actual startup, then capture the live subtitle.
          await p.waitForFunction(()=>!!window.landingStart,null,{timeout:16000})
          assert.equal(await p.locator(".radio-line").isVisible(),true)
          await p.screenshot({path:".work/four-ascent-"+i+".png"})
        }),
        ...clients.map(p=>button(p,"stairs").click())
      ])
      await until(()=>clients.every(p=>actions.get(p).state.p.f===1&&!actions.get(p).state.p.stair),"four upstairs",45000)
      await until(()=>clients.slice(0,2).every(p=>actions.get(p).state.p.xp.radio_b),"both broadcasts finished",45000)
      await checkListeners(clients)
      for(const [i,p] of clients.entries()){
        assert.equal(!!actions.get(p).state.p.xp.radio_warned,i>=2)
        console.log("Landing",i,await p.evaluate(()=>[window.stairRequest,window.landingStart]))
        assert.deepEqual(await p.evaluate(()=>window.stairRequest),i>=2?[0,false]:undefined)
        assert.deepEqual(await p.evaluate(()=>window.landingStart),i>=2?[0,false]:undefined)
        assert.deepEqual([...heard[i]],[i>=2?"stairs.mp3":"cue2.wav"])
        assert.equal(!!actions.get(p).state.p.xp.radio_b,i<2)
        await p.screenshot({path:".work/four-radio-"+i+".png"})
      }
      console.log(mode,"four signed radio listeners, two collected, two warned")
      assert.deepEqual(errors,[])
    }else if(process.argv.includes("moans")){
      await Promise.all(clients.map(p=>button(p,"stairs").click()))
      await until(()=>clients.every(p=>actions.get(p).state.p.f===1&&!actions.get(p).state.p.stair),"all upstairs",45000)
      await Promise.all(clients.map(p=>p.waitForFunction(()=>voices.played>=2)))
      for(const p of clients)assert((await p.evaluate(()=>voices.peak))<=2)
      await button(a,"menu").click();await drawer(a,"quiet")
      await button(a,"quiet").click()
      const muted=await a.evaluate(()=>voices.played)
      const peer=await clients[1].evaluate(()=>voices.played)
      await clients[1].waitForFunction(n=>voices.played>n,peer)
      assert.equal(await a.evaluate(()=>voices.played),muted)
      await button(a,"music").click()
      await button(a,"quiet").click()
      await button(a,"close").click()
      await a.waitForFunction(n=>voices.played>n,muted)
      if(process.argv.includes("targets")){
        const checks=clients.map(p=>()=>actions.get(p).state)
        const counts=await Promise.all(clients.map(p=>p.evaluate(()=>voices.impacts)))
        await (await import("./practice-combat.mjs")).practiceCombat(a,checks[0],checks,button)
        await Promise.all(clients.map((p,i)=>p.waitForFunction(n=>voices.impacts===n+8,counts[i])))
        console.log("Exact impact receipts",await Promise.all(clients.map(p=>p.evaluate(()=>voices.impacts))))
        actions.delete(a)
        await a.reload()
        await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
        await until(()=>actions.get(a)?.state?.work.practiceHp?.every(n=>n===0),"reconnected deaths")
      }
      console.log(mode,"four signed listeners, independent mute and music-off effects",await Promise.all(clients.map(p=>p.evaluate(()=>voices))))
      assert.deepEqual(errors,[])
    }else if(!accountExpansion&&!furniture){
      const climbing=combat?clients.slice(1):clients
      await Promise.all(climbing.map(p=>button(p,"stairs").click()))
      await until(()=>climbing.every(p=>actions.get(p).state.p.f===1&&!actions.get(p).state.p.stair),"upstairs from first floor",45000)
    }
    if(radioOnly){
      for(const [i,p] of clients.entries()){
        const id=actions.get(p).state.p.id
        actions.delete(p)
        await p.reload()
        await signed(p)
        await until(()=>actions.get(p)?.state?.p.id===id,"listener reconnected")
        const xp=actions.get(p).state.p.xp
        assert.equal(!!xp.quest_radio,i<2)
        assert.equal(!!xp.radio_b,i<2)
        assert.equal(!!xp.radio_warned,i>=2)
      }
      console.log(mode,"four personal pickup, completion and warning states survived reconnect")
      assert.deepEqual(errors,[])
    }else if(markerTest||starterRecovery||process.argv.includes("moans")||process.argv.includes("yard-test"))assert.equal(clients.length,4)
    else if(accountExpansion){
      const state=p=>actions.get(p).state
      for(const jumper of clients){
        const id=state(jumper).p.id
        await button(jumper,'jump').click()
        await until(()=>!!state(jumper).p.jump,'authoritative first jump')
        await until(()=>clients.filter(p=>p!==jumper).every(p=>actions.get(p).players.some(r=>r.id===id&&r.jump?.age>0)),'remote airborne position',2500)
        await until(()=>!state(jumper).p.jump,'landing resets jump',4000)
      }
      await a.keyboard.press('Space');await until(()=>state(a).p.jump?.age>=2,'keyboard takeoff');await a.keyboard.press('Space');await until(()=>state(a).p.jump?.launches===2,'authoritative double jump');await until(()=>!state(a).p.jump,'landing')
      console.log(mode,'all four authenticated browser clients jumped, remote presence synchronized')
      const playerId=p=>p.locator('meta[name="lb-player"]').getAttribute('content')
      const first=clients[1],second=clients[2],third=clients[3],id=await playerId(first),secondId=await playerId(second),thirdId=await playerId(third),world=state(a).id
      await account(a);await click(a,"Managed players");assert.equal(await a.locator('[aria-label="Create managed player"]').count(),0)
      await a.locator('a[href="/#account"]').click();await a.getByRole('button',{name:'Managed player invitation',exact:true}).waitFor();await button(a,'signin-settings').click();await click(a,'Managed players')
      for(let i=1;i<=3;i++)await a.getByText('Forest Friend '+i,{exact:true}).waitFor()
      await click(a,"Forest Friend 1");await a.getByText('Forest Friend 1',{exact:true}).locator('..').locator('[aria-label="Starting password"]').click();await a.locator('code').first().waitFor();assert.equal(await a.locator('code').first().textContent(),guestWords[0]);await click(a,'I’ve saved it')
      await click(a,'Managed players');await click(a,'Forest Friend 2');await a.getByText('Forest Friend 2',{exact:true}).locator('..').locator('[aria-label="Replace words"]').click();await a.locator('code').nth(1).waitFor();const replacement=await a.locator('code').allTextContents();assert.notEqual(replacement[0],guestWords[1]);await click(a,'I’ve saved it')
      await second.reload();await click(second,"Sign In");await click(second,"Managed Player Login");await second.getByText('Managed Player Login',{exact:true}).waitFor();await enter(second,replacement[0],replacement[1]);assert.equal(await playerId(second),secondId)
      await account(first);await click(first,'Connect Google');await first.locator('input[name="words"]').fill(guestWords[0]);await first.locator('form input[type=checkbox]').check();await first.locator('form button').click();await click(first,'Fixture Google');await first.locator('[aria-label="Sign out"]').waitFor();assert.equal(await first.getByText('Forest Friend 1',{exact:true}).count(),1)
      assert.equal(await first.locator('a[href="/google/connect"]').count(),0);await click(first,'Play Lantern Bend');await signed(first);assert.equal(await playerId(first),id)
      await first.getByText('Connected',{exact:true}).waitFor({state:'attached'});await until(()=>state(first).id===world,'linked player retained shared world')
      await a.reload();await click(a,'Managed players');assert.equal(await a.getByText('Forest Friend 1',{exact:true}).count(),0);assert.equal(await a.getByText('Forest Friend 2',{exact:true}).count(),1);assert.equal(await playerId(third),thirdId)
      await a.screenshot({path:'evidence/account-expansion-roster-'+mode+'.png'});console.log(mode,'actual scoped three-friend manager, starting password, replacement, Google link and immutable shared membership passed');assert.deepEqual(errors,[])
      if(bridge){
        const request=(p,task,data)=>p.evaluate(async({task,data})=>{const r=await fetch('/world/'+task,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});return {status:r.status,body:await r.json()}},{task,data})
        assert.equal((await request(a,'remove',{world,id:thirdId})).status,200)
        const pending=await request(a,'invite',{world});assert.equal(pending.status,200);assert.equal(pending.body.managed,true)
        assetDirectory=rollbackAssets;workerCode=bridgeCode;await mf.setOptions(settings('players','enabled'))
        await second.reload();await signed(second);assert.equal(await playerId(second),secondId);await second.getByText('Connected',{exact:true}).waitFor({state:'attached'});assert.equal(await button(second,'jump').count(),0)
        const fourth=await newPlayer('bridge-guest');observe(fourth);await fourth.goto(origin+'/invite#'+pending.body.token);await fourth.getByRole('textbox',{name:'Choose your username'}).fill('Bridge Friend');await fourth.getByText('Name available',{exact:true}).waitFor();await fourth.locator('input[type=checkbox]').first().check();await click(fourth,'Join World');await fourth.getByText('You’re in!',{exact:true}).waitFor();const words=await fourth.locator('code').first().textContent();await click(fourth,'Play');await signed(fourth);await fourth.getByText('Connected',{exact:true}).waitFor({state:'attached'});const fourthId=await playerId(fourth)
        await a.reload();await click(a,'Managed players');await a.getByText('Bridge Friend',{exact:true}).waitFor();await click(a,'Bridge Friend');await a.getByText('Bridge Friend',{exact:true}).locator('..').locator('[aria-label="Starting password"]').click();await a.locator('code').first().waitFor();assert.equal(await a.locator('code').first().textContent(),words);await click(a,'I’ve saved it')
        assetDirectory='game/dist';workerCode=outputFiles[0].text;await mf.setOptions(settings('players','enabled'));await fourth.reload();await signed(fourth);await fourth.getByText('Connected',{exact:true}).waitFor({state:'attached'});assert.equal(await playerId(fourth),fourthId);assert.equal(state(fourth).id,world);await button(fourth,'jump').click();await until(()=>state(fourth).p.jump?.age>0,'upgraded bridge guest jumps');console.log(mode,'account-aware old-assets bridge accepted a pending new invite, retained scoped password, player ID, shared room and re-upgrade access')
      }
    }else if(process.argv.includes("permissions")){
      const state=p=>actions.get(p).state
      const guest=clients[1],other=clients[2]
      const visit=async(p,key)=>{
        if(state(p).p.f!==0){
          if(await button(p,"close").isVisible())await button(p,"close").click()
          await button(p,"stairs-main").click()
          await until(()=>state(p).p.f===0&&!state(p).p.stair,"invited member downstairs",45000)
        }
        const marker=p.locator('.interaction-marker[data-object="'+key+'"]:visible')
        if(await marker.count()){await marker.first().click();return}
        await button(p,"map").click();await button(p,"nearby").click()
        try{await button(p,key).click()}catch(e){console.log("Fixture visit",key,state(p).p.f,state(p).p.x,state(p).p.z,await p.locator("aside").innerText());throw e}
      }
      const prior=clients.map(p=>state(p).p.bag.clean_water||0)
      const stock=state(a).storage.raw_water
      assert.equal(stock,2)
      for(const p of [guest,other])await visit(p,"stove")
      for(const p of [guest,other]){
        await button(p,"plan-clean_water").click()
        assert(await button(p,"make-clean_water").isEnabled())
      }
      await Promise.all([guest,other].map(p=>button(p,"make-clean_water").click()))
      await until(()=>[guest,other].every((p,i)=>state(p).p.bag.clean_water===prior[i+1]+1)&&state(a).storage.raw_water===0,"two invited players crafted from shared stock exactly once",20000)
      assert.equal(state(a).p.bag.clean_water,prior[0])
      // The imported disposable house has shared building materials. Verify the
      // invitee can spend those materials directly, without withdrawing them.
      assert.equal(state(guest).storage.wood,20)
      assert.equal(state(guest).storage.scrap,10)
      await visit(guest,"bench");await button(guest,"plan-nails").click();await button(guest,"make-nails").click()
      await until(()=>state(guest).p.bag.nails>=1,"invited member crafted nails")
      await visit(guest,"bench");await button(guest,"upgrade-tool_rack").click()
      await until(()=>clients.every(p=>state(p).items.find(i=>i.id==="bench")?.charges===1),"all see invited member station upgrade")
      await visit(guest,"bench");await button(guest,"plan-sewing_table").click();await button(guest,"make-sewing_table").click()
      await until(()=>state(guest).p.bag.sewing_table>=1,"invited member made station")
      await button(guest,"bag").click();await button(guest,"item-sewing_table").click();await button(guest,"furnish-sewing_table").click()
      await until(()=>state(guest).carry.startsWith("made_"),"invited member carrying new station")
      const sid=state(guest).carry
      for(const q of [[510,385],[450,400],[580,430],[390,460],[630,460],[500,320],[560,520]]){
        await guest.locator("canvas").click({position:{x:q[0],y:q[1]}})
        await button(guest,"confirm").click();await new Promise(r=>setTimeout(r,450))
        if(!state(guest).carry)break
      }
      await until(()=>clients.every(p=>state(p).items.find(i=>i.id===sid)?.on),"invited member placed station in all clients")
      await guest.reload();await signed(guest);await guest.getByText("Connected",{exact:true}).waitFor({state:"attached"})
      await until(()=>state(guest).items.find(i=>i.id===sid)?.on&&state(guest).items.find(i=>i.id==="bench")?.charges===1,"station and upgrade persist after reconnect")
      console.log(mode,"two invited players shared stock crafting, guest upgraded bench and crafted/placed sewing station, reconnect")
      assert.deepEqual(errors,[])
    }else if(housing){
      const state=p=>actions.get(p).state, member=clients[1]
      await button(member,"room").click(); await button(member,"house").click()
      for(const id of ["studio","wing","lookout","basement"]){
        await button(member,"hpreview-"+id).click();await button(member,"hbuild").click()
        await until(()=>clients.every(p=>state(p).layout?.modules.includes(id)),"invited member built "+id)
        await button(member,"house").click()
      }
      await button(member,"close").click()
      assert.equal(actions.get(member).role,"builder")
      await button(a,"stairs-lookout").click();await until(()=>state(a).p.f===2&&!state(a).p.stair,"owner reached lookout",45000)
      await until(()=>clients.slice(1).every(p=>actions.get(p).players.some(r=>r.id===state(a).p.id&&r.f===2)),"lookout presence synchronized")
      await button(a,"stairs-lookout").click();await until(()=>state(a).p.f===1&&!state(a).p.stair,"owner returned from lookout",45000)
      await button(a,"stairs-main").click();await until(()=>state(a).p.f===0&&!state(a).p.stair,"owner downstairs",45000)
      await button(a,"stairs-basement").click();await until(()=>state(a).p.f===-1&&!state(a).p.stair,"owner reached basement",45000)
      await a.reload();await signed(a);await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
      await until(()=>state(a).p.f===-1&&state(a).layout.modules.length===4,"basement and all modules survive reconnect")
      await a.screenshot({path:"evidence/shared-housing-"+mode+".png"})
      await button(a,"stairs-basement").click();await until(()=>state(a).p.f===0&&!state(a).p.stair,"owner left basement",45000)
      console.log(mode,"four authenticated clients synchronized guest-built four additions, lookout and basement traversal, reconnect")
      assert.deepEqual(errors,[])
    }else if(furniture){
      const state=p=>actions.get(p).state
      const decorator=clients[1],guest=clients[2]
      decorator.on("dialog",d=>d.accept())
      const storage=async p=>{await button(p,"map").click();await button(p,"nearby").click();await button(p,"cupboard").click();await p.locator('aside[data-panel="storage"]:visible').waitFor()}
      await storage(a);await button(a,"store-wood").click();await until(()=>state(a).storage.wood>=1,"owner placed wood in shared stock");await button(a,"close").click()
      await storage(decorator);await button(decorator,"take-wood").click();await until(()=>state(decorator).p.bag.wood>=1,"invited member took shared wood for repair");await button(decorator,"close").click()
      const together=async(id,check,description)=>await until(()=>clients.every(p=>{const i=state(p).items.find(i=>i.id===id);return i&&check(i)}),description)
      const choose=async id=>{
        await button(decorator,"room").click();await button(decorator,"catalog").click();await button(decorator,"fcat-4").click();await button(decorator,"freepick-"+id).click()
        await until(()=>state(decorator).carry.startsWith("free_"),"free furnishing created in authoritative room")
        return state(decorator).carry
      }
      const place=async()=>{
        for(const q of [[510,385],[450,400],[580,430],[390,460],[630,460],[500,320]]){
          await decorator.locator("canvas").click({position:{x:q[0],y:q[1]}})
          await button(decorator,"confirm").click()
          await new Promise(r=>setTimeout(r,450))
          if(!state(decorator).carry)return
        }
        throw Error("No valid visible position for shared furniture")
      }
      const id=await choose("rug_amber")
      await place();await together(id,i=>i.on&&i.kind==="free_rug_amber","all four see free furnishing")
      if(!await button(decorator,"move").isVisible())await button(decorator,"room").click();await button(decorator,"move").click();await button(decorator,"manage-"+id).click()
      if(await button(decorator,"fapproach-"+id).isVisible()){
        await button(decorator,"fapproach-"+id).click();await until(()=>{const i=state(decorator).items.find(i=>i.id===id),p=state(decorator).p;return !p.path.length&&Math.hypot(p.x-i.x,p.z-i.z)<1.45},"approach furniture")
        await button(decorator,"room").click();await button(decorator,"move").click();await button(decorator,"manage-"+id).click()
      }
      await button(decorator,"fstore-"+id).click();await together(id,i=>i.gone===2147483647&&!i.on,"shared storage state")
      await button(decorator,"move-"+id).click();await until(()=>state(decorator).carry===id,"same furniture restored")
      await button(decorator,"rotate").click();await place();await together(id,i=>i.on&&i.rot===1,"shared rotated restoration")
      if(!await button(decorator,"move").isVisible())await button(decorator,"room").click();await button(decorator,"move").click();await button(decorator,"manage-"+id).click()
      if(await button(decorator,"fapproach-"+id).isVisible()){
        await button(decorator,"fapproach-"+id).click();await until(()=>{const i=state(decorator).items.find(i=>i.id===id),p=state(decorator).p;return !p.path.length&&Math.hypot(p.x-i.x,p.z-i.z)<1.45},"approach restored furniture")
        await button(decorator,"room").click();await button(decorator,"move").click();await button(decorator,"manage-"+id).click()
      }
      await button(decorator,"fbreak-"+id).click();await together(id,i=>!i.on&&i.hp===0,"shared broken state")
      await button(decorator,"frepair-"+id).click();await together(id,i=>i.hp===100&&i.on,"repair synchronized")
      await button(decorator,"close").click()
      const inventory=structuredClone(state(a).p.bag)
      await button(a,"menu").click();await button(a,"account").click()
      const member=a.locator(".shared-member").filter({hasText:"Forest Friend 1"})
      assert.equal(await member.getByRole("button",{name:/construction/i}).count(),0)
      await button(a,"close").click()
      await until(()=>actions.get(guest).role==="builder","invited member gameplay access synchronized")
      await button(guest,"room").click();await button(guest,"move").click();await button(guest,"manage-"+id).click()
      if(await button(guest,"fapproach-"+id).isVisible()){
        await button(guest,"fapproach-"+id).click();await until(()=>{const i=state(guest).items.find(i=>i.id===id),p=state(guest).p;return !p.path.length&&Math.hypot(p.x-i.x,p.z-i.z)<1.45},"guest approaches foreign furnishing")
        await button(guest,"room").click();await button(guest,"move").click();await button(guest,"manage-"+id).click()
      }
      await button(guest,"fstore-"+id).click()
      await together(id,i=>i.gone===2147483647&&!i.on,"guest stores shared furniture")
      await button(guest,"close").click()
      await a.reload();await signed(a);await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
      await together(id,i=>!i.on&&i.gone===2147483647&&i.hp===100&&i.rot===1,"guest shared edit persists across reconnect")
      assert.deepEqual(state(a).p.bag,inventory)
      await Promise.all(clients.map((p,i)=>p.screenshot({path:"evidence/shared-furniture-"+mode+"-"+i+".png"})))
      console.log(mode,"actual shared furniture placement, store/restore, rotation, break/repair, member editing and reconnect passed")
      assert.deepEqual(errors,[])
    }else if(combat){
      const state=p=>actions.get(p).state
      const visit=async(p,key)=>{await button(p,"map").click();await button(p,"nearby").click();await button(p,key).click()}
      if(switchSafety){
        const original=state(a).id
        const joinAgain=async()=>{
          await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
          await a.getByRole("button",{name:"Single Player",exact:true}).click()
          await a.waitForFunction(()=>{
            const id=document.querySelector('meta[name="lb-player"]')?.content,aside=document.querySelector("aside")
            return !sessionStorage.getItem(id+":lb-active-shared")&&(aside?.hidden||aside?.dataset.panel==="room")
          })
          if(await a.locator('aside[data-panel="room"]:not([hidden]) [data-do="close"]').isVisible())await button(a,"close").click()
          await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click()
          await a.locator(".world-list-card button").first().click()
          await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
          await until(()=>state(a).id===original,"same authoritative world after switch")
        }
        await button(a,"craftMenu").click();await button(a,"plan-thread").click()
        await button(a,"make-thread").click()
        await until(()=>state(a).craft>0||state(a).p.bag.thread===1,"craft accepted exactly once")
        await joinAgain()
        await until(()=>state(a).p.bag.thread===1&&!state(a).craft,"shared craft completed once after return")
        assert.equal(state(a).p.bag.fiber||0,0)
        await until(()=>state(a).wave>0,"scheduled wave begins",100000)
        await button(a,"swing").click()
        await joinAgain()
        assert(state(a).wave>0,"active wave remains after world switch")
        assert.equal(state(a).p.bag.thread,1)
        assert.equal(state(a).p.bag.fiber||0,0)
        assert.deepEqual(errors,[])
        console.log(mode,"craft and combat/wave world switches retained exact inventory, authoritative room and clock")
      }else{
      await button(a,"bag").click();await button(a,"item-slow_mat").click();await button(a,"mat").click()
      await until(()=>state(a).items.some(i=>i.kind==="slow_mat"&&i.on),"owner deploys a real trap")
      await until(()=>state(clients[1]).items.some(i=>i.kind==="slow_mat"&&i.on),"trap is shared")
      await button(a,"quick-6").click()
      await Promise.all(clients.slice(1).map(p=>button(p,"stairs").click()))
      await until(()=>clients.every(p=>state(p).p.f===0&&!state(p).p.stair),"all four descend",45000)
      await Promise.all(clients.slice(1).map(p=>visit(p,"window")))
      await until(()=>state(a).wave>0,"scheduled wave begins",100000)
      const total=state(a).reserve+state(a).units.filter(u=>u.wave).length
      assert(total>=12,"one scaled wave")
      const initial=clients.map(p=>state(p).p.gold),house=state(a).house
      const start=Date.now(),untilWave=start+220000
      await until(()=>state(a).items.find(i=>i.id==="window")?.hp<60,"zombies visibly damage shared kitchen window",65000)
      let damaged=true,kills=0
      while(Date.now()<untilWave&&state(a).wave>0){
        await Promise.all(clients.map(async p=>{
          const actor=state(p).p
          if(actor.dead)return
          if(actor.f&&!actor.stair&&!actor.path.length){await button(p,"stairs").click({timeout:4000}).catch(()=>{});return}
          if(!actor.f&&await button(p,"swing").isVisible())await button(p,"swing").click({timeout:4000}).catch(()=>{})
        }))
        if(state(a).items.find(i=>i.id==="window")?.hp<60)damaged=true
        kills=Math.max(kills,Math.floor((clients.reduce((sum,p,i)=>sum+state(p).p.gold-initial[i],0)+state(a).house-house-(state(a).wave===0?18:0))/10))
        await new Promise(resolve=>setTimeout(resolve,760))
      }
      assert.equal(state(a).wave,0,"wave complete")
      assert(damaged,"shared window visibly damaged")
      assert(kills>=1,"cooperative action defeated at least one actual zombie")
      assert.equal(state(a).paid.filter(key=>key.endsWith("-3")).length,1)
      const mat=state(a).items.find(i=>i.kind==="slow_mat"&&i.on)
      assert(mat&&mat.charges<10,"shared trap was triggered")
      await until(()=>!state(a).p.dead,"owner safely respawned")
      if(state(a).p.f){await button(a,"stairs").click();await until(()=>state(a).p.f===0&&!state(a).p.stair,"owner downstairs for repair",45000)}
      await visit(a,"window")
      await button(a,"repair").waitFor({timeout:30000})
      const damagedHp=state(a).items.find(i=>i.id==="window").hp
      await button(a,"repair").click()
      await until(()=>state(a).items.find(i=>i.id==="window").hp>damagedHp,"actual structural repair")
      await until(()=>state(clients[1]).items.find(i=>i.id==="window").hp>damagedHp,"repair state shared")
      await Promise.all(clients.map((p,i)=>p.screenshot({path:"evidence/shared-defense-"+mode+"-"+i+".png"})))
      console.log(mode,"shared Night 3 complete",JSON.stringify({initialWaveTotal:total,kills,house:state(a).house,durationMs:Date.now()-start,paid:state(a).paid.length}))
      for(const p of clients){
        await until(()=>!state(p).p.dead,"safe respawn")
        if(!state(p).p.f)await button(p,"stairs").click()
      }
      await until(()=>clients.every(p=>state(p).p.f===1&&!state(p).p.stair),"all return upstairs",45000)
      await Promise.all(clients.map(p=>visit(p,"bed")))
      await until(()=>clients.every(p=>state(p).day===4),"coordinated sleep and dawn",45000)
      assert.deepEqual(errors,[])
      }
    }else{
    const roomId=actions.get(a).state.id
    const anonymous=await mf.dispatchFetch(origin+"/world/socket/"+roomId+"?wire=3",{method:"GET",headers:{Origin:origin,Upgrade:"websocket"}})
    assert([401,403].includes(anonymous.status)&&!anonymous.webSocket)
    const outsider=await newPlayer("uninvited-existing");observe(outsider)
    await click(outsider,"Continue with Google");await click(outsider,"Fixture Google");await signed(outsider)
    const outsiderId=await outsider.locator('meta[name="lb-player"]').getAttribute("content")
    const opened=await outsider.evaluate(id=>new Promise(resolve=>{
      const socket=new WebSocket(location.origin.replace(/^http/,"ws")+"/world/socket/"+id+"?wire=3")
      const timer=setTimeout(()=>{socket.close();resolve(false)},5000)
      socket.onopen=()=>{clearTimeout(timer);socket.close();resolve(true)}
      socket.onclose=()=>{clearTimeout(timer);resolve(false)}
      socket.onerror=()=>{clearTimeout(timer);resolve(false)}
    }),roomId)
    assert.equal(opened,false,"nonmember must not connect to another shared world")
    assert.equal(actions.get(a).state.p.look.top,1)
    const beforeBytes=clients.map(p=>actions.get(p).bytes)
    const frames=await Promise.all(clients.map(frameSample))
    console.log(mode,"four-player frame samples",frames)
    console.log(mode,"steady idle bytes per second",clients.map((p,i)=>Math.round((actions.get(p).bytes-beforeBytes[i])/3)))
    const person=clients[2]
    await button(person,"bag").click()
    await button(person,"item-bat").click()
    await button(person,"close").click()
    await until(()=>actions.get(person).state.p.xp.done_bag===1,"shared journal inspection")
    await person.locator("#quest-tracker").getByText("Inspect your bag",{exact:true}).waitFor({state:"hidden"})
    await button(person,"look").click()
    await button(person,"cycle-top").click()
    await button(person,"wear").click()
    await until(()=>actions.get(clients[1]).players.find(p=>p.name==="Forest Friend 2")?.look.top===1,"remote wardrobe appearance")
    const stick=await person.locator("#stick").boundingBox()
    const previous=actions.get(person).state.p
    const prior={x:previous.x,z:previous.z}
    await person.mouse.move(stick.x+stick.width/2,stick.y+stick.height/2)
    await person.mouse.down()
    await person.mouse.move(stick.x+stick.width*.8,stick.y+stick.height*.5)
    await new Promise(resolve=>setTimeout(resolve,700))
    await person.mouse.up()
    await until(()=>Math.hypot(actions.get(person).state.p.x-prior.x,actions.get(person).state.p.z-prior.z)>.05,"virtual joystick movement")
    const before=actions.get(clients[1]).players.find(p=>p.name==="Forest Friend 2")
    await clients[2].keyboard.down("KeyD")
    await new Promise(resolve=>setTimeout(resolve,1400))
    await clients[2].keyboard.up("KeyD")
    const after=actions.get(clients[1]).players.find(p=>p.name==="Forest Friend 2")
    assert(Math.hypot(before.x-after.x,before.z-after.z)>.1,"remote position must change through actual keyboard input")
    if(mode!=="webkit"){
      const session=await person.context().newCDPSession(person)
      await session.send("Network.emulateNetworkConditions",{offline:false,latency:250,downloadThroughput:50000,uploadThroughput:25000})
      const old=actions.get(person).state.p,previous={x:old.x,z:old.z}
      await person.keyboard.down("KeyA");await new Promise(resolve=>setTimeout(resolve,1400));await person.keyboard.up("KeyA")
      await session.send("Network.emulateNetworkConditions",{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
      await until(()=>Math.hypot(actions.get(person).state.p.x-previous.x,actions.get(person).state.p.z-previous.z)>.1,"movement recovers on throttled network")
      await session.detach()
    }
    // Opposing movement near the landing can already start a flight.
    const actor=()=>actions.get(person).state.p
    console.log(mode,"post movement",actor().f,actor().stair,actor().x,actor().z)
    if(actor().stair)await button(person,"descend").click()
    else await button(person,"stairs").click()
    await until(()=>actions.get(clients[2]).state.p.f===0&&!actions.get(clients[2]).state.p.stair,"continuous shared stair descent")
    await until(()=>actions.get(a).players.find(p=>p.name==="Forest Friend 2")?.f===0,"remote stairs floor change")
    const visit=async(p,key)=>{await button(p,"map").click();await button(p,"nearby").click();await button(p,key).click()}
    await visit(person,"fiber")
    await until(()=>actions.get(person).state.p.bag.fiber>=2,"shared harvesting through normal gathering interface")
    await until(()=>actions.get(a).state.items.find(i=>i.id==="fiber")?.gone>=0,"resource depletion is visible in other clients")
    await button(person,"craftMenu").click()
    await button(person,"plan-thread").click()
    await button(person,"make-thread").click()
    await until(()=>actions.get(person).state.p.bag.thread>0,"shared crafting consumes resources and yields thread")
    await visit(person,"cupboard")
    await button(person,"store-thread").waitFor({timeout:30000})
    await button(person,"store-thread").click()
    await until(()=>actions.get(person).state.storage.thread>0,"shared cupboard receives crafted item")
    await button(person,"take-thread").waitFor()
    await button(clients[3],"stairs").click()
    await until(()=>actions.get(clients[3]).state.p.f===0&&!actions.get(clients[3]).state.p.stair,"second player downstairs")
    await visit(clients[3],"cupboard")
    await button(clients[3],"take-thread").waitFor({timeout:30000})
    await button(clients[3],"take-thread").click()
    await until(()=>actions.get(clients[3]).state.p.bag.thread>0,"other player retrieves same crafted item")
    await button(person,"take-thread").waitFor({state:"hidden"})
    await button(person,"close").click()
    await button(clients[3],"close").click()
    await button(clients[2],"stairs").click()
    await until(()=>actions.get(clients[2]).state.p.f===1&&!actions.get(clients[2]).state.p.stair,"continuous shared stair ascent")
    await visit(a,"shelf")
    await until(()=>actions.get(a).state.carry==="shelf","owner carries actual bookcase")
    await button(a,"stairs").click()
    await until(()=>actions.get(a).state.p.f===0&&!actions.get(a).state.p.stair,"owner carries bookcase down stairs")
    await button(a,"barricade").click()
    await until(()=>!actions.get(a).state.p.path.length&&actions.get(a).state.p.x<-7,"approach kitchen barricade")
    await button(a,"confirm").click()
    await until(()=>actions.get(a).state.carry===""&&actions.get(a).state.items.find(i=>i.id==="shelf").f===0,"actual shared furniture placement")
    await until(()=>actions.get(clients[1]).state.items.find(i=>i.id==="shelf").f===0,"bookcase placement synchronized")
    await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click();await a.getByRole("button",{name:"Single Player",exact:true}).click()
    await a.locator(".slot").getByText("Shared World",{exact:true}).waitFor({state:"hidden"})
    await button(a,"look").click()
    assert.match(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(),/star/i)
    await button(a,"close").click()
    await until(()=>actions.get(clients[1]).players.length===2,"owner may leave while friends remain")
    await button(a,"menu").click();await drawer(a,"worlds");await button(a,"worlds").click();await a.locator(".world-list-card button").first().click()
    await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    const guest=clients[1],id=actions.get(guest).state.p.id
    await guest.reload()
    await signed(guest)
    await guest.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    assert.equal(await guest.locator('meta[name="lb-player"]').getAttribute("content"),id)
    await Promise.all(clients.map((p,i)=>p.screenshot({path:"evidence/shared-"+mode+"-"+i+".png"})))
    const sharedId=actions.get(guest).state.id
    await mf.setOptions(settings("players","disabled"))
    await guest.reload();await button(guest,"single-player").waitFor()
    assert.equal(await guest.locator('meta[name="lb-player"]').getAttribute("content"),id)
    assert.equal(await guest.locator('meta[name="lb-shared"]').count(),0)
    assert.equal(await guest.evaluate(()=>fetch("/world/list",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(r=>r.status)),404)
    await mf.setOptions(settings("players","enabled"))
    await guest.reload();await signed(guest)
    await guest.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    assert.equal(actions.get(guest).state.id,sharedId)
    if(process.argv.includes("radio-test")){
      assert.equal(actions.get(guest).state.p.xp.quest_radio,1)
      assert.equal(actions.get(guest).state.p.xp.radio_b,1)
      assert(!actions.get(guest).state.p.xp.radio_warned)
      const warned=clients[2]
      await warned.reload();await signed(warned)
      await warned.getByText("Connected",{exact:true}).waitFor({state:"attached"})
      assert.equal(actions.get(warned).state.id,sharedId)
      assert.equal(actions.get(warned).state.p.xp.radio_warned,1)
      assert(!actions.get(warned).state.p.xp.radio_b)
      assert(!actions.get(warned).state.p.xp.quest_radio)
      console.log("Radio ownership and warning receipts survived room recovery")
    }
    assert.equal(actions.get(guest).state.p.id,id)
    console.log(mode,"compatible rollback disabled room entry, preserved invited identity; re-upgrade recovered room and player")
    await a.reload();await signed(a)
    await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    await button(guest,"menu").click();await button(guest,"account").click();await button(guest,"username").click()
    await guest.getByRole("textbox",{name:"Choose username"}).fill("Forest Scout 1")
    await guest.getByText("Available",{exact:true}).waitFor()
    await guest.getByRole("button",{name:"Save username"}).click()
    await guest.getByText("Saved",{exact:true}).waitFor()
    await button(guest,"close").click()
    await until(()=>actions.get(a).players.some(p=>p.name==="Forest Scout 1"),"custom username synchronized across sockets")
    await button(a,"menu").click();await button(a,"account").click()
    const member=a.locator(".shared-member").filter({hasText:"Forest Friend 3"})
    assert.equal(await member.getByRole("button",{name:/construction/i}).count(),0)
    await member.getByRole("button",{name:"Remove",exact:true}).click()
    await until(()=>!actions.get(guest).players.some(p=>p.name==="Forest Friend 3"),"revoked member removed from live world")
    const removed=clients[3]
    await removed.waitForFunction(()=>document.querySelector("#shared-status")?.hidden===true)
    const remaining=await removed.evaluate(()=>fetch("/world/list",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(r=>r.json()))
    assert.equal(remaining.worlds.filter(w=>w.allowed).length,0)
    assert.equal(remaining.worlds.find(w=>w.id===sharedId)?.role,"former")
    assert.equal(remaining.worlds.find(w=>w.id===sharedId)?.allowed,false)
    assert.match(await removed.locator('meta[name="lb-player"]').getAttribute("content"),/^[A-Z2-9]{26}$/)
    console.log(mode,"live alias change, automatic member gameplay and owner removal passed")
    await click(a,"Managed player invitation")
    const newQr=await a.getByAltText("Private invitation QR code").getAttribute("src")
    const png=PNG.sync.read(Buffer.from(newQr.split(",")[1],"base64")),decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height)
    assert(decoded)
    await outsider.goto(decoded.data)
    await outsider.locator('input[type=checkbox]').first().check()
    await click(outsider,"Join World")
    await signed(outsider);await outsider.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    assert.equal(await outsider.locator('meta[name="lb-player"]').getAttribute("content"),outsiderId)
    assert.equal(actions.get(outsider).state.id,roomId)
    console.log(mode,"anonymous and signed nonmember room denial, then existing-account invitation acceptance passed")
    await outsider.context().close()
    console.log(mode,"four active authenticated players; three private QR invitations decoded and enrolled; remote keyboard movement and reconnect passed")
    console.log("Received frames and bytes",clients.map(p=>{const {frames,bytes}=actions.get(p);return {frames,bytes}}))
    console.log("Action acknowledgment latency in milliseconds",clients.map(p=>{const v=(roundTrips.get(p)||[]).sort((a,b)=>a-b);return {count:v.length,p50:v[Math.floor(v.length*.5)],p95:v[Math.floor(v.length*.95)]}}))
    assert.deepEqual(errors,[])
    process.exitCode=0
    }
  }else{
  await button(a,"map").click()
  await a.locator(".district-map").waitFor()
  await button(a,"pin-3").click()
  await button(a,"track-3").waitFor()
  const assets = await a.evaluate(async()=>{
    const map=document.querySelector(".district-map image").getAttribute("href")
    const svg=await fetch(map)
    const tile=await fetch("/assets/road_-1_-1.js")
    return [svg.ok,(await svg.text()).includes("<svg"),tile.ok,Array.isArray(await tile.json())]
  })
  assert.deepEqual(assets,[true,true,true,true])
  await button(a,"close").click()
  console.log(mode,"signed Google fixture reached game, map and road through local Worker")
  const tag = a.locator("#player-tag")
  await a.waitForFunction(() => / [0-9]+$/.test(document.querySelector("#player-tag")?.textContent))
  const originalName = await tag.textContent()
  const menu = await button(a, "menu").elementHandle()
  await button(a,"menu").click();await drawer(a,"save")
  await button(a, "save").click()
  await a.locator(".menu small").filter({ hasText: "Saved" }).waitFor()
  assert(await menu.evaluate(el => el.isConnected), "saving must preserve the Menu button")
  await button(a, "menu").click()
  await button(a,"account").click()
  await button(a,"username").click()
  const first = originalName.startsWith("Amber ") ? "River" : "Amber"
  await a.getByRole("textbox",{name:"Choose username"}).fill(first+" Fox")
  await a.getByText("Available",{exact:true}).waitFor()
  const saveName = a.getByRole("button",{name:"Save username"})
  failRename.add(a.context())
  await saveName.click()
  await a.getByText(/Could not save/).waitFor()
  assert.equal(await tag.textContent(),originalName)
  await saveName.click()
  await a.locator("#username-settings [role=status]").filter({hasText:"Saved"}).waitFor()
  const changedName = await tag.textContent()
  assert.equal(changedName,first+" Fox")
  await button(a,"close").click()
  if (!dual) {
    const playerId = async (p) => p.locator('meta[name="lb-player"]').getAttribute("content")
    const managerId = await playerId(a)
    const guest = await newPlayer("new-player")
    await earlierWorld(guest)
    const unexpected = []
    guest.on("dialog", async (d) => {
      unexpected.push(d.type())
      await d.dismiss()
    })
    await mf.setOptions(settings("players"))
    await a.reload()
    await signed(a)
    assert.equal(await playerId(a), managerId)
    await guest.reload()
    await click(guest, "Continue with Google")
    await click(guest, "Fixture Google")
    await signed(guest)
    const newId = await playerId(guest)
    assert(newId && managerId && newId !== managerId)
    assert.equal(await guest.locator('meta[name="lb-preview-import"]').count(), 0)
    await button(guest, "look").click()
    assert.doesNotMatch(await guest.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
    await button(guest, "cycle-top").click()
    await button(guest, "wear").click()
    await account(guest)
    assert.equal(await guest.locator('[aria-label="Managed players"]').count(), 1)
    assert.equal(await guest.locator('[aria-label="Create managed player"]').count(), 0)
    await click(guest, "Sign out")
    // A second signed subject on the same browser must see an empty personal profile.
    identities.set(guest.context(), "other-player")
    await click(guest, "Continue with Google")
    await click(guest, "Fixture Google")
    await signed(guest)
    const otherId = await playerId(guest)
    assert(otherId && otherId !== newId && otherId !== managerId)
    await button(guest, "look").click()
    assert.doesNotMatch(await guest.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
    await button(guest, "close").click()
    await account(guest)
    await click(guest, "Sign out")
    identities.set(guest.context(), "new-player")
    await click(guest, "Continue with Google")
    await click(guest, "Fixture Google")
    await signed(guest)
    assert.equal(await playerId(guest), newId)
    await button(guest, "look").click()
    assert.match(await guest.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
    assert.deepEqual(unexpected, [])
    await guest.context().close()
    console.log(mode, "independent player signed in twice, with scoped Players controls and no broad management or legacy import")
  }
  await button(a, "look").click()
  if (dual) {
    assert.match(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
    console.log(mode, "original family sign-in and one-time import passed")
  } else await button(a, "cycle-top").click()
  await button(a, "wear").click()
  await account(a)
  await click(a, "Managed players")
  for (const control of await a.locator("button:visible,a:visible").all()) assert.match((await control.innerText()).trim(),/^[A-Za-z]+$/)
  await a.locator("form input[type=checkbox]").check()
  const alias = await a.locator("select").inputValue()
  await click(a, "Create managed player")
  await a.locator("code").nth(1).waitFor()
  const [words, pass] = await a.locator("code").allTextContents()
  await click(a, "I’ve saved it")
  const child = await newPlayer()
  await enter(child, words, pass)
  await child.getByText(alias,{exact:true}).first().waitFor({state:"attached"})
  assert.equal(await child.locator("#player-tag").textContent(),alias)
  await account(child)
  await click(child, "Sign out")
  await enter(child, words)
  console.log(mode, "managed setup and remembered browser passed")
  await click(a, "Managed players")
  await click(a, alias)
  a.on("dialog", (d) => d.accept())
  await click(a, "Replace words")
  await a.locator("code").nth(1).waitFor()
  const [updated, setup] = await a.locator("code").allTextContents()
  assert.notEqual(updated, words)
  await child.reload()
  if (dual) await click(child, "Player sign-in")
  else {await click(child,"Sign In");await click(child,"Managed Player Login")}
  await child.getByText("Managed Player Login", { exact: true }).waitFor()
  await enter(child, updated, setup)
  console.log(mode, "revoked old login and returned to managed profile")
  await click(a, "I’ve saved it")
  await click(a, "Sign out")
  await enter(
    a,
    updated,
    await (async () => {
      await account(child)
      child.once("dialog", (d) => d.accept())
      await click(child, "New setup pass")
      return child.locator("code").innerText()
    })(),
  )
  await button(a, "look").click()
  assert.doesNotMatch(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
  await button(a, "close").click()
  await account(a)
  await click(a, "Sign out")
  await click(a, "Continue with Google")
  await click(a, "Fixture Google")
  await signed(a)
  await button(a, "look").click()
  assert.match(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
  console.log(mode, "shared browser kept both players separate")
  await button(a, "close").click()
  await account(a)
  await click(a, "Google backup access")
  await click(a, "Create backup key")
  await click(a, "Fixture Google")
  const recovery = await a.locator("code").innerText()
  await click(a, "I’ve saved it")
  await click(a, "Sign out")
  await click(a, "Google backup key")
  await a.locator("input[name=key]").fill(recovery)
  await click(a, "Use backup key")
  await signed(a)
  await button(a, "look").click()
  assert.match(await a.locator(".portrait-studio article [aria-pressed=true]").innerText(), /star/i)
  await a.waitForFunction(n => document.querySelector("#player-tag")?.textContent===n,changedName)
  assert.deepEqual(errors, [])
  console.log(mode, "fresh Google fixture and backup key recovered original account")
  }
  }
} finally {
  await browser?.close()
  sockets.close()
  server.close()
  await mf.dispose()
}
