// Offline browser fixture. Only the simulated test origin and a local stand-in for
// the Google SDK are reachable. No production test path, secrets or family IDs.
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
const mode = process.argv.includes("webkit") ? "webkit" : "chromium"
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
    res.writeHead(result.status, headers)
    res.end(Buffer.from(await result.arrayBuffer()))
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
const sockets=new WebSocketServer({noServer:true})
server.on("upgrade",async(req,socket,head)=>{
 socket.on("error",()=>{})
 try{
   assert.equal(req.headers.host,host)
   const result=await mf.dispatchFetch(origin+req.url,{method:"GET",headers:req.headers})
   if(result.status!==101||!result.webSocket){socket.end("HTTP/1.1 "+result.status+" Denied\r\n\r\n");return}
   const worker=result.webSocket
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
const settings = (stage,sharedMode=multiplayer?"enabled":"disabled") =>
  convertV4MiniflareOptions({
    modules: true,
    script: outputFiles[0].text,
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
        if (!/^\/(index\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(file))
          return new LocalResponse(null, { status: 404 })
        const type = {
          js: "application/javascript",
          css: "text/css",
          svg: "image/svg+xml",
          html: "text/html",
          woff: "font/woff",
          woff2: "font/woff2",
        }[file.split(".").pop()]
        return new LocalResponse(readFileSync(join("game/dist", file)), { headers: { "Content-Type": type } })
      },
    },
  })
// Model an upgrade of the existing manager in a disposable directory.
const mf = new Miniflare(settings(multiplayer?"players":"verify"))
const errors = []
let browser
const sdk =
  "window.google={accounts:{id:{initialize(c){this.c=c},renderButton(el){const btn=document.createElement('button');btn.textContent='Fixture Google';btn.onclick=async()=>this.c.callback({credential:await window.fixture(this.c.nonce)});el.append(btn)}}}}"
const failRename = new WeakSet()
const identities = new WeakMap()
async function newPlayer(identity = "fixture") {
  const c = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: mode === "webkit",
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
const button = (p, cmd) => p.locator('[data-do="' + cmd + '"]:visible').first()
const signed = async (p) => button(p, "look").waitFor()
async function account(p) {
  await button(p, "menu").click()
  await button(p, "account").click()
  await button(p,"signin-settings").click()
  await p.locator('[aria-label="Sign out"]').waitFor()
}
async function enter(p, words, pass) {
  await p.locator('input[name="words"]').fill(words)
  if (pass) {
    await click(p, "New browser? Enter a setup pass")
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
          channel: process.platform === "win32" && !process.argv.includes("software") ? "chrome" : undefined,
          args: ["--enable-unsafe-swiftshader"],
        })
  const a = await newPlayer()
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
    await button(p, "menu").click()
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
  await click(a, "Continue with Google")
  await click(a, "Fixture Google")
  await signed(a)
  if(multiplayer){
    const clients=[a]
    const actions=new Map()
    const observe=p=>{p.on("websocket",ws=>{if(ws.url().includes("/world/socket/"))ws.on("framereceived",event=>{
      try{const m=JSON.parse(event.payload);if(m.type==="snapshot"||m.type==="delta"){const previous=actions.get(p);actions.set(p,{...m,state:m.state||previous?.state,frames:(previous?.frames||0)+1,bytes:(previous?.bytes||0)+event.payload.length})}}catch{}
    })})}
    observe(a)
    await a.waitForFunction(()=>document.querySelector("#player-tag")?.textContent!=="Player")
    a.on("dialog",d=>d.accept())
    await button(a,"menu").click()
    await button(a,"account").click()
    await click(a,"Invite Player")
    await click(a,"New shared world")
    const invites=[]
    for(let i=1;i<=3;i++){
      await a.getByAltText("Private invitation QR code").waitFor()
      const encoded=await a.getByAltText("Private invitation QR code").getAttribute("src")
      const png=PNG.sync.read(Buffer.from(encoded.split(",")[1],"base64"))
      const decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height)
      assert(decoded?.data.startsWith(origin+"/invite#"))
      invites.push(decoded.data)
      const p=await newPlayer("guest-"+i);observe(p);clients.push(p)
      await p.goto(decoded.data)
      await p.getByRole("textbox",{name:"Choose your username"}).fill("Forest Friend "+i)
      await p.getByText("Name available",{exact:true}).waitFor()
      await p.locator('input[type=checkbox]').check()
      await click(p,"Join World")
      await p.getByText("You’re in!",{exact:true}).waitFor()
      assert.equal(await p.locator("code").first().textContent().then(x=>x.split(" ").length),3)
      await click(p,"Play")
      await signed(p)
      await p.getByText("Connected",{exact:true}).waitFor({state:"attached"})
      await click(a,"Done")
      if(i<3)await click(a,"Invite Player")
    }
    await click(a,"Enter shared world")
    await a.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    for(const p of clients)await p.waitForFunction(()=>document.querySelectorAll(".remote-player-tag").length===3)
    assert.equal(new Set(clients.map(p=>actions.get(p).state.p.id)).size,4)
    const before=actions.get(clients[1]).players.find(p=>p.name==="Forest Friend 2")
    await clients[2].keyboard.down("KeyD")
    await new Promise(resolve=>setTimeout(resolve,1400))
    await clients[2].keyboard.up("KeyD")
    const after=actions.get(clients[1]).players.find(p=>p.name==="Forest Friend 2")
    assert(Math.hypot(before.x-after.x,before.z-after.z)>.1,"remote position must change through actual keyboard input")
    const guest=clients[1],id=actions.get(guest).state.p.id
    await guest.reload()
    await signed(guest)
    await guest.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    assert.equal(await guest.locator('meta[name="lb-player"]').getAttribute("content"),id)
    await Promise.all(clients.map((p,i)=>p.screenshot({path:"evidence/shared-"+mode+"-"+i+".png"})))
    const sharedId=actions.get(guest).state.id
    await mf.setOptions(settings("players","disabled"))
    await guest.reload();await signed(guest)
    assert.equal(await guest.locator('meta[name="lb-player"]').getAttribute("content"),id)
    assert.equal(await guest.locator('meta[name="lb-shared"]').count(),0)
    assert.equal(await guest.evaluate(()=>fetch("/world/list",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(r=>r.status)),404)
    await mf.setOptions(settings("players","enabled"))
    await guest.reload();await signed(guest)
    await guest.getByText("Connected",{exact:true}).waitFor({state:"attached"})
    assert.equal(actions.get(guest).state.id,sharedId)
    assert.equal(actions.get(guest).state.p.id,id)
    console.log(mode,"compatible rollback disabled room entry, preserved invited identity; re-upgrade recovered room and player")
    console.log(mode,"four active authenticated players; three private QR invitations decoded and enrolled; remote keyboard movement and reconnect passed")
    console.log("Received frames and bytes",clients.map(p=>{const {frames,bytes}=actions.get(p);return {frames,bytes}}))
    assert.deepEqual(errors,[])
    process.exitCode=0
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
  await button(a,"menu").click()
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
    assert.doesNotMatch(await button(guest, "cycle-top").getAttribute("aria-label"), /star/i)
    await button(guest, "cycle-top").click()
    await button(guest, "wear").click()
    await account(guest)
    assert.equal(await guest.locator('[aria-label="Managed players"]').count(), 0)
    await click(guest, "Sign out")
    // A second signed subject on the same browser must see an empty personal profile.
    identities.set(guest.context(), "other-player")
    await click(guest, "Continue with Google")
    await click(guest, "Fixture Google")
    await signed(guest)
    const otherId = await playerId(guest)
    assert(otherId && otherId !== newId && otherId !== managerId)
    await button(guest, "look").click()
    assert.doesNotMatch(await button(guest, "cycle-top").getAttribute("aria-label"), /star/i)
    await button(guest, "close").click()
    await account(guest)
    await click(guest, "Sign out")
    identities.set(guest.context(), "new-player")
    await click(guest, "Continue with Google")
    await click(guest, "Fixture Google")
    await signed(guest)
    assert.equal(await playerId(guest), newId)
    await button(guest, "look").click()
    assert.match(await button(guest, "cycle-top").getAttribute("aria-label"), /star/i)
    assert.deepEqual(unexpected, [])
    await guest.context().close()
    console.log(mode, "independent player signed in twice, without management or legacy import")
  }
  await button(a, "look").click()
  if (dual) {
    assert.match(await button(a, "cycle-top").getAttribute("aria-label"), /star/i)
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
  assert.doesNotMatch(await button(a, "cycle-top").getAttribute("aria-label"), /star/i)
  await button(a, "close").click()
  await account(a)
  await click(a, "Sign out")
  await click(a, "Continue with Google")
  await click(a, "Fixture Google")
  await signed(a)
  await button(a, "look").click()
  assert.match(await button(a, "cycle-top").getAttribute("aria-label"), /star/i)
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
  assert.match(await button(a, "cycle-top").getAttribute("aria-label"), /star/i)
  await a.waitForFunction(n => document.querySelector("#player-tag")?.textContent===n,changedName)
  assert.deepEqual(errors, [])
  console.log(mode, "fresh Google fixture and backup key recovered original account")
  }
} finally {
  await browser?.close()
  sockets.close()
  server.close()
  await mf.dispose()
}
