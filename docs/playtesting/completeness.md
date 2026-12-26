# Milestone A acceptance reconciliation · 2026-12-26

Current status on 90e7514. Guarded development activation verified at 44360194-aaa7-4033-824d-6eebbf40d433. Current application receipt, target, identity and paired fingerprint agree. Prior 66dafd3a-3577-47bc-82cd-3f1be03b8688 retained as compatible application-only rollback with paired assets. Protected app, intro playback and Skip, touch zoom recovery, Account logout control, Audio, 86 protected files with denied anonymous access, matching bundle, remembered disposable account, memberships and personal save slot checked. No real-player edits. No release-stability claim.

| ID | Requirement and evidence | Status and limits |
|---|---|---|
| A01 | [Opening](opening-v2.md), [signals and yard](radio-yard.md). Stationary five-second call, repeat and mid-speech pickup via radio-idle | TESTED stationary call, repeat, silence and pickup through radio-idle on Chrome and Windows WebKit. Same call finished after pickup. Chrome also exercised eleven radio-routes scenarios including stair warning at the approach. |
| A02 | Follow pickup speech with approved hints/clues introduction | BLOCKED separate approved intro unavailable in the two private opening and 02–08 packages and project folder checked. No invented line, substituted cue or empty playback step. Independent changes remain separable. |
| A03 | Individual cues, completion, replay, emergency, independent pickup and reconnect  TESTED media completion, delayed replay, browser denial and stale reconnect guard. See A12 for the independent concurrent limitation. |
| A04 | [Music](performance.md), [effects](passive-upstairs.md), [cinematic](gameplay-refinements.md) | TESTED actual Chrome Web Audio in combined-audio, dialogue gain reduction on game bus to 0.22 with breach, impact, zombie voice, peak 0.0311 and wave state. Windows WebKit actual media only. Human audibility, balance and device listening remain pending. |
| A05 | [Q01–50 prerequisites, sources and triggers](starter-progression.md), [resource timing](radio-yard.md) | TESTED [50 rows of segmented hands-on control evidence](milestone-controls.md) in each mode, in addition to four fresh/returning simulation routes. Q20/21/37/43/44 explain downstairs proximity after prior work. Four simultaneous enrolled browsers tested for radio separately. No claim of 4 entire campaigns. |
| A06 | [Artwork](item-artwork.md), [panels](compact-menus.md), [markers](storage-station-markers.md) | TESTED 313 private rows reconciled, 303 unique approved IDs aligned to original reviewed cells. Chrome and simulated WebKit each checked 303 mappings in multiple views and rendered equip, remove, placement and carry flows. Four incorrect and six uncertain entries excluded, existing icons retained. Human acceptance of replacements pending. |
| A07 | [Membership and rooms](shared-worlds.md), [independent sign-in](independent-access.md), [recovery](room-recovery.md), [install](multiplayer-install.md)  TESTED synthetic Chrome and Windows WebKit login, isolation, recovery. Chrome four signed simultaneous and membership reconnect locally. Hosted disposable session, existing personal slot and shared membership verified. Interactive owner Google and new concurrent hosted acceptance pending. |
| A08 | [Crafting](crafting-v2.md), [permissions](crafting-permissions.md), [inventory](ui-inventory.md), [survival](survivor-journal.md), [town](town-release.md) | TESTED historical suites plus baseline regression. Later unlimited bag and ordinary member building supersede capacity and separate building grants. No current exhaustive hosted replay. |
| A09 | [Housing](milestone-a-outstanding.md), [furniture](furniture-expansion.md), [stairs](illustrated-stairs.md), [avatar](avatar-creator.md) | TESTED prior four-client addition and navigation evidence. Individual layout and physical-device gaps remain open where linked records lack proof. |
| A10 | [Inputs and clock](mobile-radials-night.md), [controls](family-controls.md), [performance](performance-deployment.md) | TESTED #55 viewport and account inspector retained. See measurements below. Physical performance, gesture and accessibility checks outstanding. |
|| A11 | Development integration | VERIFIED for the development release only. See date and retained application above. No Milestone A stability decision. |
| A11 | Release and guarded application recovery | VERIFIED private development only. Matching retained version and assets, activation and disposable session comparison. No directory restore. Prior retains the same Windows media limitation. |
| A12 | Four signed WebKit listeners, personal cue and warning ownership | BLOCKED. Startup reached 15 s. Retest connected all four but never recorded both completions, including a 45 s wait. Native loopback media error 4 at 0 s. Signed cue fetch returned 200 and a RIFF header, direct and in-memory diagnostic playback failed. Excluded transport experiments. Windows WebKit in the separate local preview played the seven files. That is not a signed four-client pass. |
| A13 | Inspector and gesture protection | TESTED prior #53–55 plus current disposable account change and both-engine previews. No Worker, identity, viewport logic or persistence diff. Check real devices separately. |
| A14 | Independent review | VERIFIED for corrected integration and exact reviewed development artifact. Windows media and physical checks still open. |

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

## Measured follow-up

After other browser jobs ended the same three Windows WebKit Bag trials delivered 18.93, 18.49 and 17.14 FPS. Median p95 frame 74 ms. This demonstrates improvement and retains the slow high-density limitation. Chrome remained about 120 FPS. Between-engine absolute results are not interchangeable.

## Remaining acceptance, carried forward

- Human: real speaker/headset intelligibility and approved missing intro media, ten held illustrations and owner visual signoff. No automatic hints intro delivered.
- [Physical, identity and hosted checks](milestone-a-outstanding.md): keep A-OPEN-01/02 active. Run the physical checklist once per actual device. A test fixture is not owner authentication.
- [Session inspector](../../CURRENT-STATE.md) and [viewport](gameplay-viewport.md): retain their exact ownership and navigation protections. Rehearse pre-update disposable saves and reconnect, verify the reviewed active assets and rollback pair before closing release.
- Leave Milestone A open. No Milestone B, live player tests or production actions.

## Candidate regression · 2026-12-26

- Full npm tests twice, 64 and 1,989 successful each run. No skipped tests. TypeScript and production build passed with chunk warning. Audit zero. Chrome and simulated WebKit game preview passed. Both local access verification profiles passed fixture login, recovery and remembered-browser isolation. Four local Chrome clients joined by private invitation, earned separate cues, moved, reconnected, retained player identity and room after compatible application rollback and re-upgrade. Synthetic players only.
- Combined-audio observed actual Chrome voice, impact, break, wave and ducking to 0.22 (peak 0.03032). Simulated Windows WebKit supports these playback tests only for native media, with no Web Audio evidence. No human intelligibility judgment.
- Radio routes in Chrome cover simultaneous actions, early pickup, static, contact, idle, muted, blocked, cleared, pickup, return and emergency. See separate direct control evidence under A05.
- Read-only preflight found the current development version and active receipt in agreement. Local prior assets reproduce the previous application. Free plan verified from dashboard after the subscription endpoint denied access. Deployment subsequently verified above. Recheck exact account, permissions, Worker and hostname, asset pair, bindings, operator and rollback before any action. Restore only the compatible previous application if critical regressions occur. Reverify membership, controls and retained progress, never revert player data.
