# Shared-world acceptance dashboard

Objective: four authenticated players genuinely interact in a persistent shared world, with private invitations and preserved personal worlds. Statuses are bounded by the evidence recorded below. Raw screenshots, test identities and archives remain private.

| ID | Expected behavior | Status | Actual evidence, defects and remaining verification |
| --- | --- | --- | --- |
| M01 | Governance, latest main and active release | VERIFIED | Approved decision and branch built from main; prior development version independently identified. |
| M02.1 | Authenticated room, four active members, separate actor identities | TESTED | Chrome and simulated WebKit four genuine browser WebSockets using local Worker/DO; local room simulation test. |
| M02.2 | Movement, facing and appearance | TESTED | Chrome direct keyboard, virtual joystick, remote wardrobe and labels; remote floor evidence pending expanded rerun. |
| M02.3 | Reconnect, process recovery, host offline | TESTED | Chrome browser refresh, host returning to personal world and isolated feature-disabled/re-enabled Worker; durable store restart test. |
| M03.1 | New shared world, explicit copy and original preservation | TESTED | New-world QR route passed; Chrome explicit personal copy, original wardrobe retained, unit copy and solo/practice regression. |
| M03.2 | Separate personal, practice and shared choices | TESTED | Solo preview passed on exact loopback checkout; shared Menu return tested; cross-device/re-upgrade local fixture. |
| M04.1 | Independent inventory, equipment, XP, currency | TESTED | Separate four actor snapshots, existing-account isolation, shared storage and kill credit unit tests; more actual UI coverage pending. |
| M04.2 | Resource depletion, regrowth and concurrent gathering | TESTED | Shared three-player gathering unit test; extended Chrome/WebKit actual harvesting and visible shared depletion; regrowth covered by prior solo suite. |
| M04.3 | Shared crafting, storage, construction, stations and upgrades | IN PROGRESS | Browser gathered fiber, crafted thread and stored it. Transfer to second player blocked by stair path defect; focused correction tested, expanded rerun pending. Existing 185 recipes and 12 upgrades still pass solo checks. |
| M04.4 | Shared zombies, damage, structure, traps, house, rewards | IN PROGRESS | Cooperative hit/reward and scaled wave unit tests; complete live browser defense, traps and construction pending. |
| M05.1 | One authoritative clock; empty pause; disconnected voters | TESTED | Shared simulation tests for four players and one clock, owner offline, disconnect and wake. |
| M05.2 | Sleep permission, stale vote and wave restrictions | TESTED | Reproduced and fixed stale voter and wardrobe during wave. Focused regressions pass. |
| M06.1 | Account invite primary location, QR, direct link | TESTED | Three actual QR PNGs decoded in Chrome and WebKit; invited browsers opened same-origin fragment link. |
| M06.2 | Copy link, save PNG, supported native share, expiration and revoke | IN PROGRESS | Controls implemented, expiry and revoke unit tested; clipboard/download and supported native share browser evidence pending. |
| M07.1 | New username and consent; enroll, approve browser, sign in | TESTED | Three actual new guests entered room without Google or manual words/setup; credentials displayed privately; retry and returning words unit tests. |
| M07.2 | Existing-account acceptance, interrupted enrollment, no duplicate | TESTED | Directory fixture tests for same claim retry, existing account, separate inviter and competition. Browser interrupted response test pending. |
| M08.1 | Secure single-use 24h token, world, owner and seat binding | TESTED | Hashed token, encrypted receipt, origin checks, fixture expiry/revoke/replay/capacity tests. |
| M08.2 | Unauthorized actions, forged identities and manager grant | TESTED | Directory manager restriction and unauthorized role/invite/create tests; WebSocket rejects foreign origin and authorization; forged/slow connection browser coverage pending. |
| M09.1 | Custom unique safe names; existing identifiers unchanged | TESTED | Chrome and simulated WebKit existing login suites; case-insensitive duplicate and reserved name tests, immutable account IDs. |
| M09.2 | Remote labels and name changes | IN PROGRESS | Four remote name badges rendered in both engines; live custom rename test added, rerun pending. |
| M10.1 | Members, online status, invite, grant, removal, leave | IN PROGRESS | Directory role/remove/leave tests; actual live role/revoke and returning personal world test added, pending. |
| M10.2 | Individual belongings, authorized construction and ownership transfer | TESTED | Helper denial, item ownership and consent-based transfer tests; concurrent construction via browser pending. |
| M11.1 | Cooperative hit, single reward, wave scaling once | TESTED | Simulation tests verify two players strike one enemy, exactly 10 total gold, 7 personal split and 3 house, wave scaling once. |
| M11.2 | Co-op defense, ranged/melee/traps, repairs, death and respawn | IN PROGRESS | Existing solo suites cover mechanics; multiplayer shared combat browser stress and actual wave completion pending. |
| M12 | Survivor’s Journal and tracker, original 30 quests | TESTED | Contextual journal guidance implemented, server routes inventory inspection/tracking/preferences; original quests untouched; Chrome actual inspection. |
| M13.1 | One–four performance, frame latency, bandwidth, startup | TESTED | Short local Chrome and simulated WebKit browser samples; 3x local server benchmark; not physical iPad or provider. |
| M13.2 | Dense town, four-player combat, memory, free-tier resource budget | IN PROGRESS | District stress benchmark and budget analysis in progress; provider traffic/account use untested. |
| M14.1 | Google and managed auth, credentials, remembered devices | TESTED | All four legacy Chrome/WebKit local login modes passed before latest edits; final reruns pending. Guest-aware disabled mode tested. |
| M14.2 | Personal/practice storage keys, copy/backup, compatible disable/re-enable | TESTED | No existing slot key change; solo preview, isolated SQLite restore and actual guest fixture re-upgrade; real family data untouched. |
| M15 | Every applicable automated/browser/security/regression suite | IN PROGRESS | 663 tests passed at prior checkpoint; additional regression tests and exact build/reruns underway. |
| M16 | Fresh independent approved exact candidate | BLOCKED | Interim reviewer withheld approval. Corrective implementation reviewed by new final reviewer only after evidence. |
| M17 | Verified permitted implementation merged into main | NOT STARTED | Implementation branch only. No unrelated merge. |
| M18 | Compatible guarded Cloudflare rollout and actual signed-in hosted tests | BLOCKED | Namespace lifecycle, exact approved fallback and release gates pending. Live version remains prior release. |
| M19 | Continuous sanitized GitHub record | VERIFIED | Progress record pushed at checkpoints and confirmed remote. No restricted evidence published. |
| M20 | Final release readiness | BLOCKED | Outstanding individual browser, performance, review and deployment verification. |

Current candidate and chronology are tracked in LOGBOOK.md and the `codex/progress-record` branch. No row marked TESTED implies hosted verification.
