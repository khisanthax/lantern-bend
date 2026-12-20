// Display names only. Stable account IDs remain the ownership keys.
const reserved = new Set(["admin","administrator","moderator","mod","owner","system","support","staff","official","developer","codex","google","cloudflare","gm","lanternbend","player"])
const blocked = ["fuck","shit","bitch","cunt","nigger","nigga","whore","slut","faggot","retard","porn","rape","kys","hitler","nazis"]
export function normalizeName(value) {
 if(typeof value!=="string")return {reason:"Enter a username"}
 const name=value.normalize("NFKC").trim().replace(/\s+/g," ")
 if(name.length<3||name.length>24||!/^[A-Za-z0-9][A-Za-z0-9 '’-]*[A-Za-z0-9]$/.test(name))return {reason:"Use 3–24 letters, numbers, spaces, apostrophes or hyphens"}
 const low=name.toLowerCase()
 const compact=low.replace(/[^a-z0-9]/g,"").replace(/[013457]/g,n=>({"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t"}[n]))
 const words=low.split(/[^a-z0-9]+/)
 if(reserved.has(compact)||words.some(w=>reserved.has(w))||words.join("")==="lanternbend")return {reason:"Choose a name that does not impersonate game staff"}
 if(blocked.some(word=>compact.includes(word)))return {reason:"Choose a family-friendly username"}
 return {name}
}
export function availableName(sql,value,id=null){
 const result=normalizeName(value)
 if(!result.name)return {available:false,reason:result.reason}
 if(sql("SELECT 1 FROM people WHERE lower(alias)=lower(?) AND (? IS NULL OR id<>?)",result.name,id,id).length)return {available:false,reason:"That username is taken"}
 return {available:true,name:result.name}
}
