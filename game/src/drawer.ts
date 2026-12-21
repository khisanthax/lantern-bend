export function drawMenuArt(aside:HTMLElement,page:number,practice:boolean,resume:boolean){
 const targets:Record<number,string[]>={
   2:["drawer3",practice?"drawer15":"drawer4","drawer9"],3:["worlds","createfromdrawer"],
   4:resume?[]:["practice"],9:["save","drawer11","drawer10"],10:["export","import","transfer"],
   11:["drawer9","backup"],12:["username","signin-settings","install"],13:["close","drawer2","drawer5","account"],
   14:["invitefromdrawer","drawer3","single-player"],15:["close","retry","return"],16:["help0","help1","help2"]
 }
 const header=aside.querySelector("h1")
 if(header&&page!==12){
   const image=document.createElement("img")
   image.alt=header.textContent||"";image.src="/opening/title"+page+".webp"
   header.replaceChildren(image)
 }
 for(const [i,id] of (targets[page]||[]).entries()){
   const b=aside.querySelector<HTMLButtonElement>('button[data-do="'+id+'"]')
   if(!b)continue
   const image=document.createElement("img")
   image.src="/opening/action"+page+"-"+i+".webp"
   image.alt=b.getAttribute("aria-label")||""
   b.classList.add("engraved")
   b.replaceChildren(image)
 }
}