import {argon2idAsync} from "@noble/hashes/argon2.js"
// Login names and recovery credentials are never public character names.
export const passwordSchema=[
 "CREATE TABLE IF NOT EXISTS lb_password_v1(person TEXT PRIMARY KEY,login TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,verifier TEXT NOT NULL,recovery TEXT UNIQUE NOT NULL,independent INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS lb_link_v1(session TEXT PRIMARY KEY,expires INTEGER NOT NULL)"
]
const enc=new TextEncoder()
const validName=/^[a-z][a-z0-9_]{2,23}$/
const validPassword=s=>typeof s==="string"&&s.length>=12&&s.length<=128&&s.trim().length>=12
let pending=0
function equal(a,b){
 if(a.length!==64||b.length!==64)return false
 if(crypto.subtle.timingSafeEqual)return crypto.subtle.timingSafeEqual(enc.encode(a),enc.encode(b))
 let diff=0
 for(let i=0;i<64;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i)
 return diff===0
}
async function derive(hash,password,salt,requireTrue){
 requireTrue(pending<2,429)
 pending++
 try{
   const input=await hash("password-input-v1",password)
   const bits=await argon2idAsync(input,salt,{m:19456,t:2,p:1,dkLen:32})
   try{return await hash("argon2id-v1",Array.from(bits))}finally{bits.fill(0)}
 }finally{pending--}
}
export async function provePassword(row,password,hash,requireTrue){
 requireTrue(row&&validPassword(password),403)
 requireTrue(equal(row.verifier,await derive(hash,password,row.salt,requireTrue)),403)
}
export async function passwordAction(ctx){
 const {task,a,one,sql,requireTrue,active,hash,sid,signed,current,addSession,out,random,atomic,now,throttle,sourceKey}=ctx
 const checking=task==="password-name",linking=task==="password-link",reset=task==="password-recover"
 const name=typeof a.username==="string"?a.username.trim().toLowerCase():""
 requireTrue(validName.test(name)&&!["admin","administrator","moderator","support","lanternbend"].includes(name),400)
 const login=await hash("private-login-v1",name)
 throttle("password-ip-"+sourceKey,checking?30:22,300)
 throttle("password-total",400,300)
 const find=()=>one("SELECT * FROM lb_password_v1 WHERE login=?",login)
 if(checking)return out({available:!find()})
 requireTrue(validPassword(a.password),400)
 throttle("password-name-"+login,10,300)
 const actor=linking?signed():null
 requireTrue(linking||!current(),409)
 if(linking)requireTrue(actor.subject&&a.confirm===true&&one("SELECT expires FROM lb_link_v1 WHERE session=?",sid)?.expires>now(),403)
 const row=find()
 if(task==="password-login"){
   const value=await derive(hash,a.password,row?.salt||random(32),requireTrue)
   return atomic(()=>{
     const fresh=find()
     requireTrue(fresh&&equal(fresh.verifier,value)&&!current(),403)
     const p=one("SELECT * FROM people WHERE id=?",fresh.person)
     requireTrue(active(p),403)
     return addSession(p,"password")
   })
 }
 requireTrue(a.password===a.confirmPassword,400)
 if(!reset)requireTrue(!row,409)
 if(task==="password-create")throttle("registration-"+sourceKey,8,3600)
 const code=random(32),salt=random(32)
 const [verifier,recovery,proof]=await Promise.all([derive(hash,a.password,salt,requireTrue),hash("password-recovery-v1",code),hash("password-recovery-v1",String(a.code||"").replace(/[\s-]/g,"").toUpperCase())])
 return atomic(()=>{
   const fresh=find()
   requireTrue(linking||!current(),409)
   let id
   if(reset){
     requireTrue(fresh&&equal(fresh.recovery,proof),403)
     id=fresh.person
     requireTrue(active(one("SELECT * FROM people WHERE id=?",id)),403)
     sql("UPDATE lb_password_v1 SET verifier=?,salt=?,recovery=? WHERE person=?",verifier,salt,recovery,id)
     sql("DELETE FROM sessions WHERE person=? AND kind='password'",id)
   }else{
     requireTrue(!fresh,409)
     id=actor?.id||random(26)
     if(linking){
       requireTrue(signed().id===id&&one("DELETE FROM lb_link_v1 WHERE session=? AND expires>? RETURNING session",sid,now()),403)
       requireTrue(!one("SELECT 1 FROM lb_password_v1 WHERE person=?",id),409)
     }else{
       sql("INSERT INTO people(id) VALUES(?)",id)
       sql("INSERT INTO lb_avatars(person) VALUES(?)",id)
     }
     sql("INSERT INTO lb_password_v1 VALUES(?,?,?,?,?,?)",id,login,salt,verifier,recovery,linking?0:1)
   }
   const session=linking?out():addSession(one("SELECT * FROM people WHERE id=?",id),"password")
   return out({ok:true,recovery:code},session.set)
 })
}
