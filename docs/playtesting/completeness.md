# Milestone A acceptance reconciliation · 2026-12-26

Integration of #52 with main #55. This is the current index. Earlier matrices are dated evidence only. VERIFIED requires confirmation relevant to that row. Local TESTED does not imply hosted, physical or owner acceptance. Main 1d925be6303dd3266efa4b283e5fb94628abf906 (PR #55). Verified private development 66dafd3a-3577-47bc-82cd-3f1be03b8688. Compatible application rollback 7382ac64-01cb-4f76-8925-480afbc3fa80. Recheck exact guarded target, paired version and bindings before rollback.

| ID | Requirement and evidence | Status and limits |
|---|---|---|
| A01 | [Opening](opening-v2.md), [signals and yard](radio-yard.md). Stationary five-second call, repeat and mid-speech pickup via radio-idle | TESTED stationary call, repeat, silence and pickup through radio-idle on Chrome and Windows WebKit. Same call finished after pickup. Chrome also exercised eleven radio-routes scenarios including stair warning at the approach. |
| A02 | Follow pickup speech with approved hints/clues introduction | BLOCKED separate approved intro unavailable in the two private opening and 02–08 packages and project folder checked. No invented line, substituted cue or empty playback step. Independent changes remain separable. |
| A03 | Individual cues, completion, replay, emergency, independent pickup and reconnect | TESTED Chrome and Windows WebKit broadcast-browser 02–08 including delayed retry, mute, completion, manual replay and reconnect suppression. Chrome four signed local clients completed two pickups, two separate stair warnings and reconnect. WebKit 4-client check remained open. See A12. |
| A04 | [Music](performance.md), [effects](passive-upstairs.md), [cinematic](gameplay-refinements.md) | TESTED actual Chrome Web Audio in combined-audio, dialogue gain reduction on game bus to 0.22 with breach, impact, zombie voice, peak 0.0311 and wave state. Windows WebKit actual media only. Human audibility, balance and device listening remain pending. |
| A05 | [Q01–50 prerequisites, sources and triggers](starter-progression.md), [resource timing](radio-yard.md) | TESTED [50 rows of segmented hands-on control evidence](milestone-controls.md) in each mode, in addition to four fresh/returning simulation routes. Q20/21/37/43/44 explain downstairs proximity after prior work. Four simultaneous enrolled browsers tested for radio separately. No claim of 4 entire campaigns. |
| A06 | [Artwork](item-artwork.md), [panels](compact-menus.md), [markers](storage-station-markers.md) | TESTED 313 private rows reconciled, 303 unique approved IDs aligned to original reviewed cells. Chrome and simulated WebKit each checked 303 mappings in multiple views and rendered equip, remove, placement and carry flows. Four incorrect and six uncertain entries excluded, existing icons retained. Human acceptance of replacements pending. |
| A07 | [Membership and rooms](shared-worlds.md), [independent sign-in](independent-access.md), [recovery](room-recovery.md), [install](multiplayer-install.md) | IN PROGRESS. #51 returning disposable login, slot, membership, reconnect and two-client gameplay verified previously. No new live identity tests. Preserve per-player ownership and revoked access. |
| A08 | [Crafting](crafting-v2.md), [permissions](crafting-permissions.md), [inventory](ui-inventory.md), [survival](survivor-journal.md), [town](town-release.md) | TESTED historical suites plus baseline regression. Later unlimited bag and ordinary member building supersede capacity and separate building grants. No current exhaustive hosted replay. |
| A09 | [Housing](milestone-a-outstanding.md), [furniture](furniture-expansion.md), [stairs](illustrated-stairs.md), [avatar](avatar-creator.md) | TESTED prior four-client addition and navigation evidence. Individual layout and physical-device gaps remain open where linked records lack proof. |
| A10 | [Inputs and clock](mobile-radials-night.md), [controls](family-controls.md), [performance](performance-deployment.md) | TESTED #55 viewport and account inspector retained. See measurements below. Physical performance, gesture and accessibility checks outstanding. |
| A11 | Release, independent review, data preservation and recovery | IN PROGRESS. Full local suites 64 + 1,989 passed, zero failures or skips. Build successful with chunk advisory, audit zero vulnerabilities. Compatible prior artifact reproduced, guarded status matched current deployment. Owner-only inspector, viewport protection, Worker, room protocol, session, schema and save keys unchanged. No migration. Independent approval and activation require separate evidence. |
| A12 | Four signed WebKit listeners, personal cue and warning ownership | BLOCKED. Startup reached 15 s. Retest connected all four but never recorded both completions, including a 45 s wait. Native loopback media error 4 at 0 s. Signed cue fetch returned 200 and a RIFF header, direct and in-memory diagnostic playback failed. Excluded transport experiments. Windows WebKit in the separate local preview played the seven files. That is not a signed four-client pass. |
| A13 | Inspector and gesture protection | TESTED prior #53–55 plus current disposable account change and both-engine previews. No Worker, identity, viewport logic or persistence diff. Check real devices separately. |
| A14 | Review and recovery | IN PROGRESS. First reviewer reproduced a denied second playback that prevented more retries. Retain same-epoch retries after gesture or visibility denial. Chrome and WebKit media regression exercised three denials before real playback and a single receipt. Exact independent re-review required. |

Evidence limitations remain open. Historical matrices do not establish every owner requirement has been verified on the live build.

## Bag performance · Windows, local disposable profile

Three trials each, open gameplay and loaded Bag, three seconds per phase. Frame rate uses animation callback intervals. Bag opening includes image decoding. Run game/qa/milestone-bag.mjs with a local dev port and optional webkit argument. Keep private evidence ignored. No simulation slowdown, item removal, layout redesign or atlas substitution.

| Median | Chrome 1366×768 1x before → after | Windows WebKit 1024×768 2x before → after |
|---|---|---|
| Play FPS | 120.0 → 120.0 | 23.18 → 21.88 |
| Bag FPS | 119.67 → 120.00 | 8.81 → 14.89 |
| Bag p95 frame ms | 8.5 → 8.5 | 151 → 77 |
| Open and decode ms | 175 → 198 | 337 → 308 |

The same three atlases cost 999,478 decoded response bytes. Removing item images alone did little. Reducing compositing and shadow painting in the dense drawer improved the initial three measurements. A second run during other testing produced only 2.88, 8.93, 6.68 Bag FPS with gameplay 2.43, 16.61, 11.05 FPS. First-run outliers and long frames remain; CPU scheduling and frame cost vary. Never infer 30 FPS on an iPad from these tests.

## Remaining acceptance, carried forward

- Human: real speaker/headset intelligibility and approved missing intro media, ten held illustrations and owner visual signoff. No automatic hints intro delivered.
- [Physical, identity and hosted checks](milestone-a-outstanding.md): keep A-OPEN-01/02 active. Run the physical checklist once per actual device. A test fixture is not owner authentication.
- [Session inspector](../../CURRENT-STATE.md) and [viewport](gameplay-viewport.md): retain their exact ownership and navigation protections. Rehearse pre-update disposable saves and reconnect, verify the reviewed active assets and rollback pair before closing release.
- Leave Milestone A open. No Milestone B, live player tests or production actions.

## Candidate regression · 2026-12-26

- Full npm tests twice, 64 and 1,989 successful each run. No skipped tests. TypeScript and production build passed with chunk warning. Audit zero. Chrome and simulated WebKit game preview passed. Both local access verification profiles passed fixture login, recovery and remembered-browser isolation. Four local Chrome clients joined by private invitation, earned separate cues, moved, reconnected, retained player identity and room after compatible application rollback and re-upgrade. Synthetic players only.
- Combined-audio observed actual Chrome voice, impact, break, wave and ducking to 0.22 (peak 0.03032). Simulated Windows WebKit supports these playback tests only for native media, with no Web Audio evidence. No human intelligibility judgment.
- Radio routes in Chrome cover simultaneous actions, early pickup, static, contact, idle, muted, blocked, cleared, pickup, return and emergency. See separate direct control evidence under A05.
- Read-only preflight found the current development version and active receipt in agreement. Local prior assets reproduce the previous application. Free plan verified from dashboard after the subscription endpoint denied access. No deployment. Recheck exact account, permissions, Worker and hostname, asset pair, bindings, operator and rollback before any action. Restore only the compatible previous application if critical regressions occur. Reverify membership, controls and retained progress, never revert player data.
