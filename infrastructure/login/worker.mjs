import { act, initialize, Refused } from "./identity.mjs"
import { page } from "./page.mjs"
import { browser } from "./client.mjs"
import family from "../preview/worker.mjs"
import { invitePage,inviteBrowser } from "./invite-page.mjs"
import { SharedRoom } from "./room.mjs"
import { seedDigest } from "./room-store.mjs"
import { createArchive,worldId } from "../../game/src/room.ts"
import { worldResetEpoch, sharedWire } from "../../game/src/world-reset.ts"
export { SharedRoom }

const base = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
}
function reply(status, body = null, type = "text/plain", options = {}) {
  return new Response(body, { status, headers: { ...base, "Content-Type": type, ...options } })
}

// Only this Worker can reach the single serialized identity directory.
// There is no client-supplied object name, database binding or SQL endpoint.
export class PlayerDirectory {
  constructor(ctx, env) {
    this.env = env
    this.db = {
      sql: (statement, ...values) => ctx.storage.sql.exec(statement, ...values).toArray(),
      atomic: (fn) => ctx.storage.transactionSync(fn),
    }
    initialize(this.db.sql,this.db.atomic)
  }
  async fetch(request) {
    try {
      const result = await act(this.db, this.env, await request.json())
      return Response.json(result)
    } catch (err) {
      return new Response(null, { status: err instanceof Refused ? err.status : 503 })
    }
  }
}
const actions = new Set([
  "profile",
  "nickname",
  "support-code", "support-inspect",
  "appearance","password-name","password-create","password-login","password-recover","password-link",
  "start",
  "google",
  "words",
  "backup",
  "pass",
  "replace",
  "create",
  "logout",
  "signout-all",
  "disconnect",
  "forget",
  "pause",
  "resume",
  "starting-words",
  "starting-ack",
  "transfer-sign",
  "transfer-verify",
])
async function access(request, env, task, data) {
  const input = {
    task,
    data,
    cookies: request.headers.get("Cookie") || "",
    ip: request.headers.get("CF-Connecting-IP") || "unknown",
  }
  const directory = env.PLAYERS.get(env.PLAYERS.idFromName("development-login-v1"))
  const result = await directory.fetch("https://directory.invalid/", {
    method: "POST",
    body: JSON.stringify(input),
  })
  if (!result.ok) return reply(result.status)
  const { body, set } = await result.json()
  const response = reply(200, JSON.stringify(body), "application/json")
  for (const c of set) response.headers.append("Set-Cookie", c)
  if (body.ok || task === "logout" || task === "signout-all")
    response.headers.append(
      "Set-Cookie",
      "__Host-lb-family=; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=0",
    )
  return response
}
function signInPage(google, status = 200) {
  const nonce = crypto.randomUUID().replaceAll("-", "")
  const csp =
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; manifest-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'nonce-" +
    nonce +
    "'"
  const policy = google
    ? csp
        .replace(
          "style-src 'unsafe-inline'",
          "style-src 'unsafe-inline' https://accounts.google.com/gsi/style",
        )
        .replace("connect-src 'self'", "connect-src 'self' https://accounts.google.com/gsi/") +
      " https://accounts.google.com/gsi/client; frame-src https://accounts.google.com/gsi/"
    : csp
  return reply(status, page(google, nonce), "text/html; charset=utf-8", { "Content-Security-Policy": policy })
}
const worldTasks=new Set(["code","add","inspect","list","create","members","invite","preview","redeem","name-check","enroll-ack","revoke","role","remove","unblock","leave","grant","offer-owner","cancel-owner","accept-owner"])
function roomsEnabled(env){return env.LB_MODE==="players"&&env.LB_SHARED_MODE==="enabled"&&!!env.ROOMS}
function roomFor(env,id){return env.ROOMS.get(env.ROOMS.idFromName(id))}
const resetChecks=new WeakMap()
async function ensureWorldReset(request,env){
  if(!roomsEnabled(env))return true
  if(resetChecks.get(env)===true)return true
  const begun=await access(request,env,"world-reset-begin",{epoch:worldResetEpoch})
  if(!begun.ok)return false
  const status=await begun.json()
  if(status.finished){resetChecks.set(env,true);return true}
  const seed=await seedDigest()
  let latest=status
  for(const {world,owner} of status.rooms){
    if(!worldId.safeParse(world).success||!/^[A-Z2-9]{26}$/.test(owner))return false
    const reset=await roomFor(env,world).fetch("https://room.invalid/reset-world",{method:"POST",body:JSON.stringify({id:world,owner,epoch:worldResetEpoch})})
    if(!reset.ok)return false
    const marked=await access(request,env,"world-reset-done",{epoch:worldResetEpoch,world,owner,seed})
    if(!marked.ok)return false
    latest=await marked.json()
  }
  if(latest.finished)resetChecks.set(env,true)
  return latest.finished===true
}
async function worldResetReady(request,env){
  if(resetChecks.get(env)===true)return true
  const response=await access(request,env,"world-reset-status",{epoch:worldResetEpoch})
  if(!response.ok)throw Error("World reset status unavailable")
  const status=await response.json()
  if(typeof status.finished!=="boolean")throw Error("Invalid world reset status")
  if(!status.finished)return false
  resetChecks.set(env,true)
  return true
}
async function worldRoute(request,env,url){
  if(!roomsEnabled(env))return reply(404)
  if(!await worldResetReady(request,env))return reply(503)
  const socket=url.pathname.match(/^\/world\/socket\/([A-Z2-9]{26})$/)
  if(socket){
    if(request.method!=="GET"||request.headers.get("origin")!==url.origin||request.headers.get("upgrade")?.toLowerCase()!=="websocket")return reply(403)
    const checked=await access(request,env,"world-authorize",{world:socket[1]})
    if(!checked.ok)return checked
    const auth=await checked.json()
    if(url.searchParams.get("wire")!==String(sharedWire))return reply(426)
    if(auth.world!==socket[1]||!/^[A-Z2-9]{26}$/.test(auth.id)||!/^[a-f0-9]{64}$/.test(auth.verifier))return reply(503)
    // A stale tab can carry a newly switched browser cookie. Reject it before
    // it can replace the current session's room connection.
    const protocol=request.headers.get("Sec-WebSocket-Protocol")
    if(protocol!=="lb."+auth.id)return reply(403)
    const connection=await roomFor(env,auth.world).fetch(new Request("https://room.invalid/connect",{headers:{Upgrade:"websocket","x-lb-world":auth.world,"x-lb-player":auth.id,"x-lb-verifier":auth.verifier,"x-lb-wire":String(sharedWire),"Sec-WebSocket-Protocol":protocol}}))
    if(connection.status===101)await access(request,env,"world-played",{world:auth.world}).catch(()=>{})
    return connection
  }
  const task=url.pathname.slice(7)
  if(!worldTasks.has(task))return reply(404)
  if(request.method!=="POST"||request.headers.get("Origin")!==url.origin||request.headers.get("Content-Type")?.split(";")[0]!=="application/json")return reply(403)
  const size=Number(request.headers.get("Content-Length")),cap=task==="create"?1200000:8192
  if(!Number.isInteger(size)||size<2||size>cap)return reply(400)
  let data
  try{data=await request.json()}catch{return reply(400)}
  if(!data||typeof data!=="object"||Array.isArray(data))return reply(400)
  if(task==="create"){
    if(typeof data.request!=="string"||!/^[a-f0-9-]{36}$/.test(data.request))return reply(426)
    if(data.epoch!==worldResetEpoch)return reply(426)
    const worldName=typeof data.name==="string"?data.name.trim():""
    if(worldName.length<3||worldName.length>40||!/^[A-Za-z0-9 '’-]+$/.test(worldName))return reply(400)
    const check=await access(request,env,"world-list",{})
    if(!check.ok)return check
    const who=await check.json()
    if(!who.host)return reply(403)
    if(data.confirm!==true)return reply(400)
    try{createArchive("A".repeat(26),"B".repeat(26),data.copy)}catch{return reply(400)}
    const seed=await seedDigest(data.copy)
    const reservation=await access(request,env,"world-create",{name:worldName,seed,confirm:true,request:data.request})
    if(!reservation.ok)return reservation
    const info=await reservation.json(),profile=await access(request,env,"check",{}),p=await profile.json()
    if(!worldId.safeParse(info.id).success||!/^[A-Z2-9]{26}$/.test(p.id))return reply(503)
    if(info.ready)return access(request,env,"world-ready",{world:info.id,seed:info.seed})
    if(info.seed!==seed)return reply(503)
    const r=await roomFor(env,info.id).fetch("https://room.invalid/init",{method:"POST",body:JSON.stringify({id:info.id,owner:p.id,copy:data.copy,seed})})
    if(!r.ok)return reply(r.status)
    return access(request,env,"world-ready",{world:info.id,seed})
  }
  const result=await access(request,env,"world-"+task,data)
  if(!result.ok)return result
  if(task==="list"){
    const listing=await result.json()
    const worlds=await Promise.all(listing.worlds.map(async world=>{
      if(!world.allowed||!worldId.safeParse(world.id).success)return {...world,online:null}
      try{
        const response=await roomFor(env,world.id).fetch("https://room.invalid/online")
        return {...world,online:response.ok?(await response.json()).online.length:null}
      }catch{return {...world,online:null}}
    }))
    return reply(200,JSON.stringify({...listing,worlds}),"application/json")
  }
  if(task==="members"){
    const value=await result.json()
    if(!worldId.safeParse(data.world).success)return reply(400)
    const online=await roomFor(env,data.world).fetch("https://room.invalid/online")
    const presence=online.ok?(await online.json()).online:[]
    return reply(200,JSON.stringify({...value,online:presence}),"application/json")
  }
  if(["role","remove","leave","grant","accept-owner"].includes(task)){
    const value=await result.clone().json(),ids=value.worlds??[value.world||data.world]
    for(const id of ids){
      if(id&&worldId.safeParse(id).success&&value.changed){
        for(const changed of Array.isArray(value.changed)?value.changed:[value.changed]){
          await roomFor(env,id).fetch("https://room.invalid/member-change",{method:"POST",body:JSON.stringify({id:changed})}).catch(()=>{})
        }
      }
    }
  }
  return result
}
async function serve(request, env) {
  const url = new URL(request.url)
  const path = url.pathname
  if (
    env.LB_ENVIRONMENT !== "development" ||
    !env.LB_PREVIEW_HOST ||
    url.origin !== "https://" + env.LB_PREVIEW_HOST ||
    (url.search && !(url.search === "?wire="+sharedWire && /^\/world\/socket\/[A-Z2-9]{26}$/.test(path)))
  )
    return reply(404)
  if (!["verify", "players"].includes(env.LB_MODE)) return reply(503)
  const transitional = env.LB_MODE === "verify"
  if(path.startsWith("/world/"))return worldRoute(request,env,url)
  if(path==="/invite"&&request.method==="GET"&&roomsEnabled(env))
    return reply(200,invitePage(),"text/html; charset=utf-8",{"Referrer-Policy":"no-referrer"})
  if(path==="/invite.js"&&request.method==="GET"&&roomsEnabled(env))
    return reply(200,"("+inviteBrowser.toString()+")()","text/javascript; charset=utf-8",{"Referrer-Policy":"no-referrer"})
  if (path.startsWith("/access/")) {
    const task = path.slice(8)
    if (!actions.has(task)) return reply(404)
    if (
      request.method !== "POST" ||
      request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json"
    )
      return reply(403)
    const size = Number(request.headers.get("Content-Length"))
    if (!Number.isInteger(size) || size < 2 || size > 8192) return reply(400)
    let data
    try {
      data = await request.json()
    } catch {
      return reply(400)
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return reply(400)
    return access(request, env, task, data)
  }
  if (transitional && path === "/enter") return family.fetch(request, env)
  if (!["GET", "HEAD"].includes(request.method)) return reply(405)
  // These installation resources contain no gameplay, account or save data.
  // iPad Safari must be able to retrieve them before establishing a session.
  if(path==="/manifest.webmanifest"||/^\/app-icon-(180|192|512)\.png$/.test(path)){
    const asset=await env.ASSETS.fetch(new Request(url.origin+path,{method:request.method}))
    if(asset.status!==200)return reply(404)
    return reply(200,asset.body,path.endsWith(".png")?"image/png":"application/manifest+json")
  }
  // Only the eight signed-out plates are available before authentication.
  if(/^\/illustrated\/[1-8]\.webp$/.test(path)){
    const art=await env.ASSETS.fetch(new Request(url.origin+path,{method:request.method}))
    if(art.status!==200||!art.headers.get("content-type")?.startsWith("image/webp"))return reply(404)
    return reply(200,art.body,"image/webp")
  }
  if (path === "/players") return signInPage(false)
  if (["/google", "/google/replace", "/google/remove", "/google/connect","/google/link-password","/google/attach"].includes(path) && env.LB_GOOGLE_CLIENT)
    return signInPage(true)
  if (path === "/players.js" || path === "/google.js")
    return reply(200, "(" + browser.toString() + ")("+roomsEnabled(env)+")", "text/javascript; charset=utf-8")
  const hasCookie = request.headers.get("Cookie")?.includes("__Host-lb-session=")
  let player, previewImport
  if (hasCookie) {
    const checked = await access(request, env, "check", {})
    if (!checked.ok) return reply(503)
    const profile = await checked.json()
    player = profile.id
    previewImport = profile.previewImport === true
  }
  if (!player) {
    if (transitional) {
      const r = await family.fetch(request, env)
      if (path === "/" && request.method === "GET" && r.status === 401) {
        const html = (await r.text()).replace("</h1>", '</h1><p><a href="/players">Player sign-in</a></p>')
        return new Response(html, { status: 401, headers: r.headers })
      }
      return r
    }
    return path === "/" && request.method === "GET" ? signInPage(false, 401) : reply(401)
  }
  if (!/^[A-Z2-9]{26}$/.test(player)) return reply(503)
  const file = path === "/" ? "/index.html" : path
  if (!/^\/opening\/(?:intro\.mp4|stairs\.mp3|cue[2-8]\.wav|contact\.wav|static\.wav|(?:title(?:[1-9]|1[0-6])|action(?:[2349]|1[0-6])-[0-3]|label[678]-[0-3]|main[0-3]|settings[0-3]|night|paper|gramophone|compact|leaf|craft-art|item-art-[0-4])\.webp)$/.test(file) && file !== "/index.html" && !/^\/illustrated\/(?:9|1\d|20)\.webp$/.test(file) && !/^\/assets\/[A-Za-z0-9_-]+\.(js|css|woff2?|svg)$/.test(file))
    return reply(404)
  // Media players seek before playback. Handle single ranges only after authorization.
  const range = request.method==="GET" && /^\/opening\/.+\.(mp4|wav|mp3)$/.test(file) && request.headers.get("Range")
  const asset = await env.ASSETS.fetch(new Request(url.origin + file, { method: request.method, headers:range?{Range:range}:{} }))
  if(range && asset.status===206 && asset.headers.has("Content-Range"))
    return reply(206,asset.body,asset.headers.get("Content-Type"),{"Content-Range":asset.headers.get("Content-Range"),"Accept-Ranges":"bytes"})
  if(range && asset.status===416)return reply(416,null,"text/plain",{"Content-Range":asset.headers.get("Content-Range")||"bytes */*"})
  if(range && asset.status===200){
    const match=/^bytes=(\d*)-(\d*)$/.exec(range)
    const bytes=await asset.arrayBuffer(), size=bytes.byteLength
    const start=match?.[1]?Number(match[1]):Math.max(0,size-Number(match?.[2]))
    const end=match?.[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1
    if(!(start<=end))return reply(416,null,"text/plain",{"Content-Range":"bytes */"+size})
    return reply(206,bytes.slice(start,end+1),asset.headers.get("Content-Type"),{"Content-Range":"bytes "+start+"-"+end+"/"+size,"Accept-Ranges":"bytes"})
  }
  if (asset.status !== 200) return reply(404)
  const type = asset.headers.get("Content-Type")
  if (file === "/index.html" && request.method === "GET") {
    if(!await ensureWorldReset(request,env))return reply(503,"Refreshing shared worlds. Please reload shortly.")
    const resetReady=!transitional&&await worldResetReady(request,env)
    const html = await asset.text()
    if (!html.includes("<head>")) return reply(503)
    const importer = transitional && previewImport ? '<meta name="lb-preview-import" content="allowed">' : ""
    const worldReset = resetReady ? '<meta name="lb-world-reset" content="'+worldResetEpoch+'">' : ""
    const head = '<head><meta name="lb-player" content="' + player + '">' + importer+worldReset+(roomsEnabled(env)?'<meta name="lb-shared" content="enabled">':"")
    const headers=roomsEnabled(env)?{"Content-Security-Policy":base["Content-Security-Policy"]+"; connect-src 'self' wss://"+env.LB_PREVIEW_HOST}:{}
    return reply(200, html.replace("<head>", head), type,headers)
  }
  return reply(200, asset.body, type)
}
export default {
  async fetch(request, env) {
    try {
      return await serve(request, env)
    } catch {
      return reply(503)
    }
  },
}
