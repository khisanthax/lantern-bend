// Only authenticated HTML supplies this opaque storage namespace. It is never a credential.
export const player = document.querySelector<HTMLMetaElement>('meta[name="lb-player"]')?.content
if (player !== undefined && !/^[A-Z2-9]{26}$/.test(player)) throw Error("Invalid player context")
export const prefix = player ? player + ":" : ""

export function guardPlayer(persist: () => Promise<void>, connection: (available:boolean)=>void = () => {}) {
  if (!player) return
  let pending = false
  let leaving = false
  let waiting = false
  let retry: ReturnType<typeof setTimeout>|undefined
  const notice=document.createElement("div")
  notice.setAttribute("role","status")
  notice.style.cssText="position:fixed;inset:0;z-index:100;display:none;place-items:center;visibility:visible;background:#102f38;color:#fff4d9;text-align:center;padding:24px;font:700 21px system-ui"
  document.body.append(notice)
  function pause(message:string){
    document.body.style.visibility="hidden"
    notice.textContent=message
    notice.style.display="grid"
    if(!waiting){waiting=true;connection(false)}
  }
  function verified(){
    clearTimeout(retry)
    notice.style.display="none"
    document.body.style.visibility=""
    if(waiting){waiting=false;connection(true)}
  }
  function interrupted(){
    pause("Connection lost. Reconnecting…")
    clearTimeout(retry)
    retry=setTimeout(()=>void check(),3000)
  }
  const leave = async () => {
    if (leaving) return
    leaving = true
    clearTimeout(retry)
    pause("Returning to sign-in…")
    await persist()
    location.replace("/players")
  }
  async function check() {
    if (pending || leaving || document.hidden) return
    pending = true
    if(document.body.style.visibility==="hidden")pause("Checking your account…")
    try {
      const response = await fetch("/access/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      })
      if(response.status===401||response.status===403)return await leave()
      if(!response.ok)return interrupted()
      if((await response.json()).id!==player)return await leave()
      verified()
    } catch {
      interrupted()
    } finally {
      pending = false
    }
  }
  window.addEventListener("storage", (event) => {
    if (event.key === "lb-session-change") void leave()
  })
  window.addEventListener("pagehide", () => (document.body.style.visibility = "hidden"))
  window.addEventListener("online",()=>void check())
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) void check()
  })
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) document.body.style.visibility = "hidden"
    else void check()
  })
  setInterval(check, 60000)
}
