import "./illustrations.css"
type PlatePart=[Element|null|undefined,number,number,number,number]
export function illustrate(box:HTMLElement,id:number,parts:PlatePart[],focus=166){
 const plate=document.createElement("div")
 plate.className="lb-plate"
 plate.dataset.screen=String(id)
 plate.style.backgroundImage="url(/illustrated/"+id+".webp)"
 plate.style.setProperty("--focus",String(focus/332))
 for(const [node,x,y,w,h] of parts){
   if(!(node instanceof HTMLElement))continue
   node.classList.add("ink-target")
   if(node instanceof HTMLButtonElement&&!node.ariaLabel)node.ariaLabel=node.innerText
   Object.assign(node.style,{left:x/3.32+"%",top:y/1.86+"%",width:w/3.32+"%",height:h/1.86+"%"})
   plate.append(node)
 }
 box.prepend(plate)
 const aside=box.closest("aside")
 if(aside)aside.scrollTop=0
 return plate
}
