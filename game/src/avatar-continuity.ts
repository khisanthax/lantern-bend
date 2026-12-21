import {look,type Look} from "./content"

// Earlier clients round-trip numeric extension metadata (as for workshop_stamp)
// but strip unknown properties on Look. Store cosmetics only, never gear or XP.
type Actor={look:Look,xp:Record<string,number>}
const base=["skin","hair","dye","top","shirt","bottom","pants","shoe","feet","accessory","details"] as const
const features=["face","eyes","iris","brow","browTint","nose","mouth","lip","spots","locks","cut"] as const
// Ten four-bit fields plus the eleven-bit details mask fit in a safe integer.
const original=(l:Look)=>base.slice(0,10).reduce((n,k)=>16*n+(l[k]??0),l.details??0)
const extra=(l:Look)=>features.reduce((n,k)=>16*n+(l[k]===undefined?0:l[k]!+1),0)

export function setAppearance(p:Actor,l:Look){
 p.look={...l}
 p.xp.avatar_base=original(l)
 p.xp.avatar_features=extra(l)
}

// Remember the directory value observed during authorization, before a room edit.
// A failed second write must not undo the durable room receipt at reconnect.
export function pendingAppearance(p:Actor,prior?:Look){
 if(prior){
   p.xp.avatar_prior=original(prior)
   p.xp.avatar_prior_features=extra(prior)
 }else{
   delete p.xp.avatar_prior
   delete p.xp.avatar_prior_features
 }
}

export function restoreAppearance(p:Actor,account?:Look){
 if(account&&original(account)===p.xp.avatar_prior&&extra(account)===p.xp.avatar_prior_features)account=undefined
 else if(account)pendingAppearance(p)
 const previous=p.xp.avatar_base
 let code=p.xp.avatar_features
 if(previous!==undefined&&code!==undefined){
   const restored={...p.look}
   for(const k of [...features].reverse()){
     const v=code%16
     if(v)restored[k]=v-1
     code=Math.floor(code/16)
   }
   const valid=look.safeParse(restored)
   if(valid.success&&code===0){
     p.look=valid.data
     // A previous client edited this world's clothes. Keep the newer edits
     // until the player explicitly changes the account outfit again.
     if(original(p.look)!==previous&&(!account||original(account)===previous&&extra(account)===p.xp.avatar_features)){
       if(Math.floor(original(p.look)/16**6)%16!==Math.floor(previous/16**6)%16)delete p.look.cut
       if(Math.floor(original(p.look)/16**8)%16!==Math.floor(previous/16**8)%16)delete p.look.locks
       return
     }
   }
 }
 if(account)setAppearance(p,account)
}
