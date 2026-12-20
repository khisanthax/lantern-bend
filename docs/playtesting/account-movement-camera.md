# Milestone A account management, invitations, movement and camera

Owner approved this expansion on 2026-12-20. Baseline main `e36c51f`, active private development `b038917a-71d8-42e6-abd4-b9ce6cc1f724`, compatible previous housing-aware `caf63c82`. No existing identity, world, storage or configuration may be reset. The prior outstanding matrix remains in force. Use disposable accounts, isolated browser profiles and sanitized evidence.

| ID | Required behavior | Observable individual acceptance and evidence | Status |
| --- | --- | --- | --- |
| A01 | Current governance, ancestry and private baseline | Reviewed latest main, progress, open PRs, operator receipt; clean build/tests and comparable measurements | IN PROGRESS |
| A02 | Every verified Google player sees Account → Players | Independent Google and original manager actual account UI; no elevated role | NOT STARTED |
| A03 | Scoped management of invited new players only | Three individually enrolled guests, owner roster, unrelated manager/player denied; no authority from shared role or existing-account invite | NOT STARTED |
| A04 | View managed profiles and starting credentials privately | Own roster, one-time protected receipt/retry/ack; no password in generic profile, URL, QR or storage | NOT STARTED |
| A05 | Generate new password and pass | Replace without ID/save change; old words/approvals/applicable sessions retired atomically; new password and setup pass | NOT STARTED |
| A06 | New-device setup pass | Generate, expire, replace, consume once, reject wrong account and unapproved device | NOT STARTED |
| A07 | Existing permissions preserved | Legacy grant, unrelated child, legacy invited guest, independent Google, manager/host separation; no retroactive grant without consent | NOT STARTED |
| A08 | Account → Invite Player primary flow | One obvious illustrated action; QR encode/decode, copy link, save image, share availability, invited world | NOT STARTED |
| A09 | Invitation metadata and status | Inviter, world, 24-hour expiry, Waiting/Joined/Expired/Revoked; manager sees only own invitations and revoke works | NOT STARTED |
| A10 | Automatic new-player enrollment | Choose own available username, consent to scoped management, Join, no Google or typed codes, immutable member identity, own personal world | NOT STARTED |
| A11 | Private returning password for invitee | Visible three words, Copy Password, child-friendly guidance, setup pass generated privately, no URL/QR secret | NOT STARTED |
| A12 | Remember choice | Explicit Remember me 30 days, temporary 8h, expired session re-login on approved browser | NOT STARTED |
| A13 | Single-use, capacity, revocation and replay | Preview not consumed; atomic competing seat claims, interruption retry, repeated/expired/revoked link denial | NOT STARTED |
| A14 | Existing-account invite | Sign in then accept, no duplicate identity or new credential authority | NOT STARTED |
| A15 | Managed return | Correct/incorrect words, approved/new browser, expiration, recovery replacement, account isolation | NOT STARTED |
| A16 | Managed Account → Connect Google | Current managed access proof + fresh Google nonce/session confirmation, understandable conflict path | NOT STARTED |
| A17 | Link verified subject in place | Immutable player/alias/slot/membership/progression preserved, old words/session/pass/browser revoked, former manager denied | NOT STARTED |
| A18 | Link conflicts and concurrent operations | Existing subject elsewhere denied, explicit no merge, replay/stale nonce, replaced password, session switch, manager race | NOT STARTED |
| A19 | Linked independent player can invite and manage | New independent access and scoped invitations with no original-manager authority | NOT STARTED |
| J01 | Standing jump | Actual takeoff elevation, landing, duration and animation | NOT STARTED |
| J02 | Walking jump | Existing speed and camera-relative steering while airborne | NOT STARTED |
| J03 | Running jump | Existing sprint velocity/stamina while airborne | NOT STARTED |
| J04 | Double jump | Second distinct press launches, third/held input denied, landing resets | NOT STARTED |
| J05 | Collision | Individually verify doors, walls, windows, fences, barricades, furniture, ceilings, floor voids and terrain | NOT STARTED |
| J06 | Stairs and floors | Main, lookout, basement, jump at landings, interruption, no illegal elevation; valid landing after save/rollback | NOT STARTED |
| J07 | Jump and Attack right-thumb layout | Touch target and no overlap desktop/tablet/phone/landscape/portrait, joystick and hotbar retained | NOT STARTED |
| J08 | PC Space and attack shortcut | Distinct key press, no repeats, preserved movement/aim/keyboard accessibility | NOT STARTED |
| J09 | Simultaneous inputs | Movement+jump+attack+camera, cancellation/lost touch and orientation | NOT STARTED |
| J10 | Teaching | Contextual jump/double-jump/camera tips without quest resets or additional rewards | NOT STARTED |
| J11 | Server-authoritative jump | Parameterless validated action, 2/3/4 clients, remote takeoff/double-jump/landing/direction/floor, forged inputs denied | NOT STARTED |
| J12 | Network and room recovery | Duplicate/delayed actions, disconnect/reconnect, persistence/restore, old reader and re-upgrade | NOT STARTED |
| C01 | Overhead | Existing familiar construction projection and controls | NOT STARTED |
| C02 | Existing angled view | Comparable baseline, preserved recenter and horizontal/zoom controls | NOT STARTED |
| C03 | Lower exploration | Smooth transitions, readable player, no sudden snapping, aiming/picking correct | NOT STARTED |
| C04 | Near-eye third person | Finite camera position, natural projection, visible character, validated ray/picking, no horizon glitch | NOT STARTED |
| C05 | Viewing distance | Overhead existing, angled ~60m, eye ~40m, fog starts ~25–30m, smooth fade, adaptive quality | NOT STARTED |
| C06 | Terrain, streaming and distant detail | Render culling and geometry budget, tree/building detail, shadow distance without simulation/population changes | NOT STARTED |
| C07 | Collision and visibility | Camera obstruction in each room/floor (base/studio/wing/lookout/basement), furniture, walls, ceilings and terrain; smooth recovery | NOT STARTED |
| C08 | Construction and defensive planning | Overhead placement, ray selection, crafting and defenses remain usable; recenter restores default | NOT STARTED |
| P01 | Comparable browser performance baseline | FPS, median/p95, memory, draws/triangles, input and network for Chrome/Edge/WebKit; physical device status | IN PROGRESS |
| P02 | Normal/exploration camera workloads | Compare all supported angles and repeated transitions, dense forest/town and fully furnished house/basement | NOT STARTED |
| P03 | Combat/waves and simultaneous inputs | Dense zombies, maximum waves, jumps/combat, four-player measurements; authoritative counts unchanged | NOT STARTED |
| P04 | Room budget and streaming | 1–4 players, latency, memory, byte rates, shared tick, free tier | NOT STARTED |
| R01 | Existing catalog/stations/resources | 185 crafting actions, 12 station upgrades, 18 materials, 88 furnishings, barricades/repairs, housing modules | NOT STARTED |
| R02 | Other gameplay | Hotbar/backpacks, 30 quests exact rewards, unlimited ammo, sprint/stamina, zombies/hearing/waves, no-loss death, map/travel, music/controls | NOT STARTED |
| R03 | Protected storage | Same account ID, personal/practice/shared state, previous revisions, permissions and existing origin; old→new→compatible rollback→new | NOT STARTED |
| R04 | Exhaustive test suites | Clean install, audit, TS/build, all unit/integration/security/browser/performance/QA; correct failures and retest | NOT STARTED |
| R05 | Independent approvals | Source, build, UI/test/performance, exact candidate and recovery operator | NOT STARTED |
| R06 | Protected main integration | Approved public permitted code only, fresh main checkout and matching artifacts | NOT STARTED |
| R07 | Private development activation | Exact account/environment/Worker/bindings/version/free-plan/receipts, compatible recovery, same URL and QR; no production | NOT STARTED |
| R08 | Actual hosted smoke | Protected assets, returning/managed/Google, invitation redemption & management, shared gameplay, jumps/double jump/camera, disposable save reload | NOT STARTED |
| R09 | Outstanding Milestone A acceptance | Prior matrix, achievable local and hosted checks, physical hardware and external Google separated | NOT STARTED |
| R10 | Durable progress and documentation | Chronological sanitized LOGBOOK, remote progress branch checkpoints, roadmap/changelog, final version and rollback | IN PROGRESS |

## Scope and assumptions

New invited managed accounts explicitly consent to the inviter's limited recovery authority; existing invited guest credentials and membership authority retain their existing protection unless the guest explicitly uses a new account-linking workflow. No broad manager role is conferred to Google players. An existing signed-in recipient joining a world does not delegate account control. All new state is additive and must be demonstrated on a compatible rollback reader. Physical hardware and interactive Google acceptance must be recorded separately.
