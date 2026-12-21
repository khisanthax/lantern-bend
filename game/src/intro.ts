import "./intro.css"
import {streamPrefix} from "./district"

const destinations=["/illustrated/9.webp","/illustrated/10.webp"]

export async function opening(startGameplay:()=>Promise<void>){
  const key="lb-opening-v2"
  try{
    if(sessionStorage.getItem(key)){await startGameplay();return}
    sessionStorage.setItem(key,"seen")
  }catch{}
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches ||
    localStorage[streamPrefix+"lbReduced"]==="1"
  const duration=reduced?0:500
  // Decode the destination while the protected cinematic is playing.
  const preload=Promise.allSettled(destinations.map(src=>{
    const image=new Image()
    image.src=src
    return image.decode()
  }))
  const dialog=document.createElement("dialog")
  dialog.className="intro-film"
  if(reduced)dialog.classList.add("intro-reduced")
  dialog.innerHTML='<video playsinline></video><div><button hidden>Play intro</button><button autofocus>Skip</button></div>'
  const movie=dialog.querySelector("video")!,[play,skip]=Array.from(dialog.querySelectorAll("button"))
  document.body.append(dialog)
  dialog.showModal()
  await new Promise<void>(resolve=>{
    let done=false
    const finish=async()=>{
      if(done)return
      done=true
      clearTimeout(timer)
      window.removeEventListener("pagehide",leave)
      skip.disabled=play.disabled=true
      dialog.classList.add("intro-finishing")
      if(duration){
        const initial=movie.volume, began=performance.now()
        await new Promise<void>(end=>{
          const timer=setInterval(()=>{
            const fraction=Math.max(0,Math.min(1,(performance.now()-began)/duration))
            try{movie.volume=initial*(1-fraction)}catch{}
          },25)
          setTimeout(()=>{clearInterval(timer);end()},duration)
        })
      }
      movie.pause()
      movie.removeAttribute("src")
      movie.load()
      try{await Promise.all([startGameplay(),preload])}catch(error){console.error("Could not start the game",error)}
      // The next real screen is already laid out beneath the dialog.
      dialog.classList.add("intro-reveal")
      if(duration)await new Promise(end=>setTimeout(end,duration))
      dialog.close()
      dialog.remove()
      resolve()
    }
    const leave=()=>{movie.pause();clearTimeout(timer)}
    let timer=setTimeout(finish,7000)
    movie.onplaying=()=>{if(!done){clearTimeout(timer);timer=setTimeout(finish,25000)}}
    movie.ontimeupdate=()=>{
      if(duration&&Number.isFinite(movie.duration)&&movie.duration-movie.currentTime<=duration/1000)void finish()
    }
    movie.onended=movie.onerror=skip.onclick=()=>void finish()
    dialog.oncancel=e=>{e.preventDefault();void finish()}
    window.addEventListener("pagehide",leave,{once:true})
    play.onclick=()=>{play.hidden=true;void movie.play().catch(finish)}
    movie.src="/opening/intro.mp4"
    void movie.play().catch(()=>{if(!done){play.hidden=false;clearTimeout(timer);timer=setTimeout(finish,30000)}})
  })
}
