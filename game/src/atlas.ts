import roads from "../assets/images/roads.svg?url"
import { stops, north } from "./district"
import { known, travelReason, type State } from "./sim"
import { dist, type Point } from "./content"
import town from "./town.json"
function point(p: Point) {
  const [x, z] = north(p.x, p.z)
  return [(x - town.min[0]) / 2.41, (z - town.min[1]) / 2.41]
}
export function atlas(s: State, pick: number) {
  const [px, py] = point(s.p)
  const d = stops[pick]
  const markers = stops
    .map((q, i) => {
      const [x, y] = point(q)
      const [dx, dy] = [
        [-148, -21],
        [66, 100],
        [-102, 58],
        [80, -48],
        [-40, -75],
      ][i]
      const color = pick === i ? "#96412c" : known(s, q.name) ? "#145351" : "#4b5664"
      return `<g data-marker="${i}" style="cursor:pointer"><path d="M${x} ${y}l${dx} ${dy}" stroke="${color}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="10" fill="${color}"/><rect x="${x + dx - 75}" y="${y + dy - 25}" width="150" height="50" rx="19" fill="${color}"/><text x="${x + dx}" y="${y + dy + 10}" fill="white" text-anchor="middle" font-size="32">${q.name}</text></g>`
    })
    .join("")
  const why = travelReason(s, d.name)
  const locked = !known(s, d.name)
  const walk = locked && d.name === "Forest" && !s.p.f && dist(s.p, d) < 85
  return `<section class="atlas"><div><svg class="district-map" viewBox="0 0 1150 634" aria-label="Street map, north up. The blue dot is you.">
 <image href="${roads}" width="1150" height="634"/>
 <path d="M${px} ${py} L${point(d).join(" ")}" fill="none" stroke="#985037" stroke-width="5" stroke-dasharray="9 9"/>
 ${markers}
 <circle cx="${px}" cy="${py}" r="13" fill="#056fe0" stroke="white" stroke-width="6" pointer-events="none"/>
 </svg><div class="keyline"><b>● You</b><span>↑ North</span><span>Direct distance</span></div>
 </div>
 <div class="dest">${stops
   .map((q, i) => {
     const found = known(s, q.name),
       meters = Math.round(dist(s.p, q))
     return `<div class="pin"><button data-do="pin-${i}" aria-pressed="${pick === i}" aria-label="${q.name} · ${meters} m · ${found ? "Visited" : "Undiscovered"}">${q.name}</button><span>${meters} m ${found ? "✓" : "🔒"}</span></div>`
   })
   .join("")}
 ${locked ? `<button class="jump" data-do="track-${pick}" aria-label="${walk ? "Walk to" : "Track"} ${d.name}">${walk ? "Walk" : "Track"}</button>` : `<button class="jump" data-do="travel-${pick}" aria-label="Travel to ${d.name}" ${why ? "disabled" : ""}>Travel</button>`}
 ${why ? `<small aria-label="${why}">${locked ? "Undiscovered" : s.wave ? "Wave" : why.includes("zombies") ? "Danger" : "Busy"}</small>` : ""}
 </div></section><button data-do="nearby" aria-label="Nearby actions and gathering">Nearby</button>`
}
