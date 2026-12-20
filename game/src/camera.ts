import {type Box,type Point} from "./content"

export const overheadPitch = .43
export const eyePitch = .08

export function cameraProfile(pitch:number,span:number,economical:boolean){
  const t=Math.max(0,Math.min(1,(overheadPitch-pitch)/(overheadPitch-eyePitch)))
  const blend=t*t*(3-2*t)
  const distance=1/((1-blend)/263+blend/Math.max(3,span*.84))
  const range=(economical?36:43)
  return {blend,distance,range,target:.79+.36*blend}
}

// Distance along a horizontal camera ray to an expanded obstacle. The camera
// is pulled forward before the face, while the player's collision is unchanged.
export function cameraCollision(origin:Point,y:number,dx:number,dy:number,dz:number,limit:number,boxes:ReadonlyArray<Box&{height:number;base:number}>){
  for(const b of boxes){
    const inside=(margin:number)=>Math.abs(origin.x-b.x)<b.w/2+margin&&Math.abs(origin.z-b.z)<b.d/2+margin&&y>b.base-margin&&y<b.base+b.height+margin
    if(inside(0))return 0
    const margin=inside(.15)?0:.15
    let near=0,far=limit
    for(const [start,direction,min,max] of [
      [origin.x,dx,b.x-b.w/2-margin,b.x+b.w/2+margin],
      [y,dy,b.base-margin,b.base+b.height+margin],
      [origin.z,dz,b.z-b.d/2-margin,b.z+b.d/2+margin],
    ]){
      if(Math.abs(direction)<1e-6){if(start<min||start>max){far=-1;break}continue}
      const a=(min-start)/direction,c=(max-start)/direction
      near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c))
      if(near>far)break
    }
    if(near>0&&near<=far)limit=Math.min(limit,Math.max(0,near-.07))
  }
  return limit
}
