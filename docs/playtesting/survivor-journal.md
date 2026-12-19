# Survivor's Journal, combat and home defense expansion

Deployed to the private development website. The complete numbered acceptance matrix, raw screenshots, timing samples and disposable save fixtures are private. The [continuous progress record](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md) contains the chronological evidence.

| ID | Requirement | Current evidence |
|---|---|---|
| S01 | 30 quest objectives and 775 XP | All 30 receipts, objective counts, rewards and detail pages tested. 27 objectives exercised by successful simulation events, with staged positions where required. The first 12 also passed the player interface and reload on Chrome, Edge and simulated WebKit. The continuation through all 30 rendered controls passed Chrome, including reload at 775 XP; later objectives use prepared locations, materials, station and encounter fixtures. Identical continuation also passed Edge and simulated WebKit, each reloading 30/30 and 775 XP. |
| S02 | Journal and three-objective tracker | All 30 details at five sizes, tracking/collapse and reload exercised. Chrome, Edge and simulated WebKit. Queued quest feedback remains separate from generic action messages. Both occupy the open panel's header while active, avoiding progress-text overlap. Narrow tracker header buttons fit their labels with 48px targets, and rapid balance notices use a single display. |
| S03 | One-time starting sling and unlimited conventional shots | Save receipt, three weapons and interface equipment tests. |
| S04 | Sprint, sight and sound | Twenty simulated chases, diagonal and stationary movement, indoor/outdoor fixtures, direct hit evidence and legitimate pursuit tested. |
| S05 | Population and schedule | All six scheduled wave totals preserved. Wave reserve and activation are separately measured. |
| S06 | Barricading, defense layers, repairs and escape | 47 placement checks and eight defect regressions including gate operation, occupied openings, replacement wreckage and legal exits. 54 survival scenarios over Nights 3–18 verified one reward each; reinforced and advanced cases preserved all three structural openings. |
| S07 | Compatibility and release | 650 automated checks, including the seven deterministic replay checkpoints, passed. TypeScript/production build and dependency audit passed. Edge passed the previous-build to candidate to rollback to candidate actual UI walkthrough, including mid-stair carry, both save slots, appearance, furniture, starter sling and quest receipts. Simulated WebKit passed the same existing-player UI rehearsal. Current and backup revisions in both slots passed Chrome and WebKit through two previous-client writes and re-upgrade. The 185 recipe UI actions, twelve station upgrade actions, family and preview, controls, streaming, forest, music, names, entry and real-time practice tests passed. The 120-swap memory test retained 152 geometries, seven textures, 49 listeners and 366 DOM nodes. Independent reviewer approved 152a947, 02e2c36 and exact final layout candidate 1954e07, then reviewed the merged release and guarded operator. Fresh main 650/650 passed. [PR #13](https://github.com/khisanthax/lantern-bend/pull/13) merged the approved source and the hosted development release is active. Signed-in hosted gameplay and physical device acceptance remain open. |

The tuning lives in combat.ts, separate from the original reference catalog. Journal receipts use existing persistent XP keys. No identity or shared world-storage changes. The original runtime catalog remains identical to the handoff. Preferences and tracking are optional and per world. On narrow phones the tracker header remains accessible.

## Performance

Windows simulated WebKit, 1024 × 768 CSS pixels at device pixel ratio 2, automatic quality. Baseline bedroom measured 30.7 FPS. Early journal tracker lowered it to 28–29 FPS. Controlled tracker experiments isolated the compositing overhead. Compact translucent tracker rows, with 48 px controls and the same three-objective capacity, restored 32.7–34.5 FPS across three independent runs. The 95th percentile frame time was 34 ms, startup 1.44–1.49 seconds.

Four simulated 30-zombie visible-drove samples achieved 30.7–31.5 FPS, with 231 draw calls and about 200,000 triangles. Three defense samples with six active attackers achieved 30.4–31.3 FPS, with 150 calls and about 128,000 triangles. There is no physical iPad acceptance yet. These timings are specific to the Windows test machine and graphics backend.

## Reproduction

Run the existing suites plus game/qa/journal-combat.spec.ts, journal.spec.ts, journal-play.spec.ts, journal-placement.spec.ts, journal-defects.spec.ts and journal-survival.spec.ts. The isolated browser walkthrough uses game/qa/journal-ui.mjs, journal-details.mjs and journal-home-ui.mjs with chrome, msedge and webkit. Use the isolated Vite server on port 5199, or LB_QA_PORT for the actual isolated port. Pass complete to journal-home-ui.mjs to exercise all 30 quest actions in one disposable profile, with fixture setup explicitly isolated from player actions. Use journal-rollback.mjs with the verified previous game directory for same-origin save and rollback checks, and journal-upgrade-ui.mjs with the previous and candidate local Vite ports for actual UI compatibility. No real family data is required.

The seven replay checkpoints passed equality across both art styles, mid-wave swap and reload. The previous main retains the original checkpoint values.

## Final development release

- Merged application revision a05905bcda6484bacb93e1250f7576a187d524b9; independently reproduced 287-file bundle.
- Cloudflare development version b1484e2b-9937-4cb9-8c90-3085bdb5495a serving 100%; verified prior compatible rollback 88fe5ff6-2f71-48a2-aaa0-2b0c61998952. Existing URL and QR destination unchanged.
- Google and managed login entry screens verified live Chrome, Edge and simulated WebKit; unchanged login script hashes, all 287 protected game paths denied anonymous content. Same player directory and inherited login binding names verified. Authorized live gameplay awaits owner acceptance; no family account or save data was used in fixtures.
- Final isolated WebKit bedroom 31.81–33.76 FPS, p95 34–36 ms; 30-visible-zombie drove 29.06–31.29 FPS, p95 38–43 ms; six-active-defense 30.56–31.68 FPS, p95 37–39 ms. Isolated full 180-second practice clock 32.76–34.20 FPS, one reward, Day 4 and practice isolation. Physical iPad remains pending.
- Measured actual sprint chases at all four joystick extensions: player 4.8 m/s, zombie archetypes 0.9/1.4/1.4/2.6/3.0 m/s; separation grew 6.75–12.38 m in three seconds. All seven outdoor sound boundaries and actual source calls passed, with indoor protection.
- Compatible application rollback: use the pinned private deployment operator from the verified application revision and the guarded read-only receipt recovery if a traffic transition outcome is uncertain. Reverify target, directory and matching assets before rollback. Never restore, reset or delete player data; see established private deployment runbook.
