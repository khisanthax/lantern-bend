// Update paginated lists without unmounting artwork or the button under a finger.
// Keys describe the item, not its position. They live only while this panel is open.
function reconcileList(container:Element, target:Element) {
  const byKey = new Map<string,Element>()
  for(const tile of Array.from(container.children)){
    const key=tile.querySelector<HTMLElement>("button")?.dataset.do
    if(key)byKey.set(key,tile)
  }
  const keep=new Set<Element>()
  for(const [i,tile] of Array.from(target.children).entries()){
    const button=tile.querySelector("button")!
    const existing=byKey.get(button.dataset.do!)
    const node=existing||tile
    if(existing){
      const current=node.querySelector("button")!
      for(const attr of ["aria-label","aria-pressed"]){
        const value=button.getAttribute(attr)
        if(value!==null&&current.getAttribute(attr)!==value)current.setAttribute(attr,value)
      }
      if(existing.classList.contains("tile")){
        if(existing.getAttribute("data-active")!==tile.getAttribute("data-active"))
          existing.setAttribute("data-active",tile.getAttribute("data-active")!)
        const number=existing.querySelector("b")!,next=tile.querySelector("b")!.textContent
        if(number.textContent!==next)number.textContent=next
        const tick=tile.querySelector("i"),old=existing.querySelector("i")
        if(tick&&!old)existing.append(tick)
        if(!tick)old?.remove()
      }
    }
    const next=node
    if(container.children[i]!==next)container.insertBefore(next,container.children[i]||null)
    keep.add(next)
  }
  for(const item of Array.from(container.children))if(!keep.has(item))item.remove()
}

const templates=new WeakMap<HTMLElement,{html:string;head:Element|null}>()

/** Compare against the last emitted template. DOM focus, scroll, details and pressed
 * state are local UI state, not reasons to rebuild a panel after a room receipt. */
export function syncItems(root:HTMLElement,html:string){
 const last=templates.get(root)
 if(last?.html===html&&last.head===root.firstElementChild)return
 const template=document.createElement("template")
 template.innerHTML=html
 const oldGrid=root.querySelector(":scope > .tiles")
 const rows=new Map<string,Element>()
 for(const action of root.querySelectorAll<HTMLElement>('[data-do^="take-"],[data-do^="store-"]')){
   if(action.parentElement?.parentElement===root)rows.set(action.dataset.do!,action.parentElement)
 }
 const desired=Array.from(template.content.children)
 const nodes=desired.map((node,i)=>{
   if(node.classList.contains("tiles")&&oldGrid){
     reconcileList(oldGrid,node)
     return oldGrid
   }
   const key=node.querySelector<HTMLElement>('[data-do^="take-"],[data-do^="store-"]')?.dataset.do
   const before=key?rows.get(key):root.children[i]
   if(!before||before.className!==node.className||before.tagName!==node.tagName)return node
   if(before.isEqualNode(node))return before
   if(before.classList.contains("focus-card")){
     const buttons=before.querySelector(".bindings"),next=node.querySelector(".bindings")
     if(buttons&&next&&buttons.isEqualNode(next)){
       const details=buttons.closest("details")!
       const other=next.closest("details")!
       if(details.querySelector("summary")!.textContent===other.querySelector("summary")!.textContent)
         other.open=details.open
     }
   }
   if(before.classList.contains("tiles-six")){
     const old=new Map(Array.from(before.children).map(el=>[el.getAttribute("data-do"),el]))
     for(const want of Array.from(node.children)){
       const previous=old.get(want.getAttribute("data-do"))
       if(previous?.isEqualNode(want))want.replaceWith(previous)
     }
     before.replaceChildren(...Array.from(node.children))
     return before
   }
   return node
 })
 const retained=new Set(nodes)
 for(const old of Array.from(root.children))if(!retained.has(old))old.remove()
 nodes.forEach((node,i)=>{
   if(node!==root.children[i])root.insertBefore(node,root.children[i]||null)
 })
 templates.set(root,{html,head:root.firstElementChild})
}

export function updateShortcuts(bar:HTMLElement,cells:string[],last:string[]){
 for(let i=0;i<cells.length;i++){
   if(last[i]===cells[i]&&bar.children[i])continue
   const entry=document.createElement("template")
   entry.innerHTML=cells[i]
   const next=entry.content.firstElementChild!
   if(bar.children[i])bar.children[i].replaceWith(next)
   else bar.append(next)
 }
 while(bar.children.length>cells.length)bar.lastElementChild!.remove()
 return cells
}
