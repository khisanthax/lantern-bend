# Multiplayer simplification and iPad installation

Owner-approved Milestone A follow-up. The owner separately reconfirmed the one-time world reset first, then preservation of every new world. The app icon source and all optimized runtime sizes are private build inputs.

Baseline before reset: development 25c1dc83-48fc-470b-bb23-896dcc2f47af, main 51efbc2. Rebase the implementation on the verified reset release before integration. No new release activation from this branch until the reset is completed.

| ID | Expected behavior | Verification | Status |
| --- | --- | --- | --- |
| MI01 | Authentication leads to Single Player and Multiplayer choices | Actual new and returning account browser journeys | TESTED |
| MI02 | Single Player opens or creates the personal world | Existing and empty slots, reload, original practice unchanged | TESTED |
| MI03 | Multiplayer uses the same menu from startup and gameplay | Render and exercise both entry points | TESTED |
| MI04 | Create and name a new shared world | Authorized new world and invalid names, manager restrictions | TESTED |
| MI05 | Explicitly copy an existing personal world | Original save unchanged; copied world independent | TESTED |
| MI06 | Join shows one three-word invitation field and Join | Actual authenticated entry, immediate authorized connection | TESTED |
| MI07 | Previously joined and owned worlds show name, owner, online count and Join | Actual list with owned/joined/unavailable worlds | TESTED |
| MI08 | Last successfully played world remembered | Switch, reconnect, sign-in, reload and device return | TESTED |
| MI09 | Multiple simultaneous persistent memberships and ownership | Migration with intact old membership, multiple creations and joins | TESTED |
| MI10 | Joining a world never leaves another | Membership table and actual switch back | TESTED |
| MI11 | Separate inventory, equipment, XP, skills, quests, gold and progress per shared world | Parallel fixtures, independent mutations and rejoin | TESTED |
| MI12 | Four-player limit and authorization per world | Concurrent final-seat claims and unauthorized access | TESTED |
| MI13 | World code belongs to same invitation as QR and link | Single atomic redemption, expiration and revocation across all methods | TESTED |
| MI14 | Invitation code is separate from managed credentials | Scope-separated digest, replay, guessing limits and wrong-code rejection | TESTED |
| MI15 | QR and direct-link enrollment remains usable | Decode local QR, real invited managed child and existing account | TESTED |
| MI16 | New child uses current username, private login receipt and automatic entry | Enrollment interruption, recovery and remembered session | TESTED |
| MI17 | Google delegation, recovery and independent linking remain | Existing and new account suites | TESTED |
| MI18 | In-game Multiplayer button allows create, join, switch and return | Actual personal/shared menus; no account steps | TESTED |
| MI19 | Switching saves safely during crafting, combat, waves and offline conditions | Actual craft and wave switching, recovery, idempotent commands | TESTED |
| MI20 | Simple connecting, joining, reconnecting, unavailable and full messages | Slow/failed network and capacity cases | TESTED |
| MI21 | Temporary interruption reconnects without duplicated inventory, sessions or membership | Network tests and authoritative state | TESTED |
| MI22 | Online host not required, shared world persists | Four active clients, host leave, restart, return | TESTED |
| MI23 | Same-origin web manifest and Apple standalone metadata | Exact served headers, start URL, scope and metadata | TESTED |
| MI24 | Add to Home Screen menu with illustrated instructions | Actual Safari-like menu, accessible controls and dismissal | TESTED |
| MI25 | Already installed/dismissed players receive no repeated prompt | Standalone and ordinary browser fixtures | TESTED |
| MI26 | Original lantern icon and 180/192/512 sizes | Inspect private artwork, dimensions, actual served metadata | TESTED |
| MI27 | Actual iPad Home Screen icon and standalone launch | Physical device acceptance | BLOCKED (physical iPad) |
| MI28 | Landscape, portrait, safe area, viewport and rotation | Chromium/Edge/WebKit and physical iPad | TESTED (simulated; physical pending) |
| MI29 | Touch joystick, jump/double jump, attack, camera, hotbar and quest tracker preserved | Actual rendered gameplay across orientations | TESTED (simulated; physical pending) |
| MI30 | No unwanted scrolling, zoom or overlap; accessibility and system gestures | Actual multi-touch and responsive checks | TESTED (simulated; physical pending) |
| MI31 | Existing Safari and installed-app storage behavior measured | Physical device; explicit simulated limitations | BLOCKED (physical iPad) |
| MI32 | Safe, explicit identity-checked personal/practice save copy without overwrite | Two isolated storage contexts; source and backups intact | TESTED |
| MI33 | No automatic upload, duplicate account or inconsistent save write | Negative cases, import error, same account and slot isolation | TESTED |
| MI34 | Shared worlds accessible from browser and standalone under same identity | Real authenticated contexts and server persistence | TESTED |
| MI35 | Google and managed login remain functional in Safari and standalone | Simulated and physical acceptance, return-to-app guidance | TESTED (fixture Google; live managed; physical and external Google pending) |
| MI36 | Update fetches current protected assets without unsafe cache exposure | Anonymous denial, exact revision, offline and app reopen | TESTED |
| MI37 | All previously approved gameplay retained | Automated and actual gameplay regression | TESTED |
| MI38 | Performance measured and no meaningful regression | FPS, frame times, memory, latency, multiplayer sustained runs | TESTED (physical pending) |
| MI39 | Login and save identity, migration, rollback and re-upgrade | Disposable representative worlds and permissions | TESTED (live candidate pending) |
| MI40 | Approved source and private assets independently reviewed, integrated and deployed | Exact commit, paired fingerprints, existing target and rollback | VERIFIED |
| MI41 | Live hosting verifies account access, invitations, switching and multiplayer | Disposable hosted real sessions, game origin and QR unchanged | VERIFIED |
| MI42 | Progress entries and evidence pushed after each checkpoint | Remote verification and sanitized log | VERIFIED |

Implementation and verification counts remain separate. Physical standalone installation and Safari-to-home-screen storage behavior require an actual iPad; browser simulation cannot establish either. No service worker should cache protected assets, authentication responses, invitation data or player worlds.

Apple documents installing through Safari's Share menu, using View More when needed and enabling Open as Web App on current iPadOS. WebKit documents that iPadOS 17.2 copies login cookies at installation while other website storage remains isolated, so a standalone launch may retain a session but does not establish IndexedDB save continuity. Use the explicit same-player signed copy workflow and preserve the Safari originals. [Apple iPad installation guide](https://support.apple.com/en-mz/guide/ipad/ipad8f1f7a29/ipados) · [WebKit storage behavior](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/) · [WebKit standalone manifest support](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).

Checkpoint after local directory migration and invitation work: 28 isolated Node checks passed, including original membership migration, two distinct owned worlds, independent membership roles, code/QR shared one-use redemption, revocation, invited child enrollment, last played selection and protected installation resources. Actual gameplay menu and browser switching are still pending. Private icon hashes were verified locally.

## Local checkpoint

The one-time reset is already live at 22797cc6-bd2c-4e61-bb28-42286e30390c. This branch retains reset epoch and storage version 3. New worlds must survive all further releases.

- Independent pre-review required two changes: prevent a fresh invited browser from writing a local world, and avoid cancelling a concurrent creation reservation. Both were corrected; the browser test now explicitly verifies that a new invited child has no local saved worlds.
- TypeScript and production build succeeded. 33/33 targeted authentication, directory, manifest and reset checks passed. 18/18 authoritative room checks passed, including one member in independent worlds with isolated equipment and stored items after reopen.
- Actual local Chromium simplified route passed after corrections. The earlier Chromium/WebKit standalone copy route passed with a signed, isolated two-slot copy, duplicate destination and foreign account denial and remembered managed login. Responsive refinements are undergoing repeat tests.
- At this checkpoint no new deployment had occurred. Final matrix evidence, browser regression, performance comparison, independent re-review and compatible rollback gates remained open. Physical iPad install and storage acceptance remain pending.

## Final local verification

- Exact runtime from 328e4cf reproduced in two independent checkouts, including 292-file candidate and disabled compatibility bridge. Both artifact sets were byte-identical; the prior verified release contains 288 files. Full dependency audit returned zero vulnerabilities; TypeScript and production builds passed.
- 1583 automated checks (58 Node, 1525 game) passed twice. A later focused membership migration check additionally retained a waiting invitation, previous memberships and completed reset marker. The final documentation and test-only changes leave runtime/dependencies/configuration unchanged.
- Chrome, Edge and simulated WebKit completed four-player authenticated gameplay, QR redemption, cooperative movement, stairs, harvesting, crafting, shared storage, barricading, host leave, returning to personal, disconnect/reconnect, disabled compatibility bridge and re-upgrade, membership revocation and existing-account admission. Three-word simplified workflows and isolated signed two-slot copies passed in all three engines, as did responsive layout tests. Chrome and WebKit ordinary and isolated verification-mode authentication suites passed. Local gameplay route passed in Chrome and WebKit after waiting for actual map/nearby panel transitions. Chrome completed mid-wave reload, style change, dawn and independent practice/personal worlds.
- Comparable sequential Windows Chrome samples under the same desktop conditions: previous solo 120.5 FPS and four clients 109.1–109.5 FPS (p95 16.6–16.7 ms); candidate solo 114.4 FPS and four clients 113.0–113.6 FPS (p95 16.6 ms). Four-client idle traffic previous 3.63–3.64 kB/s, candidate 3.89–3.90 kB/s. These are short hardware-accelerated RTX 4060 Ti samples, with expected run-to-run variation. Earlier concurrent desktop load reduced four-client Chrome to about 44 FPS; Edge under lighter load achieved 87.7–88.2 FPS and acknowledged actions p95 20–59 ms. Simulated WebKit four-client 38.5–39.2 FPS at adaptive 512×384, p95 roughly 36–41 ms. Physical iPad performance, installation and Safari storage isolation require owner device acceptance.
- Current hosted disposable baseline independently confirmed the post-reset personal appearance, immutable signed identity and existing authorized shared room. Live candidate activation and hosted smoke remain outstanding.
- Focused Chromium four-client switch-safety check passed. A real hand craft consumed exactly two fiber for one thread; after switching to the personal world and back the craft completed once. Switching during the active wave after a combat action retained the same authoritative world, clock and exact inventory. Initial fixture capacity and a premature hidden-HUD wait were corrected; explicit world-selection state is now awaited. No product runtime change was required.

## Verified private development activation

- PR #27 merged exact independently approved tree as `7da2f36ae0d2dfc86060ea6af2e78edc92605347`. Source and deployment reviews both explicitly APPROVED. Fresh checkout artifacts matched the earlier runtime-equivalent verified packages. No required checks were invalidated by the final documentation and test-only changes.
- Active version `574a6048-567b-4750-aea8-b7959166dbec` was activated and reverified on the existing [development site](https://lantern-bend-development.lantern-bend.workers.dev/). Existing URL and QR destination unchanged; no production or paid service changes.
- Before candidate activation, disabled compatibility bridge `4457f227-4700-4010-99e8-83a3b1adcdb4` passed all protected asset and returning signed session checks including post-reset appearance and storage generation 3. Candidate retained the same account, original personal appearance, previously joined shared room and membership, and reconnect.
- Actual hosted gameplay verified a second shared world, automatic Google-free child enrollment via a three-word invitation, two accounts visibly playing together, remote movement, reconnect and both memberships retained. The host observed 120 FPS in a short Windows Chrome hardware sample. Hosted two-client screenshots and raw evidence remain private.
- Hosted account-bound personal copy into a separate simulated standalone browser context passed using the disposable returning session; source retained its appearance and a second import was rejected because the destination was occupied. The isolated two-slot fixture tests cover personal and practice copies. No real family account or world was modified.
- Anonymous checks denied retrieval of all 288 protected paths. The four intended public installation metadata resources matched approved bytes. Login and invitation pages remained available with no-store responses; anonymous shared-world API access was denied. Real interactive Google-provider and physical iPad sign-in/installation/storage and device performance acceptance are still pending.
- Rollback target is **only** the new migration-compatible bridge `4457f227-4700-4010-99e8-83a3b1adcdb4`, via the reviewed private operator with fresh identity checks and compatible restore. Shared play is temporarily disabled during this rollback while account directory, all membership rows, head/revisions and local storage generation 3 are retained. Verify login, protected assets and returning disposable save immediately, then correct, review and re-upgrade. Never activate a singular-membership predecessor after migration or rerun the one-time reset.
