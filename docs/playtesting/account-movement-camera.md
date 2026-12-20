# Milestone A account management, invitations, movement and camera

Owner approved this expansion on 2026-12-20. Baseline main `e36c51f`, active private development `b038917a-71d8-42e6-abd4-b9ce6cc1f724`, compatible previous housing-aware `caf63c82`. No existing identity, world, storage or configuration may be reset. The prior outstanding matrix remains in force. Use disposable accounts, isolated browser profiles and sanitized evidence.

| ID | Required behavior | Observable individual acceptance and evidence | Status |
| --- | --- | --- | --- |
| A01 | Current governance, ancestry and private baseline | Reviewed latest main, progress, open PRs, operator receipt; clean build/tests and comparable measurements | TESTED |
| A02 | Every verified Google player sees Account → Players | Independent Google and original manager actual account UI; no elevated role | TESTED |
| A03 | Scoped management of invited new players only | Three individually enrolled guests, owner roster, unrelated manager/player denied; no authority from shared role or existing-account invite | TESTED |
| A04 | View managed profiles and starting credentials privately | Own roster, one-time protected receipt/retry/ack; no password in generic profile, URL, QR or storage | TESTED |
| A05 | Generate new password and pass | Replace without ID/save change; old words/approvals/applicable sessions retired atomically; new password and setup pass | TESTED |
| A06 | New-device setup pass | Generate, expire, replace, consume once, reject wrong account and unapproved device | TESTED |
| A07 | Existing permissions preserved | Legacy grant, unrelated child, legacy invited guest, independent Google, manager/host separation; no retroactive grant without consent | TESTED |
| A08 | Account → Invite Player primary flow | One obvious illustrated action; QR encode/decode, copy link, save image, share availability, invited world | TESTED |
| A09 | Invitation metadata and status | Inviter, world, 24-hour expiry, Waiting/Joined/Expired/Revoked; manager sees only own invitations and revoke works | IN PROGRESS |
| A10 | Automatic new-player enrollment | Choose own available username, consent to scoped management, Join, no Google or typed codes, immutable member identity, own personal world | TESTED |
| A11 | Private returning password for invitee | Visible three words, Copy Password, child-friendly guidance, setup pass generated privately, no URL/QR secret | TESTED |
| A12 | Remember choice | Explicit Remember me 30 days, temporary 8h, expired session re-login on approved browser | TESTED |
| A13 | Single-use, capacity, revocation and replay | Preview not consumed; atomic competing seat claims, interruption retry, repeated/expired/revoked link denial | TESTED |
| A14 | Existing-account invite | Sign in then accept, no duplicate identity or new credential authority | TESTED |
| A15 | Managed return | Correct/incorrect words, approved/new browser, expiration, recovery replacement, account isolation | TESTED |
| A16 | Managed Account → Connect Google | Current managed access proof + fresh Google nonce/session confirmation, understandable conflict path | TESTED |
| A17 | Link verified subject in place | Immutable player/alias/slot/membership/progression preserved, old words/session/pass/browser revoked, former manager denied | TESTED |
| A18 | Link conflicts and concurrent operations | Existing subject elsewhere denied, explicit no merge, replay/stale nonce, replaced password, session switch, manager race | IN PROGRESS |
| A19 | Linked independent player can invite and manage | New independent access and scoped invitations with no original-manager authority | TESTED |
| J01 | Standing jump | Actual takeoff elevation, landing, duration and animation | TESTED |
| J02 | Walking jump | Existing speed and camera-relative steering while airborne | TESTED |
| J03 | Running jump | Existing sprint velocity/stamina while airborne | TESTED |
| J04 | Double jump | Second distinct press launches, third/held input denied, landing resets | TESTED |
| J05 | Collision | Individually verify doors, walls, windows, fences, barricades, furniture, ceilings, floor voids and terrain | TESTED |
| J06 | Stairs and floors | Main, lookout, basement, jump at landings, interruption, no illegal elevation; valid landing after save/rollback | TESTED |
| J07 | Jump and Attack right-thumb layout | Touch target and no overlap desktop/tablet/phone/landscape/portrait, joystick and hotbar retained | TESTED |
| J08 | PC Space and attack shortcut | Distinct key press, no repeats, preserved movement/aim/keyboard accessibility | TESTED |
| J09 | Simultaneous inputs | Movement+jump+attack+camera, cancellation/lost touch and orientation | IN PROGRESS |
| J10 | Teaching | Contextual jump/double-jump/camera tips without quest resets or additional rewards | TESTED |
| J11 | Server-authoritative jump | Parameterless validated action, 2/3/4 clients, remote takeoff/double-jump/landing/direction/floor, forged inputs denied | TESTED |
| J12 | Network and room recovery | Duplicate/delayed actions, disconnect/reconnect, persistence/restore, old reader and re-upgrade | IN PROGRESS |
| C01 | Overhead | Existing familiar construction projection and controls | TESTED |
| C02 | Existing angled view | Comparable baseline, preserved recenter and horizontal/zoom controls | TESTED |
| C03 | Lower exploration | Smooth transitions, readable player, no sudden snapping, aiming/picking correct | TESTED |
| C04 | Near-eye third person | Finite camera position, natural projection, visible character, validated ray/picking, no horizon glitch | TESTED |
| C05 | Viewing distance | Overhead existing, angled ~60m, eye ~40m, fog starts ~25–30m, smooth fade, adaptive quality | TESTED |
| C06 | Terrain, streaming and distant detail | Render culling and geometry budget, tree/building detail, shadow distance without simulation/population changes | TESTED |
| C07 | Collision and visibility | Camera obstruction in each room/floor (base/studio/wing/lookout/basement), furniture, walls, ceilings and terrain; smooth recovery | IN PROGRESS |
| C08 | Construction and defensive planning | Overhead placement, ray selection, crafting and defenses remain usable; recenter restores default | TESTED |
| P01 | Comparable browser performance baseline | FPS, median/p95, memory, draws/triangles, input and network for Chrome/Edge/WebKit; physical device status | IN PROGRESS |
| P02 | Normal/exploration camera workloads | Compare all supported angles and repeated transitions, dense forest/town and fully furnished house/basement | NOT STARTED |
| P03 | Combat/waves and simultaneous inputs | Dense zombies, maximum waves, jumps/combat, four-player measurements; authoritative counts unchanged | NOT STARTED |
| P04 | Room budget and streaming | 1–4 players, latency, memory, byte rates, shared tick, free tier | NOT STARTED |
| R01 | Existing catalog/stations/resources | 185 crafting actions, 12 station upgrades, 18 materials, 88 furnishings, barricades/repairs, housing modules | TESTED |
| R02 | Other gameplay | Hotbar/backpacks, 30 quests exact rewards, unlimited ammo, sprint/stamina, zombies/hearing/waves, no-loss death, map/travel, music/controls | TESTED |
| R03 | Protected storage | Same account ID, personal/practice/shared state, previous revisions, permissions and existing origin; old→new→compatible rollback→new | IN PROGRESS |
| R04 | Exhaustive test suites | Clean install, audit, TS/build, all unit/integration/security/browser/performance/QA; correct failures and retest | IN PROGRESS |
| R05 | Independent approvals | Source, build, UI/test/performance, exact candidate and recovery operator | NOT STARTED |
| R06 | Protected main integration | Approved public permitted code only, fresh main checkout and matching artifacts | NOT STARTED |
| R07 | Private development activation | Exact account/environment/Worker/bindings/version/free-plan/receipts, compatible recovery, same URL and QR; no production | NOT STARTED |
| R08 | Actual hosted smoke | Protected assets, returning/managed/Google, invitation redemption & management, shared gameplay, jumps/double jump/camera, disposable save reload | NOT STARTED |
| R09 | Outstanding Milestone A acceptance | Prior matrix, achievable local and hosted checks, physical hardware and external Google separated | NOT STARTED |
| R10 | Durable progress and documentation | Chronological sanitized LOGBOOK, remote progress branch checkpoints, roadmap/changelog, final version and rollback | IN PROGRESS |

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
