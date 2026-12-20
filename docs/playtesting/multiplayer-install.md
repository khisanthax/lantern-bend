# Multiplayer simplification and iPad installation

Owner-approved Milestone A follow-up. The owner separately reconfirmed the one-time world reset first, then preservation of every new world. The app icon source and all optimized runtime sizes are private build inputs.

Baseline before reset: development 25c1dc83-48fc-470b-bb23-896dcc2f47af, main 51efbc2. Rebase the implementation on the verified reset release before integration. No new release activation from this branch until the reset is completed.

| ID | Expected behavior | Verification | Status |
| --- | --- | --- | --- |
| MI01 | Authentication leads to Single Player and Multiplayer choices | Actual new and returning account browser journeys | NOT STARTED |
| MI02 | Single Player opens or creates the personal world | Existing and empty slots, reload, original practice unchanged | NOT STARTED |
| MI03 | Multiplayer uses the same menu from startup and gameplay | Render and exercise both entry points | NOT STARTED |
| MI04 | Create and name a new shared world | Authorized new world and invalid names, manager restrictions | NOT STARTED |
| MI05 | Explicitly copy an existing personal world | Original save unchanged; copied world independent | NOT STARTED |
| MI06 | Join shows one three-word invitation field and Join | Actual authenticated entry, immediate authorized connection | NOT STARTED |
| MI07 | Previously joined and owned worlds show name, owner, online count and Join | Actual list with owned/joined/unavailable worlds | NOT STARTED |
| MI08 | Last successfully played world remembered | Switch, reconnect, sign-in, reload and device return | NOT STARTED |
| MI09 | Multiple simultaneous persistent memberships and ownership | Migration with intact old membership, multiple creations and joins | TESTED IN ISOLATION |
| MI10 | Joining a world never leaves another | Membership table and actual switch back | TESTED IN ISOLATION |
| MI11 | Separate inventory, equipment, XP, skills, quests, gold and progress per shared world | Parallel fixtures, independent mutations and rejoin | NOT STARTED |
| MI12 | Four-player limit and authorization per world | Concurrent final-seat claims and unauthorized access | TESTED IN ISOLATION |
| MI13 | World code belongs to same invitation as QR and link | Single atomic redemption, expiration and revocation across all methods | TESTED IN ISOLATION |
| MI14 | Invitation code is separate from managed credentials | Scope-separated digest, replay, guessing limits and wrong-code rejection | TESTED IN ISOLATION |
| MI15 | QR and direct-link enrollment remains usable | Decode local QR, real invited managed child and existing account | NOT STARTED |
| MI16 | New child uses current username, private login receipt and automatic entry | Enrollment interruption, recovery and remembered session | NOT STARTED |
| MI17 | Google delegation, recovery and independent linking remain | Existing and new account suites | NOT STARTED |
| MI18 | In-game Multiplayer button allows create, join, switch and return | Actual personal/shared menus; no account steps | NOT STARTED |
| MI19 | Switching saves safely during crafting, combat, waves and offline conditions | Interruption, persistence and idempotent commands | NOT STARTED |
| MI20 | Simple connecting, joining, reconnecting, unavailable and full messages | Slow/failed network and capacity cases | NOT STARTED |
| MI21 | Temporary interruption reconnects without duplicated inventory, sessions or membership | Network tests and authoritative state | NOT STARTED |
| MI22 | Online host not required, shared world persists | Four active clients, host leave, restart, return | NOT STARTED |
| MI23 | Same-origin web manifest and Apple standalone metadata | Exact served headers, start URL, scope and metadata | IMPLEMENTED LOCALLY |
| MI24 | Add to Home Screen menu with illustrated instructions | Actual Safari-like menu, accessible controls and dismissal | IMPLEMENTED LOCALLY |
| MI25 | Already installed/dismissed players receive no repeated prompt | Standalone and ordinary browser fixtures | IMPLEMENTED LOCALLY |
| MI26 | Original lantern icon and 180/192/512 sizes | Inspect private artwork, dimensions, actual served metadata | IMPLEMENTED LOCALLY |
| MI27 | Actual iPad Home Screen icon and standalone launch | Physical device acceptance | NOT STARTED |
| MI28 | Landscape, portrait, safe area, viewport and rotation | Chromium/Edge/WebKit and physical iPad | NOT STARTED |
| MI29 | Touch joystick, jump/double jump, attack, camera, hotbar and quest tracker preserved | Actual rendered gameplay across orientations | NOT STARTED |
| MI30 | No unwanted scrolling, zoom or overlap; accessibility and system gestures | Actual multi-touch and responsive checks | NOT STARTED |
| MI31 | Existing Safari and installed-app storage behavior measured | Physical device; explicit simulated limitations | NOT STARTED |
| MI32 | Safe, explicit identity-checked personal/practice save copy without overwrite | Two isolated storage contexts; source and backups intact | NOT STARTED |
| MI33 | No automatic upload, duplicate account or inconsistent save write | Negative cases, import error, same account and slot isolation | NOT STARTED |
| MI34 | Shared worlds accessible from browser and standalone under same identity | Real authenticated contexts and server persistence | NOT STARTED |
| MI35 | Google and managed login remain functional in Safari and standalone | Simulated and physical acceptance, return-to-app guidance | NOT STARTED |
| MI36 | Update fetches current protected assets without unsafe cache exposure | Anonymous denial, exact revision, offline and app reopen | NOT STARTED |
| MI37 | All previously approved gameplay retained | Automated and actual gameplay regression | NOT STARTED |
| MI38 | Performance measured and no meaningful regression | FPS, frame times, memory, latency, multiplayer sustained runs | NOT STARTED |
| MI39 | Login and save identity, migration, rollback and re-upgrade | Disposable representative worlds and permissions | NOT STARTED |
| MI40 | Approved source and private assets independently reviewed, integrated and deployed | Exact commit, paired fingerprints, existing target and rollback | NOT STARTED |
| MI41 | Live hosting verifies account access, invitations, switching and multiplayer | Disposable hosted real sessions, game origin and QR unchanged | NOT STARTED |
| MI42 | Progress entries and evidence pushed after each checkpoint | Remote verification and sanitized log | IN PROGRESS |

Implementation and verification counts remain separate. Physical standalone installation and Safari-to-home-screen storage behavior require an actual iPad; browser simulation cannot establish either. No service worker should cache protected assets, authentication responses, invitation data or player worlds.

Checkpoint after local directory migration and invitation work: 28 isolated Node checks passed, including original membership migration, two distinct owned worlds, independent membership roles, code/QR shared one-use redemption, revocation, invited child enrollment, last played selection and protected installation resources. Actual gameplay menu and browser switching are still pending. Private icon hashes were verified locally.
