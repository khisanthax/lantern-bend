export const invitePage = () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Lantern Bend invitation</title><style>
:root{color:#173a40;background:#142f38;font:18px system-ui,sans-serif}body{margin:0;padding:24px;min-height:100dvh;display:grid;place-items:center}main{max-width:470px;width:100%;box-sizing:border-box;padding:28px;background:#fff2da;border-radius:18px;box-shadow:0 12px 45px #0005}h1{font-size:30px;margin:0 0 12px}p{line-height:1.45}label{display:block;margin:15px 0}input[type=text]{width:100%;box-sizing:border-box;font:inherit;padding:12px;border:1px solid #64827f;border-radius:8px}input[type=checkbox]{width:22px;height:22px;vertical-align:middle}button,a.action{display:block;box-sizing:border-box;background:#1e605b;color:white;border:0;font:bold 18px system-ui,sans-serif;text-align:center;text-decoration:none;min-height:48px;padding:12px;margin:12px 0;border-radius:9px;width:100%}button:disabled{opacity:.55}code{display:block;background:#d9e7de;padding:14px;font-size:21px;overflow-wrap:anywhere}#status{color:#71382c;overflow-wrap:anywhere}small{display:block;color:#4b6464}
</style></head><body><main><h1>Play together</h1><div id="body" aria-live="polite">Checking your invitation…</div><p id="status" role="status"></p></main><script src="/invite.js"></script></body></html>`
export function inviteBrowser(){
 const body=document.getElementById("body"),status=document.getElementById("status")
 const add=(tag,text,parent=body)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
 const button=(text,click)=>{const b=add("button",text);b.onclick=click;return b}
 const link=(text,href)=>{const a=add("a",text);a.href=href;a.className="action";return a}
 const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(52)),x=>alphabet[x&31]).join("")
 const key="lb-pending-invite"
 let pending
 try{pending=JSON.parse(sessionStorage.getItem(key)||"null")}catch{}
 const fragment=location.hash.slice(1)
 if(/^[A-Z2-9]{52}$/.test(fragment)){
   if(pending?.token!==fragment)pending={token:fragment,claim:random()}
   sessionStorage.setItem(key,JSON.stringify(pending))
   history.replaceState(null,"","/invite")
 }
 const setStatus=text=>status.textContent=text
 const call=async(task,data={})=>{
  const invitation=pending?.token?{token:pending.token}:{code:pending?.code}
  const r=await fetch("/world/"+task,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...invitation,...data}),cache:"no-store",redirect:"error"})
  if(!r.ok)throw Error(r.status===409?"Name, membership or available space changed. Check and try again.":r.status===410?"This invitation has expired, been used or revoked.":r.status===429?"Too many tries. Wait a few minutes.":"Couldn't confirm the invitation. Try again or ask your friend.")
  return r.json()
 }
 function enter(world){
  sessionStorage.removeItem(key)
  if(world)sessionStorage.setItem("lb-enter-shared",world)
  location.replace("/")
 }
 async function redeem(){
  if(!pending?.attempt)return
  setStatus("Joining your friend…")
  try{
   const r=await call("redeem",{claim:pending.claim,...pending.attempt})
   if(r.words){
    localStorage.setItem("lb-session-change",String(Date.now()))
    body.replaceChildren()
    add("h2","You’re in!")
    add("p","Save these private words. This browser is already approved, so you can play now.")
    add("code",r.words)
    button("Copy Password",async()=>{try{await navigator.clipboard.writeText(r.words);setStatus("Password copied. Keep it safe.")}catch{setStatus("Select and copy your three words above.")}})
    if(r.pass){const details=add("details","");add("summary","New device setup pass (optional)",details);add("code",r.pass,details)}
    add("p","Use these three words to return on this device. On a new device, ask your manager or open Account for a new setup pass.")
    button("Play",async()=>{try{await call("enroll-ack",{claim:pending.claim})}catch{}enter(r.world)})
    setStatus("")
   }else enter(r.world)
  }catch(e){setStatus(e.message);if(!body.querySelector("button[data-retry]")){const b=button("Retry",redeem);b.dataset.retry=""}}
 }
 window.addEventListener("pagehide",()=>{body.replaceChildren();status.textContent=""})
 window.addEventListener("pageshow",event=>{if(event.persisted)location.reload()})
 function enterCode(){
  body.replaceChildren()
  const label=add("label","Three-word world invitation code")
  const input=document.createElement("input");input.type="text";input.autocomplete="off";input.maxLength=74;input.placeholder="Three words";input.autocapitalize="none";input.spellcheck=false;label.append(input)
  const join=button("Join",()=>{
   const code=input.value.trim().toLowerCase().replace(/[\s-]+/g," ")
   if(!/^[a-z]{3,24} [a-z]{3,24} [a-z]{3,24}$/.test(code)){setStatus("Enter the three words your friend shared.");return}
   pending={code,claim:random()}
   sessionStorage.setItem(key,JSON.stringify(pending))
   location.reload()
  })
  input.onkeydown=event=>{if(event.key==="Enter"){event.preventDefault();join.click()}}
  link("Back to Lantern Bend","/")
 }
 if(!pending?.token&&!pending?.code){
  enterCode();return
 }
 if(pending.attempt){body.replaceChildren();add("p","Your invitation was interrupted. Resume the same join request.");button("Retry",redeem);button("Return to sign-in",()=>{if(confirm("Leave this invitation? If enrollment finished, recover the account before accepting another invitation.")){sessionStorage.removeItem(key);location.assign("/players")}});return}
 call("preview").then(preview=>{
  body.replaceChildren()
  add("h2",preview.world)
  add("p",preview.inviter+" invited you to play together. "+preview.seats+" of 4 places used.")
  add("small","This private invitation expires "+new Date(preview.expires*1000).toLocaleString()+".")
  const consent=add("label","");const agreed=document.createElement("input");agreed.type="checkbox";consent.append(agreed," I have permission to play in this shared world with its members. Other members can see my player name and actions.")
  if(preview.signed){
   add("p","Join using "+(preview.player||"your current Lantern Bend account")+". Your personal worlds stay separate.")
   const b=button("Join World",()=>{if(!agreed.checked)return setStatus("Confirm permission first.");pending.attempt={existing:true,confirm:true};sessionStorage.setItem(key,JSON.stringify(pending));b.disabled=true;redeem()})
   link("Use another account","/players");return
  }
  if(preview.managed)consent.append(" I understand that "+preview.inviter+" can help manage this new account and replace its password until I connect my own Google account.")
  const rememberLabel=add("label","");const remember=document.createElement("input");remember.type="checkbox";rememberLabel.append(remember," Remember me for 30 days")
  const label=add("label","Choose your username")
  const name=document.createElement("input");name.type="text";name.required=true;name.minLength=3;name.maxLength=24;name.autocomplete="off";label.append(name)
  let timer,checked="",sequence=0
  const b=button("Join World",()=>{if(!agreed.checked||checked!==name.value.trim())return setStatus("Choose an available name and confirm permission.");pending.attempt={existing:false,name:name.value,confirm:true,manage:!!preview.managed,remember:remember.checked};sessionStorage.setItem(key,JSON.stringify(pending));b.disabled=true;redeem()})
  b.disabled=true
  function available(){
   clearTimeout(timer);checked="";b.disabled=true
   const attempted=name.value.trim(),n=++sequence
   if(attempted.length<3){setStatus("Enter a name using 3–24 characters.");return}
   timer=setTimeout(async()=>{try{
    const r=await call("name-check",{name:attempted})
    if(n!==sequence)return
    setStatus(r.available?"Name available":r.reason)
    if(r.available){checked=attempted;b.disabled=!agreed.checked}
   }catch(e){if(n===sequence)setStatus(e.message)}},300)
  }
  name.oninput=available
  agreed.onchange=()=>{b.disabled=!agreed.checked||checked!==name.value.trim()||!checked}
  link("Already have an account? Sign in","/players")
 }).catch(e=>{
  body.replaceChildren();setStatus(e.message)
  button("Try another code",()=>{sessionStorage.removeItem(key);pending=undefined;enterCode()})
  link("Back to Lantern Bend","/")
 })
}
