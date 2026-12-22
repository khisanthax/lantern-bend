import {passwordAction,passwordSchema,provePassword} from "./password.mjs"
import { createRemoteJWKSet, jwtVerify } from "jose"
import { aliases, threeWords } from "./words.mjs"
import { worldSchema, worldAction, resetWorldDirectory, guest } from "./world-directory.mjs"
import { availableName } from "./player-name.mjs"
import { delegationSchema, delegatedTo, clearStarting, openStarting } from "./delegation.mjs"
import { membershipSchema, migrateWorldMemberships, backfillWorldHistory } from "./world-membership.mjs"

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"), {
  timeoutDuration: 4500,
})
const bytes = new TextEncoder()
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const random = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => alphabet[x & 31]).join("")
const token = () => random(52)
const day = 86400
const cookie = (name, value, age) =>
  "__Host-lb-" +
  name +
  "=" +
  value +
  "; Secure; HttpOnly; Path=/; SameSite=Lax" +
  (age == null ? "" : "; Max-Age=" + age)
const clean = (x) => (typeof x === "string" ? x.trim() : "")
function readCookie(h, name) {
  const v = (h || "")
    .split(";")
    .map((p) => p.trim())
    .filter((p) => p.startsWith("__Host-lb-" + name + "="))
  const raw = v.length === 1 ? v[0].split("=").slice(1).join("=") : ""
  return /^[A-Z2-9]{52}$/.test(raw) ? raw : ""
}
export class Refused extends Error {
  constructor(status = 403) {
    super("Access refused")
    this.status = status
  }
}
function requireTrue(b, status) {
  if (!b) throw new Refused(status)
}
export async function mac(secret, scope, value) {
  requireTrue(typeof secret === "string" && secret.length >= 32, 503)
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const data = await crypto.subtle.sign("HMAC", key, bytes.encode(JSON.stringify([scope, value])))
  return Array.from(new Uint8Array(data), (x) => x.toString(16).padStart(2, "0")).join("")
}
export async function googleClaims(credential, client, nonce, source = keys) {
  const { payload: p } = await jwtVerify(credential, source, {
    algorithms: ["RS256"],
    issuer: ["accounts.google.com", "https://accounts.google.com"],
    audience: client,
    requiredClaims: ["exp", "iat", "sub", "nonce"],
    maxTokenAge: "5m",
    clockTolerance: 5,
  })
  requireTrue(
    typeof p.sub === "string" &&
      !!p.sub &&
      p.sub.length <= 255 &&
      p.aud === client &&
      p.nonce === nonce &&
      (!p.azp || p.azp === client),
  )
  requireTrue(p.email_verified === true && typeof p.email === "string" && !!p.email.trim())
  return p
}
const schema = [
  "CREATE TABLE IF NOT EXISTS lb_avatars(person TEXT PRIMARY KEY, appearance TEXT)",
  "CREATE TABLE IF NOT EXISTS people(id TEXT PRIMARY KEY,subject TEXT UNIQUE,permit TEXT UNIQUE,manager TEXT,alias TEXT UNIQUE,words TEXT UNIQUE,paused INTEGER DEFAULT 0,backup TEXT UNIQUE)",
  "CREATE TABLE IF NOT EXISTS retired(digest TEXT PRIMARY KEY)",
  "CREATE TABLE IF NOT EXISTS passes(person TEXT PRIMARY KEY,digest TEXT UNIQUE,expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS browsers(person TEXT,proof TEXT,expires INTEGER,PRIMARY KEY(person,proof))",
  "CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,person TEXT,handle TEXT UNIQUE,issued INTEGER,expires INTEGER,proof TEXT,kind TEXT)",
  "CREATE TABLE IF NOT EXISTS challenges(digest TEXT PRIMARY KEY,expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,start INTEGER,hits INTEGER,blocked INTEGER)",
]
export function initialize(sql, atomic) {
  atomic(()=>{
    for (const ddl of [...schema,...passwordSchema,...worldSchema,...delegationSchema,...membershipSchema]) sql(ddl)
    migrateWorldMemberships(sql)
    backfillWorldHistory(sql)
  })
}

// One bounded, transient cache per directory instance. Never serialized.
const supportCache = new WeakMap()
// SQLite calls inside a critical section are synchronous. Never hold a transaction
// over network I/O. Recheck the caller and target immediately before each mutation.
export async function act(db, env, input, source = keys) {
  const { sql, atomic } = db
  const one = (q, ...args) => sql(q, ...args)[0]
  const { task, data: a = {}, cookies = "", ip = "" } = input
  const now = () => Math.floor(Date.now() / 1000)
  const hash = (purpose, value) => mac(env.LB_LOGIN_KEY, purpose, value)
  const sid = await hash("session", readCookie(cookies, "session"))
  const approved = JSON.parse(env.LB_APPROVALS)
  // Only the development player site accepts independent Google players.
  // Bound permits still use the existing revocation and manager checks.
  const openPlayers = env.LB_ENVIRONMENT === "development" && env.LB_MODE === "players"
  const role = (p) => {
    if (openPlayers && p?.subject && p.permit === null && !p.manager) return "player"
    return p?.permit && Object.hasOwn(approved, p.permit) ? approved[p.permit] : null
  }
  const active = (p) => {
    if (!p || p.paused) return false
    if (p.subject) return ["manager", "player"].includes(role(p))
    if(openPlayers&&!p.manager&&one("SELECT 1 FROM lb_password_v1 WHERE person=? AND independent=1",p.id))return true
    if(openPlayers&&guest(sql,p.id))return true
    const parent = one("SELECT * FROM people WHERE id=?", p.manager)
    return !!parent && !parent.paused && role(parent) === "manager"
  }
  function current() {
    const p = one(
      "SELECT p.*,s.handle,s.kind FROM sessions s JOIN people p ON p.id=s.person WHERE s.digest=? AND s.expires>?",
      sid,
      now(),
    )
    return active(p) ? p : null
  }
  function signed() {
    const p = current()
    requireTrue(p, 401)
    return p
  }
  const out = (body = {}, set = []) => ({ body, set })
  const manages=(parent,child)=>!!child&&!child.subject&&((role(parent)==="manager"&&child.manager===parent.id)||(openPlayers&&!!parent.subject&&delegatedTo(one,child,parent.id)))
  // Ephemeral only. Eviction invalidates codes. Neither route runs auth cleanup,
  // writes session rows, issues cookies, nor grants any player capability.
  if (task === "support-code" || task === "support-inspect") {
    requireTrue(openPlayers,404)
    let cache=supportCache.get(db)
    if(!cache){cache=new Map();supportCache.set(db,cache)}
    if(task==="support-code"){
      const p=signed()
      requireTrue(a.player===p.id,409)
      const mode=["solo","practice","shared","menu"].includes(a.mode)?a.mode:"unknown"
      const label=typeof a.label==="string"&&a.label.length<=24&&a.label!=="Player"
        ? (a.label===p.alias?"match":"mismatch"):"unknown"
      const projection=mode!=="shared"?"not applicable":!a.actor?"unavailable":
        a.actor===p.id?"match":"mismatch"
      const issue=label==="mismatch"||projection==="mismatch"||a.rejected===true
      let code
      for(const [key,item] of cache){
        if(item.until<=now())cache.delete(key)
        else if(item.session===sid)code=key
      }
      if(!code){
        requireTrue(cache.size<512,429)
        do{code=random(10)}while(cache.has(code))
      }
      const until=cache.get(code)?.until??now()+300
      cache.set(code,{session:sid,until,reported:now(),mode,label,projection,issue})
      return out({code,seconds:until-now(),issue})
    }
    // Owner Windows operator signs exactly one lookup. No browser role,
    // including manager or world owner, authorizes this endpoint.
    const {code,at,signature}=a
    requireTrue(typeof code==="string"&&/^[A-Z2-9]{10}$/.test(code)&&
      Number.isSafeInteger(at)&&Math.abs(now()-at)<=30&&
      typeof signature==="string"&&/^[0-9a-f]{64}$/.test(signature))
    const key=await crypto.subtle.importKey("raw",bytes.encode(env.LB_LOGIN_KEY),
      {name:"HMAC",hash:"SHA-256"},false,["verify"])
    const message=JSON.stringify(["support-read-v1",env.LB_PREVIEW_HOST,code,at])
    requireTrue(await crypto.subtle.verify("HMAC",key,
      Uint8Array.from(signature.match(/../g),v=>parseInt(v,16)),bytes.encode(message)))
    const item=cache.get(code)
    requireTrue(item&&item.until>now(),404)
    const p=one("SELECT p.*,s.kind,s.issued FROM sessions s JOIN people p ON p.id=s.person WHERE s.digest=? AND s.expires>?",item.session,now())
    requireTrue(active(p),404)
    return out({name:p.alias,method:p.kind,managed:!!p.manager||guest(sql,p.id),
      signedIn:p.issued,reported:item.reported,mode:item.mode,label:item.label,
      projection:item.projection,mismatch:item.issue})
  }
  if (task === "check") {
    const p = current()
    return out({ id: p?.id || null, previewImport: !!(p?.permit || p?.manager) })
  }
  if(task==="appearance")return atomic(()=>{
    const p=signed()
    requireTrue(a.player===p.id,409)
    const limits={skin:5,hair:3,dye:7,top:2,shirt:7,bottom:2,pants:7,shoe:2,feet:7,accessory:4,details:1023,face:2,eyes:2,iris:4,brow:2,browTint:7,nose:2,mouth:2,lip:3,spots:1,locks:5,cut:5}
    const l=a.look
    if(l!==undefined){
      requireTrue(l&&typeof l==="object"&&!Array.isArray(l)&&Object.keys(limits).slice(0,10).every(k=>Object.hasOwn(l,k))&&
        Object.entries(l).every(([k,v])=>Object.hasOwn(limits,k)&&Number.isInteger(v)&&v>=0&&v<=limits[k]),400)
      sql("INSERT INTO lb_avatars(person,appearance) VALUES(?,?) ON CONFLICT(person) DO UPDATE SET appearance=excluded.appearance",p.id,JSON.stringify(l))
    }
    const row=one("SELECT appearance FROM lb_avatars WHERE person=?",p.id)
    return out({pending:row?.appearance===null,look:row?.appearance?JSON.parse(row.appearance):null})
  })
  if (task === "nickname") {
    // Only the active session can update its own display name. Managed aliases
    // remain manager-assigned. Numbered names reserve a separate namespace.
    return atomic(() => {
      const p = signed()
      requireTrue(a.player === p.id, 409)
      if (a.name !== undefined) {
        requireTrue(a.previous===p.alias||a.check===true,409)
        const checked=availableName(sql,a.name,p.id)
        if(a.check===true)return out(checked)
        requireTrue(checked.available,409)
        sql("UPDATE people SET alias=? WHERE id=?",checked.name,p.id)
        return out({name:checked.name,managed:!!p.manager||guest(sql,p.id)})
      }
      if (a.base !== undefined) {
        requireTrue(!p.manager && (!!p.subject||openPlayers&&one("SELECT 1 FROM lb_password_v1 WHERE person=? AND independent=1",p.id)) && aliases.includes(a.base))
        requireTrue(a.previous === p.alias, 409)
      }
      let name = p.alias
      if (!name || a.base !== undefined) {
        requireTrue(!p.manager && (!!p.subject||openPlayers&&one("SELECT 1 FROM lb_password_v1 WHERE person=? AND independent=1",p.id)))
        const rng = crypto.getRandomValues(new Uint32Array(2))
        const base = a.base ?? aliases[rng[0] % aliases.length]
        const digits = name?.match(/[0-9]+$/)?.[0]
        const start = digits ? Number(digits) : 10 + (rng[1] % 90)
        for (let i = 0; i < 64; i++) {
          const candidate = base + " " + (start + i)
          if (candidate === name) break
          if (!one("SELECT 1 FROM people WHERE lower(alias)=lower(?)", candidate)) {
            sql("UPDATE people SET alias=? WHERE id=?", candidate, p.id)
            name = candidate
            break
          }
          requireTrue(i < 63, 409)
        }
      }
      return out({ name, managed: !!p.manager || guest(sql,p.id) })
    })
  }
  if (task === "profile") {
    const p = current()
    if (!p) return out({ signed: false, google: !!env.LB_GOOGLE_CLIENT })
    const manager = role(p) === "manager"
    const canManagePlayers=manager||(openPlayers&&!!p.subject)
    const devices = sql(
      "SELECT handle,issued,expires FROM sessions WHERE person=? AND expires>? ORDER BY issued DESC",
      p.id,
      now(),
    )
    const legacy=manager?sql("SELECT p.id,p.alias,p.paused,1 AS legacy,COALESCE(g.host,0) AS worldHost,COALESCE(g.other_join,0) AS worldJoin FROM people p LEFT JOIN lb_world_grants g ON g.person=p.id AND g.manager=p.manager WHERE p.manager=? AND p.subject IS NULL ORDER BY p.alias",p.id):[]
    const delegated=openPlayers&&p.subject?sql("SELECT p.id,p.alias,p.paused,0 AS legacy,CASE WHEN d.sealed IS NOT NULL AND d.word_digest=p.words AND d.expires>? THEN 1 ELSE 0 END AS starting FROM lb_invited_managers d JOIN people p ON p.id=d.person WHERE d.manager=? AND p.subject IS NULL AND p.manager IS NULL ORDER BY p.alias",now(),p.id):[]
    const children=[...legacy,...delegated]
    const invitations=canManagePlayers?sql("SELECT i.id,i.world,w.name,i.expires,i.status FROM lb_invites i JOIN lb_worlds w ON w.id=i.world WHERE i.inviter=? AND i.issued>? ORDER BY i.issued DESC LIMIT 32",p.id,now()-7*day).map(i=>({...i,status:i.status==="waiting"&&i.expires<=now()?"expired":i.status})):[]
    return out({
      signed: true,
      id: p.id,
      manager,
      canManagePlayers,
      password:!!one("SELECT 1 FROM lb_password_v1 WHERE person=?",p.id),
      googleLinked:!!p.subject,
      canLinkPassword:openPlayers&&!!p.subject&&!one("SELECT 1 FROM lb_password_v1 WHERE person=?",p.id),
      attachGoogle:openPlayers&&!p.subject&&!!one("SELECT 1 FROM lb_password_v1 WHERE person=? AND independent=1",p.id),
      canConnect:openPlayers&&!p.subject&&(!!p.manager||guest(sql,p.id)),
      invitations,
      names: manager ? aliases.filter((n) => !children.some((c) => c.alias === n)) : [],
      managed: !!p.manager||guest(sql,p.id),
      invited: guest(sql,p.id),
      alias: p.alias,
      handle: p.handle,
      backup: !!p.backup,
      devices,
      children,
    })
  }
  const login = ["start", "google", "words", "backup"].includes(task)
  const purpose = clean(a.purpose)
  const sourceKey = await hash("limit", ip)
  const throttle = (bucket, cap, span) => {
    const t = now()
    const old = one("SELECT * FROM limits WHERE bucket=?", bucket)
    requireTrue(!old || old.blocked <= t, 429)
    const reset = !old || old.start + span <= t
    const hits = reset ? 1 : old.hits + 1
    const wait = hits <= cap ? 0 : Math.min(900, 2 ** Math.min(hits - cap + 1, 10))
    sql("INSERT OR REPLACE INTO limits VALUES(?,?,?,?)", bucket, reset ? t : old.start, hits, t + wait)
    requireTrue(wait === 0, 429)
  }
  if(task==="transfer-sign"||task==="transfer-verify"){
    requireTrue(openPlayers,403)
    const actor=signed()
    requireTrue(typeof a.digest==="string"&&/^[a-f0-9]{64}$/.test(a.digest),400)
    throttle("save-copy-"+actor.id,20,300)
    const signature=await hash("device-world-copy-v1",actor.id+":"+a.digest)
    requireTrue(signed().id===actor.id,403)
    if(task==="transfer-verify"){
      requireTrue(a.signature===signature,403)
      return out({player:actor.id,ok:true})
    }
    return out({player:actor.id,signature})
  }
  if (login) {
    throttle("source-" + sourceKey, 36, 300)
    throttle("total", 300, 300)
    if (task === "words" || task === "backup") throttle("private-" + sourceKey, 10, 300)
  }
  // Prune only fixed table names. A rejected attempt still consumes its budget.
  for (const table of ["passes", "sessions", "browsers", "challenges"])
    sql("DELETE FROM " + table + " WHERE expires<=?", now())
  sql("DELETE FROM limits WHERE start<? AND blocked<=?", now() - 1800, now())
  if (task === "logout") {
    return atomic(()=>{
      const actor=current()
      if(actor)sql("UPDATE lb_invites SET sealed=NULL WHERE redeemed=?",actor.id)
      sql("DELETE FROM sessions WHERE digest=?", sid)
      return out({}, [cookie("session", "", 0)])
    })
  }
  const freshToken = token(),
    session = await hash("session", freshToken)
  const remember = a.remember === true
  const duration = remember ? 30 * day : 8 * 3600
  const handle = random(10)
  const addSession = (p, kind, proof = null, set = []) => {
    requireTrue(active(p))
    sql("DELETE FROM sessions WHERE digest=?", sid)
    if (proof) sql("DELETE FROM sessions WHERE person=? AND proof=?", p.id, proof)
    sql(
      "INSERT INTO sessions VALUES(?,?,?,?,?,?,?)",
      session,
      p.id,
      handle,
      now(),
      now() + duration,
      proof,
      kind,
    )
    return out({ ok: true }, [cookie("session", freshToken, remember ? duration : null), ...set])
  }
  if(["password-name","password-create","password-login","password-recover","password-link"].includes(task)){
    requireTrue(openPlayers,403)
    return passwordAction({task,a,one,sql,requireTrue,active,hash,sid,signed,current,addSession,out,random,atomic,now,throttle,sourceKey})
  }
  if (task.startsWith("world-")) {
    requireTrue(openPlayers,403)
    if(["world-reset-begin","world-reset-done","world-reset-status"].includes(task))
      return resetWorldDirectory({sql,atomic,one,task,a,requireTrue,out})
    return worldAction({sql,atomic,one,task,a,now,hash,random,token,cookie,readCookie,cookies,sid,role,active,current,signed,out,requireTrue,addSession,throttle,sourceKey})
  }
  if (task === "start" || task === "google") {
    const client = env.LB_GOOGLE_CLIENT
    requireTrue(!!client && ["login", "replace", "remove", "connect", "attach", "link-password"].includes(purpose))
    const recovery = purpose !== "login", linking=purpose==="connect"
    const begin = task === "start"
    let linkProof=""
    if(purpose==="attach"){
      const actor=signed()
      requireTrue(openPlayers&&!actor.subject&&!actor.manager&&a.confirm===true)
      const row=one("SELECT * FROM lb_password_v1 WHERE person=? AND independent=1",actor.id)
      requireTrue(row)
      if(begin){
        throttle("password-name-"+row.login,10,300)
        await provePassword(row,a.password,hash,requireTrue)
        requireTrue(signed().id===actor.id)
      }
      linkProof=row.verifier
    }else if(linking){
      const actor=signed()
      requireTrue(openPlayers&&!actor.subject&&!!actor.words&&(!!actor.manager||guest(sql,actor.id))&&a.confirm===true)
      if(begin){
        const words=clean(a.words).toLowerCase().replace(/[\s-]+/g," ")
        requireTrue(await hash("words",words)===actor.words)
        const fresh=signed();requireTrue(fresh.id===actor.id&&fresh.words===actor.words)
      }
      linkProof=actor.words
    }else if(recovery)requireTrue(signed().subject&&a.confirm===true)
    const nonce = begin ? token() : clean(a.nonce)
    const browser = begin ? token() : readCookie(cookies, "challenge")
    requireTrue(browser && /^[A-Z2-9]{52}$/.test(nonce))
    const binding = await hash("challenge", (linking||purpose==="attach")?[browser,nonce,purpose,sid,linkProof]:[browser,nonce,purpose,recovery?sid:""])
    if (begin) {
      const ttl = recovery ? 180 : 300
      sql("INSERT INTO challenges VALUES(?,?)", binding, now() + ttl)
      return out({ nonce, client }, [cookie("challenge", browser, ttl)])
    }
    const ok = one("DELETE FROM challenges WHERE digest=? AND expires>? RETURNING expires", binding, now())
    requireTrue(ok)
    let claims
    try {
      claims = await googleClaims(clean(a.credential), client, nonce, source)
    } catch {
      throw new Refused()
    }
    const subject = await hash("subject", claims.sub)
    // A Google subject identifies a player even for a non-Gmail address.
    // Only the original, Google-authoritative identities can use legacy grants.
    const authoritative = /@gmail\.com$/i.test(claims.email) || (typeof claims.hd === "string" && !!claims.hd)
    const permit = authoritative ? await hash("permit", claims.email.toLowerCase()) : null
    const matches = (person) =>
      person.subject === subject && (person.permit === null ? openPlayers : person.permit === permit)
    const backup = purpose === "replace" ? random(32) : null
    const verifier = backup ? await hash("backup", backup) : null
    const clear = cookie("challenge", "", 0)
    return atomic(() => {
      requireTrue(ok.expires > now())
      if(linking){
        const actor=signed()
        requireTrue(!actor.subject&&actor.words===linkProof&&(!!actor.manager||guest(sql,actor.id)))
        requireTrue(!one("SELECT 1 FROM people WHERE subject=?",subject),409)
        sql("INSERT OR IGNORE INTO retired VALUES(?)",actor.words)
        sql("UPDATE people SET subject=?,permit=NULL,manager=NULL,words=NULL,backup=NULL WHERE id=?",subject,actor.id)
        sql("DELETE FROM lb_guests WHERE person=?",actor.id)
        sql("DELETE FROM lb_invited_managers WHERE person=?",actor.id)
        sql("DELETE FROM lb_world_grants WHERE person=?",actor.id)
        sql("UPDATE lb_invites SET sealed=NULL WHERE redeemed=?",actor.id)
        for(const table of ["sessions","browsers","passes"])sql("DELETE FROM "+table+" WHERE person=?",actor.id)
        return addSession(one("SELECT * FROM people WHERE id=?",actor.id),"google",null,[clear])
      }
      if(purpose==="attach"){
        const actor=signed()
        requireTrue(!actor.subject&&!actor.manager&&one("SELECT 1 FROM lb_password_v1 WHERE person=? AND verifier=? AND independent=1",actor.id,linkProof))
        requireTrue(!one("SELECT 1 FROM people WHERE subject=?",subject),409)
        sql("UPDATE people SET subject=? WHERE id=?",subject,actor.id)
        return out({linked:true},[clear])
      }
      if(purpose==="link-password"){
        requireTrue(openPlayers&&matches(signed()))
        sql("DELETE FROM lb_link_v1 WHERE expires<=?",now())
        sql("INSERT OR REPLACE INTO lb_link_v1 VALUES(?,?)",sid,now()+180)
        return out({verified:true},[clear])
      }
      if (recovery) {
        const actor = signed()
        requireTrue(matches(actor))
        sql("UPDATE people SET backup=? WHERE id=?", verifier, actor.id)
        sql("DELETE FROM sessions WHERE person=? AND kind='backup'", actor.id)
        return out({ key: backup }, [clear])
      }
      let person = one("SELECT * FROM people WHERE subject=?", subject)
      if (!person) {
        // Never attach an existing permit by email during open enrollment.
        // The retired transition mode keeps its original rules for replay tests.
        if (!openPlayers) {
          requireTrue(permit && ["player", "manager"].includes(role({ permit })))
          requireTrue(!one("SELECT 1 FROM people WHERE permit=?", permit))
        }
        const id = random(26)
        sql("INSERT INTO people(id,subject,permit) VALUES(?,?,?)", id, subject, openPlayers ? null : permit)
        sql("INSERT INTO lb_avatars(person) VALUES(?)",id)
        person = one("SELECT * FROM people WHERE id=?", id)
      }
      requireTrue(matches(person))
      return addSession(person, "google", null, [clear])
    })
  }
  if (task === "backup") {
    const code = clean(a.key).toUpperCase().replace(/[\s-]/g, "")
    requireTrue(/^[A-Z2-9]{32}$/.test(code))
    const digest = await hash("backup", code)
    return atomic(() => addSession(one("SELECT * FROM people WHERE backup=?", digest), "backup"))
  }
  if (task === "words") {
    const words = clean(a.words)
      .toLowerCase()
      .replace(/[\s-]+/g, " ")
    const pass = clean(a.pass).toUpperCase().replace(/[\s-]/g, "")
    const known = readCookie(cookies, "browser")
    requireTrue(/^[a-z]{3,18}( [a-z]{3,18}){2}$/.test(words) && (known || pass))
    const browser = known || token()
    const digest = await hash("words", words)
    const approval = await hash("pass", pass)
    const proof = await hash("browser", browser)
    throttle("browser-" + proof, 8, 600)
    return atomic(() => {
      const person = one("SELECT * FROM people WHERE words=?", digest)
      requireTrue(active(person) && (person.manager||guest(sql,person.id)))
      const exists =
        known &&
        one("SELECT 1 FROM browsers WHERE person=? AND proof=? AND expires>?", person.id, proof, now())
      if (pass) {
        requireTrue(
          one(
            "DELETE FROM passes WHERE person=? AND digest=? AND expires>? RETURNING person",
            person.id,
            approval,
            now(),
          ),
        )
        sql("INSERT OR REPLACE INTO browsers VALUES(?,?,?)", person.id, proof, now() + 365 * day)
      } else requireTrue(exists)
      return addSession(person, "words", proof, pass ? [cookie("browser", browser, 365 * day)] : [])
    })
  }
  const actor = signed()
  throttle("account-" + actor.id, 24, 300)
  const revoke = (id) => {
    sql("UPDATE lb_invites SET sealed=NULL WHERE redeemed=?",id)
    clearStarting(sql,id)
    sql("DELETE FROM sessions WHERE person=?", id)
    sql("DELETE FROM browsers WHERE person=?", id)
    sql("DELETE FROM passes WHERE person=?", id)
  }
  if (task === "signout-all") {
    revoke(actor.id)
    return out({}, [cookie("session", "", 0)])
  }
  if (task === "disconnect") {
    const row = one("SELECT * FROM sessions WHERE person=? AND handle=?", actor.id, clean(a.handle))
    requireTrue(row && row.handle !== actor.handle)
    if (row.proof) {
      sql("UPDATE lb_invites SET sealed=NULL WHERE redeemed=?",actor.id)
      sql("DELETE FROM browsers WHERE person=? AND proof=?", actor.id, row.proof)
      sql("DELETE FROM sessions WHERE person=? AND proof=?", actor.id, row.proof)
    } else sql("DELETE FROM sessions WHERE person=? AND handle=?", actor.id, row.handle)
    return out()
  }
  if(task==="starting-words"||task==="starting-ack"){
    const id=clean(a.id),child=one("SELECT * FROM people WHERE id=?",id)
    requireTrue(active(actor)&&!!actor.subject&&manages(actor,child)&&!child.paused)
    const row=one("SELECT * FROM lb_invited_managers WHERE person=? AND manager=?",id,actor.id)
    requireTrue(row?.sealed&&row.word_digest===child.words&&row.expires>now(),410)
    if(task==="starting-ack")return atomic(()=>{
      const self=signed(),target=one("SELECT * FROM people WHERE id=?",id),fresh=one("SELECT * FROM lb_invited_managers WHERE person=? AND manager=?",id,self.id)
      requireTrue(manages(self,target)&&!target.paused&&fresh?.sealed===row.sealed&&fresh.word_digest===target.words&&a.confirm===true,410)
      clearStarting(sql,id);return out()
    })
    const words=await openStarting(hash,row)
    return atomic(()=>{
      const self=signed(),target=one("SELECT * FROM people WHERE id=?",id),fresh=one("SELECT * FROM lb_invited_managers WHERE person=? AND manager=?",id,self.id)
      requireTrue(manages(self,target)&&!target.paused&&fresh?.sealed===row.sealed&&fresh.word_digest===target.words&&fresh.expires>now(),410)
      return out({words})
    })
  }
  requireTrue(["create", "replace", "pass", "pause", "resume", "forget"].includes(task))
  const create = task === "create",
    issue = create || task === "replace"
  const words = issue ? threeWords() : null
  const digest = issue ? await hash("words", words) : null
  const pass = random(12),
    passHash = await hash("pass", pass)
  const id = create ? random(26) : clean(a.id)
  return atomic(() => {
    const self = signed()
    const manager = role(self) === "manager"
    const ownGuest=guest(sql,self.id)&&self.id===id
    if(create)requireTrue(manager)
    if (create) {
      requireTrue(aliases.includes(a.alias) && a.confirm === true)
      requireTrue(!one("SELECT 1 FROM people WHERE lower(alias)=lower(?)", a.alias), 409)
      sql("INSERT INTO people(id,manager,alias) VALUES(?,?,?)", id, self.id, a.alias)
      sql("INSERT INTO lb_avatars(person) VALUES(?)",id)
    }
    const p = one("SELECT * FROM people WHERE id=?", id)
    requireTrue(p&&!p.subject&&(manages(self,p)||(task==="pass"&&self.id===id&&(!!p.manager||ownGuest))||(task==="replace"&&ownGuest)))
    if (["pause", "resume", "forget"].includes(task)) {
      requireTrue(a.confirm === true)
      if (task !== "resume") revoke(id)
      if (task !== "forget") sql("UPDATE people SET paused=? WHERE id=?", task === "pause" ? 1 : 0, id)
      return out()
    }
    requireTrue(!p.paused)
    if (issue) {
      requireTrue(a.confirm === true && !one("SELECT 1 FROM retired WHERE digest=?", digest))
      sql("INSERT INTO retired VALUES(?)", digest)
      revoke(id)
      sql("UPDATE people SET words=? WHERE id=?", digest, id)
    }
    sql("UPDATE lb_invites SET sealed=NULL WHERE redeemed=?",id)
    sql("INSERT OR REPLACE INTO passes VALUES(?,?,?)", id, passHash, now() + day)
    return out({ words, pass })
  })
}
