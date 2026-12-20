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
| V02 | Full applicable regression, independent approval and compatible deployment | VERIFIED |
| V03 | Actual physical iPad and standalone acceptance | BLOCKED (device unavailable) |

Clock storage retains the original 1,200-second night coordinate range while each active night tick advances two coordinates. Existing saves and compatible rollback can read precisely the same relative progress with no schema/storage changes. Displayed dawn time uses real remaining ticks. Simulation tick, wave duration, warning times and daylight remain independent. Canonical replay normalized only the intended night coordinate; all original hashes still match.

Targeted 35/35 simulation, family control and room tests passed. Production build passed. Browser interaction, visual evidence and release gates are pending.

The prior release and candidate directly exchanged personal and two-member room saves, advanced each version and re-upgraded without changing identity, ownership, members, bag or relative clock. Chrome native touch dispatch verified a 10% thumb offset, movement across the screen, browser resize while held, attack/jump/camera with movement active, and release, cancellation and focus loss. All ten slot selections, keyboard equipment, six wheel actions and camera utilities, tap and slide selection, opacity, standard fallback, actual furniture carrying, rotation, cancellation, placement, barricading and repair passed. Windows WebKit simulated touch activation and pointer travel passed; it has no Chromium CDP multitouch dispatch. Before/after screenshots at 320×568, 390×844, 844×390 and 768×1024 inspected privately. Refined readable icon backgrounds and furniture wheel placement after inspection. Chrome ordinary gameplay regression completed the defense, mid-wave style swap, reload, dawn and untouched personal return.

Final visual pass moved expanded wheels clear of the player, joystick and combat buttons where screen dimensions permit. Actual Chrome and WebKit tests passed equipment wheel bounds, clear combat controls and outside-tap cancellation. The first full Node run identified two historical acceptance assertions: the runtime balance catalog was required to match the original 20-minute-night reference exactly, and the governance test expected sixteen standard sections before the owner added section 17. Updated the assertions to require exactly the authorized 600-second night and unchanged remaining catalog fields, plus all seventeen sections and efficiency requirements. Focused affected assertions passed 5/5. The exact final full suite remains a release gate.

Fresh exact 79953b8 checkout verified private inputs, clean npm ci, zero audit vulnerabilities, TypeScript and production build. Full automated suite **1585/1585 passed** (58 Node and 1527 game). Independent source review APPROVED and direct enabled-release rollback operator design approved. Actual signed hosted prior baseline confirmed immutable disposable identity, personal appearance, generation 3 and existing authorized memberships.

Comparable sequential 390×844 idle-bedroom browser samples, same rendering geometry (148 draw calls, 196,776 triangles) and resolution:

| Windows browser | Prior FPS / p95 | Radial FPS / p95 |
| --- | --- | --- |
| Hardware Chrome | 102.7 / 10.7 ms | 102.7 / 10.7 ms |
| Simulated WebKit | 47.0 / 25 ms | 61.7 / 19 ms |

Short warmed samples are simulated phone layouts, not physical iPad or phone measurements. Actual Chrome and simulated WebKit authenticated standalone tests then passed signed personal/practice save copies, occupied/foreign destination denial, radial equipment and rotation layouts, account isolation and shared identity. Actual four-player Chrome route verified QR enrollment, shared movement/crafting/storage/barricading, personal-world return, reconnect, compatible disable/re-upgrade, membership permissions and authorization. Idle network traffic about 3.76 kB/s/client; action acknowledgment p95 29–82 ms across active clients.

Final mobile visual correction consolidated all camera controls into the Camera wheel (including the original Follow action), hid duplicate camera shortcuts in mobile Nearby, and fixed an older CSS rule that placed the carrying notice over the preview. Phone placement notice now stays in the compact top rail. Targeted actual Chrome and simulated WebKit retests passed all wheel paths and placement notice location. Unchanged simulation, authentication, dependency and save evidence remains valid; the final two source changes affect only mobile camera menu content and notice placement.

## Verified development release

PR #29 merged independently approved exact tree `aaff8a484409a9dd02ef27e6f739490032247e71`. The exact fresh 292-file build and direct enabled rollback operator were independently approved. Active development candidate `e3ce2e01-2de1-4d19-a0e3-ba1a0651cc61` reverified with matching assets. Existing URL and QR destination unchanged.

Actual hosted disposable signed-in mobile browser verified the same immutable identity, personal appearance, storage generation 3, original authorized worlds, new compact HUD and all ten equipment slots, joining an existing authoritative shared world and reconnecting. All 288 protected asset paths denied anonymously; four intentional installation metadata paths matched byte-for-byte. Public login/invite pages retained no-store and anonymous world API access denied. No account reset, production or paid resource changes.

Rollback: use only the reviewed private direct-release operator with fresh target verification to restore enabled prior version `574a6048-567b-4750-aea8-b7959166dbec`. Personal and shared save round trips through old/new versions passed; night coordinate format stayed the same, and no credential, membership or data restoration is needed. Run returning-session, protected-asset and shared-room smoke after rollback, then correct/review/redeploy. Physical iPad tests remain outstanding.
