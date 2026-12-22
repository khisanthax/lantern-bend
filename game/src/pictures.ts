import { slingshotArt } from "./compact"
import { itemArtwork } from "./item-art"

// Hand-drawn at 48 units. Artwork is decorative; each control supplies its own name.
const drawings: Record<string, string> = {
  bat: '<path fill="#c97b39" d="M7 39l3-4L31 6Q37 0 43 7Q46 11 40 17L15 39L13 43Z"/><path stroke="#ffdc8a" d="M21 26L36 10"/><path stroke="#633331" stroke-width="5" d="M11 37l7-7"/><path stroke="#dab790" d="M12 33l3 3m0-6 3 3"/>',
  axe: '<path fill="#a8572e" d="M8 40L31 5L36 9L14 44Z"/><path fill="#90b0bc" d="M21 6L27 3Q34 13 45 13L40 26Q29 25 26 15L20 14Z"/><path fill="#eef4ee" d="M41 13L45 13L40 26L36 25Z"/><path stroke="#edb563" d="M13 37L24 20"/>',
  cup: '<path fill="#7cb1b4" d="M32 15H39C50 15 45 35 33 34L32 29Q45 22 34 20Z"/><path fill="#458486" d="M7 12H35L32 37Q21 44 11 37Z"/><ellipse cx="21" cy="12" rx="14" ry="5" fill="#fff0cc"/><path fill="#29536c" d="M11 13Q20 8 32 13Q21 19 11 13Z"/><path stroke="#b6e5d9" stroke-width="3" d="M13 20l2 11"/>',
  slow_mat:
    '<path fill="#835037" d="M3 26L22 11L45 21V28L26 41L3 31Z"/><path fill="#96a259" d="M3 26L22 11L45 21L26 36Z"/><path stroke="#ffcd72" d="M11 23L27 30L37 22L22 16Z"/><path d="M13 29l-3 5m10-2-3 5m10-2-3 6"/>',
  meal: '<path fill="#39817c" d="M4 21Q9 42 24 42Q39 42 44 21Z"/><ellipse cx="24" cy="21" rx="20" ry="7" fill="#ffda7d"/><path stroke="#b6532c" stroke-width="4" d="M13 21l4-1m9 3 4-2"/><path stroke="#215b40" stroke-width="3" d="M23 21l-3-6m2 4 5-5"/><path d="M17 12Q12 9 16 5M30 12Q25 9 29 5" fill="none"/>',
  wood: '<path fill="#ad6436" d="M6 26L27 7Q35 3 38 14L18 35Z"/><path fill="#93522e" d="M14 32L35 13Q44 10 45 21L24 41Z"/><g fill="#ffcb79"><circle cx="11" cy="30" r="7"/><circle cx="20" cy="37" r="7"/></g><circle fill="#ae653d" cx="20" cy="37" r="3"/><path d="M20 25L31 15M26 31L39 20"/>',
  chair:
    '<path fill="#a95e34" d="M8 6H33V25L41 28V41H36V32H18V43H13V31L8 28Z"/><path fill="#f7bd65" d="M12 10H29V21H12ZM9 24H32L41 28H15Z"/>',
  table:
    '<path fill="#975837" d="M5 19H43V38H38V27H22V42H17V27H10V34H5Z"/><path fill="#edb45e" d="M3 18L25 8L45 17L19 27Z"/><path d="M12 22L35 13"/>',
  bookcase:
    '<path fill="#a85c30" d="M7 4H41V44H7Z"/><path fill="#4f3630" d="M11 9H37V22H11ZM11 26H37V39H11Z"/><path stroke="#e29b57" stroke-width="4" d="M15 12V20M28 29V37"/><path stroke="#70b2a8" stroke-width="5" d="M21 13V20M15 29V37M23 29V37M27 12L32 19"/>',
}
export function picture(id: string, fallback: string) {
  return (
    '<span aria-hidden="true" class="pic pic-' +
    id +
    '">' +
    (itemArtwork(id) || (id === "sling" ? slingshotArt : drawings[id] ? '<svg class="art" viewBox="0 0 48 48">' + drawings[id] + "</svg>" : fallback)) +
    "</span>"
  )
}
