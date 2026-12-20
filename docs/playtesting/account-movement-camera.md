# Milestone A account management, invitations, movement and camera

Owner approved this expansion on 2026-12-20. Baseline main `e36c51f`, active private development `b038917a-71d8-42e6-abd4-b9ce6cc1f724`, compatible previous housing-aware `caf63c82`. No existing identity, world, storage or configuration may be reset. The prior outstanding matrix remains in force. Use disposable accounts, isolated browser profiles and sanitized evidence.

| ID | Required behavior | Observable individual acceptance and evidence | Status |
| --- | --- | --- | --- |
| A01 | Current governance, ancestry and private baseline | Reviewed latest main, progress, open PRs, operator receipt; clean build/tests and comparable measurements | VERIFIED |
| A02 | Every verified Google player sees Account → Players | Independent Google and original manager actual account UI; no elevated role | VERIFIED |
| A03 | Scoped management of invited new players only | Three individually enrolled guests, owner roster, unrelated manager/player denied; no authority from shared role or existing-account invite | TESTED |
| A04 | View managed profiles and starting credentials privately | Own roster, one-time protected receipt/retry/ack; no password in generic profile, URL, QR or storage | TESTED |
| A05 | Generate new password and pass | Replace without ID/save change; old words/approvals/applicable sessions retired atomically; new password and setup pass | VERIFIED |
| A06 | New-device setup pass | Generate, expire, replace, consume once, reject wrong account and unapproved device | VERIFIED |
| A07 | Existing permissions preserved | Legacy grant, unrelated child, legacy invited guest, independent Google, manager/host separation; no retroactive grant without consent | VERIFIED |
| A08 | Account → Invite Player primary flow | One obvious illustrated action; QR encode/decode, copy link, save image, share availability, invited world | VERIFIED |
| A09 | Invitation metadata and status | Inviter, world, 24-hour expiry, Waiting/Joined/Expired/Revoked; manager sees only own invitations and revoke works | TESTED |
| A10 | Automatic new-player enrollment | Choose own available username, consent to scoped management, Join, no Google or typed codes, immutable member identity, own personal world | VERIFIED |
| A11 | Private returning password for invitee | Visible three words, Copy Password, child-friendly guidance, setup pass generated privately, no URL/QR secret | VERIFIED |
| A12 | Remember choice | Explicit Remember me 30 days, temporary 8h, expired session re-login on approved browser | TESTED |
| A13 | Single-use, capacity, revocation and replay | Preview not consumed; atomic competing seat claims, interruption retry, repeated/expired/revoked link denial | VERIFIED |
| A14 | Existing-account invite | Sign in then accept, no duplicate identity or new credential authority | VERIFIED |
| A15 | Managed return | Correct/incorrect words, approved/new browser, expiration, recovery replacement, account isolation | VERIFIED |
| A16 | Managed Account → Connect Google | Current managed access proof + fresh Google nonce/session confirmation, understandable conflict path | TESTED |
| A17 | Link verified subject in place | Immutable player/alias/slot/membership/progression preserved, old words/session/pass/browser revoked, former manager denied | TESTED |
| A18 | Link conflicts and concurrent operations | Existing subject elsewhere denied, explicit no merge, replay/stale nonce, replaced password, session switch, manager race | TESTED |
| A19 | Linked independent player can invite and manage | New independent access and scoped invitations with no original-manager authority | TESTED |
| J01 | Standing jump | Actual takeoff elevation, landing, duration and animation | VERIFIED |
| J02 | Walking jump | Existing speed and camera-relative steering while airborne | VERIFIED |
| J03 | Running jump | Existing sprint velocity/stamina while airborne | VERIFIED |
| J04 | Double jump | Second distinct press launches, third/held input denied, landing resets | VERIFIED |
| J05 | Collision | Individually verify doors, walls, windows, fences, barricades, furniture, ceilings, floor voids and terrain | VERIFIED |
| J06 | Stairs and floors | Main, lookout, basement, jump at landings, interruption, no illegal elevation; valid landing after save/rollback | VERIFIED |
| J07 | Jump and Attack right-thumb layout | Touch target and no overlap desktop/tablet/phone/landscape/portrait, joystick and hotbar retained | VERIFIED |
| J08 | PC Space and attack shortcut | Distinct key press, no repeats, preserved movement/aim/keyboard accessibility | VERIFIED |
| J09 | Simultaneous inputs | Movement+jump+attack+camera, cancellation/lost touch and orientation | VERIFIED |
| J10 | Teaching | Contextual jump/double-jump/camera tips without quest resets or additional rewards | VERIFIED |
| J11 | Server-authoritative jump | Parameterless validated action, 2/3/4 clients, remote takeoff/double-jump/landing/direction/floor, forged inputs denied | VERIFIED |
| J12 | Network and room recovery | Duplicate/delayed actions, disconnect/reconnect, persistence/restore, old reader and re-upgrade | VERIFIED |
| C01 | Overhead | Existing familiar construction projection and controls | VERIFIED |
| C02 | Existing angled view | Comparable baseline, preserved recenter and horizontal/zoom controls | VERIFIED |
| C03 | Lower exploration | Smooth transitions, readable player, no sudden snapping, aiming/picking correct | VERIFIED |
| C04 | Near-eye third person | Finite camera position, natural projection, visible character, validated ray/picking, no horizon glitch | VERIFIED |
| C05 | Viewing distance | Overhead existing, angled ~60m, eye ~40m, fog starts ~25–30m, smooth fade, adaptive quality | VERIFIED |
| C06 | Terrain, streaming and distant detail | Render culling and geometry budget, tree/building detail, shadow distance without simulation/population changes | VERIFIED |
| C07 | Collision and visibility | Camera obstruction in each room/floor (base/studio/wing/lookout/basement), furniture, walls, ceilings and terrain; smooth recovery | VERIFIED |
| C08 | Construction and defensive planning | Overhead placement, ray selection, crafting and defenses remain usable; recenter restores default | VERIFIED |
| P01 | Comparable browser performance baseline | FPS, median/p95, memory, draws/triangles, input and network for Chrome/Edge/WebKit; physical device status | TESTED |
| P02 | Normal/exploration camera workloads | Compare all supported angles and repeated transitions, dense forest/town and fully furnished house/basement | TESTED |
| P03 | Combat/waves and simultaneous inputs | Dense zombies, maximum waves, jumps/combat, four-player measurements; authoritative counts unchanged | TESTED |
| P04 | Room budget and streaming | 1–4 players, latency, memory, byte rates, shared tick, free tier | TESTED |
| R01 | Existing catalog/stations/resources | 185 crafting actions, 12 station upgrades, 18 materials, 88 furnishings, barricades/repairs, housing modules | VERIFIED |
| R02 | Other gameplay | Hotbar/backpacks, 30 quests exact rewards, unlimited ammo, sprint/stamina, zombies/hearing/waves, no-loss death, map/travel, music/controls | VERIFIED |
| R03 | Protected storage | Same account ID, personal/practice/shared state, previous revisions, permissions and existing origin; old→new→compatible rollback→new | VERIFIED |
| R04 | Exhaustive test suites | Clean install, audit, TS/build, all unit/integration/security/browser/performance/QA; correct failures and retest | VERIFIED |
| R05 | Independent approvals | Source, build, UI/test/performance, exact candidate and recovery operator | VERIFIED |
| R06 | Protected main integration | Approved public permitted code only, fresh main checkout and matching artifacts | VERIFIED |
| R07 | Private development activation | Exact account/environment/Worker/bindings/version/free-plan/receipts, compatible recovery, same URL and QR; no production | VERIFIED |
| R08 | Actual hosted smoke | Protected assets, returning/managed/Google, invitation redemption & management, shared gameplay, jumps/double jump/camera, disposable save reload | TESTED |
| R09 | Outstanding Milestone A acceptance | Prior matrix, achievable local and hosted checks, physical hardware and external Google separated | IN PROGRESS |
| R10 | Durable progress and documentation | Chronological sanitized LOGBOOK, remote progress branch checkpoints, roadmap/changelog, final version and rollback | VERIFIED |

## Scope and assumptions

New invited managed accounts explicitly consent to the inviter's limited recovery authority; existing invited guest credentials and membership authority retain their existing protection unless the guest explicitly uses a new account-linking workflow. No broad manager role is conferred to Google players. An existing signed-in recipient joining a world does not delegate account control. All new state is additive and must be demonstrated on a compatible rollback reader. Physical hardware and interactive Google acceptance must be recorded separately.

## 2026-12-20 verified local evidence and remaining gates

- Initial reference reconstruction: clean dependencies, audit 0 vulnerabilities, baseline 1,548/1,548. Account implementation commit b57034f. Independent account review passed 25/25 scoped login checks. Existing and new authentication servers were exercised with isolated simulated Google JWT exchange only.
- Actual four Chromium and simulated WebKit independent browser sessions enrolled three friends, including interrupted redemption, copied credentials (Chromium clipboard), checked scoped roster, replaced credentials, linked one friend in place and kept shared membership. Final Chromium run also checked remote stationary jump age, four actors and double jump.
- Twenty-two focused simulation and camera checks passed; independent reviewer reproduced and verified immutable remote jump snapshots and closed-door multi-waypoint traversal fixes. Chrome actual three simultaneous touch inputs, cancel, held Space, repeated distinct jump, camera drag/recenter and six viewport layouts passed. Seven area fixtures at six camera angles, including camera obstruction, sky selection and legacy spawn-safety footprint. Screenshots kept privately.
- Exact account-aware bridge rehearsal: old game assets with updated authentication/room implementation retained existing identities, accepted one pending managed invitation with consent, exposed starting credentials only to its manager and preserved world access after returning to current assets. Separate actual previous/current save readers accepted normal and practice airborne fixtures, preserved possessions, upgraded house and new gold after rollback/re-upgrade, and read shared archive without changing world/player identity. The older authentication Worker alone is **not compatible** after a managed invitation is issued.
- Prior full candidate check 1,569/1,569, including the existing crafting, furniture, housing, defense, quest and save suites. Latest exact candidate rerun, browser regression and performance comparison remain pending. Physical iPad and live Google interaction remain unverified.
- No provider writes. Active prior release b038917a-71d8-42e6-abd4-b9ce6cc1f724. Recovery must retain new account and room logic, with previously verified game assets. Exact artifact approval and private development deployment remain outstanding.

### Subsequent correction and verification

- Independent visual review found the player obscured by staircase and furniture in three areas. Scope the newer fade material to blocking scenery, retain actor materials and original collision, and ignore fully faded fragments during picking. Latest Chrome and simulated WebKit area screenshots and actual obstruction, sky selection and legacy footprint tests passed before the final picking refinement. Independent reviewer approved corrected screenshots.
- Final full candidate suite passed 1,573/1,573 (50 infrastructure, 1,523 simulation). Chromium exact prior-room/current-auth bridge passed actual pending-invitation redemption, roster navigation and private receipt on the old client, with shared-world identity retained after re-upgrade. This bridge uses `compatible-build.mjs` and the previously verified gameplay room source, so recovery can address both client and authoritative simulation regressions. Previous standalone account Worker remains unsuitable after managed invitations are issued.
- Exact candidate comparison measurements, Edge and remaining browser regression, standalone recovery packaging, fresh integrated build and live verification remain outstanding.

## Comparative performance · 2026-12-20

Each entry is median FPS / median p95 frame interval in milliseconds across three warmed 2.5-second samples. Desktop Chrome used hardware-accelerated RTX 4060 Ti, 1280×768 DPR 1. Windows Playwright WebKit used 1024×768 DPR 2, adaptive internal buffer (typically 512×384), reported Apple GPU by its simulation backend. It is **not** physical iPad Safari. Both previous and current default-angle benchmarks were repeated when the workstation's simulated backend was slower than the initial reference.

| Area | Chrome overhead prior → candidate | Chrome angled prior → candidate | Chrome eye-level candidate | WebKit overhead prior → candidate, same-condition repeat | WebKit angled prior → candidate, same-condition repeat | WebKit eye-level preliminary |
| --- | --- | --- | --- | --- | --- | --- |
| Bedroom | 120.3 / 8 → 120.3 / 8 | 120.3 / 8 → 120.2 / 8 | 119.8 / 8 | 12.6 / 139 → 15.2 / 117 | 13.1 / 167 → 17.5 / 101 | 14.9 / 100 |
| Ground | 119.9 / 8 → 120.4 / 8 | 120.3 / 8 → 119.1 / 8 | 120.2 / 8 | 16.7 / 100 → 19.2 / 124 | 17.8 / 101 → 15.4 / 120 | 13.5 / 112 |
| Cellar | 120.2 / 8 → 120.3 / 8 | 120.2 / 8 → 120.3 / 8 | 118.8 / 8 | 16.8 / 115 → 18.9 / 102 | 14.3 / 108 → 16.0 / 118 | 9.0 / 190 |
| Forest | 120.2 / 8 → 118.4 / 8 | 120.1 / 8 → 118.6 / 8 | 115.1 / 9 | 15.7 / 118 → 18.6 / 79 | 15.8 / 114 → 15.9 / 104 | 13.9 / 113 |
| Night wave | 119.8 / 8 → 114.7 / 11 | 120.3 / 8 → 116.7 / 9 | 107.6 / 17 | 13.8 / 103 → 16.3 / 111 | 14.5 / 113 → 15.6 / 109 | 16.1 / 93 |

Chrome and WebKit forest overhead triangles decreased from 193,090 to 143,056 and 182,706 to 132,670 respectively. Ordinary indoor overhead geometry remained identical at comparable resolution; near-eye view has more visible scenery, accounting for increased draw workload in some areas. Initial simulated reference ranged 17.5–33.7 FPS but repeat previous build also slowed materially (12.6–17.8). Fresh paired repeat under the same workstation load shows candidate similar or faster in most cases. Ground angled pace regressed modestly. Preliminary eye-level WebKit ranged 9.0–16.1 FPS medians and cannot establish the physical 30 FPS target. Physical acceptance remains open. No simulation, population or rewards were reduced to achieve these results.

Independent source and operator approvals were recorded at bc7fc29. The exact final production build and Chrome general preview, Edge touch/camera route and 36 camera/location/wave entry combinations passed. Standalone rollback operator read-only status matched the pinned active version. Existing hosted remembered manager session remained accessible. Isolated test account signed in to the current hosted version and saved a distinct appearance before release. Preserve this disposable world during live bridge/candidate verification.

## Historical browser fixture correction

Both the original controls and family browser scripts failed at the same assertion on the pinned previous implementation and on this candidate. They started a default Moonlight world but assumed the pre-Moonlight bedroom, furniture placement and legacy stair button. Preserve the original assertions by explicitly loading the supported original-house fixture. Seed the separate practice fixture into its empty slot before starting it; do not overwrite a newer house (the existing storage guard correctly rejected an attempted incompatible fixture downgrade). Controls passed actual pinch, legacy placement, reload, interaction, crafting, travel and five viewport target checks. Chrome family walkthrough passed original stair travel, orbit, door attack and destruction, window repair, offline save, practice cancellation/restart, and return to unchanged personal world. Current Moonlight and expanded houses are exercised separately by the motion-camera and existing housing suites. Chrome and WebKit normal and isolated verification login suites passed. No live provider change at this checkpoint.

## Verified development release · 2026-12-20

- PR #23 merged at `19db2837bf8bd639a3bc73163599eed8e86a9166`. Clean exact reconstruction, zero dependency vulnerabilities, TypeScript and production build, 1,573/1,573 automated tests (50 infrastructure, 1,523 gameplay). Independent account, motion and deployment reviewers explicitly approved the exact integration and fingerprints.
- Active development version `25c1dc83-48fc-470b-bb23-896dcc2f47af`, independently verified after hosted smoke. Compatible account-aware rollback `7abe7a24-915f-4bdb-874d-fd0dac460ff7` retained. It preserves current account and consent handling with previous proven authoritative room and client assets. Original pre-expansion `b038917a-71d8-42e6-abd4-b9ce6cc1f724` is historical only after new managed invitations. No namespace, secret, database, production, paid service or origin changes.
- Private site remained protected (288/288 runtime asset requests denied anonymously, world requests denied, root 401, account page 200 no-store). Existing remembered manager session retained the Account panel, current invitation shortcut and existing permission controls. Isolated actual managed test signed in on bridge, saved changed wardrobe and reopened browser, then upgraded to exact signed-in candidate assets and preserved immutable ID, outfit, remembered session, jump/double jump and camera drag/recenter, save and reload.
- Actual separate authenticated hosted browsers using isolated managed host and a new invited test guest: QR decoded to unchanged existing origin and single-use invitation fragment, Google-free enrollment, chosen username, two visible characters, both remote intermediate jump ages and second guest launch observed in real WebSocket presence, both browsers reconnected to same room and same player IDs. No captured page errors. Live guest enrollment here used a managed host explicitly granted permission for the disposable test only. New independent Google-manager delegation and Google ownership linking were proven through real local authenticated browser fixtures with synthetic verified Google claims, not a second human Google account on the hosted site.
- Previous/current normal and practice readers and old shared archive were rehearsed on disposable copies, continued progress after rollback and re-upgrade retained. Account-aware bridge with old server and old assets accepted a new managed invitation and private recovery receipt in actual local browser fixture. Both historical family and controls tests corrected to use isolated pre-Moonlight saves; Chrome/WebKit family and Chrome controls passed.
- Physical iPad performance, touch comfort, genuine new Google identity/link acceptance and broader real-network/extended device observations remain pending. All implementation acceptance statuses are bounded by the evidence listed above. The whole of Milestone A remains subject to the [outstanding requirements](milestone-a-outstanding.md) and no stable tag is warranted.

### Recovery

Use the verified private account-motion standalone recovery copy and its approval receipt. Independently recheck the exact development account, active candidate, bindings, plan and deployment receipts. Run the reviewed operator's `recovery-status` then `rollback:candidate` on the verified candidate only. It restores the compatible bridge version and retains current account directory records and room storage. Verify active version, protected paths, returning identity and save state before any further action. Do not use the historical pre-expansion account Worker as rollback after an invitation has been issued. Exact prior source/build inputs and bridge/candidate receipts are retained privately. No database or browser storage restoration is part of application rollback.