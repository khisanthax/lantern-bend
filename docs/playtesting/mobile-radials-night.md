# Milestone A phone controls and shorter nights

Owner-authorized addendum to the verified multiplayer/install release. Current baseline is Cloudflare `574a6048-567b-4750-aea8-b7959166dbec`, runtime main `7da2f36`, membership-compatible rollback `4457f227-4700-4010-99e8-83a3b1adcdb4`. Keep all post-reset worlds and the same origin.

| ID | Expected evidence | Status |
| --- | --- | --- |
| N01 | Thirty-minute daylight, ten real minutes night, same wave schedule/duration | TESTED (simulation) |
| N02 | Older saves, relative night progress, rollback and same authoritative shared clock | TESTED (prior and updated runtime round trip) |
| J01 | Five-percent dead zone, smooth pressure, unchanged max speed | TESTED (simulation) |
| J02 | Captured initiating pointer beyond bounds, clamp magnitude, cancel/release/focus reset | TESTED (Chrome touch dispatch) |
| J03 | Simultaneous movement + attack/jump/camera, no accidental action | TESTED (Chrome multitouch dispatch) |
| H01 | Compact responsive phone HUD and touch safe areas, desktop unchanged | TESTED (browser simulation) |
| H02 | Six main actions including camera submenu and contextual gathering | TESTED (browser) |
| H03 | Ten radial equipment slots, quantities/ammo, assignments, keys | TESTED (browser) |
| H04 | Contextual furniture, rotate/place/cancel/barricade/repair, movement across floors | TESTED (browser) |
| H05 | Tap and slide/release selection, center/outside cancellation, opacity/accessible alternative | TESTED (browser) |
| H06 | Journal, gold/status, priority notices and unobstructed gameplay | TESTED (browser) |
| V01 | Portrait/landscape screenshots and actual responsive input tests | TESTED (browser simulation) |
| V02 | Full applicable regression, independent approval and compatible deployment | NOT STARTED |
| V03 | Actual physical iPad and standalone acceptance | BLOCKED (device unavailable) |

Clock storage retains the original 1,200-second night coordinate range while each active night tick advances two coordinates. Existing saves and compatible rollback can read precisely the same relative progress with no schema/storage changes. Displayed dawn time uses real remaining ticks. Simulation tick, wave duration, warning times and daylight remain independent. Canonical replay normalized only the intended night coordinate; all original hashes still match.

Targeted 35/35 simulation, family control and room tests passed. Production build passed. Browser interaction, visual evidence and release gates are pending.

The prior release and candidate directly exchanged personal and two-member room saves, advanced each version and re-upgraded without changing identity, ownership, members, bag or relative clock. Chrome native touch dispatch verified a 10% thumb offset, movement across the screen, browser resize while held, attack/jump/camera with movement active, and release, cancellation and focus loss. All ten slot selections, keyboard equipment, six wheel actions and camera utilities, tap and slide selection, opacity, standard fallback, actual furniture carrying, rotation, cancellation, placement, barricading and repair passed. Windows WebKit simulated touch activation and pointer travel passed; it has no Chromium CDP multitouch dispatch. Before/after screenshots at 320×568, 390×844, 844×390 and 768×1024 inspected privately. Refined readable icon backgrounds and furniture wheel placement after inspection. Chrome ordinary gameplay regression completed the defense, mid-wave style swap, reload, dawn and untouched personal return.

Final visual pass moved expanded wheels clear of the player, joystick and combat buttons where screen dimensions permit. Actual Chrome and WebKit tests passed equipment wheel bounds, clear combat controls and outside-tap cancellation. The first full Node run identified two historical acceptance assertions: the runtime balance catalog was required to match the original 20-minute-night reference exactly, and the governance test expected sixteen standard sections before the owner added section 17. Updated the assertions to require exactly the authorized 600-second night and unchanged remaining catalog fields, plus all seventeen sections and efficiency requirements. Focused affected assertions passed 5/5. The exact final full suite remains a release gate.
