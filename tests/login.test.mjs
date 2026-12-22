import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { generateKeyPair, SignJWT } from "jose"
import { randomBytes } from "node:crypto"
import { act, initialize, mac, Refused } from "../infrastructure/login/identity.mjs"
import { vocabulary, aliases } from "../infrastructure/login/words.mjs"
import { build } from "esbuild"
const workerBundle=await build({entryPoints:["infrastructure/login/worker.mjs"],bundle:true,format:"esm",target:"es2022",write:false})
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(workerBundle.outputFiles[0].text).toString("base64"))

const { privateKey, publicKey } = await generateKeyPair("RS256")
const origin = "https://preview.invalid",
  client = "fixture-app"
const stamp = () => Math.floor(Date.now() / 1000)
const email = (name) => name + String.fromCharCode(64) + "example.invalid"
const secret = () => randomBytes(32).toString("hex")
async function fixture() {
  const store = new DatabaseSync(":memory:")
  const db = {
    sql: (s, ...params) => store.prepare(s).all(...params),
    atomic(fn) {
      store.exec("BEGIN")
      try {
        const value = fn()
        store.exec("COMMIT")
        return value
      } catch (e) {
        store.exec("ROLLBACK")
        throw e
      }
    },
  }
  initialize(db.sql,db.atomic)
  const key = secret()
  const approved = {}
  for (const who of ["manager", "second", "player"])
    approved[await mac(key, "permit", email(who))] = who === "player" ? "player" : "manager"
  const env = {
    LB_GOOGLE_CLIENT: client,
    LB_LOGIN_KEY: key,
    LB_APPROVALS: JSON.stringify(approved),
    LB_ENVIRONMENT: "development",
    LB_PREVIEW_HOST: new URL(origin).hostname,
    LB_MODE: "verify",
    LB_GATE_KEY: secret(),
    LB_CODE_MAC: secret(),
    ASSETS: { fetch: async (r) => new Response("<head></head><body>game</body>") },
  }
  env.PLAYERS = {
    idFromName: (n) => n,
    get: () => ({
      async fetch(url, init) {
        try {
          return Response.json(await act(db, env, JSON.parse(init.body), publicKey))
        } catch (e) {
          if (!(e instanceof Refused)) throw e
          return new Response(null, { status: e.status })
        }
      },
    }),
  }
  let counter = 0
  function device() {
    const ip = "test-device-" + ++counter
    const jar = new Map()
    const cookies = () => Array.from(jar.values()).join("; ")
    const request = async (path, opts = {}) =>
      worker.fetch(
        new Request(origin + path, {
          ...opts,
          headers: { Cookie: cookies(), "CF-Connecting-IP": ip, ...opts.headers },
        }),
        env,
      )
    async function call(task, data = {}, status = 200) {
      const r = await request("/access/" + task, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(Buffer.byteLength(JSON.stringify(data))),
          Origin: origin,
        },
        body: JSON.stringify(data),
      })
      assert.equal(r.status, status, task)
      for (const row of r.headers.getSetCookie()) {
        assert.match(row, /Secure; HttpOnly; Path=\/; SameSite=Lax/)
        const pair = row.split(";")[0]
        if (row.includes("Max-Age=0")) jar.delete(pair.split("=")[0])
        else jar.set(pair.split("=")[0], pair)
      }
      return r.ok ? await r.json() : {}
    }
    async function signed(who, purpose = "login", overrides = {},startFields={}) {
      const { nonce } = await call("start", { purpose, confirm: true,...startFields })
      const credential = await new SignJWT({
        nonce,
        sub: who,
        hd: "example.invalid",
        email_verified: true,
        email: email(who),
        iss: "https://accounts.google.com",
        aud: client,
        iat: stamp(),
        exp: stamp() + 600,
        ...overrides,
      })
        .setProtectedHeader({ alg: "RS256" })
        .sign(privateKey)
      return { credential, nonce, purpose, confirm: true }
    }
    const google = async (who) => call("google", await signed(who))
    async function world(task,data={},status=200){
      try{
        const result=await act(db,env,{task:"world-"+task,data,cookies:cookies(),ip},publicKey)
        assert.equal(status,200,task)
        for(const row of result.set){const pair=row.split(";")[0];jar.set(pair.split("=")[0],pair)}
        return result.body
      }catch(error){if(!(error instanceof Refused))throw error;assert.equal(error.status,status,task);return {}}
    }
    return { call, request, signed, google, jar, world }
  }
  return { env, device, sql: db.sql }
}
test("Google checks trust, approved membership, one-use browser challenge and stable subject", async () => {
  const { device, sql } = await fixture(),
    a = device(),
    b = device()
  for (const change of [
    { aud: "other" },
    { azp: "other" },
    { iss: "bad" },
    { nonce: "wrong" },
    { email_verified: false },
    { hd: null },
    { exp: stamp() - 300 },
    { iat: stamp() - 500 },
  ]) {
    await a.call("google", await a.signed("manager", "login", change), 403)
  }
  await a.call("google", await a.signed("unknown"), 403)
  const first = await a.signed("manager")
  await b.call("google", first, 403)
  await a.call("google", first)
  await a.call("google", first, 403)
  const me = await a.call("profile")
  assert(me.manager)
  await b.google("manager")
  assert.equal((await b.call("profile")).id, me.id)
  await b.call("google", await b.signed("other", "login", { email: email("manager") }), 403)
  assert.equal(sql("SELECT count(*) n FROM people")[0].n, 1)
})

test("installation manifest and three icon sizes are public, protected game assets are not",async()=>{
 const {env,device}=await fixture()
 env.LB_MODE="players"
 const anonymous=device()
 const root=await anonymous.request("/")
 assert.equal(root.status,401)
 const html=await root.text()
 assert.match(html,/apple-mobile-web-app-capable/)
 assert.match(html,/\/manifest\.webmanifest/)
 assert.match(html,/\/app-icon-180\.png/)
 assert.match(root.headers.get("Content-Security-Policy"),/manifest-src 'self'/)
 for(const path of ["/manifest.webmanifest","/app-icon-180.png","/app-icon-192.png","/app-icon-512.png"]){
  const response=await anonymous.request(path)
  assert.equal(response.status,200)
  assert.match(response.headers.get("Content-Type"),path.endsWith(".png")?/image\/png/:/application\/manifest\+json/)
  assert.match(response.headers.get("Cache-Control"),/no-store/)
 }
 assert.equal((await anonymous.request("/assets/index-game.js")).status,401)
 for(const name of ["intro.mp4","static.wav","stairs.mp3","contact.wav",...Array.from({length:7},(_,i)=>"cue"+(i+2)+".wav"),"main0.webp","action14-1.webp","paper.webp","title16.webp","leaf.webp","compact.webp","craft-art.webp",...Array.from({length:5},(_,i)=>"item-art-"+i+".webp")]){
   assert.equal((await anonymous.request("/opening/"+name)).status,401)
 }
 assert.equal((await anonymous.request("/app-icon-999.png")).status,401)
})
test("device world copy is signed for the immutable authenticated player, not shared with another account",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const owner=device(),other=device(),anonymous=device()
 const digest="a".repeat(64)
 await anonymous.call("transfer-sign",{digest},401)
 await owner.google("copy-owner");await other.google("copy-other")
 const id=(await owner.call("profile")).id
 const signed=await owner.call("transfer-sign",{digest})
 assert.equal(signed.player,id)
 assert.match(signed.signature,/^[a-f0-9]{64}$/)
 assert.equal((await owner.call("transfer-verify",{digest,signature:signed.signature})).player,id)
 await other.call("transfer-verify",{digest,signature:signed.signature},403)
 await owner.call("transfer-verify",{digest:"b".repeat(64),signature:signed.signature},403)
 await owner.call("transfer-verify",{digest,signature:"b".repeat(64)},403)
 assert.equal(sql("SELECT count(*) AS n FROM people")[0].n,2)
})
test("one-time hosted reset retains authenticated identities, memberships and resumes interrupted room reset",async()=>{
 const {env,device,sql}=await fixture()
 env.LB_MODE="players"
 const host=device(),guest=device()
 await host.google("reset-host")
 await guest.google("reset-guest")
 const owner=(await host.call("profile")).id,guestId=(await guest.call("profile")).id
 await host.call("nickname",{player:owner,name:"Reset Host",previous:null})
 const old=await host.world("create",{name:"Resetted Home",seed:"a".repeat(64),confirm:true})
 await host.world("ready",{world:old.id,seed:old.seed})
 const invite=await host.world("invite",{world:old.id})
 await guest.world("redeem",{token:invite.token,claim:"B".repeat(52),confirm:true,existing:true})
 let requests=0
 env.LB_SHARED_MODE="enabled"
 env.ROOMS={idFromName:id=>id,get:id=>({fetch:async(url,init)=>{
  assert.equal(id,old.id);assert.equal(new URL(url).pathname,"/reset-world")
  assert.equal(JSON.parse(init.body).owner,owner)
  return new Response(null,{status:++requests===1?503:200})
 }})}
 assert.equal((await host.request("/")).status,503)
 assert.equal((await host.call("profile")).id,owner)
 assert.equal((await guest.call("profile")).id,guestId)
 await guest.world("authorize",{world:old.id},503)
 const root=await host.request("/")
 assert.equal(root.status,200)
 assert.match(await root.text(),/lb-world-reset/)
 assert.equal((await guest.world("authorize",{world:old.id})).role,"builder")
 assert.equal((await host.world("authorize",{world:old.id})).role,"owner")
 assert.equal(sql("SELECT count(*) AS n FROM lb_world_reset_pending")[0].n,0)
 assert.equal(sql("SELECT finished FROM lb_world_reset")[0].finished,1)
 assert.equal(sql("SELECT count(*) AS n FROM people")[0].n,2)
 assert.equal(sql("SELECT count(*) AS n FROM lb_members")[0].n,2)
 assert.equal((await guest.request("/")).status,200)
 assert.equal(requests,2)
 assert.equal((await host.request("/world/reset-begin")).status,404)
 assert.equal((await host.request("/world/socket/"+old.id+"?wire=2")).status,404)
 const data=JSON.stringify({name:"Old",confirm:true})
 assert.equal((await host.request("/world/create",{method:"POST",body:data,headers:{"Content-Type":"application/json","Content-Length":String(data.length),Origin:origin}})).status,426)
})
test("compatible bridge fails closed when reset status is unavailable",async()=>{
 const {env,device}=await fixture()
 env.LB_MODE="players";env.LB_SHARED_MODE="disabled"
 const owner=device()
 await owner.google("bridge-reset-owner")
 const id=(await owner.call("profile")).id
 const binding=env.PLAYERS
 env.PLAYERS={idFromName:n=>binding.idFromName(n),get:n=>({
  fetch:(url,init)=>JSON.parse(init.body).task==="world-reset-status"?new Response(null,{status:503}):binding.get(n).fetch(url,init)
 })}
 assert.equal((await owner.request("/")).status,503)
 assert.equal((await owner.call("profile")).id,id)
})
test("manager grant and actor ownership are independent of Google login", async () => {
  const { device, env } = await fixture(),
    parent = device(),
    visitor = device(),
    second = device()
  await parent.google("manager")
  await visitor.google("player")
  await second.google("second")
  const create = { alias: aliases[0], confirm: true }
  await visitor.call("create", create, 403)
  await parent.call("create", { ...create, confirm: false }, 403)
  await parent.call("create", { alias: "off-list", confirm: true }, 403)
  await parent.call("create", create)
  const {
    children: [{ id }],
  } = await parent.call("profile")
  for (const task of ["replace", "pass", "pause", "forget"]) {
    await second.call(task, { id, confirm: true }, 403)
    await visitor.call(task, { id, confirm: true }, 403)
  }
  env.LB_APPROVALS = "{}"
  assert.equal((await parent.call("profile")).signed, false)
  await parent.call("pass", { id }, 401)
})
test("managed three words require an approved browser or one unused unexpired setup pass", async () => {
  const { device, sql } = await fixture(),
    owner = device(),
    a = device(),
    b = device()
  await owner.google("manager")
  const { pass, words } = await owner.call("create", { alias: aliases[1], confirm: true })
  assert.equal(vocabulary.length, 1024)
  assert(words.split(" ").every((w) => vocabulary.includes(w)))
  const {
    children: [{ id }],
  } = await owner.call("profile")
  await a.call("words", { words }, 403)
  const newer = await owner.call("pass", { id })
  await a.call("words", { pass, words }, 403)
  await a.call("words", { words: words.toUpperCase().replaceAll(" ", "-"), pass: newer.pass, remember: true })
  assert.equal((await a.call("profile")).id, id)
  await b.call("words", { words, pass: newer.pass }, 403)
  await a.call("logout")
  await a.call("words", { words })
  const issued = await a.call("pass", { id })
  await b.call("words", { words, pass: issued.pass })
  const records = sql("SELECT * FROM sessions")
  assert(records.every((r) => r.expires - r.issued === 28800))
  const child = await a.call("profile")
  await a.call("disconnect", { handle: child.devices.find((d) => d.handle !== child.handle).handle })
  await b.call("words", { words }, 403)
  await owner.call("pass", { id })
  const expired = await owner.call("pass", { id })
  sql("UPDATE passes SET expires=0")
  await b.call("words", { words, pass: expired.pass }, 403)
  const newWords = await owner.call("replace", { id, confirm: true })
  assert.equal((await a.call("profile")).signed, false)
  await a.call("words", { words, pass: newWords.pass }, 403)
  await a.call("words", newWords)
  assert.equal((await a.call("profile")).id, id)
  assert.equal(sql("SELECT * FROM retired").length, 2)
  await owner.call("pause", { id, confirm: true })
  assert.equal((await a.call("profile")).signed, false)
  await owner.call("pass", { id }, 403)
  await owner.call("resume", { id, confirm: true })
  await a.call("words", { words: newWords.words }, 403)
})
test("concurrent setup pass use wins exactly once, trusted login lasts 30 days, sign-out revokes approval", async () => {
  const { device, sql } = await fixture(),
    owner = device()
  await owner.google("manager")
  const card = await owner.call("create", { alias: aliases[2], confirm: true })
  const clients = [device(), device()]
  const results = await Promise.all(
    clients.map(async (d) =>
      d.request("/access/words", {
        method: "POST",
        body: JSON.stringify({ ...card, remember: true }),
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "Content-Length": String(JSON.stringify({ ...card, remember: true }).length),
        },
      }),
    ),
  )
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 403])
  assert.equal(
    sql("SELECT expires-issued AS duration FROM sessions WHERE kind='words'")[0].duration,
    30 * 86400,
  )
  assert.equal(sql("SELECT count(*) n FROM browsers")[0].n, 1)
  const id = (await owner.call("profile")).children[0].id
  await owner.call("forget", { id, confirm: true })
  assert.equal(sql("SELECT count(*) n FROM browsers")[0].n, 0)
  assert.equal(sql("SELECT count(*) n FROM sessions WHERE kind='words'")[0].n, 0)
})
test("recovery requires fresh matching Google subject, purpose and session, with revocable backup keys", async () => {
  const { device } = await fixture(),
    a = device(),
    b = device()
  await a.google("manager")
  await a.call("start", { purpose: "replace" }, 403)
  await a.call("google", await a.signed("second", "replace"), 403)
  const old = await a.signed("manager", "replace")
  await a.call("google", { ...old, purpose: "remove" }, 403)
  const { key } = await a.call("google", await a.signed("manager", "replace"))
  assert.equal(key.length, 32)
  await b.call("backup", { key })
  assert.equal((await b.call("profile")).id, (await a.call("profile")).id)
  await a.call("google", await a.signed("manager", "remove"))
  assert.equal((await b.call("profile")).signed, false)
  await b.call("backup", { key }, 403)
})
test("session and asset boundary during rollout and after family mode is switched off", async () => {
  const { device, env, sql } = await fixture(),
    a = device()
  for (const path of ["/", "/index.html", "/assets/main.js"])
    assert.equal((await a.request(path)).status, 401)
  const body = await (await a.request("/")).text()
  assert.match(body, /Family code/)
  assert.match(body, /Player sign-in/)
  const invalid = await a.request("/access/logout", {
    method: "POST",
    body: "{}",
    headers: { Origin: "https://other.invalid", "Content-Type": "application/json", "Content-Length": "2" },
  })
  assert.equal(invalid.status, 403)
  assert.equal((await a.request("/access/check", { method: "POST" })).status, 404)
  await a.google("manager")
  const game = await a.request("/")
  assert.match(await game.text(), /lb-player/)
  assert.match(game.headers.get("Cache-Control"), /no-store/)
  assert.equal((await a.request("/assets/main.js")).status, 200)
  sql("UPDATE sessions SET expires=0")
  assert.equal((await a.request("/assets/main.js")).status, 401)
  env.LB_MODE = "players"
  const login = await a.request("/")
  assert.equal(login.status, 401)
  assert.doesNotMatch(await login.text(), /Family code/)
  assert.equal((await a.request("/enter", { method: "POST" })).status, 405)
  for (let i = 0; i < 10; i++) await a.call("words", {}, 403)
  await a.call("words", {}, 429)
})

test("invalid signatures, expired challenges and backup challenges from a prior session are refused", async () => {
  const { device, sql } = await fixture()
  const a = device()
  const bad = await a.signed("manager")
  const parts = bad.credential.split(".")
  parts[2] = (parts[2][0] === "a" ? "b" : "a") + parts[2].slice(1)
  await a.call("google", { ...bad, credential: parts.join(".") }, 403)
  await a.call("google", bad, 403)
  const expired = await a.signed("manager")
  sql("UPDATE challenges SET expires=0")
  await a.call("google", expired, 403)
  await a.google("manager")
  const recovery = await a.signed("manager", "replace")
  const prior = a.jar.get("__Host-lb-challenge")
  await a.call("logout")
  await a.google("manager")
  a.jar.set("__Host-lb-challenge", prior)
  await a.call("google", recovery, 403)
  assert.equal((await a.call("profile")).backup, false)
})

test("signing out everywhere and expired browser proofs require new setup", async () => {
  const { device, sql } = await fixture(),
    manager = device(),
    kid = device()
  await manager.google("manager")
  const card = await manager.call("create", { alias: aliases[3], confirm: true })
  await kid.call("words", card)
  const { id } = await kid.call("profile")
  await kid.call("logout")
  sql("UPDATE browsers SET expires=0")
  await kid.call("words", { words: card.words }, 403)
  const value = await manager.call("pass", { id })
  await kid.call("words", { words: card.words, pass: value.pass })
  const pass = await kid.call("pass", { id })
  await kid.call("signout-all")
  await kid.call("words", { words: card.words }, 403)
  await kid.call("words", { words: card.words, pass: pass.pass }, 403)
  assert.equal(sql("SELECT count(*) n FROM people")[0].n, 2)
})

test("independent Google players get a private identity, never a manager grant or a legacy import", async () => {
  const { env, device, sql } = await fixture()
  const owner = device(),
    a = device(),
    b = device()
  await owner.google("manager")
  const original = await owner.call("profile")
  const card = await owner.call("create", { alias: aliases[0], confirm: true })
  const child = device()
  await child.call("words", card)
  const childId = (await child.call("profile")).id
  env.LB_MODE = "players"
  assert.equal((await a.request("/")).status, 401)
  await a.google("individual")
  const me = await a.call("profile")
  assert(me.signed && !me.manager && !me.managed)
  assert.deepEqual(me.children, [])
  assert.notEqual(me.id, original.id)
  assert.notEqual(me.id, childId)
  assert.equal((await a.request("/assets/main.js")).status, 200)
  assert.doesNotMatch(await (await a.request("/")).text(), /lb-preview-import/)
  // Owner-authorized legacy world reset disables old unassigned save import
  // for every hosted player while leaving both account identities intact.
  assert.doesNotMatch(await (await owner.request("/")).text(), /lb-preview-import/)
  assert.doesNotMatch(await (await child.request("/")).text(), /lb-preview-import/)
  assert.doesNotMatch(await (await owner.request("/")).text(), /lb-world-reset/)
  await a.call("create", { alias: aliases[1], confirm: true }, 403)
  for (const task of ["pass", "replace", "pause", "resume", "forget"])
    await a.call(task, { id: childId, confirm: true }, 403)
  await b.call("google", await b.signed("new-person", "login", { email: email("manager") }))
  const other = await b.call("profile")
  assert(!other.manager && other.id !== original.id && other.id !== me.id)
  assert.equal((await child.call("profile")).id, childId)
  assert.equal((await owner.call("profile")).id, original.id)
  await owner.call("logout")
  await owner.google("manager")
  const returning = await owner.call("profile")
  assert(returning.manager && returning.id === original.id && returning.children[0].id === childId)
  assert.equal(sql("SELECT count(*) n FROM people")[0].n, 4)
})

test("valid non-Gmail sign-in, return, backup and changed email follow the verified subject", async () => {
  const { env, device, sql } = await fixture()
  env.LB_MODE = "players"
  const a = device(),
    b = device()
  const account = (mail) => ({ email: email(mail), hd: null })
  await a.call("google", await a.signed("same", "login", account("one")))
  const me = await a.call("profile")
  assert(me.signed && !me.manager)
  await a.call("google", await a.signed("other", "replace", account("one")), 403)
  const { key } = await a.call("google", await a.signed("same", "replace", account("two")))
  await b.call("backup", { key })
  assert.equal((await b.call("profile")).id, me.id)
  await a.call("google", await a.signed("same", "remove", account("two")))
  assert.equal((await b.call("profile")).signed, false)
  await a.call("logout")
  await b.call("google", await b.signed("same", "login", account("two")))
  assert.equal((await b.call("profile")).id, me.id)
  await a.call("google", await a.signed("other", "login", account("two")))
  assert.notEqual((await a.call("profile")).id, me.id)
  assert.equal(sql("SELECT count(*) n FROM people WHERE permit IS NULL")[0].n, 2)
})

test("open enrollment preserves Google checks, paused status, role revocation and asset denial", async () => {
  const { env, device, sql } = await fixture()
  const a = device(),
    owner = device()
  await owner.google("manager")
  env.LB_MODE = "players"
  for (const change of [
    { aud: "other" },
    { azp: "other" },
    { iss: "bad" },
    { nonce: "wrong" },
    { email_verified: false },
    { sub: "" },
    { exp: stamp() - 300 },
    { iat: stamp() - 500 },
  ])
    await a.call("google", await a.signed("new", "login", change), 403)
  const start = await a.signed("new")
  await a.call("google", start)
  await a.call("google", start, 403)
  const { id } = await a.call("profile")
  sql("UPDATE people SET paused=1 WHERE id=?", id)
  await a.call("google", await a.signed("new"), 403)
  assert.equal((await a.request("/assets/main.js")).status, 401)
  const remaining = JSON.parse(env.LB_APPROVALS)
  delete remaining[sql("SELECT permit FROM people WHERE permit IS NOT NULL")[0].permit]
  env.LB_APPROVALS = JSON.stringify(remaining)
  assert.equal((await owner.call("profile")).signed, false)
  await owner.call("google", await owner.signed("manager"), 403)
  assert.equal(sql("SELECT count(*) n FROM people")[0].n, 2)
})

test("two simultaneous first sign-ins get one player and stay separate from managed accounts", async () => {
  const { env, device, sql } = await fixture()
  env.LB_MODE = "players"
  const a = device(),
    b = device()
  await Promise.all([a.google("same"), b.google("same")])
  assert.equal((await a.call("profile")).id, (await b.call("profile")).id)
  assert.equal(sql("SELECT count(*) n FROM people")[0].n, 1)
  env.LB_MODE = "verify"
  assert.equal((await a.call("profile")).signed, false)
  await a.call("google", await a.signed("same"), 403)
  env.LB_MODE = "players"
  assert.equal((await b.call("profile")).signed, true)
})

test("game usernames persist across devices without re-keying an account or changing managed aliases", async () => {
  const { device } = await fixture(),
    a = device(),
    b = device(),
    c = device(),
    kid = device()
  await a.call("nickname", {}, 401)
  await a.google("manager")
  await b.google("manager")
  await c.google("player")
  const player = (await a.call("profile")).id
  const first = await a.call("nickname", { player })
  assert.match(first.name, /^[A-Za-z]+ [A-Za-z]+ [0-9]+$/)
  assert.deepEqual(await b.call("nickname", { player }), first)
  await c.call("nickname", { player, base: aliases[2], previous: first.name }, 409)
  await a.call("nickname", { player, base: "not an alias", previous: first.name }, 403)
  const base = aliases.find((n) => !first.name.startsWith(n + " "))
  const renamed = await a.call("nickname", { player, base, previous: first.name })
  assert(renamed.name.startsWith(base + " "))
  assert.equal((await b.call("profile")).alias, renamed.name)
  assert.equal((await b.call("profile")).id, player)
  await b.call("nickname", { player, base: aliases[3], previous: first.name }, 409)
  const { pass, words } = await a.call("create", { alias: base, confirm: true })
  await kid.call("words", { pass, words })
  const id = (await kid.call("profile")).id
  assert.deepEqual(await kid.call("nickname", { player: id }), { managed: true, name: base })
  await kid.call("nickname", { player: id, base: aliases[1], previous: base }, 403)
  const other = (await c.call("profile")).id
  const initial = await c.call("nickname", { player: other })
  assert.notEqual(
    (await c.call("nickname", { player: other, base, previous: initial.name })).name,
    renamed.name,
  )
})

test("private invitation atomically enrolls once, returns existing receipt on interrupted browser, and preserves returning words",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const host=device(),friend=device(),rival=device()
 await host.google("owner")
 const owner=(await host.call("profile")).id
 await host.call("nickname",{player:owner,name:"Oak Leader",previous:null})
 const created=await host.world("create",{name:"Autumn Home",confirm:true,seed:"a".repeat(64)})
 await host.world("invite",{world:created.id},403)
 await host.world("ready",{world:created.id,seed:created.seed})
 const invite=await host.world("invite",{world:created.id})
 assert.match(invite.token,/^[A-Z2-9]{52}$/)
 const preview=await friend.world("preview",{token:invite.token})
 assert.equal(preview.world,"Autumn Home");assert.equal(preview.inviter,"Oak Leader");assert.equal(preview.seats,1)
 assert.equal(sql("SELECT status FROM lb_invites")[0].status,"waiting")
 const a={token:invite.token,claim:"A".repeat(52),name:"Maple Friend",confirm:true,existing:false,manage:true}
 const result=await friend.world("redeem",a)
 assert.equal(result.world,created.id)
 assert.match(result.words,/^[a-z]+ [a-z]+ [a-z]+$/)
 const profile=await friend.call("profile")
 assert.equal(profile.alias,"Maple Friend");assert.equal(profile.manager,false);assert.equal(profile.invited,true)
 assert.equal((await friend.world("authorize",{world:created.id})).role,"builder")
 assert.equal(sql("SELECT count(*) AS n FROM lb_members")[0].n,2)
 await rival.world("redeem",{...a,claim:"B".repeat(52),name:"Visitor"},410)
 friend.jar.clear()
 const recovered=await friend.world("redeem",a)
 assert.equal(recovered.words,result.words)
 assert.equal((await friend.call("profile")).id,profile.id)
 assert.equal(sql("SELECT count(*) AS n FROM people")[0].n,2)
 await friend.world("enroll-ack",a)
 assert.equal(sql("SELECT sealed FROM lb_invites")[0].sealed,null)
 const other=device()
 await other.call("words",{words:result.words,pass:result.pass,remember:true})
 assert.equal((await other.call("profile")).id,profile.id)
 await other.call("logout");await other.call("words",{words:result.words})
 assert.equal((await other.call("profile")).id,profile.id)
 await friend.world("invite",{world:created.id},403)
 await friend.world("create",{name:"Other home",confirm:true,seed:"b".repeat(64)},403)
 await host.world("role",{world:created.id,id:profile.id,role:"builder"})
 assert.equal((await friend.world("authorize",{world:created.id})).role,"builder")
 await host.world("remove",{world:created.id,id:profile.id})
 await friend.world("authorize",{world:created.id},403)
 assert.equal((await friend.call("profile")).id,profile.id)
 await rival.google("next-owner")
 const otherOwner=(await rival.call("profile")).id
 await rival.call("nickname",{player:otherOwner,name:"Second Leader",previous:null})
 const newWorld=await rival.world("create",{name:"Second Home",seed:"c".repeat(64),confirm:true})
 await rival.world("ready",{world:newWorld.id,seed:newWorld.seed})
 const newInvite=await rival.world("invite",{world:newWorld.id})
 await friend.world("redeem",{token:newInvite.token,claim:"C".repeat(52),confirm:true,existing:true})
 assert.equal((await friend.world("authorize",{world:newWorld.id})).id,profile.id)
 await friend.world("authorize",{world:created.id},403)
})

test("concurrent different creation requests retain each independent reservation",async()=>{
 const {env,device}=await fixture();env.LB_MODE="players"
 const host=device();await host.google("concurrent-world-host")
 const a={name:"First concurrent home",seed:"a".repeat(64),confirm:true,request:"aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"}
 const b={name:"Second concurrent home",seed:"b".repeat(64),confirm:true,request:"bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb"}
 const [first,second]=await Promise.all([host.world("create",a),host.world("create",b)])
 assert.notEqual(first.id,second.id)
 assert.equal((await host.world("create",a)).id,first.id)
 assert.equal((await host.world("create",b)).id,second.id)
 await Promise.all([host.world("ready",{world:first.id,seed:first.seed}),host.world("ready",{world:second.id,seed:second.seed})])
 assert.equal((await host.world("list")).worlds.filter(w=>w.ready).length,2)
})

test("multiple owned and joined worlds persist independently; three-word code and QR share one redemption",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const host=device(),friend=device(),newFriend=device()
 await host.google("multi-host");await friend.google("multi-friend")
 const hostId=(await host.call("profile")).id,friendId=(await friend.call("profile")).id
 await host.call("nickname",{player:hostId,name:"Pine Host",previous:null})
 const first=await host.world("create",{name:"First Home",confirm:true,seed:"a".repeat(64),request:"aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"})
 await host.world("ready",{world:first.id,seed:first.seed})
 assert.equal((await host.world("create",{name:"First Home",confirm:true,seed:first.seed,request:"aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"})).id,first.id)
 assert.equal((await host.world("create",{name:"First Home",confirm:true,seed:"b".repeat(64),request:"aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"})).id,first.id)
 const second=await host.world("create",{name:"Second Home",confirm:true,seed:"a".repeat(64),request:"bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb"})
 assert.notEqual(first.id,second.id)
 await host.world("ready",{world:second.id,seed:second.seed})
 assert.equal((await host.world("list")).worlds.length,2)
 const one=await host.world("invite",{world:first.id}),two=await host.world("invite",{world:second.id})
 assert.match(one.code,/^[a-z]+ [a-z]+ [a-z]+$/)
 const claim="C".repeat(52)
 const joined=await friend.world("redeem",{code:one.code.toUpperCase().replaceAll(" ","-"),claim,existing:true,confirm:true})
 assert.equal(joined.world,first.id)
 assert.equal((await friend.world("redeem",{token:one.token,claim,existing:true,confirm:true})).world,first.id)
 await newFriend.world("preview",{token:one.token},410)
 await friend.world("redeem",{token:two.token,claim:"D".repeat(52),existing:true,confirm:true})
 assert.equal((await friend.world("authorize",{world:first.id})).role,"builder")
 // Simulate an existing legacy restricted membership. No reinvite or data migration.
 sql("UPDATE lb_members SET role=\'helper\' WHERE person=? AND world=?",friendId,first.id)
 assert.equal((await friend.world("authorize",{world:first.id})).role,"builder")
 assert.equal(sql("SELECT role FROM lb_members WHERE person=? AND world=?",friendId,first.id)[0].role,"helper")
 await friend.world("role",{world:second.id,id:friendId,role:"owner"},403)
 await friend.world("remove",{world:second.id,id:hostId},403)
 await host.world("role",{world:second.id,id:friendId,role:"helper"})
 assert.equal((await friend.world("authorize",{world:second.id})).role,"builder")
 assert.equal((await friend.world("authorize",{world:first.id})).role,"builder")
 await friend.world("played",{world:second.id})
 const listing=await friend.world("list")
 assert.equal(listing.lastWorld,second.id)
 assert.equal(listing.worlds.length,2)
 assert(listing.worlds.every(w=>w.ownerName==="Pine Host"))
 assert.equal(sql("SELECT count(*) AS n FROM lb_members WHERE person=?",friendId)[0].n,2)
 await host.world("remove",{world:first.id,id:friendId})
 await friend.world("authorize",{world:first.id},403)
 assert.equal((await friend.world("authorize",{world:second.id})).role,"builder")
 const former=(await friend.world("list")).worlds.find(w=>w.id===first.id)
 assert.equal(former.allowed,false);assert.equal(former.role,"former")
 const three=await host.world("invite",{world:first.id})
 await host.world("revoke",{world:first.id,id:three.id})
 await newFriend.world("preview",{code:three.code},410)
 const four=await host.world("invite",{world:first.id})
 const enrollment=await newFriend.world("redeem",{code:four.code,claim:"E".repeat(52),name:"Cedar Guest",manage:true,confirm:true})
 assert.equal(enrollment.world,first.id)
 assert.match(enrollment.words,/^[a-z]+ [a-z]+ [a-z]+$/)
 assert.equal((await newFriend.world("authorize",{world:first.id})).role,"builder")
 assert.notEqual(await mac(env.LB_LOGIN_KEY,"words",four.code),await mac(env.LB_LOGIN_KEY,"world-invite-code",four.code))
})

test("expired/revoked invites, existing account admission, competing final seat and username uniqueness",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const owner=device(),a=device(),b=device(),rival=device(),extra=device()
 await owner.google("host");await a.google("existing");await b.google("existing2")
 const ownerId=(await owner.call("profile")).id,aId=(await a.call("profile")).id
 await owner.call("nickname",{player:ownerId,name:"Sun Buddy",previous:null})
 const check=await a.call("nickname",{player:aId,name:"sun buddy",check:true})
 assert.equal(check.available,false)
 await a.call("nickname",{player:aId,name:"Admin",previous:null},409)
 assert.equal((await a.call("nickname",{player:aId,name:"Sky-Robin",previous:null})).name,"Sky-Robin")
 const w=await owner.world("create",{name:"Autumn Home",confirm:true,seed:"b".repeat(64)})
 await owner.world("ready",{world:w.id,seed:w.seed})
 const expired=await owner.world("invite",{world:w.id})
 sql("UPDATE lb_invites SET expires=0 WHERE id=?",expired.id)
 await extra.world("preview",{token:expired.token},410)
 const revoked=await owner.world("invite",{world:w.id})
 await owner.world("revoke",{world:w.id,id:revoked.id});await extra.world("preview",{token:revoked.token},410)
 const first=await owner.world("invite",{world:w.id}),second=await owner.world("invite",{world:w.id})
 await a.world("redeem",{token:first.token,claim:"A".repeat(52),confirm:true,existing:true})
 await b.world("redeem",{token:second.token,claim:"B".repeat(52),confirm:true,existing:true})
 assert.equal((await a.call("profile")).id,aId)
 const i=await owner.world("invite",{world:w.id}),j=await owner.world("invite",{world:w.id})
 const tries=await Promise.allSettled([
   rival.world("redeem",{token:i.token,claim:"C".repeat(52),confirm:true,name:"Raccoon",manage:true}),
   extra.world("redeem",{token:j.token,claim:"D".repeat(52),confirm:true,name:"Cedar Tree",manage:true})
 ])
 assert.equal(tries.filter(t=>t.status==="fulfilled").length,1)
 assert.equal(sql("SELECT count(*) AS n FROM lb_members")[0].n,4)
 assert.equal(sql("SELECT count(*) AS n FROM lb_guests")[0].n,1)
 await owner.world("invite",{world:w.id},409)
 const list=await owner.world("members",{world:w.id})
 assert.equal(list.members.length,4)
 assert.ok(list.invites.some(x=>x.status==="expired")||list.invites.some(x=>x.status==="revoked"))
})

test("managed player cannot host before explicit manager grant",async()=>{
 const {env,device}=await fixture(),manager=device(),child=device()
 await manager.google("manager");const created=await manager.call("create",{alias:aliases[3],confirm:true})
 const id=(await manager.call("profile")).children[0].id
 env.LB_MODE="players"
 await child.call("words",{words:created.words,pass:created.pass})
 await child.world("create",{name:"Managed home",seed:"c".repeat(64),confirm:true},403)
 await child.world("grant",{id,host:true,join:true,confirm:true},403)
 await manager.world("grant",{id,host:true,join:false,confirm:true})
 const w=await child.world("create",{name:"Managed home",seed:"c".repeat(64),confirm:true})
 await child.world("ready",{world:w.id,seed:w.seed})
 const invite=await child.world("invite",{world:w.id});assert.ok(invite.token)
 await manager.world("grant",{id,host:false,join:false,confirm:true})
 await child.world("invite",{world:w.id},403)
})

test("pending world retry and consent-based ownership transfer revoke old invitation authority",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const owner=device(),friend=device(),outsider=device()
 await owner.google("owner-transfer");await friend.google("friend-transfer");await outsider.google("other-transfer")
 const original=(await owner.call("profile")).id,recipient=(await friend.call("profile")).id
 await owner.call("nickname",{player:original,name:"Oak Leader",previous:null})
 const pending=await owner.world("create",{name:"Pending",seed:"d".repeat(64),confirm:true})
 await owner.world("cancel-pending",{world:pending.id,seed:"e".repeat(64)},409)
 await owner.world("cancel-pending",{world:pending.id,seed:pending.seed})
 const w=await owner.world("create",{name:"Ready",seed:"e".repeat(64),confirm:true})
 await owner.world("ready",{world:w.id,seed:w.seed})
 await owner.world("cancel-pending",{world:w.id,seed:w.seed},409)
 const first=await owner.world("invite",{world:w.id})
 await friend.world("redeem",{token:first.token,claim:"A".repeat(52),confirm:true,existing:true})
 const waiting=await owner.world("invite",{world:w.id})
 await owner.world("offer-owner",{world:w.id,id:recipient,confirm:true})
 await outsider.world("accept-owner",{world:w.id,confirm:true},403)
 assert.equal((await owner.world("authorize",{world:w.id})).role,"owner")
 await friend.world("accept-owner",{world:w.id,confirm:true})
 assert.equal((await friend.world("authorize",{world:w.id})).role,"owner")
 assert.equal((await owner.world("authorize",{world:w.id})).role,"builder")
 assert.equal(sql("SELECT owner FROM lb_worlds WHERE id=?",w.id)[0].owner,recipient)
 await outsider.world("preview",{token:waiting.token},410)
 await owner.world("invite",{world:w.id},403)
})

for(const revoke of ["replace","signout-all","logout","pass","disconnect"]){
 test("unacknowledged invitation receipt cannot bypass "+revoke,async()=>{
  const {env,device,sql}=await fixture();env.LB_MODE="players"
  const owner=device(),guest=device(),attacker=device()
  await owner.google("receipt-owner");const id=(await owner.call("profile")).id
  await owner.call("nickname",{player:id,name:"Oak Leader",previous:null})
  const w=await owner.world("create",{name:"Private World",seed:"f".repeat(64),confirm:true})
  await owner.world("ready",{world:w.id,seed:w.seed})
  const invite=await owner.world("invite",{world:w.id})
  const request={token:invite.token,claim:"Q".repeat(52),confirm:true,name:"Test Guest",remember:true,manage:true}
  const first=await guest.world("redeem",request),person=(await guest.call("profile")).id
  if(revoke==="disconnect"){
   const other=device();await other.call("words",{words:first.words,pass:first.pass,remember:true})
   const profile=await other.call("profile"),old=profile.devices.find(row=>!row.current)
   assert(old);await other.call("disconnect",{handle:old.handle})
  }else if(revoke==="replace"||revoke==="pass")await guest.call(revoke,{id:person,confirm:true})
  else await guest.call(revoke)
  assert.equal(sql("SELECT sealed FROM lb_invites WHERE id=?",invite.id)[0].sealed,null)
  await attacker.world("redeem",request,410)
  assert.equal(sql("SELECT count(*) AS n FROM lb_guests")[0].n,1)
 })
}

test("verified Google inviter manages only consenting children, starting passwords, session expiry and recovery",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const host=device(),unrelated=device(),kids=[device(),device(),device()],newBrowser=device()
 await host.google("scoped-host");await unrelated.google("unrelated")
 const hostId=(await host.call("profile")).id,other=(await unrelated.call("profile")).id
 await host.call("nickname",{player:hostId,name:"Cedar Keeper",previous:null})
 const w=await host.world("create",{name:"Safe Home",seed:"a".repeat(64),confirm:true});await host.world("ready",{world:w.id,seed:w.seed})
 const children=[]
 for(const [i,kid] of kids.entries()){
  const invite=await host.world("invite",{world:w.id});assert.equal(invite.managed,true)
  assert.equal((await kid.world("preview",{token:invite.token})).managed,true)
  const request={token:invite.token,claim:"ABC".at(i).repeat(52),name:"Managed Friend "+i,confirm:true,remember:i===0}
  await kid.world("redeem",request,400)
  const result=await kid.world("redeem",{...request,manage:true}),profile=await kid.call("profile")
  assert.ok(!profile.manager&&profile.managed&&profile.canConnect);assert.equal(profile.children.length,0)
  await kid.world("enroll-ack",request)
  const child=profile.id;children.push({child,...result,profile})
  assert.equal((await host.call("starting-words",{id:child})).words,result.words)
  assert.equal((await host.call("starting-words",{id:child})).words,result.words) // response-loss retry
  await unrelated.call("starting-words",{id:child},403);await unrelated.call("replace",{id:child,confirm:true},403)
  await host.call("starting-ack",{id:child,confirm:true});await host.call("starting-words",{id:child},410)
  assert.equal((await kid.world("authorize",{world:w.id})).role,"builder")
  assert.equal((await kid.request("/")).status,200)
 }
 const roster=await host.call("profile");assert.equal(roster.manager,false);assert.equal(roster.canManagePlayers,true)
 assert.deepEqual(roster.children.map(p=>p.id).sort(),children.map(p=>p.child).sort());assert.equal(roster.invitations.filter(i=>i.status==="joined").length,3)
 assert.equal((await unrelated.call("profile")).children.length,0)
 await host.call("replace",{id:other,confirm:true},403);await host.call("create",{alias:aliases[0],confirm:true},403)
 const first=children[0],expires=sql("SELECT issued,expires FROM sessions WHERE person=?",first.child)[0];assert.equal(expires.expires-expires.issued,30*86400)
 const short=sql("SELECT issued,expires FROM sessions WHERE person=?",children[1].child)[0];assert.equal(short.expires-short.issued,8*3600)
 sql("UPDATE sessions SET expires=0 WHERE person=?",first.child);assert.equal((await kids[0].call("profile")).signed,false)
 await kids[0].call("words",{words:first.words});assert.equal((await kids[0].call("profile")).id,first.child)
 await newBrowser.call("words",{words:first.words},403)
 const replacement=await host.call("replace",{id:first.child,confirm:true});assert.notEqual(replacement.words,first.words)
 assert.equal((await kids[0].call("profile")).signed,false);await kids[0].call("words",{words:first.words,pass:replacement.pass},403)
 const pass=await host.call("pass",{id:first.child});await newBrowser.call("words",{words:replacement.words,pass:pass.pass})
 assert.equal((await newBrowser.call("profile")).id,first.child);assert.equal((await newBrowser.world("authorize",{world:w.id})).id,first.child)
 await device().call("words",{words:replacement.words,pass:pass.pass},403)
 assert.equal((await kids[1].call("profile")).id,children[1].child)
})

test("in-place Google ownership link removes prior manager and words, preserves identity and membership, rejects conflicts and replay",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const host=device(),kid=device(),other=device(),fresh=device()
 await host.google("link-host");await other.google("already-linked")
 const owner=(await host.call("profile")).id;await host.call("nickname",{player:owner,name:"Link Leader",previous:null})
 const w=await host.world("create",{name:"Home link",seed:"b".repeat(64),confirm:true});await host.world("ready",{world:w.id,seed:w.seed})
 const invite=await host.world("invite",{world:w.id}),request={token:invite.token,claim:"K".repeat(52),name:"Friend Link",confirm:true,manage:true,remember:true}
 const cred=await kid.world("redeem",request),before=await kid.call("profile")
 await kid.call("start",{purpose:"connect",confirm:true,words:"wrong very words"},403)
 await kid.call("google",await kid.signed("already-linked","connect",{},{words:cred.words}),409)
 assert.equal((await kid.call("profile")).id,before.id);assert.equal((await host.call("profile")).children[0].id,before.id)
 const proof=await kid.signed("new-owned-subject","connect",{},{words:cred.words})
 await kid.call("google",proof);assert.equal((await kid.call("profile")).id,before.id)
 const linked=await kid.call("profile");assert.equal(linked.alias,before.alias);assert.equal(linked.managed,false);assert.equal(linked.canManagePlayers,true);assert.equal(linked.canConnect,false)
 assert.equal((await kid.world("authorize",{world:w.id})).id,before.id)
 assert.equal((await host.call("profile")).children.length,0)
 for(const action of ["replace","pass","pause","resume","forget","starting-words"])await host.call(action,{id:before.id,confirm:true},403)
 await fresh.call("words",{words:cred.words,pass:cred.pass},403);await fresh.google("new-owned-subject");assert.equal((await fresh.call("profile")).id,before.id)
 await kid.call("google",proof,403);assert.equal(sql("SELECT count(*) AS n FROM people")[0].n,3)
 assert.equal(sql("SELECT count(*) AS n FROM lb_guests WHERE person=?",before.id)[0].n,0)
 await fresh.world("leave",{world:w.id});const own=await fresh.world("create",{name:"Independent home",seed:"c".repeat(64),confirm:true});await fresh.world("ready",{world:own.id,seed:own.seed})
 const newInvite=await fresh.world("invite",{world:own.id});assert.equal(newInvite.managed,true)
})

test("legacy invitations and existing account acceptance confer no new reset authority",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const host=device(),oldGuest=device(),existing=device()
 await host.google("legacy-host");await existing.google("existing-subject")
 const id=(await host.call("profile")).id;await host.call("nickname",{player:id,name:"Legacy Leader",previous:null})
 const w=await host.world("create",{name:"Legacy home",seed:"c".repeat(64),confirm:true});await host.world("ready",{world:w.id,seed:w.seed})
 const old=await host.world("invite",{world:w.id});sql("DELETE FROM lb_invite_management WHERE invite=?",old.id)
 assert.equal((await oldGuest.world("preview",{token:old.token})).managed,false)
 await oldGuest.world("redeem",{token:old.token,claim:"A".repeat(52),name:"Legacy Friend",confirm:true})
 const oldId=(await oldGuest.call("profile")).id;await host.call("replace",{id:oldId,confirm:true},403)
 const offered=await host.world("invite",{world:w.id});const existingId=(await existing.call("profile")).id
 await existing.world("redeem",{token:offered.token,claim:"B".repeat(52),confirm:true,existing:true});assert.equal((await existing.call("profile")).id,existingId)
 assert.equal((await host.call("profile")).children.length,0)
})

test("avatar enrollment, immutable ownership, legacy fallback and cross-device cosmetics",async()=>{
 const {device,sql}=await fixture(),a=device(),b=device(),other=device()
 await a.call("appearance",{},401)
 await a.google("manager");await b.google("manager");await other.google("player")
 const player=(await a.call("profile")).id
 const look={skin:2,hair:1,dye:3,top:0,shirt:1,bottom:2,pants:4,shoe:2,feet:6,accessory:3,iris:4,cut:5,locks:5,spots:1}
 assert.equal((await a.call("appearance",{player})).pending,true)
 await other.call("appearance",{player,look},409)
 for(const bad of [{...look,iris:5},{...look,skin:-1},{...look,gear:"shield"},{...look,dye:.1},{}])
   await a.call("appearance",{player,look:bad},400)
 await a.call("appearance",{player,look})
 assert.deepEqual((await b.call("appearance",{player})).look,look)
 const legacy=(await other.call("profile")).id
 sql("DELETE FROM lb_avatars WHERE person=?",legacy)
 const previous=await other.call("appearance",{player:legacy})
 assert.equal(previous.pending,false);assert.equal(previous.look,null)
 await other.call("appearance",{player:legacy,look:{...look,cut:1}})
 assert.equal((await a.call("appearance",{player})).look.cut,5)
})

test("independent private login, recovery rotation, remembered identity and no automatic world",async()=>{
 const {env,device,sql}=await fixture();env.LB_MODE="players"
 const a=device(),b=device(),username="River_test",password=secret(),next=secret()
 const data={username,password,confirmPassword:password,remember:true}
 assert.equal((await a.call("password-name",{username})).available,true)
 const created=await a.call("password-create",data)
 const me=await a.call("profile")
 assert(me.signed&&!me.manager&&!me.managed&&me.password)
 assert.equal((await a.world("list")).worlds.length,0)
 assert((await a.call("nickname",{player:me.id})).name)
 assert.equal((await b.call("password-name",{username:username.toLowerCase()})).available,false)
 await b.call("password-create",data,409)
 await b.call("password-login",{username,password:next},403)
 await b.call("password-login",data)
 assert.equal((await b.call("profile")).id,me.id)
 await b.call("logout")
 const recover={username,password:next,confirmPassword:next,code:created.recovery}
 const result=await b.call("password-recover",recover)
 assert.notEqual(result.recovery,created.recovery)
 assert.equal((await a.call("profile")).signed,false)
 await a.call("password-recover",recover,403)
 await a.call("password-login",data,403)
 await a.call("password-login",{username,password:next})
 assert.equal((await a.call("profile")).id,me.id)
 const stored=JSON.stringify(sql("SELECT * FROM lb_password_v1"))
 for(const value of [password,next,username.toLowerCase(),created.recovery,result.recovery])assert(!stored.includes(value))
})
test("reusable membership only, idempotent, rotated, disabled and blocked",async()=>{
 const {env,device}=await fixture();env.LB_MODE="players"
 const owner=device(),a=device(),b=device(),c=device(),d=device()
 const password=secret()
 await owner.call("password-create",{username:"owner_test",password,confirmPassword:password})
 for(const [i,p] of [a,b,c,d].entries())await p.google("guest"+i)
 const w=await owner.world("create",{name:"Moonlit Garden",seed:"b".repeat(64),confirm:true})
 await owner.world("ready",{world:w.id,seed:w.seed})
 const change=mode=>owner.world("code",{world:w.id,mode,confirm:true})
 const {code}=await change("show")
 const add={code:code.toUpperCase().replaceAll(" ","-"),confirm:true}
 assert.equal((await a.world("inspect",add)).joined,false)
 assert.equal((await a.world("list")).worlds.length,0)
 for(const p of [a,b,b])assert.equal((await p.world("add",add)).world,w.id)
 assert.equal((await b.world("list")).worlds.length,1)
 await b.world("code",{world:w.id,mode:"show"},403)
 await change("disable");await c.world("add",add,410)
 assert((await a.world("list")).worlds[0].allowed)
 const next=await change("regenerate")
 await c.world("add",add,404)
 assert.equal(next.enabled,false)
 await c.world("add",{...add,code:next.code},410)
 await change("enable")
 add.code=next.code
 await c.world("add",add)
 await d.world("add",add,409)
 await owner.world("remove",{world:w.id,id:(await a.call("profile")).id})
 await a.world("add",add,403)
 const unblock={world:w.id,id:(await a.call("profile")).id,confirm:true}
 await b.world("unblock",unblock,403)
 await owner.world("unblock",unblock)
 await a.world("add",add)
 await a.world("leave",{world:w.id,confirm:true})
 await d.world("add",add)
})

test("adding a login requires fresh proof for the same Google player and browser",async()=>{
 const {env,device}=await fixture();env.LB_MODE="players"
 const a=device(),b=device(),c=device()
 await a.google("primary");await b.google("primary")
 const original=(await a.call("profile")).id
 const password=secret(), data={username:"private_link",password,confirmPassword:password,confirm:true}
 await a.call("password-link",data,403)
 await a.call("google",await a.signed("other","link-password"),403)
 await a.call("google",await a.signed("primary","link-password"))
 await b.call("password-link",data,403)
 await a.call("password-link",data)
 await a.call("password-link",{...data,username:"other_link"},403)
 await c.call("password-login",data)
 assert.equal((await c.call("profile")).id,original)
 assert.equal((await b.call("profile")).id,original)
})

test("password player can explicitly attach an unused Google subject without replacing identity",async()=>{
 const {env,device}=await fixture();env.LB_MODE="players"
 const a=device(),b=device(),c=device(),password=secret()
 await a.call("password-create",{username:"mountain_owl",password,confirmPassword:password})
 const id=(await a.call("profile")).id
 await b.google("existing")
 await a.call("start",{purpose:"attach",confirm:true,password:secret()},403)
 await a.call("google",await a.signed("existing","attach",{},{password}),409)
 const proof=await a.signed("fresh","attach",{},{password})
 await a.call("google",proof)
 await a.call("google",proof,403)
 await c.google("fresh")
 assert.equal((await c.call("profile")).id,id)
 assert.equal((await a.call("profile")).id,id)
 assert.notEqual((await b.call("profile")).id,id)
})

test("private session inspector binds code, authorization, expiry and signed-in player without writes",async t=>{
 const {device,env,sql}=await fixture()
 const owner=device(),guest=device(),other=device()
 await owner.google("manager")
 await owner.call("support-code",{},404)
 await other.google("second")
 const {words,pass}=await owner.call("create",{alias:aliases[1],confirm:true})
 env.LB_MODE="players"
 await guest.call("words",{words,pass})
 const {id,alias}=await guest.call("profile")
 const operator=device()
 async function proof(code,at=stamp(),host=env.LB_PREVIEW_HOST){
   const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.LB_LOGIN_KEY),{name:"HMAC",hash:"SHA-256"},false,["sign"])
   const signature=Buffer.from(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(JSON.stringify(["support-read-v1",host,code,at])))).toString("hex")
   return {code,at,signature}
 }
 const changes=()=>sql("SELECT total_changes() AS n")[0].n
 const before=changes()
 await operator.call("support-code",{},401)
 await other.call("support-code",{player:id},409)
 const {code,seconds,issue}=await guest.call("support-code",{player:id,label:alias,mode:"solo"})
 assert.match(code,/^[A-Z2-9]{10}$/)
 assert(seconds<=300&&seconds>295)
 assert.equal(issue,false)
 for(const actor of [owner,guest,other,operator])await actor.call("support-inspect",{code},403)
 await operator.call("support-inspect",await proof(code,stamp()-60),403)
 await operator.call("support-inspect",await proof(code,stamp(),"elsewhere.invalid"),403)
 await operator.call("support-inspect",{...await proof(code),signature:"0".repeat(64)},403)
 const report=await operator.call("support-inspect",await proof(code))
 assert.deepEqual(Object.keys(report).sort(),["label","managed","method","mismatch","mode","name","projection","reported","signedIn"].sort())
 assert.equal(report.method,"words");assert.equal(report.managed,true);assert.equal(report.name,alias)
 assert.equal(report.label,"match");assert.equal(report.projection,"not applicable")
 assert.equal(operator.jar.size,0)
 const bad=await guest.call("support-code",{player:id,label:"Wrong",actor:"other",mode:"shared"})
 assert.equal(bad.code,code);assert.equal(bad.issue,true)
 const result=await operator.call("support-inspect",await proof(code))
 assert.equal(result.label,"mismatch");assert.equal(result.projection,"mismatch")
 const own=await owner.call("profile")
 const second=await owner.call("support-code",{player:own.id,actor:own.id,mode:"shared"})
 assert.notEqual(second.code,code)
 const correct=await operator.call("support-inspect",await proof(second.code))
 assert.equal(correct.method,"google");assert.equal(correct.projection,"match")
 assert.equal(changes(),before)
 await guest.call("logout")
 await operator.call("support-inspect",await proof(code),404)
 t.mock.timers.enable({apis:["Date"],now:Date.now()})
 t.mock.timers.tick(301000)
 await operator.call("support-inspect",await proof(second.code),404)
})
