export function browser(shared=false) {
  const body = document.getElementById("body"),
    error = document.getElementById("error")
  const incoming=location.hash.match(/^#world=([a-z]+-[a-z]+-[a-z]+)$/i)
  if(incoming){
    sessionStorage.setItem("lb-world-add",incoming[1])
    history.replaceState(null,"",location.pathname)
  }
  let busy = false
  const el = (tag, label, parent = body, attrs = {}) => {
    const item = document.createElement(tag)
    const captions = {
      "Continue with Google":"Google","Play Lantern Bend":"Play","Back to player access":"Back","Join a friend":"Join",
      "Restart verification":"Retry","Recover with Google":"Recover","Use backup key":"Restore",
      "I’ve saved it":"Done","New setup pass":"Pass","Replace words":"Replace",
      "Forget all browsers":"Forget","Resume access":"Resume","Pause access":"Pause",
      "Create managed player":"Create","Create backup key":"Create","Replace backup key":"Replace",
      "Revoke backup key":"Revoke","Sign out everywhere":"Disconnect","Sign out":"Logout",
      "New browser? Enter a setup pass":"Setup","Google backup key":"Recovery","Managed players":"Players",
      "Google backup access":"Backup","Signed-in devices":"Devices","Invite and manage invitations":"Invite","Copy Password":"Copy","Starting password":"Password","Add a username and password":"Password","Connect Google":"Connect","Revoke invitation":"Revoke"
    }
    if(["button","a","summary"].includes(tag)){
      const device=label.startsWith("Sign out ") && label!=="Sign out everywhere"
      const caption=device?"Logout":captions[label]
      if(caption){
        item.setAttribute("aria-label",device?"Sign out this device":label)
        item.title=device?"Sign out this device":label
      }
      item.textContent=caption||label
    }else item.textContent = label
    for (const [k, v] of Object.entries(attrs)) item.setAttribute(k, v)
    parent.append(item)
    return item
  }
  function clear() {
    body.replaceChildren()
    error.textContent = ""
  }
  function link(label, href, parent = body, primary = false) {
    return el("a", label, parent, { href, class: primary ? "primary" : "" })
  }
  function action(label, callback, parent = body, primary = false) {
    const b = el("button", label, parent, { type: "button", class: primary ? "primary" : "" })
    b.onclick = () => run(callback)
    return b
  }
  function field(parent, label, name, placeholder, max = 90) {
    const row = el("label", label, parent)
    return el("input", "", row, {
      name,
      type: "password",
      required: "",
      placeholder,
      autocorrect: "off",
      autocapitalize: "none",
      spellcheck: "false",
      autocomplete: "off",
      maxlength: max,
    })
  }
  function checkbox(label, parent) {
    const row = el("label", "", parent)
    const box = el("input", "", row, { type: "checkbox" })
    row.append(label)
    return box
  }
  function section(label, parent = body) {
    const box = el("details", "", parent)
    el("summary", label, box)
    return box
  }
  function submit(parent, label, fn) {
    el("button", label, parent, { type: "submit", class: "primary" })
    parent.onsubmit = (e) => {
      e.preventDefault()
      run(fn)
    }
  }
  function show(message) {
    error.textContent = message
    error.scrollIntoView({ block: "nearest" })
  }
  async function run(fn) {
    if (busy) return
    busy = true
    error.textContent = ""
    document.querySelectorAll("button").forEach((b) => (b.disabled = true))
    try {
      await fn()
    } catch (err) {
      show(err.publicMessage || "We couldn't reach Lantern Bend. Please try again.")
    } finally {
      busy = false
      document.querySelectorAll("button").forEach((b) => (b.disabled = false))
    }
  }
  async function request(task, values = {}) {
    const r = await fetch("/access/" + task, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
      cache: "no-store",
      redirect: "error",
    })
    if (!r.ok) {
      if(task.startsWith("password-")&&r.status!==429)throw {publicMessage:r.status===400?"Use a valid username and at least 12 password characters.":r.status===409?"That login is unavailable. Check your account or try a different name.":"Check your username and password or recovery code. Try again."}
      const msg =
        r.status === 429
          ? "Too many tries. Please wait a few minutes."
          : r.status === 409
            ? task === "google" && ["connect","attach"].includes(values.purpose) ? "That Google account already belongs to another Lantern Bend player. Stay signed in here and use a different Google account, or contact the owner for help. Your worlds are safe." : "That name is in use. Choose another."
            : r.status === 401
              ? "Please sign in again."
              : r.status === 403
                ? task === "google" || task === "start"
                  ? "Google sign-in didn’t finish. Restart verification and try again."
                  : "We couldn’t confirm access. Check your details or ask your manager."
                : "Service unavailable. Try again shortly."
      throw { publicMessage: msg }
    }
    return r.json()
  }
  function resetOtherTabs() {
    try {
      localStorage.setItem("lb-session-change", crypto.randomUUID())
    } catch {}
  }
  function go(path) {
    resetOtherTabs()
    if(path==="/")sessionStorage.setItem("lb-fresh-login","1")
    location.replace(path==="/"&&sessionStorage.getItem("lb-pending-invite")?"/invite":path)
  }
  function showOnce(result, done=load) {
    clear()
    el("h2", "Save these privately")
    el("p", "These details are shown only once. Keep them somewhere safe.")
    if (result.words) {
      el("strong", "Three private words")
      el("code", result.words)
      action("Copy Password",async()=>{await navigator.clipboard.writeText(result.words);show("Password copied. Keep it private.")})
    }
    if (result.pass) {
      el("strong", "Setup pass")
      el("code", result.pass.match(/.{4}/g).join("-"))
      el(
        "p",
        "Give the pass separately. It works once within 24 hours. A new pass replaces the previous unused one.",
      )
    }
    if (result.key) {
      el("strong", "Google backup key")
      el("code", result.key.match(/.{4}/g).join("-"))
    }
    action("I’ve saved it", done, body, true)
  }
  async function google() {
    const purpose = location.pathname.slice(1) === "google" ? "login" : location.pathname.slice(8)
    clear()
    el("h2", purpose === "login" ? "Continue with Google" : purpose === "connect" ? "Connect Google" : "Verify your Google account")
    el(
      "p",
      purpose === "login"
        ? "Worlds stay on this device."
        : purpose === "connect" ? "Keep this player and all worlds. Your manager will no longer be able to reset your password. Sign in with your own Google account from now on."
        : (purpose === "remove"
            ? "Revoke your backup key. "
            : "Create a backup key and replace any previous key. ") +
            "Use the same Google account within three minutes.",
    )
    if(purpose==="attach")body.querySelector("p").textContent="Add Google to this player. Keep your password and all worlds. Confirm your password first."
    if(purpose==="link-password")body.querySelector("p").textContent="Verify your Google account before adding a password to this player."
    const remembered = purpose === "login" || purpose === "connect" ? checkbox("Remember me for 30 days", body) : null
    const container = el("div", purpose === "connect" ? "" : "Loading Google sign-in…", body, { id: "provider" })
    link("Back to player access", "/players")
    async function begin(words){
    const { client, nonce } = await request("start", { purpose, confirm: purpose !== "login", ...(purpose==="attach"?{password:words}:words?{words}:{}) })
    const sdk = el("script", "", document.head)
    sdk.onload = () => {
      container.replaceChildren()
      const google = window.google.accounts.id
      google.initialize({
        client_id: client,
        nonce,
        auto_select: false,
        context: "signin",
        callback: (r) =>
          run(async () => {
            const result = await request("google", {
              purpose,
              confirm: purpose !== "login",
              nonce,
              credential: r.credential,
              remember: !!remembered?.checked,
            })
            if (purpose === "login") go("/")
            else if(purpose==="link-password")location.replace("/players#link-password")
            else if (purpose === "connect") go("/players")
            else if (result.key) showOnce(result)
            else location.replace("/players")
          }).then(() => {
            if (error.textContent) container.replaceChildren(link("Restart verification", location.pathname))
          }),
      })
      google.renderButton(container, {
        theme: "outline",
        size: "large",
        type: "icon",
        text: "continue_with",
        shape: "pill",
        width: Math.min(325, body.clientWidth - 8),
      })
    }
    sdk.onerror = () => {
      container.textContent = "Google sign-in could not load. Reopen in Safari, Chrome or Edge."
    }
    sdk.src = "https://accounts.google.com/gsi/client"
    }
    if(purpose==="attach"){
      const form=el("form","",container)
      const pass=field(form,"Password","password","Your current password",128)
      pass.autocomplete="current-password"
      submit(form,"Continue with Google",async()=>{const value=pass.value;pass.value="";await begin(value);container.replaceChildren(document.createTextNode("Loading Google sign-in…"))})
    }else if(purpose==="connect"){
      const form=el("form","",container),words=field(form,"Your three private words","words","Word 1   Word 2   Word 3")
      const agree=checkbox("I want to own this account independently and use Google to sign in.",form);agree.required=true
      submit(form,"Connect Google",async()=>{if(!agree.checked)return;await begin(words.value);words.value="";container.replaceChildren(document.createTextNode("Loading Google sign-in…"))})
    }else await begin()
  }
  function paint(id,parts,more=[],form=null){
    const plate=form||document.createElement("div")
    plate.className="plate"
    plate.dataset.page=id
    plate.style.backgroundImage="url(/illustrated/"+id+".webp)"
    const side=document.createElement("div")
    side.className="extra"
    for(const [node,label,x,y,w,h] of parts){
      if(!node)continue
      node.classList.add("mark")
      node.setAttribute("aria-label",label)
      node.title=label
      Object.assign(node.style,{left:x/3.32+"%",top:y/1.86+"%",width:w/3.32+"%",height:h/1.86+"%"})
    }
    side.append(...more.filter(Boolean))
    plate.replaceChildren(...parts.map(r=>r[0]).filter(Boolean),side)
    body.replaceChildren(plate)
    window.scrollTo(0,0)
  }
  function chooseLogin(info){
    clear()
    paint(3,[[action("Back",()=>landing(info)),"Back",24,5,32,25],
      [info.google&&link("Continue with Google","/google"),"Continue with Google",45,57,85,100],
      [action("Create Username and Password",()=>passwordScreen("create",info)),"Create Username and Password",140,57,95,100]])
  }
  function landing(info){
    clear()
    paint(1,[[action("Sign In",()=>passwordScreen("login",info)),"Sign In",37,104,98,28],
      [action("Create Account",()=>chooseLogin(info)),"Create Account",37,133,105,28]])
  }
  function passwordScreen(mode,info){
    clear()
    const create=mode==="create",linking=mode==="link",recover=mode==="recover",login=mode==="login"
    el("h2",create?"Create Account":recover?"Account Recovery":linking?"Add a password":"Sign In")
    if((create||login)&&info.google){
      const google=link("Continue with Google","/google",body,true)
      google.textContent="Continue with Google"
    }
    if(create)el("h3","Create Username and Password")
    if(create||linking)el("strong","Write down your username and password and keep them somewhere safe.")
    const form=el("form","")
    const username=field(form,"Username","username","Your private login",24)
    username.type="text";username.autocomplete="username"
    const hint=el("small","",form,{role:"status"})
    if(create||linking){
      hint.textContent="3–24 letters, numbers or _. Start with a letter. Your game name is separate."
      let timer
      username.oninput=()=>{
        clearTimeout(timer)
        const value=username.value.trim()
        if(!/^[a-z][a-z0-9_]{2,23}$/i.test(value)){hint.textContent="Start with a letter. Use 3–24 letters, numbers or _.";return}
        timer=setTimeout(async()=>{
          try{const result=await request("password-name",{username:value})
          if(username.value.trim()===value)hint.textContent=result.available?"Available ✓":"Choose another username."}
          catch{hint.textContent="Check your username and try again."}
        },550)
      }
    }
    const code=recover?field(form,"Recovery code","code","Your private code"):null
    const password=field(form,recover?"New password":"Password","password",login?"Your password":"At least 12 characters",128)
    password.autocomplete=login?"current-password":"new-password"
    const confirm=login?null:field(form,"Confirm Password","confirmPassword","Type it again",128)
    if(confirm)confirm.autocomplete="new-password"
    const toggle=action("Show Password",()=>{
      const visible=password.type==="password"
      for(const f of [password,confirm])if(f)f.type=visible?"text":"password"
      toggle.textContent=visible?"Hide Password":"Show Password"
    },form)
    const remember=!linking&&checkbox("Remember Me",form)
    const feedback=el("div","",form,{role:"alert"})
    submit(form,create?"Create Account":login?"Sign In":recover?"Reset password":"Add login",async()=>{
      if(password.value.trim().length<12){feedback.textContent="Use at least 12 characters.";return}
      if(confirm&&password.value!==confirm.value){feedback.textContent="The passwords don’t match. Try again.";return}
      const values={username:username.value,password:password.value,confirmPassword:confirm?.value,remember:!!remember?.checked,code:code?.value,confirm:true}
      let result
      try{result=await request("password-"+mode,values)}catch(e){feedback.textContent=e.publicMessage||"Check your connection and try again.";return}
      password.value="";if(confirm)confirm.value="";if(code)code.value=""
      if(login)return go("/")
      clear()
      el("h2","Save your private recovery code")
      el("p","If you forget your password, use this once with your username. Keep it private. Never send it to a friend.")
      const text=result.recovery.match(/.{4}/g).join("-")
      el("code",text)
      action("Download recovery code",()=>{
        const url=URL.createObjectURL(new Blob(["Lantern Bend · private recovery code\\n"+text],{type:"text/plain"}))
        const a=document.createElement("a");a.href=url;a.download="Lantern-Bend-Recovery.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
      })
      const download=body.querySelector("button")
      const finish=action("I’ve saved it",()=>go(linking?"/players":"/"),body,true)
      paint(6,[[action("Back",()=>{if(confirm("Leave this screen? You won’t see this recovery code again."))go("/players")}),"Back",43,24,26,23],[body.querySelector("code"),"Recovery code",67,99,95,24],
        [download,"Download recovery code",54,124,65,19],
        [action("Print",()=>window.print()),"Print",122,124,53,19],
        [finish,"I’ve saved it",64,145,106,24]],[body.querySelector("p")])
    })
    const back=action("Back",()=>linking?load():recover?passwordScreen("login",info):create?chooseLogin(info):landing(info))
    const submitter=form.querySelector("button[type=submit]")
    const google=body.querySelector('a[href="/google"]')
    const rememberRow=remember?.parentElement
    const title=body.querySelector("strong")
    if(login){
      paint(2,[[back,"Back",24,5,31,25],[google,"Continue with Google",46,53,141,26],
        [username,"Username",84,91,101,15],[password,"Password",84,111,101,15],
        [submitter,"Sign In",54,129,124,26],
        [action("Account Recovery",()=>passwordScreen("recover",info)),"Account Recovery",47,156,71,20],
        [action("Managed Player Login",()=>{clear();managedLogin(info,true)}),"Managed Player Login",120,156,68,20]],
        [toggle,rememberRow,feedback],form)
    }else if(recover){
      password.required=confirm.required=false
      const advance=el("button","Continue",form,{type:"submit"})
      const resetSubmit=form.onsubmit
      form.onsubmit=e=>{
        e.preventDefault()
        form.onsubmit=resetSubmit
        password.required=confirm.required=true
        paint(8,[[back,"Back",44,24,24,23],[password,"New password",60,77,110,17],
          [confirm,"Confirm Password",60,109,110,17],[submitter,"Reset password",64,143,107,26]],[toggle,rememberRow,feedback],form)
        password.focus()
      }
      paint(7,[[back,"Back",44,24,24,23],[username,"Username",60,77,110,17],
        [code,"Recovery code",60,115,110,17],[advance,"Continue",64,145,107,25]],[],form)
    }else{
      const show=checkbox("Show Password",form)
      show.onchange=()=>toggle.click()
      paint(4,[[back,"Back",24,5,31,25],[username,"Username",91,55,102,16],
       [password,"Password",91,76,102,15],[confirm,"Confirm Password",91,97,102,15],
       [show,"Show Password",207,86,11,12],[submitter,linking?"Add login":"Create Account",60,141,162,30]],
       [title,hint,rememberRow,feedback],form)
    }
  }
  function managedLogin(info,illustrated=false) {
    if (info.google) link("Continue with Google", "/google", body, true)
    const form = el("form", "", el("section", ""))
    el("h2", "Managed Player Login", form)
    const words = field(form, "Three private words", "words", "Word 1   Word 2   Word 3")
    const box = section("New browser? Enter a setup pass", form)
    el("p", "Get a pass from your manager or signed-in device.", box)
    const pass = field(box, "Setup pass", "pass", "XXXX-XXXX-XXXX", 24)
    pass.required = false
    const remember = checkbox("Remember me for 30 days", form)
    submit(form, "Play Lantern Bend", async () => {
      await request("words", { words: words.value, pass: pass.value, remember: remember.checked })
      go("/")
    })
    if(illustrated){
      const back=action("Back",()=>passwordScreen("login",info))
      const detail=box.querySelector("summary")
      const setup=action("Setup",()=>{box.open=!box.open;box.hidden=!box.open;if(box.open)pass.focus()})
      box.hidden=true
      detail.hidden=true
      paint(5,[[back,"Back",43,24,24,23],[words,"Three private words",59,79,113,17],
        [setup,"New browser? Enter a setup pass",55,102,120,17],[remember,"Remember me for 30 days",62,126,12,12],
        [form.querySelector("button[type=submit]"),"Play Lantern Bend",65,144,105,26]],[el('h2','Managed Player Login'),box,shared&&link("Join a friend","/invite",body)],form)
      return
    }
    if(shared)link("Join a friend","/invite",body)
    if (info.google) {
      const recover = section("Google backup key")
      const restore = el("form", "", recover)
      const key = field(restore, "Private backup key", "key", "Your previously saved key")
      const trust = checkbox("Remember me for 30 days", restore)
      submit(restore, "Use backup key", async () => {
        await request("backup", { key: key.value, remember: trust.checked })
        go("/")
      })
      link("Recover with Google", "https://accounts.google.com/signin/recovery", recover)
    }
    el(
      "p",
      "Shared device? Leave Remember off.",
      body,
      { class: "subtle" },
    )
  }
  function account(info) {
    el("h2", info.alias || "Your account")
    el("p", "Personal and practice worlds stay on this device. Shared worlds stay on the server.")
    link("Play Lantern Bend", "/", body, true)
    const change = (task, id, label, parent, warning, details = false, handle) =>
      action(
        label,
        async () => {
          if (!confirm(warning)) return
          const r = await request(task, { id, handle, confirm: true })
          if (details) showOnce(r)
          else await load()
        },
        parent,
      )
    const newPass = (id, parent) =>
      change("pass", id, "New setup pass", parent, "Replace any unused setup pass?", true)
    if (info.managed) newPass(info.id, body)
    if(info.invited)change("replace",info.id,"Replace words",body,"Replace your private words and revoke previous browser approvals?",true)
    if (info.canManagePlayers||info.manager) {
      const roster = section("Managed players")
      el(
        "p",
        "Manage only with permission. Keep words private.",
        roster,
      )
      for (const p of info.children) {
        const row = section(p.alias + (p.paused ? " · Paused" : ""), roster)
        if(shared&&p.legacy&&!p.paused){
          const host=checkbox("Allow hosting shared worlds and invitations",row),join=checkbox("Allow joining other shared worlds",row)
          host.checked=!!p.worldHost;join.checked=!!p.worldJoin
          action("Save world permissions",async()=>{
            if(!confirm("Change this player's shared-world permissions?"))return
            const values={id:p.id,host:host.checked,join:join.checked,confirm:true}
            const r=await fetch("/world/grant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values),cache:"no-store",redirect:"error"})
            if(!r.ok)throw {publicMessage:"Could not update world permissions."}
            await load()
          },row)
        }
        if (!p.paused) {
          if(p.starting)action("Starting password",async()=>{const result=await request("starting-words",{id:p.id});showOnce(result,async()=>{await request("starting-ack",{id:p.id,confirm:true});await load()})},row)
          newPass(p.id, row)
          change(
            "replace",
            p.id,
            "Replace words",
            row,
            "Replace the words, sign out all devices and revoke previous passes? Progress stays on each device.",
            true,
          )
          change(
            "forget",
            p.id,
            "Forget all browsers",
            row,
            "Sign out this player everywhere and forget their browser approvals?",
          )
        }
        change(
          p.paused ? "resume" : "pause",
          p.id,
          p.paused ? "Resume access" : "Pause access",
          row,
          p.paused
            ? "Restore access? Make a setup pass next."
            : "Pause access and sign this player out everywhere?",
        )
      }
      if(shared){
        link("Invite and manage invitations","/#account",roster)
        for(const i of info.invitations||[]){const item=section(i.name+" · "+i.status,roster);el("p","Expires "+new Date(i.expires*1000).toLocaleString(),item);if(i.status==="waiting")action("Revoke invitation",async()=>{if(!confirm("Cancel this unused invitation?"))return;const r=await fetch("/world/revoke",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({world:i.world,id:i.id}),cache:"no-store",redirect:"error"});if(!r.ok)throw {publicMessage:"Invitation changed. Reload and try again."};await load()},item)}
      }
      if(info.manager){
      const add = el("form", "", el("section", "", roster))
      const label = el("label", "New player name", add)
      const names = el("select", "", label, { required: "" })
      for (const alias of info.names) el("option", alias, names)
      const ok = checkbox("I have permission to manage this player.", add)
      ok.required = true
      submit(add, "Create managed player", async () => {
        const r = await request("create", { alias: names.value, confirm: ok.checked })
        showOnce(r)
      })
      }
    }
    if(info.attachGoogle)link("Connect Google","/google/attach",body)
    if(info.canConnect)link("Connect Google","/google/connect",body)
    if(info.canLinkPassword)link("Add a username and password","/google/link-password")
    if (!info.managed&&info.googleLinked) {
      const backup = section("Google backup access")
      el(
        "p",
        "Private key · Google verification required.",
        backup,
      )
      const choose = (mode) => {
        if (
          confirm(
            mode === "remove"
              ? "Revoke your backup key?"
              : "Create a private backup key and invalidate any previous key?",
          )
        )
          location.assign("/google/" + mode)
      }
      action(info.backup ? "Replace backup key" : "Create backup key", () => choose("replace"), backup)
      if (info.backup) action("Revoke backup key", () => choose("remove"), backup)
    }
    const devices = section("Signed-in devices")
    for (const [index,d] of info.devices.entries()) {
      const here = info.handle === d.handle
      el(
        "p",
        (here ? "This browser" : "Device " + (index + 1)) + " · " + new Date(d.issued * 1000).toLocaleString(),
        devices,
      )
      if (!here)
        change(
          "disconnect",
          undefined,
          "Sign out device",
          devices,
          "Sign this device out?",
          false,
          d.handle,
        )
    }
    action(
      "Sign out everywhere",
      async () => {
        if (!confirm("Revoke all sessions and remembered browser approvals?")) return
        await request("signout-all")
        go("/players")
      },
      devices,
    )
    action("Sign out", async () => {
      await request("logout")
      go(info.password?"/":"/players")
    })
  }
  async function load() {
    const info = await request("profile")
    clear()
    if(info.signed&&location.hash==="#link-password"&&info.canLinkPassword){
      history.replaceState(null,"","/players")
      passwordScreen("link",info)
    }else if (info.signed) account(info)
    else if(location.pathname==="/players"){
      managedLogin(info)
      action("Sign In",()=>passwordScreen("login",info))
      action("Create Account",()=>passwordScreen("create",info))
    }else landing(info)
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload()
  })
  window.addEventListener("pagehide", clear)
  window.addEventListener("storage", (event) => {
    if (event.key === "lb-session-change") location.reload()
  })
  run(location.pathname.startsWith("/google") ? google : load)
}
