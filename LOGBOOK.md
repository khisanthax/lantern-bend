# Development log

Append entries in chronological order. Record observed outcomes separately from plans. Keep private identifiers and raw evidence outside Git.

## 2026-12-18 · Foundation

- Started a clean repository for project setup. Reviewed the original design package and retained it privately. Imported a sanitized brief, seven data files and descriptions of six visual references.
- Reviewed approved account, recovery, managed access, multiplayer and storage behavior read-only. Documented the contract, the proposed real-time extension and the separation between simulation and presentation.
- Created the dedicated Cloudflare account under the existing login. Verified distinct membership and administrator role. Confirmed the dedicated Workers subdomain and two distinct D1 databases in the dashboard. Billing listed only Workers Free. No application, routes or migrations were deployed.
- Generated private configurations for both environments and verified four distinct local keys protected for the current operating-system user. The existing CLI credential could confirm membership but lacked resource access. Used the authenticated dashboard for resource management. No existing credential or external project was changed.
- Outstanding work includes the private family preview, followed by project-scoped API access before automated cloud operations, provider setup and private online acceptance. No gameplay, provider login or production deployment is claimed.

### Pre-publication checks

- All 11 checks passed with Node.js 24 using `node --test`. Offline fixtures covered wrong accounts, revoked access, cross-environment bindings and unintended routes. Verified both private configurations against Wrangler 4.169.0's schema. Compared all seven reference data files byte for byte with their originals.
- Scanned the working files with Gitleaks 8.30.1. No findings. Review the staged tree, metadata and history separately before publication.

### Public repository verification

- Confirmed owner administration, public visibility, main as default and no license. Cloned anonymously over HTTPS without a credential helper. Git integrity checks passed. All 28 files matched the reviewed checkout and all 11 initial tests passed in the clone.
- Verified the original archive still matched all 14 extracted files. Preserved the CSV line endings. Checked the staged file list, project-only commit metadata, private identifier exclusions and public history. Gitleaks reported no findings.

### Dedicated operator access

- Resolved the initial CLI limitation with a separate configuration directory and a project-only Wrangler profile. The first login lacked the native Windows keyring dependency. Installed the pinned dependency in the isolated directory, repeated the same account selection and confirmed the stored login works. Verified the previous default login retained its original scope.
- Added a rejection test for credentials spanning multiple accounts. All 12 checks passed with `node --test`. Ran `node infrastructure/check.mjs profile development` and `node infrastructure/check.mjs profile production` against the live account. Both verified one accessible account, the namespace and the expected D1 name and identifier. The Worker list was empty.
- The foundation is ready for milestone A. No active setup blocker remains. Next work is the private local preview. Hosted identity, server secrets, room bindings, migrations, backup recovery testing and release approval remain future work. Reverting the verification helper has no cloud or save effect. Keep infrastructure in place.

## 2026-12-18 · A · Bedroom checkpoint

- Started from the latest main on the approved milestone branch. Checked the private handoff, all six concept views and data against the reference snapshot. Reused this game's original local-only prototype from before service integration. No private history, online code, evidence or private illustrations accompany it.
- Added narrow runtime media exceptions. Verified representative paths with Git and passed 13 repository checks. The Windows launcher serves only the built game on loopback port 4177, keeping older local origins isolated.
- Chromium touch input changed the top, switched the moon lights on, refreshed the room, confirmed the star sweater and entered the independent practice slot. Shared the playable checkpoint. Next checks cover furniture safety, downstairs interactions, cooking, patrols, art, touch guidance and full defense.

## 2026-12-18 · A · Survival and home

- Added a shared cupboard and trunks, well, berries, timed meals, water, jam, hand recipes, workbench furniture, repair and neighborhood patrols. Kept stable prop IDs and added default values for earlier local saves. Commands go through a local actor and world port.
- An adjacent stone pickup failed directly after berry gathering. The player now holds the interaction until the tool cooldown expires. All eight new house checks passed, including cancellation and one-time completion across a load, collision, patrol investigation, single and group breaches, early victory and save compatibility.
- Tested the existing full route and the seven replay checkpoints. Presentation and touch refinements remain in progress.

## 2026-12-18 · A · Bedroom, block and defense presentation

- Integrated the wardrobe preview, wearable pieces, stride and swing animation, lighting, wider woodland, guidance, synthesized sound and optional music. Scoped geometry around the current lot for software rendering. Kept stable game IDs across both looks.
- Screen review found a blank wardrobe preview on a narrow phone and a covered map button in short landscape. Adjusted canvas composition and compact spacing. Rechecked phone and tablet captures, tested actual touch input and measured visible HUD targets. Fixed the landscape overlap.
- A real-clock touch run of the compiled game reached dusk, switched styles mid-wave, reloaded, sheltered, earned 18 house gold, slept to Day 4 and returned to the untouched normal slot. Captures are retained locally. No changes to cloud infrastructure. Remaining work is packaging, clean installation and draft review.

## 2026-12-18 · A · Local verification and packaging

- On the presentation revision and launcher checkpoint `df1189e`, ran `npm test`, `npm run build`, Chromium desktop and phone, WebKit tablet, control gestures, real-clock recording and frame sampling. See [results](docs/playtesting/milestone-a.md). All 28 checks passed. All seven replay hashes matched and a live browser comparison across the palette change was byte-identical.
- The exported world filename could evade generic save exclusions. Added the exact filename family and verified normal, practice and duplicate downloads with Git. Verified the compiled ZIP after extraction on a separate loopback port. All ten built files matched. Launched the Windows command from the project to install, build and reuse the game on port 4177. The server rejected requests for source and private paths.
- Assumptions for this preview are one solo tab, local IndexedDB, a starter block with a scenic outer tree line, and preparation time measured while playing. No hosted endpoint, online account or shared world. Still pending are a clean branch installation, physical iPad measurement and family feedback. Export both slots before any rollback. To roll back locally, close the launcher and switch to a known good checkout, keeping browser data intact. No database migration or cloud rollback is needed.

## 2026-12-18 · A · Public checkout and review

- Pushed only the milestone branch and opened draft PR #1. At `41ec200` cloned anonymously with the credential helper disabled, ran `git fsck --full` and matched all 60 checked-in files by SHA-256. On Windows the command file performed a clean install and built the game. All 28 checks passed again. Every compiled asset matched, and Chromium loaded the clean build, kept an outfit through reload, entered the wave and changed art. The server rejected requests for source and Git files. No account or deployment changes.
- On reviewing the real-clock recording, noticed the attack message could cover the glass meter. Moved it away from the meter during combat. The new overlap assertion passed at desktop, tablet and both phone aspect ratios. Reran the full Chromium route through Day 4 and all 28 tests. Rebuilt the private package and checked all ten runtime files after extraction. The recording predates the message relocation.
- Ready for local family review. No merge or release. Keep the outstanding physical-device and child usability checks visible. Milestone B remains separately scoped.

## 2026-12-18 · A · Windows relaunch verification

- Repeated the anonymous clean install at `c34c9bd` after the meter fix. All 60 tracked files, startup marker and ten compiled files matched. All 28 checks and the clean Chromium play check passed again.
- An already-running server returned success but the initial relaunch did not leave a visible game tab. Changed the Windows launcher to wait for the URL to be passed to the default browser before exiting. Ran the command again and verified the matching browser tab with the saved Day 1 room, full health and Try Night 3. This change affects the launcher only.

## 2026-12-18 · A · Private development hosting

- Reviewed draft #1 at `ea25362` and based a separate preview branch on that exact revision. Kept the Windows launcher, gameplay, save format and local origin. Added adaptive display resolution, safe-area spacing, input and audio recovery and handling for unavailable or interrupted WebGL.
- The scoped profile could not administer Zero Trust and there was no approved email list. Used a randomly generated family code for this preview. Anyone with the code can play. Individual access controls are unavailable. No extra permissions or paid services were added.
- Verified the dedicated development configuration and live account before scoped operations. Enabled only the protected development hostname. Proved the access boundary on inert files first, repeated the gate checks and uploaded ten runtime files to Workers Static Assets. Rechecked the script receipt, six bindings and disabled version previews. No D1 bindings, database writes or production changes.
- One authenticated stylesheet request returned 404 immediately after upload. Subsequent checks matched the complete build byte for byte. Direct anonymous GET, HEAD and Range requests, wrong codes and damaged cookies were denied. The protected content remained inaccessible after authorized downloads. The [rollback procedure](infrastructure/preview/README.md#rollback) closes the development route and keeps saves intact. Verified live status only, without interrupting the site.

## 2026-12-18 · A · Hosted family verification

- Used Chrome and touch-enabled Windows WebKit on the actual protected site. Both completed the real-clock route through dressing, decorating, gathering, crafting, barricading, changing styles, reloading mid-wave, sheltering, sleeping and reaching Day 4 with 18 house gold. Returned to the separate Day 1 slot. Replaced an unreliable temporary message assertion with a menu check. Saved private desktop and tablet captures outside source control.
- Verified movement and UI, browser restart and recovery from a deliberately damaged current save in disposable Chrome, Edge and WebKit profiles. Tested audio in Chromium. Native headless freeze did not signal a visibility change. Simulated interruptions and a forced graphics reset exercised the new pause and resume handlers. WebKit on this workstation had no Web Audio implementation.
- Passed 17 repository and 14 game checks, the production build, local desktop, phone and WebKit checks, keyboard, wheel, pinch and five HUD layouts. See the [hosted record](docs/playtesting/hosted-preview.md) for frame samples and caveats. High-density Windows WebKit was slow, particularly while another WebGL window was rendering. Physical iPad Safari performance, audio, app switching, multi-touch and family feedback remain open. No merge, public release, player accounts, multiplayer or cloud saves.

- Final checks confirmed the fallback message and retry button in Chrome with WebGL disabled. Rebuilt the game, then verified all eleven URL forms against the ten files. Windows WebKit at the same mobile viewport reached about 51 fps at 1× and 9–14 fps at 2× after the launcher tab was in the background. A 2× solid-color WebGL control measured about 19 fps. Kept the adaptive renderer after a lower-detail experiment had limited benefit.

## 2026-12-18 · Player access · Implementation and verification

- The owner brought Google and three-word managed login forward from milestone B. Reviewed the approved account behavior read-only and implemented an independent development directory. Kept multiplayer, cloud saves, production, existing databases and the Windows launcher unchanged.
- On the dedicated player branch based on draft #2, added Google signature, claims, approval and one-time challenge verification, managed words with a browser proof or setup pass, manager checks, progressive limits, sign-out, revocation and backup access. A new SQLite-backed Durable Object is configured for authentication only. The hosted directory has not been created.
- Added separate device-local save namespaces and a confirmed one-time copy of earlier preview saves. The original two slots remain intact. Added player account access to the game and recovery menus.
- Created a dedicated Google development project and prepared the testing configuration. The provider requires a policy agreement before client creation. Owner approval and the explicit manager designation are pending. No private values are stored in this repository.
- A browser route mock failed to reproduce WebKit's secure cookie flow. Moved local QA to an ephemeral loopback HTTPS server with real response headers. Both Chromium and WebKit passed both modes, including first setup, return, word replacement, revocation, backup recovery, save separation and legacy copy in verification mode. Google identities and signing keys in these tests were synthetic. See [verification steps](docs/playtesting/login.md).
- Updated the local Worker simulator after the first audit flagged development dependencies. Clean installation and production build passed. The bundle size warning remains. All 27 repository and 14 simulation tests passed. The subsequent dependency audit had no findings.
- Verified the pinned live deployment and route with read-only checks. The original family code still reached the hosted game and anonymous requests for protected assets failed. No login service was deployed. The [rollout and rollback procedure](infrastructure/login/README.md) requires both methods to pass on the live revision before retiring the family code. No merge or public release.

## 2026-12-18 · Player access · Private development activation

- The owner approved the Google API Services User Data Policy and first manager. Configured the dedicated Google client in testing with one test account, only the preview origin and basic identity scopes. Kept approvals, account details, protected material and rollout receipts outside Git.
- Reconfirmed the dedicated account, Worker, bindings and route before the staged switch. The initial HTML comparison during propagation differed. A complete repeat matched the reviewed build. Verified the existing family login, live Google sign-in and management screen, new managed player setup, rejection of a spent pass and words-only return before proceeding on the same build.
- Switched the development Worker to player access only. The old cookie failed and the form stopped accepting submissions. The settings guard detected the provider retaining both omitted secrets. The bulk operation left them present, so the operator removed each by exact name after rechecking the target. Independently checked the live bindings, inventory and route. Replaced the private code-display helper with sign-in guidance. The game launcher is unchanged.
- Repeated both live sign-ins. Verified all 11 protected paths, 44 signed-out checks, the signed-in download set, isolated player privileges and the unchanged link in the QR code. The test player was paused after QA. The previous session and remembered browser no longer grant access. Signed the manager out and removed temporary QA credentials.
- Adapted hosted tests for disposable managed players, player-specific save recovery and the hidden background screen. Serialized setup to avoid overlapping pass use. Added coverage for stale secret bindings. Passed 27 repository tests, 14 game checks, TypeScript and Vite build, and audit with zero reported vulnerabilities. Vite still warns about the game bundle size.
- Chrome and simulated tablet WebKit finished the full hosted route through Day 4. Chrome, Edge and WebKit passed browser restart and backup recovery. See [login QA and performance](docs/playtesting/login.md) and [rollback](infrastructure/login/README.md#rollback). Slow high-density Windows WebKit, unavailable audio on that backend, physical iPad validation and family feedback remain open.
- Development only. No production or D1 changes, multiplayer, cloud saves, merge or public game release.

## 2026-12-18 · Milestone A performance · Local review

- Checked drafts #1, #2 and #3. The audited preview at `2e5296f` and login baseline `27aab58` have identical navigation, simulation and graphics modules. Used the later baseline to retain the current player work.
- Reproduced the downstairs wall delay. Tested the supplied proposal in isolation, then added a conservative destination check and permanent regressions. All 83 complete path results matched both historical revisions. The matched Chrome median fell from 128.1 ms to below one millisecond.
- Kept exact-size mesh buffers and per-group walker geometry. Compared both styles across 212 props, scenery, floors and characters. Checked individual picking, animation, cleanup and repeated switches. Kept existing lighting, resolution policy and eager landscape construction after separate trials.
- Passed 27 repository and 19 game tests, including all seven replay hashes, and the production build. Zod annotation and bundle size warnings remain. Ran browser checks one at a time. The 180.3-second WebKit defense survived a live switch and reload, paid once and reached Day 4 with the original Day 1 save intact.
- Chrome, Edge and WebKit passed local browser restart and backup recovery after adjusting the loopback test for WebKit cache revalidation. Chrome and Edge passed audio, simulated suspension and graphics recovery. Four isolated login scenarios passed. Windows WebKit lacked Web Audio and averaged 13.3 fps during the long upstairs segment at 2×, with 79 intervals over 100 ms. A bare WebGL control also slowed substantially at 2×.
- See [measurements, commands, physical device check and rollback](docs/playtesting/performance.md). Physical iPad acceptance and family feedback remain open. No gameplay, save schema, launcher, authentication or infrastructure changes. No push, merge, deployment or Milestone B work.

## 2026-12-18 · Milestone A performance · Private delivery preparation

- Rechecked project decisions, the three open drafts and the current player-login revision. The rebuilt Worker and ten original static files matched the saved development fingerprint. Pinned the deployed player-only version, runtime, directory and receipt privately. The operator's read-only rollback check passed.
- Added per-search obstacle filtering, shared scenery buffers, gradual 3D quality recovery, reuse of HUD content and an optional local FPS display. Verified 83 path comparisons and 72 boundary cases. Recorded [measurement methods, limitations and rollback](docs/playtesting/performance-deployment.md). Both high-density Windows WebKit builds remained below 30 FPS in the paired defense trial.
- Clean install, audit with zero known vulnerabilities, 27 repository checks, 24 game checks including seven replay checkpoints, TypeScript and production build passed. The existing annotation and chunk warnings remain. Desktop, narrow phone and tablet previews, controls, device recovery and four offline login scenarios passed. Used isolated synthetic players throughout. No actual family credentials or browser data were used.
- The cross-version fixture retained manager and player identities, both slots and previous revisions. A hidden help paragraph could match the rotation prompt. Changed QA to observe visible controls. A beanbag layout blocked access to the shelf on both builds. Verified a second legal position that preserves the route, without changing placement mechanics.
- Both desktop channels recovered the clock, audio and WebGL after simulated interruptions. Windows WebKit lacks Web Audio. Chrome, Edge and WebKit reopened the saved outfit and recovered the previous revision in disposable storage. Anonymous access checks denied both old and new file paths before deployment.

## 2026-12-18 · Milestone A performance · Private deployment

- The repeat Chrome upgrade and rollback fixture passed. The full 180.7-second defense included a registered player attack and a style change. The mid-wave reload kept six attackers and 2:46 remaining. A single reward, sleep and Day 4 were verified. The personal world was unchanged. The previous build read the optimized Day 4 save on the same account.
- Repeated all 51 automated checks, TypeScript, the build and audit. Verified all three open drafts before opening draft #4 against the player-login branch. Kept the kit, captures, credentials and operational receipts private.
- Deployed the reviewed development version at 100%. The same Worker bundle, player namespace, inherited login bindings, account and host were verified. Profile and status passed before and after. Checked the preceding player-only version as a rollback target after activation. No production, D1, authentication code, launcher, save format or multiplayer changes.
- Anonymous access remained blocked across 12 game paths. The retired form was closed. Chrome, Edge and simulated WebKit loaded the managed controls and Google challenge on the real site. The available browser was signed out. Real Google completion, authenticated session and asset checks, a fresh synthetic hosted playthrough and physical iPad acceptance remain open. See [details and recovery steps](docs/playtesting/performance-deployment.md).

## 2026-12-18 · Milestone A · Google players in development

- The owner requested sign-in for any Google player on the existing development host. Added ordinary player enrollment by verified subject. Existing manager grants stay bound to their profiles. New independent players do not see the old unassigned-world import prompt. Kept user IDs, managed credentials, sessions, directory schema, save keys and world formats.
- Reviewed the private proposal against draft #4 at `11c3146` and applied it after the owner confirmed the broader development audience. On Windows with Node 24, a clean locked install and audit reported zero known vulnerabilities. All 31 repository and 24 game tests passed. TypeScript and the production build passed with existing annotation and bundle size warnings.
- Reran both local login modes in Chromium and WebKit. Added a browser check with an unassigned world and two independent Google subjects sharing the same browser. Verified separate outfits, a stable returning ID, no manager controls and no legacy import prompts. Existing managed setup, remembered login, revocation, recovery and eligible import still passed.
- A separate isolated rehearsal started with the previous Worker and game, changed to this pair, rolled back and reapplied it using one local directory and browser origin. Chrome and simulated tablet WebKit retained the original manager, the managed account, personal and practice worlds and backups. New independent sessions were denied on the previous build and became usable again after reapplying the update. These Google signatures were simulated.
- Verified the dedicated external Google client in testing, its single development origin and no additional API scopes. Checked the prior live manager enrollment record, directory continuity, original build fingerprint, operator scope, route flags and rollback target. Before deployment 13 distinct current, prior and candidate game paths rejected anonymous GET, HEAD and partial requests with a dummy retired cookie. Real-account and physical iPad acceptance remain separate.

## 2026-12-18 · Milestone A · Google player access deployed

- Deployed the paired Worker and assets from `b60483b` on the existing development origin, based on performance draft #4. The code change is `26917ed` and the expanded regressions are `7f619e9`. Kept the same player namespace, secret bindings, manager grants, browser origin and version-preview restrictions. No Google configuration, production, reserved database, launcher or gameplay changes.
- After staging, the provider listed the latest uploaded Worker fingerprint while the old version still had all traffic. Activation stopped. Independently verified both version IDs and fingerprints, the deployment receipt and routing, the directory and the old live login scripts. Updated the private operator to check the uploaded and serving versions independently. Repeated review passed before traffic switched.
- Verified 100% development traffic on the new pair, the exact updated login scripts, all 13 anonymous asset denials for each method, the closed family form, profile and live status, and the previous paired rollback target. Chrome, Edge and simulated WebKit completed signed-out profile and Google challenge checks. The normal browser was signed out. [Real unlisted account, manager and managed sign-in and physical iPad checks](docs/playtesting/login.md#verified-google-player-enrollment) remain pending.

## 2026-12-18 · Milestone A · Illustrated local build

- Read the visual handoff at `587d85b` and used the playable successor `aadbec5` as the base of `codex/illustrated-stairs`. Kept the access patch, launcher, account and save keys, gameplay content and live environment unchanged. No merge, deployment or multiplayer work.
- Added a fixed-tick flight with a reversible saved position and real entry and exit routing in `91d3f71`. Built the elevated interior first, reviewed matched bedroom and hall pairs, then extended the materials, exterior, trees and both camera modes in `4aab4a4`. Corrected striped seats, a hidden carrier, invalid branch transforms, an obsolete tablet tap and a window frame that hid arriving attackers.
- Added traversal, restore, zoom, geometry and browser evidence checks in `bf3d709`. Ran a clean install, 60 passing automated checks, all seven unchanged replay hashes, TypeScript, build and dependency audit. Checked Chrome, Edge, Chromium phone and simulated WebKit tablet with disposable profiles. A software-rendered login run timed out under load. Chrome and WebKit passed the local sign-in and recovery fixtures. Two real-time compiled defenses reached Day 4 with one reward and an unchanged personal world.
- Kept the matched captures, concept comparisons and uncut silent staircase route private. The [test record and rollback](docs/playtesting/illustrated-stairs.md) detail the comparison, saved-world round trip, corrections and limitations. Owner art review and physical iPad Safari remain open. High-density WebKit still stutters, especially during a mid-stair switch.

## 2026-12-18 · Illustrated development deployment

- Fixed the loopback link caught by the documentation check. Ran npm test (31 + 29 passed), npm run build and the two-slot synthetic rollback exercise. The reviewed package and rebuilt game matched. Both earlier worlds passed the older validator again after landing.
- Verified the development profile and status before and after. Staged 8edf81a with the same login Worker, inherited credentials and directory. Only the entry page and game script needed upload. Confirmed full development traffic, unchanged QR destination, disabled version previews and the read-only rollback check against the prior players release. No merge, production or database changes.
- All 11 distinct old and new game paths denied anonymous GET, HEAD and range probes before and after. Both login modules matched. Chrome, Edge and simulated tablet WebKit loaded managed controls and the Google challenge. No active disposable login was available for authenticated live gameplay. Family data remained untouched. Physical iPad and returning player checks remain open. See [hosted rollback](docs/playtesting/illustrated-stairs.md#hosted-rollback).

## 2026-12-18 · Family playtest candidate

- Based codex/family-controls on the unmerged illustrated build at 1709275. Rechecked the visual handoff and private development receipt. Preserved Google enrollment, player bindings, storage keys, launcher, fixed simulation and illustrated stairs. The [requirements and measurement record](docs/playtesting/family-controls.md) covers the review passes.
- Added analog touch movement, orbit, recentering, gear and attack controls. Added recognizable doors, structural impacts, deliberate glass damage, restriction explanations, outfit layers, labeled gold, clearer world selection, daylight and four rendering settings. Corrected cross-floor danger checks, reverse-view occlusion and simultaneous taps that could lose the attack click.
- A clean install initially competed with an open Windows bundler. Closed the test processes, repeated npm ci and isolated compiled launches. Corrected a reload harness race with IndexedDB initialization. npm audit reported zero vulnerabilities. npm test passed 31 infrastructure and 38 game checks including replay. TypeScript and production build passed with a bundle size advisory.
- Matched desktop Chrome stayed near 101 FPS. Simulated high-density WebKit bedroom rose from 18.6 to 37.1 FPS and wave from 17.9 to 38.4 FPS. Expensive canvas presentation and UI blending mattered more than removing outdoor triangles. Reused alternate style resources. First switch and software rendering remain slow. Retained 150 geometries, seven textures, 49 listeners and 208 DOM nodes from six through 36 swaps in the final Chrome stress run.
- Tested local Worker identity fixtures, revocation, setup, recovery, save isolation and both reader directions with disposable data. Keep evidence private. Preserve the prior players Worker and matching assets for rollback. Physical iPad and interactive live identity review remain open.

## 2026-12-18 · Family development rollout

- Draft #7 stacks on #6. The final compiled route took 180.5 seconds for the wave, rewarded once and retained the personal save. Local Worker fixtures in both modes and both browser families passed. Edge and WebKit revisited the old game after upgrading disposable saves. Repeated high-density stair checks in isolation. Cold reload with a first style switch remains slow. See [measurements and rollback](docs/playtesting/family-controls.md).
- Pinned the previous illustrated release and matching assets. A provider 401 interrupted staging after manifest acceptance. Stopped and verified the original remained both latest and active. Rechecked permissions and pinned state, then used a fresh session for the identical manifest. The provider needed no additional files. Verified unchanged login Worker, inherited credentials, player directory and private routing. Activated only f99ea1b on development. Postflight confirmed 100% traffic, the original QR destination, disabled alternate previews and prior rollback compatibility. No merge.
- Verified signed-out protection of all 12 asset paths, both public login modules, managed controls and Google challenge on Chrome, Edge and simulated tablet WebKit. Authenticated hosted play, physical iPad and interactive account continuity remain pending. No family credentials or data were used.

## 2026-12-19 11:23:39 -05:00 · Reporting policy and release inventory

- Made checkpoint reporting mandatory. Compared public development history at 6dc2619 with the playable branch. Fourteen later commits lacked public progress records, including town travel, names and the interface overhaul. Created a documentation branch from the last public development record to avoid publishing private material.
- Development profile, live status and rollback checks passed. Cloudflare reported 72213006 active and newest with the expected assets and alternate previews off. Retained a80d0cd2 for rollback. No deployment performed.
- Player directory and binding checks passed. No login or save exercise in this read-only check. No frame measurements taken. Physical tablet and signed-in live acceptance remain open.
- Next, publish the historical checkpoints from recorded evidence and rerun independent checks.

## 2026-12-19 11:24:37 -05:00 · Historical backfill for December 19

Times below are original development commit times (UTC−05:00), not inferred activation times. Evidence comes from implementation diffs, browser reports, compatibility runs and release records. Versions are abbreviated. All hosted operations were development only. Browser timings were local Windows samples. WebKit tablet results were simulated. No physical iPad or signed-in family acceptance is implied.

### 2026-12-19 07:55:06–07 -05:00 · Streaming prototype

- Isolated the trial and its saves. Kept the existing district boundaries. Fixed overlapping preferences, compass placement, stalled tile requests and trial metadata in release output. Corrected empty tile readiness, request counts and patrol accounting in tests.
- Build, 72 tests, synthetic sign-in and recovery, browser save continuity, retry and disposal checks passed. Four Chrome sweeps each averaged 119 FPS with 9 ms p95 and ended at 83 geometries and seven textures. Two simulated WebKit sweeps averaged 12 FPS with 113 ms p95. Physical performance unresolved.
- Cloudflare remained on 09fe1f23. No activation or rollback change. Next, integrate streaming in normal play and retest both save slots.

### 2026-12-19 08:48:01–08:53:27 -05:00 · Ronkonkoma map, fast travel, forest and music

- Enabled bounded road streaming during authenticated gameplay without a special URL. Cancelled obsolete loads and disposed of outgoing geometry. The town map shows the player, destinations, distance and tracking. Home starts available. Visiting the grove and landmarks unlocks travel per world. Waves, nearby zombies and incompatible player actions prevent travel.
- Removed the invisible grove barrier. Wood, resin, berries, fiber and stone can be gathered with persistent depletion and regrowth. Added default-on exploration and defense music with separate preferences. Landmarks remain destinations without new interiors.
- Build, clean install, audit (zero findings) and 74 tests passed. Browser tests covered failed request recovery, discovery, danger restrictions, gathering, audio, controls and one defense reward. Synthetic login passed. Edge and WebKit exercised both disposable slots across upgrade, rollback and re-upgrade. Older readers can return out-of-bounds players Home. Discoveries and depletion survived the round trip.
- Chrome walking and defense stayed at 120 FPS. Simulated WebKit walking changed from 28.2 to 28 FPS and defense from 27.9 to 26 FPS. Grove measured 31.3 FPS. Four Chrome sweeps ended at 101 geometries and seven textures. Tablet pacing and listening balance remain open.
- Candidate tested locally. Cloudflare baseline 09fe1f23 retained for rollback. Next, confirm activation and protection.

### 2026-12-19 08:57:57 -05:00 · Town release verification

- Cloudflare history pagination interrupted postflight. Expanded the history request while preserving completeness checks and matched the activation receipt without a second activation. Verified f25aec3d at full traffic with matching rollback 09fe1f23.
- Profile, status, rollback, protected asset and retired credential checks passed. Chrome, Edge and WebKit showed both login paths. Directory unchanged. Save compatibility was tested locally above. No hosted FPS measurement or signed-in test. Next, verify account labels without changing save ownership.

### 2026-12-19 09:06:29–09:19:52 -05:00 · Usernames and overhead labels

- Added server-validated player names tied to existing identities. Managed names remain read-only. The overhead label tracks the character and hides during wardrobe use, death and distant zoom. No credential, permission or save key changes.
- Chromium and WebKit checked tracking, visibility, practice, reload and managed restrictions. A timeout under load and competing mock handlers disrupted rename testing. Consolidated the injected failure into one handler. Normal and isolated verification runs passed in both engines, including retry, separation and recovery.
- Chrome walking changed from 116 to 120 FPS and defense held 120. Three simulated WebKit comparisons disagreed, with candidate walking at 5.6, 21.8 and 30.1 FPS. Host contention prevents a reliable speed claim. Development remained on f25aec3d pending release checks. Next, verify the staged package and rollback.

### 2026-12-19 09:23:39 -05:00 · Player name release

- Clean install, audit (zero findings), 75 tests, build, package comparison and gameplay regressions passed. Bundle size advisory remains. Verified Cloudflare a80d0cd2 at full traffic, prior f25aec3d available, directory unchanged and alternate previews off.
- Anonymous name and game asset requests were denied. Both login options appeared in three browsers. Local player separation and save reload passed. No new live defect or hosted frame sample. Next, repeat the combined town and name checks. Live signed-in acceptance pending.

### 2026-12-19 10:13:00 -05:00 · Integrated release recheck

- Verified all 287 rebuilt assets matched. Cloudflare a80d0cd2 and rollback f25aec3d confirmed. No redeployment. All 75 tests passed, audit clean. Passed 2,700 m traversal, tile retry, grove, map, danger, stairs, music, names and mid-wave reload with one reward.
- Simulated WebKit timed out under concurrent load and passed alone unchanged. Both local login modes and disposable Edge and WebKit save round trips passed. Chrome walking and defense held 120 FPS. Simulated WebKit measured 27.1 and 29.8 FPS respectively. Four Chrome sweeps measured 11.05 to 11.39 MB heap. Sustained tablet performance remains open. Next, check the interface changes against this baseline.

### 2026-12-19 10:31:28–10:38:18 -05:00 · Interface implementation and corrections

- Applied one-word actions, descriptive accessible names, illustrated inventory, explicit selection and contextual warnings across game and account screens. Fixed a stair caption and a missed WebKit tap by updating the crafting timer without replacing its button. Updated compatibility fixtures for both town and earlier saves.
- Seven viewport checks, 75 automated tests, build and local login suites passed. Edge and WebKit verified upgrade, rollback and re-upgrade with both slots. A 180.7 second defense survived reload and paid once. Chrome mean FPS changed from 118.0 to 117.1 and simulated WebKit from 20.7 to 20.6. Menu response changed from 95 to 91 ms and 29 to 33 ms respectively.
- Cloudflare baseline a80d0cd2 retained. No tablet speed improvement established. Next, verify the active version and fallback.

### 2026-12-19 10:47:14 -05:00 · Interface release verification

- The initial operator check stopped before writing. Fresh checks passed unchanged. Verified two builds, activated Cloudflare 72213006 and confirmed matching assets, routing, bindings and rollback a80d0cd2. No production change.
- Chrome, Edge and simulated WebKit passed signed-out setup, Google frame, login module and asset denial checks. Save verification used disposable local copies only. No hosted FPS sample. Next, repeat independent release checks and retain physical tablet and signed-in acceptance as open items.

## 2026-12-19 11:25:15 -05:00 · Verify the backfill and repeat release tests and package comparison

- Published the policy and historical entries, verified remote commits 5f0d713 and 9373b30, and opened draft #8. Both outgoing commits passed the secret scan. Streaming, map, travel, player labels and interface runtime remain unchanged.
- npm test passed 32 infrastructure checks in 678 ms and 43 game checks in 4.90 s with no failures or skips. This included Google enrollment, managed access, recovery, per-world travel rollback and grove regrowth. No real accounts or saves used.
- TypeScript and production build passed. Vite took 3.45 s. All 287 files matched the release package by directory diff. No new defect. The existing chunk size advisory remains. No new frame sample.
- Cloudflare development last verified at 72213006 with a80d0cd2 retained. Identical assets require no redeployment. Next, repeat signed-out hosted checks. Physical performance and interactive sign-in remain unverified.

## 2026-12-19 11:26:23 -05:00 · Confirm active development assets, rollback and signed-out login protection

- Rechecked the development profile, status and rollback. Cloudflare 72213006 remains active and newest with the matching package, expected player directory, credential bindings, Worker-first protection and alternate previews disabled. Previous a80d0cd2 retained. No activation, rollback or production operation.
- Live Chrome, Edge and simulated tablet WebKit showed the managed login, setup controls and Google challenge frame. Verified login module hashes. Sampled old and current protected paths denied anonymous GET, HEAD and range requests with the retired cookie. The retired endpoint stayed closed and unsigned name updates returned 401. Expected unauthorized responses appeared in Chromium. No new defect required a fix.
- Current streaming, map, discovery travel, grove, music, overhead names and interface package is unchanged. No authenticated game or save was opened in this pass. Local compatibility tests are recorded above. No live gameplay timing collected.
- Remaining acceptance requires physical iPad measurements, listening review and authorized signed-in play. Keep the current release in place. Recheck the target and matched rollback before any future activation.

## 2026-12-19 11:29:41 -05:00 · Audit governance inheritance and establish the QA baseline

- Reviewed project safeguards, existing tests, branch history and four clean worktrees. Created a 31-item governance checklist. Main lacks later reporting and interface instructions. Preparing a dedicated main-based proposal and active branch copies.
- Baseline node --test passed 12/12 on main in 181 ms. Playable branch reference tests passed 5/5. Fixed an indentation assumption in the private checklist generator and verified 31 rows. No runtime metrics apply.
- No Cloudflare operation. Last recorded development 72213006, rollback a80d0cd2. No login or save change or live retest. No blocking defect. Next, add policy, templates, tests and independent review. Main inheritance requires an authorized merge.

## 2026-12-19 11:31:59 -05:00 · Require traceable QA, independent approval and evidence for completion

- Added 16 policy sections, five templates and three read-only checks. Reconciled setup-era guidance with current interface, reporting and release safeguards. Main baseline 12/12 in 181 ms. Candidate node --test passed 15/15 in 199 ms including missing evidence and prechecked release gate cases. No failures or skips.
- Governance only. No runtime measurement, login or save change or live check. Cloudflare development last recorded 72213006 with a80d0cd2 fallback. No deployment. No known test defect.
- Items 1–26 implemented. Next, obtain independent review, correct findings and confirm remote inheritance. Default branch adoption awaits authorized merge.

## 2026-12-19 11:33:21 -05:00 · Verify governance on three branches and correct the private checklist

- Draft #9 targets main. Verified both public branch tips. The first independent review approved d7a08af and its mirrors. The author then found nested steps had shifted headings 7–16 in private evidence. An initial filter missed hyphenated headings. Regenerated and checked all 16 against the source and retained all 31 rows. Requesting independent recheck.
- Playable npm test passed 35 plus 43 checks in 832 ms and 6.17 s, including local identity and save regression coverage. Progress branch documentation and policy tests passed 8/8 in 196 ms. Zero suite failures or skips. No runtime performance claims.
- Development last recorded 72213006, rollback a80d0cd2. No deployment or live login or save check. All three active rules files match. Main still requires owner-authorized integration. Next, recheck evidence and publish the review outcome.

## 2026-12-19 11:34:35 -05:00 · Record independent approval and pending main integration

- Separate reviewer APPROVED all 31 items after checking corrected headings against source, complete diffs and branch inheritance. Reviewed governance at 0e11691 and progress mirror 852bb0e. All 31 implemented, verified and independently passed, zero failed or blocked. No open findings.
- Independent node --test passed 15/15. No skips or gameplay measurements applicable. Identical governance files across active branches. No runtime, account or storage changes. Prior local login and save regressions passed. No live test or deployment. Last development record 72213006, fallback a80d0cd2.
- Draft #9 targets main. New branches from main will inherit the rules only after authorized integration. Older branches require reconciliation. Keep the existing game and private implementation history separate.

## 2026-12-19 11:41:46 -05:00 · Audit Milestone A integration and identify missing release inputs

- Owner authorized scoped integration after verification and independent approval. Main 9a9249b preserved. Drafts #1–7 form a chain to 6dc2619. Compared #8 at 2546811 and #9 at 04ebefd. Eight identical policy, template and test files. Four records need reconciliation. Visual handoff kept separate.
- The available public game checkout predates the private playable changes. Isolated prototype edits are not the release source. Public snapshot testing started. Direct Git transport failed certificate validation. Used GitHub file comparisons and a local checkout without weakening transport security.
- No operator profile or matching private release package available here. Development 72213006 and rollback a80d0cd2 are historical references only. No live operation, login, save access, frame measurement, merge or tag. Next, test the public snapshot and verify source coverage. Final integration blocked on private source and operator evidence.

## 2026-12-19 11:42:58 -05:00 · Verify governance overlap and run isolated public baseline checks

- Verified #1–8 stacked with no parent divergence at audit start. #9 diverges from #8 at main. All added nonblank lines of #9 are present on #8, including the three QA log entries. No second policy import needed. Retain all drafts pending integrated review. Visual branch is separate.
- Isolated main passed 12/12 and the #9 overlay passed 15/15. Reconstructed #8 at 2546811 from 6dc2619 and its twelve changed files. Clean offline npm ci worked and npm audit reported zero findings. npm test passed 34 infrastructure tests before the tsx CLI failed to bind its local socket. Re-ran the full game suite with node --import tsx --test game/qa/*.spec.ts, 38/38 passed. No skips. TypeScript and Vite built 10 files in the public snapshot with a chunk warning. The prior private log records 287 matched files. These are different baselines.
- No deployment or live account access. Public checks are not release verification. Browser fixtures and independent gap review pending. No performance comparison yet.

## 2026-12-19 11:45:34 -05:00 · Record public rollback rehearsal and blocked independent release review

- Main 9a9249b restored to a separate directory, compared with the original snapshot and passed 12/12 checks. The first historical simulation fixture lacked balance data. Restored all three JSON inputs from 1709275. Public 1709275 to 6dc2619 and back passed both normal and practice round trips, including stair state, currency, equipment and appearance. This does not cover private town saves.
- Software Chromium reached a synthetic Google login on the local Worker but the menu click timed out while elements were replaced. The multitouch test moved and rotated, then sampled zero attack cooldown. Both browser journeys failed. No family data involved. Investigating timing in isolation.
- Independent review BLOCKED the public reconstruction (tree 47dd167). Reviewer repeated 34 + 38 passing checks and verified the ten artifact hashes. The source still has local walking, old audio and no released username flow. Missing private UI rules and screen inventory, verified rollback package and deployment trigger evidence. Corrected the matrix fields. No merge, deployment or tag. A new review of the actual integration candidate is required.

## 2026-12-19 11:47:21 -05:00 · Record multitouch replay and Milestone A release hold

- A fresh public Chromium replay observed attack cooldown 14 at press, 8 at the next animation callback and 0 at the final sample. This explains the late sample in that replay. It does not clear the failed browser journeys. Three Menu replacements observed. Retest both failures against the current playable branch without weakening assertions.
- Local software rendering only, 1024 × 768 touch viewport at 2×. Initial ready 3628 ms, 32 full intervals in 11722 ms (2.73 FPS, p95 461 ms), single JS heap sample 76.6 MB. No hosted comparison or physical device result.
- Matrix covers 105 items. Nine audit and reporting checks verified, two in progress and 94 release-dependent checks blocked. No independent release approval. No merge, tag or live change. All nine drafts retained. Original main 9a9249b unchanged. The operator workstation must supply the complete playable source and paired release evidence before any integration, re-review or activation. Recheck all current tips, preserve the full #8 chronology and avoid duplicate policy imports from #9.

## 2026-12-19 12:25:17 -05:00 · Verify governance merge and recover private release evidence

- Read all four audit checkpoints through 3bd5844. Fresh independent review approved #9 alone. Merged at e9f49bb with the reviewed tree and expected parents. A fresh branch from main inherited all rules and passed 15/15 in 168 ms. Existing older branches need integration. No other PR merged.
- Located the Windows playable tree and operator profile. Read-only development checks confirmed 72213006, matching candidate assets, player directory and rollback a80d0cd2. Anonymous asset, retired access and unsigned nickname checks passed. No activation, real login or save writes. No frame sample.
- The remote environment gap is resolved locally. Original ten-phase matrix is absent from the audit commits. Next, replay both browser failures and compare release artifacts without publishing private inputs. No game merge until independently approved.

## 2026-12-19 12:26:47 -05:00 · Match a clean Windows build to the 287-file release

- Isolated the current playable revision from unrelated work. Clean npm ci, zero npm audit findings, 35 infrastructure and 43 game tests passed with no skips in 758 ms and 5.43 s. Login, identity separation, slot recovery, discovery and travel tests included. TypeScript and Vite passed with the existing size warning. Vite took 3.67 s. All 287 files matched the private release package. No frame measurement yet.
- No new defect in this phase. Development 72213006 and fallback a80d0cd2 unchanged. No deployment or real account use. Public branch alone still lacks release inputs. Next, isolate slow-browser menu replacement and attack sampling. Original matrix and publication boundaries remain under review.

## 2026-12-19 12:28:56 -05:00 · Address Menu stability and measure combat input at dispatch

- The isolated software Chromium baseline reached a synthetic Google player and return, but the prolonged run was manually stopped under heavy rendering load at a Menu click after about 140 seconds. Incomplete, not an assertion pass. Save state changes replaced the Menu subtree. Updated only status text in the private candidate and added a connected-node check. Sampled the third pointer during dispatch so cooldown expiry after rendering cannot erase evidence. Kept movement, rotation, positive cooldown, no path and cancellation assertions.
- Diff check passed. Browser reruns pending. No FPS sample or live account test. No storage changes. Development remains 72213006 and fallback a80d0cd2. No deployment. Next, verify on isolated browser fixtures and inspect rollback evidence.

## 2026-12-19 12:31:12 -05:00 · Pass the corrected Menu, login and Chrome family checks

- Local Chromium and simulated WebKit passed normal and isolated verification login journeys on the corrected build, including the Menu identity assertion across saving, Google fixtures, managed setup, return, revocation, recovery and account separation. Chrome family walkthrough passed. At dispatch, the third pointer produced cooldown 14, rotation and movement with no path. Cancellation stopped motion. Input to next frame samples 1.3–3.6 ms. Vite 4.79 s.
- No new defect in these runs. Software rendering replay and both-slot rollback checks still pending. No live account tests. No deployment. Development 72213006 with fallback a80d0cd2 remains separate from this candidate. Next, complete private regression and publication review.

## 2026-12-19 12:34:39 -05:00 · Replay both software browser regressions and verify private town save rollback

- Focused software Chromium passed synthetic Google entry, map, save and repeated Menu clicks. Three concurrent touches at 1024 × 768 and 2× moved and rotated, sampled cooldown 14 with no path and passed cancellation. These focused runs supplement complete Chrome and simulated WebKit login fixtures. No physical hardware claim.
- Edge and WebKit disposable worlds passed the current release to candidate and back, including stair carry, both slots, discoveries, depletion, appearance and balances. Chrome interface, travel and grove checks passed. Candidate npm test passed 35 plus 43, zero failures or skips in 1.38 s and 10.93 s during browser testing. No new defect here.
- Development 72213006 and fallback a80d0cd2 unchanged. No activation or live identity test. Awaiting independent findings and the original acceptance matrix. Next, finish expanded browser checks and reconcile safe release records.

## 2026-12-19 12:37:36 -05:00 · Verify controls and stairs and restore a missing checkpoint time

- Corrected the date for ac15f06 using its recorded commit time after a delayed clock read returned empty. Also checked music settings and reload, name tracking and managed restrictions, touch controls, stairs, reversal, bookcase carry and barricading. All passed. Chrome stair samples 94.4 and 78.2 FPS with 16.7 and 16.9 ms p95. Concurrent software rendering affected host responsiveness. Repeat interface timing separately.
- Independent login fixture and local automated checks passed. No change to authentication or save formats. Development last checked 72213006, fallback a80d0cd2. No deployment. Next, finish browser comparisons and independent release scope review. Original matrix remains missing.

## 2026-12-19 12:39:41 -05:00 · Record independent browser approval and full integration hold

- Independent review approved both private browser fixes. Reviewer repeated all 78 tests, software Menu and three-pointer replays. The candidate differs from the released package only in the main bundle and referencing HTML. Full integration remains BLOCKED pending original criteria and an independently approved publication-safe candidate. The 15 current request rows cannot stand in for the missing 105.
- Confirmed Menu node replacement before and retention after saving in Chrome and simulated WebKit. Isolated 120-frame samples measured 118.0 to 117.1 FPS and 20.5 to 19.7 FPS, p95 8.5 to 8.5 ms and 81 to 87 ms. Pointer to next Menu frame 108 to 102 ms and 28 to 34 ms. Concurrent software run measured 2739 ms, not representative of the isolated repeats. No speed gain claimed. Physical iPad not tested.
- Chrome preview, mid-wave reload and recovery, WebKit family and interface passed. Local identity and save checks only. Development 72213006 and rollback a80d0cd2 unchanged. No deployment. Dry comparison found four documentation conflicts. Next, check full-clock defense and reconcile the records privately.

## 2026-12-19 12:41:45 -05:00 · Recover ten-phase scope and preserve pre-integration history

- Recovered the full original consolidation request from the earlier project conversation. The original remote matrix file is still unavailable. Rebuilding traceability from the actual instructions, including the requirement for a secure private dependency build. Current owner instruction prohibits game deployment.
- Audited all seven clean worktrees and the stacked development history. Preserved main before and after #9, playable branches and reference branch in a verified private Git bundle. No shared history rewritten or drafts closed. No gameplay performance test in this recovery step.
- Both browser corrections independently approved. Full approval remains pending exact safe tree and reproducibility review. No login, save or Cloudflare changes. Development 72213006 and fallback a80d0cd2 retained. Next, reconcile the four records, isolate restricted inputs, test a clean reconstruction and repeat independent review.

## 2026-12-19 12:43:37 -05:00 · Complete the natural-clock defense and reconstruct consolidation coverage

- Chrome at 1366 × 768 completed Night 3 in 180.7 s, switched styles, reloaded mid-wave, reached Day 4, verified one reward and unchanged personal state. Storybook 119.8 FPS and Blocky 120 FPS with 8.4 ms p95 and zero sampled stalls above 100 ms. Local disposable worlds. No new defect or live login.
- Reconstructed 145 source-line checks from the recovered ten-phase request, separately from the historical audit count. The first private export hit a Windows command length limit. Writing bounded chunks succeeded. Resolved four governance conflicts in an isolated working index against #8, identical to its snapshot before adding later features. No game integration into main yet.
- Full release approval remains open. Development 72213006, rollback a80d0cd2. No deployment. Next, verify dependency separation and replay a fresh checkout.

## 2026-12-19 12:44:56 -05:00 · Separate the historical streaming control from the deployed comparison

- A diagnostic comparing two streaming builds incorrectly retained a zero-request assertion from the pre-stream control. The released version loaded 26 tiles where the historical control expects zero. Its short walk measured 120 FPS, p95 8 ms. Corrected the setup by serving the historical pre-stream game separately and repeating the original checks with only loopback ports adjusted. Current-release comparisons stay separate.
- Synthetic practice only. No real login, save or Worker changes. Development 72213006 and rollback a80d0cd2 unchanged. Full candidate approval pending. Next, check memory, retries and candidate package isolation.

## 2026-12-19 12:45:57 -05:00 · Verify the historical control and isolate owner-held inputs

- Rerun with pre-stream control passed, including zero baseline requests, four 63-request sweeps, retry on the second attempt and exact position reload. Chrome held 120 FPS with 8–9 ms p95, ending each sweep with 100 geometries and seven textures. Heap samples rose from about 11.1 to 11.3 MB. Short run only.
- Prepared a local candidate from the public chain with a pinned private input loader. No restricted package committed. Login and save behavior unchanged. Development 72213006 with fallback a80d0cd2 retained. No deployment. Next, verify negative cases, two fresh reconstructions and independent publication review.

## 2026-12-19 12:47:55 -05:00 · Confirm reproducible candidate and owner publication scope

- Owner authorized publishing reviewed integrated implementation and tests while keeping original handoffs, restricted maps, art, music assets, identities, private configuration and evidence out of Git. Initial local reconstruction verified 279 owner-held inputs, rejected a mismatched package without creating inputs and created zero duplicates on a second run. A truncated shell pipeline initially obscured the rejection exit code. Direct retest returned 1 as expected.
- Clean install, zero audit findings, 78 tests passed and build completed in 5.41 s. All 287 outputs matched the corrected private build. Full outgoing history secret scan passed. Local login and save tests passed. Development 72213006 with rollback a80d0cd2 unchanged. No deployment. Next, separate music scheduling code from its private score, reproduce the serving build and re-review both revisions.

## 2026-12-19 12:50:06 -05:00 · Rebuild both the live source and browser fixes from clean checkouts

- Prepared fd25a90 from main and #8 with the full stacked ancestry, then b515ea3 for the two browser fixes. The private pack now supplies only the score fragment alongside the map index, image and tiles. Scheduling code and tests are reviewable. Moved landmark literals out of public tests and pinned the full index digest. Added rejection and tracking checks.
- Each checkout reconstructed 279 inputs, passed 37 plus 43 tests with no skips, clean install, zero audit findings and TypeScript. Vite 4.72 and 4.73 s. Both matched all 287 corresponding release or corrected files. Secret scan covered 69 commits without findings. No new defect. Prior local login and save verification applies to identical builds.
- No deployment. Development 72213006, rollback a80d0cd2. The existing release and corrected candidate differ by two output files. Exact integration review pending. Keep stable tag and activation on hold.

## 2026-12-19 12:52:12 -05:00 · Verify the exact approved integration tree on GitHub main

- Fresh independent reviewer approved b515ea3 for GitHub integration only and independently repeated the tests and both 287-file comparisons. Verified 279 private input paths and both outgoing commits. Revised travel replay covered 2,700 m and 22 columns. Four streaming sweeps held 100 geometries and seven textures at 120 FPS. Retry and reload passed.
- Merged #10 at 41a7210 with exactly the reviewed tree. #1 reported merged by GitHub. #2–7 are ancestors and #8 has later log entries. Check a fresh clone before resolving them. No unrelated work merged. No new defect.
- Login, session and storage code unchanged from serving baseline. Disposable tests passed. No real account use. Development 72213006 and fallback a80d0cd2 untouched. Stable tag blocked by serving difference, outstanding acceptance and current no-deployment instruction. Next, verify fresh main and synchronize remaining records.

## 2026-12-19 12:53:13 -05:00 · Verify a fresh GitHub clone and retire superseded reviews

- Freshly cloned 41a7210 from GitHub and verified exact tree equality with the independently approved b515ea3. Prepared 279 inputs with a clean status. npm ci, zero audit findings, 37 and 43 tests passed with no skips in 1.25 s and 8.32 s. Vite 4.31 s with size advisory. All 287 files matched the candidate. Local login and save regression tests passed.
- Confirmed #1 merged and exact tips of #2–7 ancestors of main. Closed #2–7 as superseded without deleting branches or reapplying old code. #9 and #10 merged. #8 retains only later log entries relative to the integration base. No defect found. Next, synchronize the remaining records and recheck inheritance.
- No activation. Development last verified at 72213006 with rollback a80d0cd2. No real accounts accessed. Stable tag withheld pending serving parity and remaining live and physical acceptance.

## 2026-12-19 12:53:36 -05:00 · Confirm unchanged Cloudflare development after the GitHub integration

- Read-only profile, live status, rollback and access checks passed after #10. Development 72213006 is still active and newest. It matches the original paired package, not the Menu correction in main. Prior a80d0cd2 still available. Directory, runtime, player bindings, Worker-first protection and preview restrictions verified. No activation.
- Chrome, Edge and simulated WebKit showed managed setup, approved login modules and Google challenge. Unsigned name changes, retired credentials and sampled asset paths denied. No real login, hosted session or family save opened. Local disposable compatibility passed earlier. No hosted FPS sample or new issue.
- Stable designation remains blocked. Require separately authorized correction deployment, matching assets, signed-in continuity, physical iPad and outstanding human acceptance before reconsideration. Preserve newer data during recovery. No Milestone B.

## 2026-12-19 12:55:16 -05:00 · Verify final main reconstruction and inherited standards

- Independent approval for #8 confirmed only 24 log lines added to #10. Merged at f882b13. Main is authoritative. #1, #8, #9 and #10 merged. #2–7 superseded with exact branch ancestry retained. Kept the visual reference branch separate. No branches deleted.
- Fresh GitHub clone of f882b13 prepared 279 validated private inputs. npm ci, zero audit findings, 37 infrastructure and 43 game tests passed with zero skips. TypeScript and Vite passed in the build, Vite 3.82 s with size advisory. All 287 files matched the approved integration candidate. A new branch from final main passed 3/3 governance checks. Existing QR decoded to the original address. No new defect.
- Login, ownership and storage protections unchanged. Synthetic and rollback evidence retained. Development 72213006, fallback a80d0cd2 unchanged. No activation or real player access. No new FPS measurement. Stable tag withheld until separately authorized deployment matches, live signed-in compatibility and outstanding physical and human checks pass. No Milestone B work.

## 2026-12-19 12:58:49 -05:00 · Audit main for the authorized development deployment

- New owner authorization covers the existing private development site only. Rechecked remote f882b13, the approved package, all 279 inputs, zero tracked changes, and the decoded QR destination. Original operator confirmed active 72213006 and available a80d0cd2. Login script fingerprints and protected paths passed. No write to Cloudflare yet.
- The candidate retains identical login Worker, directory contract, origin, namespaces and save schema. Previous local 80 tests and two-slot rehearsal apply. No new frame sample. No active protected disposable login fixture was present for signed-in live play. No real account or storage access.
- Requested fresh independent deployment review. Next, verify rollback pin, stage only after approval, verify the staged version before activation and repeat live checks. Stable tag outside scope.

## 2026-12-19 13:00:11 -05:00 · Approve the exact development package and pin the prior deployment

- Fresh independent reviewer APPROVED f882b13 for private development staging and activation only. Both 287-file comparisons, 43 game checks, unchanged Worker and two changed output files confirmed. Both reviewed fingerprints matched the private operator receipt. Profile, status and dry run verified 72213006 as the active and pinned rollback target. No activation yet.
- Repeated normal local login fixtures in Chromium and simulated WebKit. Both passed managed return, revocation, recovery and account isolation. Existing disposable save rehearsals passed. No live player data used. No new defect or performance sample.
- Next, verify the staged version and unchanged identity before activation. Owner will check signed-in gameplay separately. No production or stable designation.

## 2026-12-19 13:03:05 -05:00 · Verify the staged development version before traffic

- Cloudflare accepted the reviewed manifest and requested exactly two files. Upload guards passed. Verified version 5c0b75c0 staged without traffic. Its receipt matches the independently approved fingerprint and unchanged Worker. Prior deployment 72213006 and directory identity matched. No deployment success claimed at this checkpoint.
- Authentication bindings inherited, runtime and player directory checks passed. No save changes, new player access, performance sample or defects. Next, repeat the target and binding checks before activation. Recheck provider traffic, rollback and access afterward.

## 2026-12-19 13:04:43 -05:00 · Verify consolidated Milestone A at full development traffic

- Activated the independently approved f882b13 package at development version 5c0b75c0. Postflight and independent status checks confirmed the active and newest version, full traffic, matching deployment receipt, unchanged hostname, player directory, Worker, inherited login bindings and Worker-first routing. Alternate previews remain off. Existing QR decoded to the original destination. Verified 72213006 and paired assets available for rollback. No production change.
- Chrome, Edge and simulated tablet WebKit passed signed-out profile, managed setup and Google challenge checks. Both login modules matched. Anonymous requests to all 287 protected files returned 401 with no content. Sampled HEAD and range checks, retired credentials and unsigned name protections passed. No unexpected browser exception or critical defect. No hosted gameplay FPS sample.
- Local identity and save tests passed. No storage migration or real player session used. Owner will verify signed-in gameplay and existing worlds separately. If a critical regression occurs, reverify target, receipt and rollback through the private consolidated operator before restoring the prior version. Preserve newer player data. No stable tag or later milestone work.

## 2026-12-19 14:39:31 -05:00 · Establish crafting v2 baseline and release gates

- Opened codex/crafting-185-v2 from f882b13. Verified v2 archive, manifest and supplied verifier. Tree previews use HTML breaks incompatible with strict XML. Checked their content separately. No package files published. Verified serving receipt, Worker-first routing, directory and retained rollback bindings.
- Clean install and audit passed with zero findings, 37 infrastructure and 43 game checks passed. TypeScript and build passed. Disposable 120-frame bedroom baseline on Windows, load to ready and pointer to menu frame in ms. Chrome 118.0 FPS, median 8.3, p95 8.4, heap 79.4 MB, load 4273, input 102. Simulated tablet WebKit 20.2 FPS, median 34, p95 84, load 1689, input 35. Physical iPad unmeasured.
- Next establish permanent traceability, verify compatible rollback and implement the expansion. No candidate approval or signed-in live test yet.
- Dashboard · 0/185 recipes, 0/12 upgrades, 0/18 materials verified. Inventory, zombie behavior, expansion performance, saves, independent review and main integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:40:30 -05:00 · Test permanent execution and interface standards

- C02 and C06 on codex/crafting-185-v2 at 8d4a8bf. Added the seven lifecycle states, evidence columns, resumption and escalation rules and natural action placement guidance. The old exact header test rejected five additional columns. Extended the expected header and status assertions while retaining every previous field. Governance retest 3/3 passed, diff check clean.
- Independent governance review requested. No new performance measurement or account or save test for this documentation change. Next verify inheritance and continue recovery and gameplay work.
- Dashboard · 0/185 recipes, 0/12 upgrades, 0/18 materials verified. Inventory, zombie behavior, expansion performance, saves, independent review and main integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:41:31 -05:00 · Verify inherited governance on main after PR 11

- Separate governance review APPROVED 8d4a8bf. Verified five permitted files, clean merge and secret scan. Main 457508d tree identical to reviewed candidate. Fast-forwarded codex/crafting-185-v2 and reran governance 3/3 passing. C02 inheritance verified, C06 guidance in force. Runtime gates remain open.
- No new defects, FPS, login or save changes. Next test crafting transactions and recovery against the prior reader.
- Dashboard · 0/185 recipes, 0/12 upgrades, 0/18 materials verified. Inventory, zombie behavior, expansion performance, saves, independent review and main integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:45:30 -05:00 · Exercise all crafting transactions with disposable state

- C04–05, C08 and C15 partial on codex/crafting-185-v2 at 3b87ca1. Pinned private build inputs, compared all original records, validated costs and gates at completion, attached upgrades by station and fixed unreachable new furniture carry code. Added ten link and capacity logic plus versioned rollback projection. Previous builds receive uncharged unfinished jobs as idle.
- TypeScript passed. Initially 187/188 tests passed, corrected tenth-link fixture from ninth item to tenth. Retest 188/188 including all order transactions, twelve upgrade transitions, cancellation, reload and synthetic continuity. No new FPS sample. Still need effects, menus, world, prior-client and full browser verification.
- Dashboard · 185/185 order tests and 12/12 upgrade transactions passed. Final functional acceptance still 0/185, 0/12 UI upgrades, 0/18 materials. Inventory and saves partial. Zombie, performance, candidate review and main integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:49:59 -05:00 · Check the Forge example and ten-slot controls across engines

- C04–06 and C08 in progress, codex/crafting-185-v2 8708d6b. Added station actions, levels, equipment, bag links, effects and touch layout. Chrome, Edge and simulated tablet WebKit passed the synthetic forge fixture. Verified disabled Anvil with 8 scrap and 2 stone, successful upgrade after supplying the missing stone and restoration after reload. Reassigned axe by touch and selected it with key 0. Improved shortcut contrast after screenshot review. Other equipment effects and icons remain incomplete.
- Full local run 37 + 231 passed. TypeScript and build passed with large chunk warning. Concurrent test load, bedroom Chrome 117.1 FPS p95 8.5 ms, simulated WebKit 18.5 FPS p95 94 ms. Repeat under controlled load. Physical iPad unmeasured. No live login checks. Next gathering routes, defenses and population.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 0/18 materials. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:51:40 -05:00 · Replay gathering routes for all eighteen materials

- C07 on codex/crafting-185-v2 1e0ce97. Tested 51 distinct nodes from nearby stops using actual navigation, interaction, saved depletion and dawn replenishment. At least two sites per material. Dependency closure starting without tools reaches all orders. Both focused tests and TypeScript passed. This closure checks dependencies only. Complete gameplay progression, hostile traversal and browser visuals remain open.
- No new defects, login checks or FPS sample. Next integrate population, pursuit and scheduled waves, then repeat routes.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:53:26 -05:00 · Record four regressions after population integration

- C09–13 local pass based on 1e0ce97. Replaced five patrols with streamed groups, capped motion, last observations and scheduled reserves. Infrastructure 37/37, gameplay 229/233. Added attackers entered two isolated fixtures, the old six-enemy victory left reserves, and five wave-dependent reference hashes changed. Earlier checkpoints still match.
- Next isolate fixed-count scenarios, test the full twelve-enemy victory and retain separate legacy replay evidence. No new FPS, account or save acceptance.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 14:55:47 -05:00 · Retest expanding waves, pursuit and persistent group ownership

- C09–13 codex/crafting-185-v2 384242a. Isolated the one and three attacker fixtures and lone patrol from reserves. Updated the solo victory fixture to defeat both groups and assert the additional gold. Legacy replay passed separately on f882b13. Kept first two lane hashes and pinned the five wave-dependent checkpoints to the new reserve, spawn IDs and movement. Both styles and a reload reproduce the candidate.
- 37 infrastructure and 244 game tests passed. Exercised wave sizes through Night 21, credit once, 5 second crafting death and 10 second protection, last seen search, active speed bounds and zone counts. Open risks include distant movement, deployment compatibility, device performance and advanced effects. No new FPS or live login measurement. Browser suite in progress.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:00:10 -05:00 · Exercise login fixtures, prior reader and browser controls

- C08 and C15–16 at 384242a. Chrome family walkthrough, Chromium preview, stairs and zoom passed. Interface assertion rejected quantity text inside one-word buttons. Next separate numeric badges from action labels and repeat responsive checks.
- Normal and isolated verification mode passed locally in Chromium and Windows WebKit, including managed setup, remembered login, player separation, recovery and Google fixtures. Normal WebKit timed out under concurrent load then passed isolated with original timeout. Prior reader f882b13 round trips passed on both slots after fixing Windows import URLs and supplying missing fiber in the synthetic fixture. No real sessions. Independent continuity review requested, no new FPS measurement.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:02:45 -05:00 · Block release on independent save continuity findings

- Interim C15 review of 384242a requires changes. Prior client could refund an unplaced item as a table and regrow salvage early. Two rollback writes could disconnect backup metadata. Correct the projection, match both metadata generations and retest recovery before approval.
- C08 width test failed for 320 px. Ten 48 px targets exceed the viewport. Requested owner decision for narrow layouts. Music reload passed. No new performance or authentication result. No live writes.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:06:03 -05:00 · Rehearse two rollback writes and recover both save generations

- C15 on codex/crafting-185-v2 9612589. Fixed pending placement projection, backup metadata matching, storage reconciliation, supply deadlines, interrupted undo and repair occupancy. Actual f882b13 storage code wrote two revisions after rollback in each disposable world. Chromium and WebKit recovered both current and backup with the intervening gold, correct station refund and stored gear in each slot. Focused checks 190/190 passed including undo and repair blocking. Renewed approval outstanding.
- Added device reactions and storage. Numeric badges now separate from action labels. Full Chrome interface passed. Narrow-screen fallback is exploratory pending owner direction. Forest, names and corrected travel harness passed. Moved copied travel fixture lookup back to the game directory after a missing-file failure. No new FPS or live account check. Next test devices and fix remaining effects.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:09:12 -05:00 · Reopen rollback review for armchair and undo cases

- C15 independent recheck on 9612589 confirmed targeted fixes but reproduced old-client rejection of an occupied armchair and double refund through toggle, cancellation and undo. Keep release blocked until both are fixed, retested and reviewed. No live data touched.
- Full simulated WebKit interface passed. Controls at 320 px still found an obstructed sprint action. Moved side controls and checked actual centers at five widths without overlap. Repeat the full route. Discarded the first multi-scene Chrome measurement because the camera stayed on the bedroom. Added a camera-position check.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:11:11 -05:00 · Replay rollback with occupied furniture and duplicate refund attempts

- C15 codex/crafting-185-v2 7899845. Legacy views release armchair ownership and hide pending undo while current clients retain both. Invalidated undo after refund. 191/191 focused tests passed including the reported double-cancel sequence. Prior browser writer test passed all four slot and revision combinations on Chromium and WebKit including seated rollback. Authentication unchanged.
- C08 adjusted phone placement after sprint and practice hit tests. All five isolated viewport center checks passed. C14 early 100-frame route, before → after FPS for simulated tablet WebKit at settled 704 × 528. School 29 → 28, Library 28 → 28, Forest 26 → 28, street 26 → 31, wave 24 → 29. Candidate Chrome 118–120 FPS. Not sustained acceptance. Continue device effects, performance experiments and review.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 1/12 browser upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:14:00 -05:00 · Check both upgrade buttons per station level transition and profile simulation

- C05 and C14 on codex/crafting-185-v2 through 7aeb5d5. Verified one contextual button at each applicable level, automatic application and reload for all twelve changes, then Fully Upgraded without a button. Chrome fixture placed each station and supplied materials. Full production chain still pending.
- 37 + 247 tests and TypeScript passed. Twenty active enemies over 1200 ticks per scene. Average 0.109–0.286 ms before, 0.130–0.288 ms after separating walkers and bounding path searches. Windows WebKit bedroom control at buffer widths 704, 512, 409, 704 measured 32.3, 34.2, 32.9, 31.9 FPS. Limited only the lowest automatic tier. Repeating multi-scene measurements. No new live identity or save checks.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 12/12 Chrome fixture upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:17:23 -05:00 · Exercise ordinary output interactions and five viewport layouts

- C04–08 and C12 at 0b68794 on codex/crafting-185-v2. Output checks 174/174 including 173 ordinary products and a trap activation after reload. Exercised mesh construction, placement, refund, equipment, ingredient links or consumption as applicable. These tests cannot certify every gameplay effect. Added contextual source hints and safe wave approach checks. Wave and simulation retest 17/17, TypeScript passed.
- Chrome controls passed at 320, 390, 844, 1024 and 1366 widths with provisional two rows below 523. Full Chrome interface passed. Simulated WebKit second pass measured 23 FPS during first bedroom sample, 30–32 at School, Library, Forest, street and defense. No physical measurement or new login verification. Independent candidate review requested.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 12/12 Chrome fixture upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:19:46 -05:00 · Record fresh clone and outstanding behavioral review findings

- Draft PR 12 at 0b68794. Clean GitHub clone reproduced pinned inputs. Clean installation, zero audit findings, TypeScript, build and 37+421 tests passed. Browser review independently confirmed old armchair and refund corrections. Chrome preview passed. No production or development change.
- CHANGES REQUIRED. Reviewer found another refund path involving a destroyed crafted bookcase, incomplete field effects and missing 30-member stress. The menu walkthrough timed out reaching a workbench plan after repeatedly placing the fixture beyond interaction radius. Correct the fixture, repeat and test actual damage, item effects and full drove. Previous performance checkpoint unchanged.
- Dashboard · Order tests 185/185, 12/12 upgrade transactions, 12/12 Chrome fixture upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:23:14 -05:00 · Correct reviewed item effects and interrupted furniture recovery

- codex/crafting-185-v2 · 9d8496a. Review requested changes on 0b68794. Prevented destroyed furniture refunds, separated pending placement and repaired splint, warming, focus, ladder, area attack and device behavior. Expanded active roaming budget for drove tests. Owner approved two rows of five on narrow phones retaining 48px targets. Chrome controls passed five widths.
- 37 + 425 tests passed including 173 output checks. Chrome tap fixture failed on station reach drift, corrected fixture placement and passed 185 actions with supplied materials and accelerated order clocks. WebKit pending. No new timing or live login tests. Next verify progression, stress, compatibility and repeat review.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:24:56 -05:00 · Measure thirty active walkers and WebKit menu coverage

- 9d8496a · all 185 menu actions passed on simulated tablet WebKit with isolated inputs and accelerated clocks. Controlled 100-frame route segments on Chrome stayed at 120 FPS. Windows WebKit simulation at 1024×768 DPR 2 changed from 23/29/28/26/26/24 to 30/37/37/35/36/35 FPS for bedroom, school, library, forest, street and wave respectively. Thirty active walkers at school, library and street versus five before. Bedroom p95 still 66 ms. No physical iPad measurement.
- No new login or recovery checks in this pass. Next test zero-stock progression, attraction, interrupted death, extended stress and rerun release gates.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:27:30 -05:00 · Exercise progression from empty and interrupted death recovery

- PR 12 · 3f02f2d. Staged economy reached every recipe and all six level-three stations from zero XP and zero inventory with only earned surplus. First fixture failed when crafting consumed an earlier input. Rechecked all material needs after each dependency and passed. Geography, time and surplus storage staged separately from route tests.
- Thirty-member drove retained injuries, delayed refill and recovered after unloading. Six death/reload contexts passed plus existing crafting test. Travel here covers a pending route. Added actual raw-water risk and antidote, adjustable reading lamp, screened sight, filter capacity and wave reservations. 471 checks passed (37 + 434) and build passed with bundle size warning. No additional performance or login result. Repeat visual checks and independent review underway.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:29:13 -05:00 · Record cold starts and renewed item review findings

- 3f02f2d · Chrome, Edge and WebKit ten-slot and forge fixtures passed including reload. The cold bedroom sample was 120.0 FPS, p95 8.4 ms, 1,448 ms ready and 76 ms input to menu frame on Chrome. Simulated WebKit reached 23.5 FPS, p95 69 ms, 1,267 ms ready and 24 ms input to menu frame. This shorter cold run missed 30 FPS. Warm route measurements are separate.
- Independent review requires changes for equal-tier effects, temporary health, cup yield, slow and trap differences. No new login results. Next implement corrections and repeat checks. Natural-clock browser defense running.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:34:11 -05:00 · Rehearse rollback through dusk and a dense active wave

- Independent review of 3f02f2d reproduced 32 actors in an old-client save capped at 30. The local correction reserves eight legacy wave places by projecting at most 22 ambient actors to old readers, retaining full candidate order and surplus injuries. New simulation keeps the active drove when a wave starts. Corrected invalid zone anchors and differentiated protective gear, medicine, drink capacity, sword timing and traps.
- Clean isolated copy passed 475 checks and build before adding a legacy capacity case. All 14 progression checks then passed including that case. Chromium and WebKit ran the real earlier client through dusk, active wave and current/backup in both slots. Initial summary still expected four instead of six. Now asserts all six named outcomes, passed twice across engines. No new login tests. Chrome natural 180-second practice reached Day 4 and returned with one bonus at about 120 FPS. Pending WebKit, patch publication, performance and fresh review.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:35:25 -05:00 · Publish the rollback fix and natural clock defense exercise

- bec0f68 on codex/crafting-185-v2 includes both compatibility projections, differentiated effects, station-specific attachments, legacy link and capacity checks and new browser scenarios. WebKit simulation also passed the real-time 180-second defense on 3f02f2d, reaching Day 4 with 18 house gold and one paid record after world switching. Sample windows 34.3–39.5 FPS, worst frame 240 ms. No live accounts involved.
- Approval still outstanding. Rerun exact published build and dense performance checks, verify screens, document unresolved items and resubmit for independent assessment.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:38:11 -05:00 · Verify single-drove load and improve dense touch startup

- f3af988 · a single 30-member school drove with 30 visible actors in four ten-second windows reached 119.9–120.1 FPS Chrome and 32.3–35.3 FPS simulated WebKit. WebKit pointer-to-frame 15–47 ms. Dense touch startup initially missed the simulated device because maxTouchPoints was zero. Coarse pointer fallback with DPR and pixel budget lowered initial buffer width from 1483 to 828 at 1024×768 DPR 2. Full detail recovers with sustained headroom.
- Three 120-frame bedroom samples improved from 23.0–23.5 to 38.0–39.1 FPS, p95 66–69 to 28–30 ms. No physical iPad claims. 37+440 checks and build passed, audit zero. Login repetition and independent re-review pending, rollback fixture rerun scheduled.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:39:37 -05:00 · Confirm local account separation and identify camera-entry defect

- f3af988 · local Worker login suites passed in Chromium and WebKit under normal and verification fixtures, including Google enrollment, backup recovery, managed setup, remembered browser, revocation, account isolation and legacy import. Read-only development inspection matched 5c0b75c0, prior version bindings, Worker-first assets and disabled alternate previews. No hosted family session used.
- Chrome, Edge and WebKit each exercised keyboard, touch and mouse against ten reassigned slots and unlink. All seven viewport widths passed 48px reachability and row counts. Reviewer confirmed dense rollback, zone anchor and item fixes but found in-view first spawns at wide zoom. Approval withheld. Next correct spawn visibility and retest across camera positions. No new timing measurements.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:41:34 -05:00 · Exclude visible wave and roaming entries and verify wide camera views

- 9772de4 · first exploration, arrival and scheduled entry checks passed in Chrome and WebKit for 36 combinations each. Exclude current and destination footprints with silhouette margins. Incoming groups approach from outside the camera. New keyboard, mouse and touch shortcut suite published. All 477 tests and build passed. The 287-file local asset manifest digest begins 62d93df62e93.
- Old and new client rehear­sals repeated on both engines including dense saves and both revisions of both slots. No login changes or new timing. Rerunning gameplay and submitting for exact review.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:43:31 -05:00 · Publish release matrix, player guide and recovery procedure

- 7c208a1 · PR 12 now records C01–C20, practical controls, owner-approved phone layout, performance comparisons and recovery. No runtime change from 9772de4. Reviewed outgoing history, scan clean, confirmed remote commit. No new login, save or performance claims. Browser repetitions continue before final release decision.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:44:44 -05:00 · Reconstruct the reviewed candidate from GitHub and authorized inputs

- b5a3066 on PR 12 merges only chronological log history through 1d1e08d into the candidate. A separate GitHub clone restored 279 private inputs plus v2, verified original recipe coverage, passed clean install, audit, 477 checks and build. All 287 asset hashes reproduce the original manifest 62d93df62e93. No working tree changes in the clone.
- Chromium passed the walkthrough including mid-wave reload, world separation and fallback. WebKit preview passed. Chrome family test passed with event-to-frame samples of 0.8–2 ms. Local authentication code unchanged. Remaining browser runs and exact review in progress.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:45:06 -05:00 · Obtain independent approval for the pinned PR 12 package

- Independent reviewer APPROVED b5a3066704ea35ddc35ac5d13ea5c54947a5de07 for protected integration and authorized development deployment. Both 287-file manifests independently matched 62d93df62e93de55a7c2061edcf4cb8fdb6eeb7204f2285f4ecd44f79ae3b113. Reviewer reran 36 camera cases per engine. No remaining material review findings. Target safeguards and hosted checks remain mandatory.
- Chrome controls repeated at five sizes, no reachability failures. No new login, save or performance claims. Finish remaining repeat checks, pin main tree, reconstruct and reverify before activation.
- Dashboard · 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:49:03 -05:00 · Record browser regression results and investigate geometry count drift

- PR 12 b5a3066 passed Chromium and WebKit previews, Chrome family and controls, interface full on both engines, stairs, travel, forest, music and names. Stair samples 111.2 and 98.9 FPS. Travel simulation crossed 22 columns over 2700 m and reloaded successfully. Managed name fixture read-only controls passed. The five approved private captures are archived outside Git.
- Supplemental Chrome lifetime suite failed at 18 swaps. Renderer geometry count changed from 148 to 149 while textures stayed at seven and scene children at 79. Holding integration for investigation. No new login changes. Next isolate initial streaming versus retained geometry, repeat, review any fixes.
- Dashboard · 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:52:53 -05:00 · Isolate first-view allocations and extend strict memory testing

- 3d7f0dc changes only tests and documentation. Three cold runs reproduced the count drift. Even without swaps, geometry rose from 109 to 112 entering the scene then held. The initial diagnostic assumed a second style had been loaded and was corrected to handle its absence. The cold switching trace reached 152 by switch 18, unchanged through 120.
- Wait for the staged camera and wave before comparing resource counts. Three strict 36-swap runs and the extended strict 120-swap run passed. Seven textures, 79 scene children, 49 listeners and 152 geometries. Heap 11.39 to 12.27 MB, finite observation. Night 18 fixture with six upgraded stations, six other furnishings and 18 defenses repeated at 119.6–120.1 FPS Chrome and 31.2–31.3 simulated WebKit. Previous low 28.6 FPS. Save and login code unchanged. Renew exact review before integration.
- Dashboard · 185/185 order and Chrome menu checks, 12/12 upgrades, 18/18 material route simulations. Inventory and saves partial. Zombie, performance, independent approval and integration pending. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:53:47 -05:00 · Merge exact approved PR 12 and verify main ancestry

- Independent reviewer APPROVED 3d7f0dcac69c3f39692a88d586cf05328b40a024 and the identical 287-file manifest, independently repeating 120 style swaps. Initial GitHub merge state was unknown, so no write then. Rechecked clean status, preserved head branch, merged through GitHub and verified parents 457508d and 3d7f0dc. Main 5898721e8d39c3b07fdb456c24edd04ef1effa07 tree c5307f6c451dc43e5d0ac37639d976993c67d1ea has no difference from the reviewed head.
- Reconstructing main before activation. No new performance, login or recovery claims. No deployment triggered by integration.
- Dashboard · 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integrated through PR 12. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:56:21 -05:00 · Verify rebuilt main, independent clearance and operator dry run

- Main 5898721 reproducibly rebuilt all 287 assets with digest 62d93df62e93. Clean install, zero audit findings, 477 checks, TypeScript, build and all four local login runs passed. Revoked credentials blocked protected tiles as expected. Independent reviewer APPROVED the exact merged main, artifact and private operator controls. No performance change from reviewed tree.
- Profile and live checks confirmed 5c0b75c0 and the retained prior assets. Development-only dry run validated the pinned rollback, unchanged login module, directory, disabled alternate previews and asset guard. Only index HTML and hashed JS and CSS differ. Staging requested, no new traffic confirmed. Owner handles signed-in gameplay as the protected live disposable identity is unavailable.
- Dashboard · 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integrated through PR 12. Development unchanged at 5c0b75c0, prior 72213006. No authentication changes or live save writes.

## 2026-12-19 15:57:46 -05:00 · Verify paired asset staging before switching development traffic

- 5898721 · version 88fe5ff6 staged without traffic. Provider accepted exactly three changed files and the guarded upload receipt. Compared staged runtime, inherited authentication bindings, namespace, route and pinned version 5c0b75c0. No storage or login changes. Main passed repeat Chromium and WebKit login fixtures in both modes. No new performance data.
- 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integrated through PR 12. Staging verified. Activation requested separately. Pending active version confirmation, anonymous and sign-in surface tests and rollback inspection. Physical iPad and hosted signed-in acceptance remain manual.

## 2026-12-19 15:58:29 -05:00 · Confirm development deployment at full traffic

- Guarded development activation completed for 5898721. Verified one active version 88fe5ff6 at 100 percent through the deployment API, matching receipt, player namespace, routing, authentication and runtime safeguards. Existing URL and QR destination retained. No production operations, database writes or family save testing.
- 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integrated through PR 12. Development 88fe5ff6 at 100%, rollback 5c0b75c0. Live signed-in owner checks open. No new performance numbers. Rechecking rollback and live access before finalizing status.

## 2026-12-19 15:59:24 -05:00 · Verify active package, rollback pair and anonymous denial on every path

- 5898721 · independent live postflight matched newest and active development version 88fe5ff6, reviewed package fingerprint, protected route, alternate previews disabled, identity and retained rollback version 5c0b75c0. No traffic reversal performed. Chrome, Edge and WebKit confirmed access challenge, managed words and setup UI, Google challenge and provider frame. Public sign-in modules matched the approved Worker. Only expected unauthorized responses were observed in browser checks.
- 287/287 protected paths returned empty 401 responses anonymously. Old and new sampled paths rejected HEAD, GET and range with retired cookie. Retired endpoint closed and nickname protected. No signed-in live gameplay, session continuity, save writes or hosted timing tested. 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integrated through PR 12. Development 88fe5ff6 at 100%, rollback 5c0b75c0. Live signed-in owner checks open. See private archive and owner checks before claiming physical acceptance.

## 2026-12-19 15:59:49 -05:00 · Verify private evidence archive and record remaining human acceptance

- 5898721 · 223 numbered matrix entries retained privately. Confirmed all seven approved records and five disposable gameplay captures completed in the authorized private archive. No shared link, raw saves or credentials published. Confirmed clean development checkout and remote main. No additional runtime changes or performance measurements.
- 185/185 menu and order tests, 12/12 upgrades, 18/18 materials. Inventory and population local gates passed. Performance simulated, physical iPad open. Save round trips passed. Independent APPROVED. Integrated through PR 12. Development 88fe5ff6 at 100%, rollback 5c0b75c0. Live signed-in owner checks open. Prior client round trips, both local login modes and live gate checks passed. The protected disposable hosted login was unavailable. Remaining acceptance covers actual returning sessions, signed-in gameplay and saved worlds on the hosted origin, child usability and physical iPad performance. No stable tag.

## 2026-12-19 16:38:10 -05:00 · Establish Survivor Journal expansion baseline

- Objective: 30 optional quests, journal and tracker, combat, indoor hearing, 4.8 m/s sprint, 3.0 m/s zombie maximum and layered defenses. Main 5898721, new codex/survivor-journal-defense checkout, prior work and private inputs retained. No open PR. 442 initial granular checklist rows recorded privately; verify each separately. Rewards sum 775.
- Clean installation, 477 baseline checks and production build passed. Cold local Chrome 118.1 FPS, p95 8.4 ms, startup 1362 ms. Simulated WebKit 30.7 FPS, p95 36 ms, startup 1558 ms. Confirmed current development 88fe5ff6 and prior rollback 5c0b75c0, bindings and protection, no cloud writes. Prior save/login tests documented; new expansion tests pending.
- Dashboard: quests 0/30 implemented and verified, journal/tracker, ranged, hearing, sprint, barricades, repairs, wave survivability and performance pending. 0 new criteria verified, 0 sampled, 442 checklist rows outstanding. No review or integration. Next implement movement and hearing then quest and defense integration.

## 2026-12-19 16:46:16 -05:00 · Implement initial chase, journal and defensive simulation

- codex/survivor-journal-defense local candidate. All 20 pressure/archetype chase cases passed at 4.8 m/s, 14.4 m in three seconds with increasing separation. Six additional sprint, sling receipt, hearing and zero ammunition cases passed. First full suite exposed unchanged-reference equality and starter capacity/replay assumptions. Kept reference tables intact, moved approved combat tuning to separate source. Second run 501/503 total checks passed; failures in original replay hash and full-bag grove fixture need reconciliation against changed requirements. TypeScript passed.
- Drafted all 30 quest rows totaling 775 XP, success event receipts, journal and tracker surfaces. Started physical furniture alignment and durability/repair logic. Feature and regression verification incomplete. No login changes and no Cloudflare writes. Active 88fe5ff6, rollback 5c0b75c0. Performance baseline recorded earlier. Next exercise journal and defenses, repair failures and review.

## 2026-12-19 16:52:15 -05:00 · Publish first journal and defense implementation checkpoint

- 86497be pushed and verified. 30 quest definitions, 775 XP, private progress receipts and three-objective tracking. All 60 new focused checks passed (26 chase/hearing/starter/weapon, 34 quest and defense fixture). Chrome, Edge and WebKit walked through bag, bat, sling practice, journal, tracking and reload. Private screenshots captured. Fixed a tracker overlay and low-contrast journal metadata. Existing tests initially failed on new armor and repair targets, starter inventory capacity and legacy projection. Updated fixtures for approved mechanics while preserving invariants. Updated seven canonical digests only after the original baseline replay passed; both visual adapters and reload passed the new replay.
- Last full run before replay refresh 536/537 passed; exact full rerun pending. The new journal quest event routes are partial verification, not 30 full gameplay walkthroughs. Home survivability, complete repair/placement and rollback stress, final timings and review remain. No access changes or deployment. Active development 88fe5ff6, rollback 5c0b75c0. Next expand evidence and resolve findings.

## 2026-12-19 17:01:22 -05:00 · Resolve independent review reproductions and test six scheduled nights

- Review of 86497be CHANGES REQUIRED. Reproduced false aim/cover rewards, legacy undo durability, off-center layer and mallet cost. Corrected and passed four focused defect tests. 30 receipt tests plus four staged actual-action walkthroughs cover all quest objectives alongside the three-browser UI bag/bat/sling route. Gather test uncovered berry identifier mismatch; corrected it. Legacy baseline 5898721 actually wrote and reopened both slots and revisions in Chromium/WebKit through two old-client saves, preserving XP, gold, partial repair, new furnishing and starter receipt. Fixture expected 100 HP before legacy reached it, corrected expected first revision to 95 HP; passed.
- 54 headless survivability scenarios (six scheduled nights x nine preparations) passed completion/population-reserve and reward checks. Night 18 unprepared glass breach 26.45s, reinforced/advanced no breach. Ranged starting fixture 40 HP, zero deaths; repair fixture one death and 20 wood used. Existing six-active wave cap means a passive Night 18 activates six of 50 reserve+active. This remains explicit in evidence.
- First comparison Chrome 118 FPS, WebKit 27.9 FPS vs 30.7 baseline. Reduced repeated tracker/journal work and redundant defense scanning. Phone control overlap discovered, layout revised, rerun pending. No hosted changes, no release approval. Active development 88fe5ff6, rollback 5c0b75c0.

## 2026-12-19 17:12:48 -05:00 · Publish PR 13 and verify expanded automated suite

- cbb8d00, PR 13 draft, sanitized history scan clean and remote branch confirmed. 645 automated checks passed (37+608), production build and dependency audit run. Added 46 actual placement/repair cases across heavy furnishing categories, the three supported openings and exterior defense types, all passed. Added front scheduled lane with counts preserved, roaming investigation at legitimate interior evidence, partial repair and rendered wreckage. Revised 54 wave fixtures passed; reinforced and advanced Night 18 all three openings remain intact. Starting defense ended with 52 minimum HP and no death; ranged fixture 100 HP and no death; partial-repair fixture used 20 wood and suffered one death. Earlier replay and mallet fixture failed due approved new state and cost; retested updated full assertions and both visual adapters.
- All 30 journal details exercised through rendered controls in Chrome and Edge before a stale DOM count assertion on tracker collapse. Corrected waiting for the actual update and repeating. Fixed side controls collision in landscape phone; existing five-width control suite passed. New low-cost walker mesh selected only in automatic lowest quality or Performance; measurement pending. No login or hosted update this pass. Independent review requested. Development remains 88fe5ff6; rollback 5c0b75c0.

## 2026-12-19 17:22:05 -05:00 · Resolve second review and isolate simulated tablet rendering overhead

- cbb8d00 review CHANGES REQUIRED. Fixed incompatible/overlapping exterior installations, orientation-aware repair collision and direct-hit evidence through legitimate barred openings. Three new defect cases passed; all 47 placement cases passed including real walk through an opened front gate and refusal to close an occupied gate. Corrected historical undo, XP notification queue, explicit completion marks, per-world journal selection and mobile scroll. A two-advanced-wave threshold failed when front was left unfortified; corrected the legal openable-gate scenario and rerunning all wave cases. No new auth or hosted writes.
- Alternating baseline/candidate simulation isolated 30–34 versus 27 FPS. 150-frame profiling found simulation tick 0.009–0.045 ms and same 60 calls/138544 triangles. Tracker hidden 35 FPS; compositing layer and opaque color alone did not help. Compact 48px rows without nested button effects restored 35 FPS in a controlled trial. New real tracker retains translucent background, icons, short objectives, count and progress. Three cold repeat samples 34.0, 32.7 and 34.5 FPS, p95 34 ms. Full 30-actor and defense measurements underway. Before next review rerun suite, actual browser details and regressions. No deployment. Development 88fe5ff6 and rollback 5c0b75c0.

## 2026-12-19 17:29:46 -05:00 · Validate journal, reinforcement and tablet checkpoints

- Candidate e6990c6 resolves the second independent review's alignment and occupancy findings, adds usable reinforced gate opening and closing with escape validation, synchronizes pursuit evidence with actual hits, and preserves separate quest reward feedback and per-world tab selection.
- Automated regression 649/649 passed (37 Node and 612 TypeScript tests), including 47 placement checks, 54 survival scenarios and the seven seeded replay checkpoints. Build passed; audit found zero vulnerabilities; outgoing implementation scan reported zero leaks.
- Survival fixtures covered six scheduled nights and nine scenarios each. The unprepared openings breached in roughly 26.45 seconds; the reinforced and advanced cases retained all three opening structures and had no deaths. The first Night 3 starting-weapon fixture survived. Passive defense remains limited to six concurrent attackers; active kills admit reserves. Repair-only fixtures sometimes died, with rewards still once only. These are staged simulation checks.
- All thirty journal details at five sizes pass Chrome, Edge and simulated WebKit. First twelve quests via normal interface and reload pass on all three. Early WebKit route test timed out because startup did not record the initial room before attempting a blocked stair waypoint; fixed the fixture to wait for the first location sample and tap a clear hall point. Browser suite and repeat review are ongoing.
- Compact tracker corrected the measured simulated WebKit compositing overhead. Bedroom results 32.72/34.04/34.47 FPS, p95 34 ms, startup 1439–1493 ms. Four visible 30-zombie drove runs 30.67–31.53 FPS, 231 calls, about 200k triangles; three six-active-attacker runs 30.40–31.26 FPS, 150 calls, about 128k triangles. Physical iPad remains unmeasured.
- Auth and save namespaces/settings unchanged, repeat isolated browser login and rollback runs pending. No live family data used. Independent review requested on e6990c6. Current Cloudflare 88fe5ff6-2f71-48a2-aaa0-2b0c61998952, compatible prior release 5c0b75c0-eb6c-449a-b406-8dcfdd93a796. No merge or deployment of the journal candidate. Remaining work: comprehensive browser regression, complete interface route evidence, exact review, guarded integration and deployment.

## 2026-12-19 17:35:51 -05:00 · Correct wreckage restoration discovered by third review

- Independent reviewer returned CHANGES REQUIRED for e6990c6. Its independent 54/54 placement and defect checks passed; a new scenario showed that repairing destroyed furniture beneath a replacement could restore overlapping belongings. A shared restoration preflight now rejects collision with live furnishings, structures and actors before spending any material or a repair kit; gates retain escape validation.
- New regression places the replacement through the real placement path, confirms both repair methods refuse without consuming supplies, moves the replacement clear and verifies both items survive. Targeted 59/59 passed. Build passed after removing the obsolete occupied-helper import. Also fixed missing repair access after waves end at night.
- Browser preview passed complete Night 3 practice and separate normal world recovery. Google, managed, recovery and shared browser login checks passed in Chromium and simulated WebKit, including isolated verification modes. Some WebKit negative test asset requests were denied 401 as expected after revocation.
- Other browser regression failures identified during concurrent HMR and test runs: travel navigation interrupted, family door damage timing, journal multiword tracker labels flagged by old single-word rule, forest harvest exceeded starter bag capacity after adding the sling. Adjusted applicable assertions and fixture capacity while retaining independent full-bag and durability tests; reruns pending. Full 30-objective interface tour now continues after first 12 from the same new-player world using explicitly staged resource/recipe/enemy fixtures and actual user controls. First six expedition objectives passed on Chrome; stove fixture selection needed correction and rerun is in progress.
- Performance unchanged from previous measured checkpoint pending final confirmation. Authentication and storage identifiers unchanged. Cloudflare remains 88fe5ff6-2f71-48a2-aaa0-2b0c61998952, no deploy or merge of this candidate. Remaining: repeat browser tests, all-quest route, fresh independent approval, compatibility rollback and guarded release.

## 2026-12-19 17:41:25 -05:00 · Complete all 30 objective actions and receive independent implementation approval

- Candidate 152a9477b750ae749c0baab24c6cf7c43492b51b verified 30/30 quest actions and 775 XP after reload in Chrome, Edge and simulated WebKit. The first twelve use ordinary new-player navigation; the subsequent eighteen use staged disposable positions, materials, installed station and encounters with actual rendered buttons and no direct quest-credit modification. All 30 detail screens and five viewport tracker layouts passed.
- Actual previous application -> candidate -> previous -> candidate UI rehearsals passed Edge and simulated WebKit. Both world slots, appearance, mid-stair carry, bookcase placement and durability, sling, earned XP and rollback changes retained. Actual IndexedDB current and backup revisions for both slots passed Chromium and WebKit including two old-application writes and re-upgrade.
- Full automated 650/650 passed, including seven canonical replay checkpoints, 54 survivability scenarios, eight defect tests and all crafting regressions. Clean remote candidate clone restored 279 verified private inputs plus crafting inputs, npm ci, build and audit passed, artifact digest identical to the reviewed local 287-file bundle. No leaks in outgoing commit history.
- Independent reviewer explicitly APPROVED exact 152a9477 implementation after 55/55 independent checks, including the restored-furniture collision fix, and an extra protected spear simulation. Approval requires remaining browser regression completion and accurate staged/physical/live distinction.
- Repeated controls, interface, continuous stairs, travel, forest, music, usernames and preview route passed. Family test now verifies actual observed door damage then stages a worn panel for actual destruction under strengthened HP; rerun passed Chrome. Remaining catalog/station, memory and real-time practice checks are in progress. Test-only change will receive review on final exact integration candidate.
- Simulated performance and earlier review measurements recorded in prior checkpoint. Physical iPad and hosted signed-in test remain pending. No account, directory, authentication configuration or save identifier changes. Cloudflare still 88fe5ff6-2f71-48a2-aaa0-2b0c61998952; compatible prior release 5c0b75c0-eb6c-449a-b406-8dcfdd93a796. No journal merge or deployment yet; remaining final verification, exact integration review, main merge and guarded live deployment.

## 2026-12-19 17:49:30 -05:00 · Complete extended regression and correct notification layout

- Exact integration 02e2c3604e6021081480b0ef45badf16cb3888d6 independently APPROVED; only previous approved code plus docs, test and log history. All 185 actual recipe menu actions passed in Chrome and simulated WebKit; all twelve station upgrades passed both; 36 entry cases each; Chrome 120 art swaps stable 152 geometries, 7 textures, 49 listeners, 366 nodes, approximately 11.9 MB collected heap. Real 180-second practice clock passed desktop and simulated WebKit, one reward, Day 4 and world isolation. Concurrent browser workloads caused WebKit frame-time stalls and FPS dips, so these are functionality runs and not comparable isolated performance samples.
- Family gameplay and preview passed Chrome and simulated WebKit, narrow-phone preview passed. Separate full WebKit layout audit identified header-button labels overflowing by 4–8 pixels on 375 and 390 px phones. Visual review also found generic and XP notices partly covering journal progress, and overlapping rapid gold notifications.
- Fixed compact phone tracker header with vertical label/icon and retained 48px targets. Quest and ordinary notices now sit in the open panel header while active, outside panel content; rapid balance notices aggregate into one readable display, with a direction change reflecting the new amount. Initial Chrome/Edge/WebKit notice tests passed; expanded sign-change test and full interface rerun underway. Candidate source change requires renewed independent review and fresh artifact match before merge. No gameplay, account, save or infrastructure changes in this layout patch.
- Live current release remains 88fe5ff6-2f71-48a2-aaa0-2b0c61998952. Rollback target for upcoming deployment is that same current release. No activation of this expansion. Remaining: exact latest layout and regression runs, repeat isolated tablet performance, final independent approval, fresh main build, guarded deploy and live checks. Physical iPad and live signed-in are still manual acceptance.

## 2026-12-19 17:55:12 -05:00 · Approve exact final layout and complete browser reruns

- Independent reviewer explicitly APPROVED exact candidate 1954e0757085f2657d86ca60ef4b399bd42946b2, including independent fresh Chrome 390x844 and staged 320px tracker geometry, notice pointer behavior, panel reparenting, expiration and balance aggregation. No release-critical finding remains.
- Final layout retests passed Chrome, Edge and simulated WebKit notification tests. Full seven-viewport interface audits passed Chrome and WebKit; all 30 objective actions with documented fixture scope passed each engine again, 775 XP after reload. Full preview route passed after layout changes. Latest automated 650/650 and production build passed, independent clean remote checkout rebuilt all 287 files with identical manifest 72cea07d246664922d63c2d9049cd3038b9a6c6e7cd1d8abadd4a47d43a929df. Outgoing secrets scan found zero leaks.
- Final isolated WebKit bedroom 32.51/33.76/31.81 FPS, p95 35/34/36 ms, startup 1447/1409/1596 ms. Four visible 30-zombie drove runs 29.06–31.29 FPS, p95 38–43 ms; three six-active defense samples 30.56–31.68 FPS, p95 37–39 ms. First extended isolated practice clock samples 32.76–33.51 FPS with maximum frame 42–43 ms; longer sample still running. Physical iPad acceptance remains pending.
- PR 13 marked ready; verified exact head, main base and clean mergeability. Main and Cloudflare remain prior release while final isolated performance gate completes. No changes to infrastructure/authentication or storage modules. Active development version 88fe5ff6-2f71-48a2-aaa0-2b0c61998952 is the upcoming rollback version. Next: final performance results, guarded merge, fresh main checkout/build/test, exact deployment review and live access checks.

## 2026-12-19 17:58:26 -05:00 · Merge independently approved journal expansion to main

- Final isolated real 180-second WebKit defense passed: 32.76–34.20 FPS across nine intervals, worst frame 51 ms, one reward, Day 4 and personal/practice isolation. Supplemental isolated verification exercised all seven hearing sources with actual movement/chop/melee/window/construction actions and near/far boundaries; indoor protection passed. Twenty three-second chases all measured player 4.8 m/s at 25/50/75/100% joystick pressure; maximum zombie archetype speeds 0.9/1.4/1.4/2.6/3.0 m/s; separation increased 6.75–12.38 m.
- PR #13 independently approved exact head 1954e0757085f2657d86ca60ef4b399bd42946b2, verified clean mergeable, merged through GitHub at a05905bcda6484bacb93e1250f7576a187d524b9. Remote main confirmed. Fresh main clone verified exact identical tree; restored 279 authorized private inputs and verified crafting inputs, npm ci/build/audit passed. Main tests pending completion. Protected operator adapter prepared privately and new independent deployment review requested.
- Authentication Worker, bindings, save namespaces and origin unchanged by diff. No live data test. Previous Cloudflare 88fe5ff6-2f71-48a2-aaa0-2b0c61998952 remains active and will be pinned as immediate rollback. No candidate activation. Existing site and QR unchanged. Remaining main test, Cloudflare preflight, independent operator review, stage/activation and hosted anonymous checks; signed-in owner and physical iPad acceptance remain manual.

## 2026-12-19 18:01:05 -05:00 · Verify fresh main and independently approve private deployment safeguards

- Fresh remote main a05905bcda6484bacb93e1250f7576a187d524b9 produced exact 287-file manifest from clean npm ci and authorized private inputs. Full 650/650 tests passed (37 + 613), production build and npm audit passed with zero vulnerabilities. The merged tree exactly equals approved 1954e07.
- Independent deployment reviewer approved merged main, exact prior/candidate build and Worker fingerprint, target, player directory, inherited secret bindings and protected route guards. Reviewer required uncertain-activation receipt reconciliation. Added a private read-only provider recovery action, verifies exact prior/candidate, one 100% version, matching directory/runtime, reconciles only matching local outcome and pending receipts, confirms through full live check. Reviewer independently approved the recovery addition and syntax validation, no provider writes.
- Profile and status checks confirmed existing development target, active/newest 88fe5ff6, previous serving asset fingerprint, worker-first assets, alternate previews disabled. Prepared exclusive prior receipt, both build fingerprints and preserved rollback version. Guarded dry-run is underway; no activation yet.
- Owner reported sprinting still felt too slow in currently hosted prior build. The candidate's measured fix is full 4.8 m/s sprint from any intentional joystick input, vs 3.0 m/s maximum zombie; separation increases 6.75 m in three seconds even fastest pursuit. The user's physical acceptance will be needed after activation. No gameplay scope change beyond approved speed specification.

## 2026-12-19 18:03:21 -05:00 · Stage exact journal Worker and assets without traffic

- Guarded dry-run confirmed pinned prior release 88fe5ff6-2f71-48a2-aaa0-2b0c61998952 and protected development routing. The exact candidate a05905bcda6484bacb93e1250f7576a187d524b9 was staged as Cloudflare version b1484e2b-9937-4cb9-8c90-3085bdb5495a. Provider asset manifest accepted three changed files only; guarded uploads completed; candidate staging and version receipt confirmed without traffic.
- Staged and prior Worker runtime policy, same player directory and inherited authentication binding names independently checked. The old version remains active at this checkpoint; no change to accounts, saves, production, the URL, or alternate preview routes.
- Local release gates passed, main artifact identical to independently approved candidate, 650/650 tests and all applicable browser/isolated performance checks. Next: perform separately guarded activation, verify provider and anonymous hosted routes, keep prior application version as rollback. Owner physical sprint/live signed-in acceptance remains pending.

## 2026-12-19 18:05:32 -05:00 · Activate and verify Survivor Journal development release

- Guarded activation of exact merged main a05905bcda6484bacb93e1250f7576a187d524b9 completed. Cloudflare version b1484e2b-9937-4cb9-8c90-3085bdb5495a now serves 100% traffic at the existing private development URL. Postflight exact target/profile, Worker-first assets, newest plus active version, paired asset fingerprint, same PlayerDirectory and inherited login binding names confirmed. Rollback compatibility and provider prior version 88fe5ff6-2f71-48a2-aaa0-2b0c61998952 reverified read-only. No production or paid resource changes.
- Live Chrome, Edge and simulated WebKit sign-in pages passed: anonymous 401, managed words and setup interface, Google challenge/profile and provider iframe. Authentication script hashes match approved unchanged Worker. Retired family-cookie and endpoint, unsigned nickname access and sampled old/new GET/HEAD/range requests rejected. All 287/287 current protected game path GETs denied anonymous content. Browser origin and QR destination unchanged.
- Hosted signed-in gameplay and live remembered-session/save continuity require owner verification because a suitable disposable protected live account is unavailable. Local actual two-client login, player separation, backup and old/new/old/new UI rehearsals passed. No actual family world or credential modified for testing. Candidate live provider and anonymous access checks verified; no critical regression observed, no rollback triggered.
- Full 650 automated checks and browser suites, all 30 journal actions with 775 XP, 185 crafting UI actions, 12 upgrades, six-night staged defense and final isolated sustained simulated WebKit performance recorded in prior checkpoints. Physical iPad performance and sprint feel remain manual acceptance. Owner informed same URL is active. Main code commit fixed; final documentation and evidence record update pending.

## 2026-12-19 19:10 local · Milestone A shared-world checkpoint

- Owner authorized multiplayer in Milestone A. Candidate implements opt-in shared rooms, one authoritative clock, authenticated WebSockets, independent player progression, QR enrollment and custom usernames, membership and role controls, current town streaming and shared survival systems. The progress record branch contains earlier dated checkpoints and the interim review.
- Local Chrome and simulated WebKit initially verified four authenticated clients and three QR enrollments, remote movement and reconnect. Chrome later passed explicit personal copy, virtual joystick, appearance, stairs, shared harvesting/crafting/storage, owner-offline operation, invited account continuity across disable/re-enable, live custom username change and membership removal. The expanded walkthrough identified a second stair route defect; dynamic collision now stops newly placed obstructions while retaining original legal route tolerances. Focused regression verified four distinct safe spawns and four successful stairs. Simulated WebKit extended rerun pending.
- 663 prior automated checks passed. New shared-crafting suite verified 185 individual recipe/upgrade actions and simultaneous station purchase conservation (186/186). Latest identity focused suite 17/17 and shared mechanics suite 11/11 passed. The final exact full suite and all browsers must be repeated before integration. Existing test worlds and real family saves remain untouched.
- Local 3-second Chrome samples approximately 120 FPS solo and four active clients. Simulated Windows WebKit 42.4 FPS solo, 33.9–34.2 FPS with four idle clients. Local server stress (three runs each) verified 96 active district zombies with 0.57–0.63 ms simulation p50 and 1.16–1.49 ms p95; serialization p50 3.22–3.42 ms. Home four-client median payload throughput fell from 15.9 to 7.8 KB/s/client after unchanged-presence omission; further field-delta measurement pending. Physical iPad and provider performance remain unverified.
- The previous development release remains b1484e2b-9937-4cb9-8c90-3085bdb5495a. Compatible rollback rehearsal disabled room ingress, preserved invited player identity and restored the same room after re-upgrade locally. The provider namespace lifecycle and compatible rollback versions need fresh independent approval and verification. No deployment or main merge. See the [acceptance dashboard](docs/playtesting/shared-worlds.md) and [runtime architecture](docs/architecture/shared-room-runtime.md).

## 2026-12-19 19:30 local · Multiplayer independent-review corrections

- Clean install and dependency audit succeeded with zero findings. Prior exact candidate passed 853 automated checks (41 Node, 812 game). Four-player Chrome full Night 3 browser scenario passed: 25 scaled wave at start, 24 defeated, 180.9 seconds, one paid wave, shared structural damage and coordinated Day 4. Expanded Chrome UI gathering, crafting, transfer, wardrobe, usernames, role grant/removal and reconnect passed. Current final security fixes require repeat full checks.
- Independent review withheld approval on 7592cee. Corrected unacknowledged invitation receipt replay after rotation/logout/all-device signout/pass replacement/disconnect; added current words and browser proof validation and transactional sealed receipt invalidation. Corrected inherited malicious key validation, invalid furniture ownership claim, placed mat attribution, safely deferred restoration of disconnected furniture while its original spot is occupied, and disabled-room socket containment. Focused 22 identity tests and 202 shared mechanics, persistence and crafting tests passed. Added exact shared namespace and mode guard checks, which passed.
- Reduced SQL write volume using a checked head and bounded per-player command journal on actions, with six rolling confirmed checkpoints. Added private operator durable mutation intents, exact prior directory receipt pin, interrupted-operation reconciliation, pre-enrollment rollback and compatible re-enable path. Verified Cloudflare account in authenticated dashboard as Workers Free; billing API read was denied, so private proof records exact pinned account and current plan. No paid service changes.
- Created one disposable managed test profile through existing authorized manager interface and verified it signed in on the still-serving site in an isolated browser. Existing family account credentials, sessions, worlds and progression remain untouched. Deployment version remains b1484e2b-9937-4cb9-8c90-3085bdb5495a. No multiplayer infrastructure active, main unchanged. Fresh exact independent review and all final browser and provider release checks remain outstanding.

## 2026-12-19 19:46 local · Shared play and final verification pass

- Clean corrected candidate passed 862/862 automated checks and zero dependency audit findings. Expanded Chrome, Edge and simulated Windows WebKit four-player routes passed actual QR enrollment, remote movement/wardrobe, inventory gathering, crafting, shared storage transfer, bookcase carry/placement, personal copy/return, role grant and revocation, live username update, reconnect and compatible disable/re-enable. Short local four-client FPS samples: Chrome approximately 101, Edge 101, simulated WebKit 36.0–36.4. Physical iPad performance remains an owner device acceptance item.
- Corrected shared quest cache to be per player and track client XP projection changes; added independent two-player quest receipt, personal discovery/travel restriction and shared regrowth tests. Coalesced continuous ambient damage checkpoints while preserving immediate durable rewards, inventories, crafts, deaths, discoveries, phase changes and command receipts. Improved reactive inventory/storage panels and strict rejection of forged actor fields; extended actual browser evidence for another account accepting an invitation and unauthorized socket rejection.
- Standalone private recovery package matched the independently reviewed operator and its read-only status check confirmed the unchanged active release. The rollout design reviewer explicitly APPROVED the operator design subject to exact artifact fingerprints and candidate acceptance. No Cloudflare mutation or main merge at that checkpoint. Existing hosted version and previously created disposable managed login remained available. See the following release checkpoint for final results.

## 2026-12-19 20:18 Eastern · Shared-world development activation and hosted verification

- The exact final candidate `ed93567` passed clean dependency installation, zero audit findings, TypeScript and production build, 865/865 automated checks (47 Node and 818 game). All four original Chrome/WebKit login modes passed. Exact local four-browser gameplay passed in Chrome, Edge and simulated Windows WebKit, including QR decoding and enrollment, actual resource harvesting, crafting, shared storage, bookcase barricade, membership, roles, rename, recovery, and anonymous/nonmember socket denial. Four-player Chrome natural Night 3 defense included trap, repair, one paid wave and coordinated Day 4. Independent source and rollout reviewers explicitly APPROVED the exact tree and artifacts. PR #15 merged to `d63f08fc22a3c626c2924bb79c88c65372e7de09`; fresh private inputs, clean build and 865 checks reproduced and asset/Worker fingerprints matched.
- Cloudflare rejected the initial staged lifecycle migration (HTTP 400/10211); guarded reconciliation established no staged version or live change. Corrected the private operator to atomic add-only foundation activation, normalized persisted undefined keys, and obtained fresh independent approval after both corrections. Standalone recovery package matches the approved guarded operator. Foundation `90d7c229-8536-469f-8112-460d1909090e`, guest-aware disabled fallback `42abae99-038f-4152-8de5-69f7f656907d`, enabled candidate `4d0411b3-1566-4a80-8a5c-8c78f8103fe8` each verified. Original directory, secrets, host, asset gate, Free plan and separate room binding preserved. No production, billing or unrelated resource changes.
- Site currently serves the enabled candidate at the unchanged URL. 288/288 unauthenticated protected paths denied; actual preexisting manager session and disposable managed identity/personal world survived all stages. The disposable shared-world owner and three new invited guests played together; four names and four online players captured privately; remote keyboard movement synchronized. Host and separate invited guest returned to personal world and reentered the same persistent shared room after reload. Guest remembered three-word login recovered the original immutable identity after sign-out. A reserved username was correctly refused; the synthetic test name was corrected. The browser automation had intermittent Menu locator timeouts after re-entry even though the screenshot showed the visible Menu; direct supported sign-in settings page verified returning login and the host’s actual Menu flow passed. Local QR decode/save passed; hosted in-app QR graphic and copying passed but image download automation unavailable. All isolated guest browser contexts closed; the disposable host returned to personal world, leaving the test room disconnected.
- Performance: Chrome four-player 102.4–103.1 FPS (p95 10.7–10.8 ms), Edge 102.17–102.18 (10.6–10.7 ms), simulated WebKit 34.67–35.04 (32–33 ms). Idle 3.64–4.02 KB/s/client. Live desktop diagnostic read 101 FPS, p95 11 ms (single connected owner). Local four-player dispersed district test verified 96 active zombies, simulation p95 1.31–1.50 ms and wire p95 4.72–5.12 ms across three runs. Free-tier account confirmed current after activation. Newly provisioned SharedRoom dashboard still reports no recent invocations despite confirmed live socket activity; provider metrics are delayed/unverified and sustained account usage needs follow-up. Physical iPad, Chromebook/phone, native share and scan, physical family save acceptance and individual additional browser interaction paths remain open. See the [acceptance dashboard](docs/playtesting/shared-worlds.md) and the [continuous progress record](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md) for evidence and outstanding items. No secrets, real player data, raw evidence or private map/music inputs published.

## 2026-12-19 20:27 Eastern · Additional individual and tablet acceptance

- Exact deployed runtime `d63f08f` tested further through the private loopback fixture: simulated WebKit four-player combat completed natural Night 3 with 25 scaled population, 24 kills, 90 house gold, 182.54 seconds, exactly one paid reward, actual trap and repair, and coordinated Day 4. Two real local browser combat engines now passed. All 185 individual menu actions succeeded through actual standalone UI buttons with isolated materials in Chrome and WebKit; all 12 station upgrades and their saved individual levels passed each engine separately. The original shared simulation tests cover all 185 actions and concurrent upgrade conservation.
- 1024 × 768 DPR2 simulated WebKit touch tablet: movement, controls, suspend/resume, browser restarts preserving existing sweater and corrupt current revision recovery through the actual UI passed. This engine has no Web Audio API; audio and physical-device acceptance remain open. 1366 × 768 Chrome Chromebook-like layout had ten 52 × 52 px hotbar targets in one row and narrow 390 × 844 DPR2 Chrome and WebKit layouts had ten 48 × 48 targets arranged in two rows. Actual menu/map/bag/selection passed. Preliminary layout harness used an authenticated-only control in standalone mode and old shortcut selector assumptions; corrected the harness and reran successfully.
- Release and compatible fallback unchanged at `4d0411b3-1566-4a80-8a5c-8c78f8103fe8` and `42abae99-038f-4152-8de5-69f7f656907d` respectively. No code, deployment, credential, resource or family save change. All current and earlier checks, including 865 automated tests and real hosted multiplayer, remain recorded. Provider dashboard populated after a reporting delay: SharedRoom approximately 1.7k requests and 36.6 GB-seconds, seven client disconnects and zero CPU limit, memory limit, internal or Worker exception outcomes. One test room instance recorded 1,634 requests, p99 wall time 261.9 ms and p99 memory 30.05 MB; SQL storage metric still showed zero bytes, so storage accounting and sustained account consumption cannot yet be verified. Account-wide December 20 usage counters including the directory showed about 2.2k Durable Object requests, 36.8 GB-seconds, 7.97k SQL rows read, and 454 SQL rows written (2.2%, 0.28%, 0.16% and 0.45% of the Free daily limits; includes other account traffic). Physical camera/native share, family acceptance, sustained account usage and outstanding individual combinations remain open.

## 2026-12-20T01:33:43.137Z · Furniture expansion baseline

- Owner authorized furniture, decoration and doorway barricading fixes within Milestone A. Branch from current main 426abd3; runtime d63f08f. Current live version remains 4d0411b3-1566-4a80-8a5c-8c78f8103fe8; prior compatible fallback 42abae99-038f-4152-8de5-69f7f656907d. No provider write.
- Read governance, decisions, architecture, deployment and latest progress. Verified private dependency pins and clean checkout. Existing layout supports two floors, three eligible openings; other houses remain locked. Baseline fixed approach failed the existing cabinet at all three openings; five other ordinary types passed in centered fixtures. No new account/save change. Baseline regression pending. Performance baseline prior exact runtime four-player Chrome 102 FPS and WebKit 35 FPS, not physical iPad. Next: state-safe catalog, placement, actual UI and shared tests. See [matrix](docs/playtesting/furniture-expansion.md).

## 2026-12-20T01:43:39.635Z · Free furniture, safe placement and interim review

- Baseline clean 865/865 passed. Reproduced default cabinet failure at all three original openings with fixed orientation/stance. Initial corrected placement passed both doors, with kitchen requiring alternate stance. Independent interim reviewer reproduced all 18 existing six-heavy-item/opening combinations using command paths and all 88 free catalog variants downstairs (76 applicable upstairs), fixture-level only.
- Implemented additive catalog, 88 distinct illustrated palette/type variants, property placement, wall decoration alignment, removal/storage/restore, damage and repair, existing item/station movement, safe approach, legacy barricade recognition, ownership-aware shared commands and nonrewarding free discard. No item/save schema change; stored furniture sentinel and pending normalization preserve original IDs. Interim review found authority on direct arrival, paused damage, garden pause, stored retrieval and approach blockage risks; correcting these and preserving old replay path.
- Initial test run 960/961 passed (47 Node, 913/914 game), with deterministic replay hashes changed after the opening approach. Do not replace hashes without examining the actual transition. Build succeeded before latest corrections; rerun and compare underway. Current deployment and rollback unchanged. Physical device and browser/UI catalog evidence pending; no account/save testing on real players.

## 2026-12-20T01:57:00.909Z · Furniture catalog and doorway verification

- Actual Chrome and simulated WebKit DPR2 UI each selected and placed all 88 ground-floor options (including garden) and 76 applicable upstairs options, with explicit category/selection, canvas taps, confirmation and real state assertions. Edge actual 22 archetype selection checks passed. Actual cabinet Barricade / Place at front, rear and kitchen window passed each engine. Private screenshots inspected. Exact unit 186/186 plus additional garden/danger regression 187/187 passed; all 18 existing heavy-item/opening combinations now also verify zombies physically remain at the attack stance and damage furniture after door/glass damage. Canonical replay passed unchanged seven previous checkpoints after preserving original valid approach; initial replay discrepancy corrected without replacing hashes. Earlier complete run 1147/1147 (47 Node, 1100 gameplay) passed, newest run underway.
- Old runtime → new furniture → old cancellation and continued play → new runtime and old/new SharedGame archive fixture recovered stored, pending and placed IDs, original appearance, house/personal gold, storage and upgraded station level. No schema/slot/auth changes, no family data. Shared actual initial rug placement synchronized; storage refusal due out-of-range actor exposed usability gap. Added explicit Approach action and distance-correct shared preview, rerunning actual shared lifecycle. WebKit Vite HMR invalidated one test during edits, clean rerun passed. Further individual lifecycle and browser auth checks pending.
- Read-only provider status matched existing enabled 4d0411b3-1566-4a80-8a5c-8c78f8103fe8 and exact paired prior assets. Independent rollout reviewer approved hardened candidate-only operator design, no migrations; exact standalone recovery copy/status verified. Candidate asset fingerprints will be re-reviewed after final tests and integration. No mutation. Chrome shared short sample four actors ~101 FPS while idle, physical hardware acceptance pending. Next: shared actual lifecycle, exact full regression, performance, final review and authorized deployment.

## 2026-12-20T02:05:00Z · Furniture lifecycle and release verification

- Runtime suite passed 1,148/1,148 (47 Node + 1,101 gameplay), final TypeScript and build passed. Actual Chrome and simulated WebKit four-player furniture lifecycle, ownership denial and reconnect passed. Chrome individual 22-type lifecycle, cross-floor upgraded workbench, rotation and reload passed. WebKit completed 22 types before the earlier test rotation assertion was corrected; a concurrent rerun timed out on UI tap, isolated rerun in progress. Garden repair fixed by using player collision rules for player escape.
- Actual Chrome and WebKit 164 individual placements each and all three openings, Edge 22+3 passed. All 88 card labels and touch targets passed desktop, simulated tablet DPR2 and phone visual layout after wrapping correction. Existing browser gameplay QA PASS. Edge login passed; two concurrent login runs hit 15-second browser navigation timeout, rerunning serially. Exact rollback fixture passed isolated old → new → old → new and shared archive recovery.
- Short local shared Chrome ~101 FPS, simulated WebKit ~32 FPS at 1024×768, baseline 102 and 35 respectively; no physical measurement. Room benchmark under concurrent browser workload showed four-actor simulation p95 2.07–8.16ms, with wire p95 92–323ms; rerun without browser contention before drawing conclusions.
- Existing development 4d0411b3-1566-4a80-8a5c-8c78f8103fe8 remains active, exact compatible rollback paired. No provider mutation or real family data changes. Authentication implementation and bindings unchanged. Independent runtime review underway; exact auth and regression results, final integration and guarded deployment pending.

## 2026-12-20T02:06:30Z · Independent review correction

- Independent review reproduced a free fence blocking an exterior bar zombie strike position without occupying the bare window strike position. Fixed placement to reserve bare, future/repaired exterior alignment and existing legacy exterior-layer strike centers using enemy collision boxes. Focused tests 188/188 pass, including six opening/order combinations. Reviewer independently rechecked before, after intact and destroyed exterior bars, then APPROVED updated source subject to exact remaining regression gates.
- Previous current simulation/QA evidence unchanged; full regression and build on correction underway. Serial Chromium and WebKit player login passed; Chromium verification-mode passed; rest underway. Actual desktop, tablet and phone card layout 88/88 passed each. WebKit lifecycle rerun interrupted during edits; repeat after source freeze. Cloudflare unchanged 4d0411b3-1566-4a80-8a5c-8c78f8103fe8, paired rollback preserved. No credentials, data, or storage changes. Older application rollback retains additive free item records, though their custom appearance and barricade classification require re-upgrade.
