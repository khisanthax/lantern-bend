// Development only. No game identity, save data or database access.
const lifetime = 7 * 24 * 60 * 60
const cookie = "__Host-lb-family"
const encoder = new TextEncoder()
const policy = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
}
function reply(status, text = "", headers = {}) {
  return new Response(text || null, {status, headers: {...policy, ...headers}})
}

function door(retry = false) {
  return reply(401, `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Lantern Bend · Family preview</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 90%,#326d59,#112c35 75%);color:#24363b;font:17px/1.45 system-ui,sans-serif}
main{background:#fff5dd;border:3px solid #ffcf76;border-radius:30px;max-width:420px;width:100%;padding:clamp(20px,5vw,36px);box-shadow:0 15px 65px #091f2f99}
small{font-weight:800;letter-spacing:.15em;color:#7a4920}h1{font:bold 40px/1.1 Georgia,serif;margin:10px 0 20px}label{font-weight:bold}input,button{display:block;padding:14px;width:100%;border:2px solid #699b89;border-radius:14px;margin:10px 0;font:inherit}
button{background:#215c50;color:white;font-weight:bold;border-color:#215c50;cursor:pointer}p{margin:14px 0 0;font-size:15px}strong{color:#923e27}input:focus,button:focus{outline:3px solid #efa52a}
</style><main><small>✦ FAMILY PREVIEW</small><h1>Lantern Bend</h1>
<form method="post" action="/enter"><label for="code">Family code</label>
<input id="code" name="code" type="password" maxlength="48" autocorrect="off" spellcheck="false" autocomplete="current-password" required>
${retry ? '<p role="alert"><strong>Check the family code and try again.</strong></p>' : ""}
<button>Play Lantern Bend</button></form>
<p>This browser remembers the code for seven days. Your world stays on this device.</p></main></html>`,
    {"Content-Type":"text/html; charset=utf-8"})
}

const hex = data => Array.from(new Uint8Array(data), b => b.toString(16).padStart(2,"0")).join("")
const bytes = str => Uint8Array.from(str.match(/../g), b => parseInt(b,16))
const verify = (key, mac, value) => crypto.subtle.verify("HMAC", key, bytes(mac), encoder.encode(value))
async function accepted(request,key,now) {
  const cookies = (request.headers.get("Cookie")||"").split(";").map(v=>v.trim()).filter(v=>v.startsWith(cookie+"="))
  if(cookies.length!==1)return false
  const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(cookies[0].slice(cookie.length+1))
  if (!match || Number(match[1])<=now || Number(match[1])>now+lifetime+60) return false
  return verify(key,match[2],"session/"+match[1])
}

async function serve(request,env) {
  const url = new URL(request.url)
  if (env.LB_ENVIRONMENT!=="development" || !env.LB_PREVIEW_HOST ||
      url.origin!=="https://"+env.LB_PREVIEW_HOST || url.search) return reply(404)
  if(!/^[a-f0-9]{64}$/.test(env.LB_GATE_KEY)||!/^[a-f0-9]{64}$/.test(env.LB_CODE_MAC))return reply(503)
  const key=await crypto.subtle.importKey("raw",bytes(env.LB_GATE_KEY),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])
  const now=Math.floor(Date.now()/1000)
  if(request.method==="POST" && url.pathname==="/enter"){
    const size=Number(request.headers.get("Content-Length"))
    if(request.headers.get("Origin")!==url.origin || !request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded") ||
       !Number.isInteger(size)||size<1||size>256) return reply(403)
    const input=new URLSearchParams(await request.text()).get("code")||""
    const code=input.toUpperCase().replace(/[\s-]/g,"")
    if(!/^[A-Z2-9]{20}$/.test(code) || !await verify(key,env.LB_CODE_MAC,"family/"+code))return door(true)
    const expires=now+lifetime
    const mac=hex(await crypto.subtle.sign("HMAC",key,encoder.encode("session/"+expires)))
    return reply(303,"",{Location:"/","Set-Cookie":cookie+"="+expires+"."+mac+"; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age="+lifetime})
  }
  if(!["GET","HEAD"].includes(request.method))return reply(405)
  if(!await accepted(request,key,now))return url.pathname==="/" && request.method==="GET" ? door() : reply(401)
  const path=url.pathname==="/" ? "/index.html":url.pathname
  if(path!=="/index.html" && !/^\/assets\/[A-Za-z0-9_-]+\.(js|css|woff2?|svg|txt)$/.test(path))return reply(404)
  const asset=await env.ASSETS.fetch(new Request(url.origin+path,{method:request.method}))
  if(asset.status!==200)return reply(404)
  return new Response(asset.body,{headers:{...policy,"Content-Type":asset.headers.get("Content-Type")||"application/octet-stream"}})
}
export default {async fetch(request,env){
  try{return await serve(request,env)}catch{return reply(503)}
}}
