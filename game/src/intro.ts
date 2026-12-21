export async function opening(){
  const key="lb-opening-v2"
  try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,"seen")}catch{}
  const dialog=document.createElement("dialog")
  dialog.style.cssText="background:#100e14;border:0;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none"
  dialog.innerHTML='<video playsinline style="width:100%;height:100%;object-fit:contain"></video><div style="position:absolute;right:max(1rem,env(safe-area-inset-right));bottom:max(1rem,env(safe-area-inset-bottom));display:flex;gap:1rem"><button hidden>Play intro</button><button autofocus>Skip</button></div>'
  const movie=dialog.querySelector("video")!,[play,skip]=Array.from(dialog.querySelectorAll("button"))
  document.body.append(dialog)
  dialog.showModal()
  await new Promise<void>(resolve=>{
    let done=false
    const finish=()=>{
      if(done)return
      done=true
      clearTimeout(timer)
      window.removeEventListener("pagehide",finish)
      movie.pause();movie.removeAttribute("src");movie.load()
      dialog.close();dialog.remove();resolve()
    }
    let timer=setTimeout(finish,7000)
    movie.onplaying=()=>{clearTimeout(timer);timer=setTimeout(finish,25000)}
    movie.onended=movie.onerror=skip.onclick=dialog.oncancel=finish
    window.addEventListener("pagehide",finish)
    play.onclick=()=>{play.hidden=true;void movie.play().catch(finish)}
    movie.src="/opening/intro.mp4"
    void movie.play().catch(()=>{if(!done){play.hidden=false;clearTimeout(timer);timer=setTimeout(finish,30000)}})
  })
}
