import type { Item, Point } from "./content"

const palettes = [
  { name: "Amber", color: "#b57545", trim: "#f1d19b" },
  { name: "Fern", color: "#487d65", trim: "#b7d9a4" },
  { name: "Berry", color: "#a35b75", trim: "#f2bfc9" },
  { name: "Moon", color: "#56758f", trim: "#c3d8ef" },
] as const

const types = [
  ["bed","Bed","Bedroom",1.65,2.35,false,false,"BedDouble"],
  ["wardrobe","Wardrobe","Bedroom",1.6,.82,true,false,"DoorClosed"],
  ["dresser","Dresser","Bedroom",1.65,.72,true,false,"Archive"],
  ["nightstand","Nightstand","Bedroom",.68,.58,false,false,"Lamp"],
  ["sofa","Sofa","Living room",2.7,1,true,false,"Sofa"],
  ["armchair","Armchair","Living room",1.15,1.12,true,false,"Armchair"],
  ["table","Dining table","Kitchen",2.2,1.25,true,false,"Table"],
  ["chair","Chair","Kitchen",.9,.9,false,false,"Armchair"],
  ["bookcase","Bookcase","Living room",1.65,.58,true,false,"BookOpen"],
  ["desk","Desk","Study",1.8,.85,true,false,"Laptop"],
  ["cabinet","Cabinet","Kitchen",1.75,.75,true,false,"Archive"],
  ["lamp","Lamp","Decorations",.55,.55,false,false,"Lamp"],
  ["rug","Rug","Decorations",0,0,false,false,"Rug"],
  ["curtain","Curtains","Decorations",0,0,false,false,"PanelsTopLeft"],
  ["painting","Painting","Decorations",0,0,false,false,"Image"],
  ["plant","Plant","Decorations",.5,.5,false,false,"Flower2"],
  ["mirror","Mirror","Decorations",0,0,false,false,"Square"],
  ["cushion","Cushion","Living room",0,0,false,false,"Circle"],
  ["clock","Clock","Decorations",0,0,false,false,"Clock"],
  ["bench","Garden bench","Garden",1.85,.85,false,true,"Armchair"],
  ["planter","Planter","Garden",1.1,.65,false,true,"Flower2"],
  ["fence","Decorative fence","Garden",1.8,.22,false,true,"Fence"],
] as const

export const furnishings = types.flatMap(([shape,name,category,w,d,heavy,outdoor,icon]) => palettes.map(p=>({
  id: shape+"_"+p.name.toLowerCase(),kind: "free_"+shape+"_"+p.name.toLowerCase(),
  name:p.name+" "+name.toLowerCase(),shape,category,w,d,heavy,outdoor,icon,color:p.color,trim:p.trim,
})))
const catalog = new Map(furnishings.map(entry=>[entry.kind,entry]))
const byId = new Map(furnishings.map(entry=>[entry.id,entry]))
export const furnishing = (kind:string)=>catalog.get(kind)
export const furnitureChoice = (id:string)=>byId.get(id)
export const furnitureCategories = [...new Set(furnishings.map(i=>i.category))]
export const storedFurniture = 2147483647
export const pendingFree = -2
export const ordinaryKinds = new Set(["bed","wardrobe","dresser","nightstand","sofa","armchair","table","long_table","seat","bookcase","desk","cabinet","cupboard","lamp","rug","moon","stars","chest","board","coffee","sink","blanket","thick_quilt","cushion","pennant","bouquet","reading_lamp","candle","curtains","blackout_drapes","crate","large_crate","storage_wall","plant","planter","bathtub","toilet"])
export const ordinaryFurniture=(kind:string)=>ordinaryKinds.has(kind)||catalog.has(kind)
export const furnitureName=(i:Pick<Item,"kind">,fallback:string)=>furnishing(i.kind)?.name||({bed:"Bed",wardrobe:"Wardrobe",sink:"Wash basin"} as Record<string,string>)[i.kind]||fallback
export const inProperty=(p:Point)=>Math.abs(p.x)<=13&&p.z>=-11&&p.z<=12.6
export const freeHealth=(kind:string)=>{const option=furnishing(kind);return option?(option.heavy?500:100):0}
export function validFreeFurniture(i:Item){
  if(!i.kind.startsWith("free_"))return true
  const option=furnishing(i.kind)
  return !!option&&/^free_\d+$/.test(i.id)&&i.w===option.w&&i.d===option.d&&i.hp<=freeHealth(i.kind)&&i.charges===0
}
