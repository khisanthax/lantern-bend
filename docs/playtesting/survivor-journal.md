# Survivor's Journal, combat and home defense expansion

Development candidate. The complete numbered acceptance matrix and raw screenshots, timing samples and disposable save fixtures are private. Integration and deployment require exact independent approval.

| ID | Requirement | Current evidence |
|---|---|---|
| S01 | 30 quest objectives and 775 XP | All 30 receipts, objective counts, rewards and detail pages tested. 27 objectives exercised by successful simulation events, with staged positions where required. The first 12 also passed the player interface and reload on Chrome, Edge and simulated WebKit. The continuation through all 30 rendered controls passed Chrome, including reload at 775 XP; later objectives use prepared locations, materials, station and encounter fixtures. Identical continuation also passed Edge and simulated WebKit, each reloading 30/30 and 775 XP. |
| S02 | Journal and three-objective tracker | All 30 details at five sizes, tracking/collapse and reload exercised. Chrome, Edge and simulated WebKit. Queued quest feedback remains separate from generic action messages. Both occupy the open panel's header while active, avoiding progress-text overlap. Narrow tracker header buttons fit their labels with 48px targets, and rapid balance notices use a single display. |
| S03 | One-time starting sling and unlimited conventional shots | Save receipt, three weapons and interface equipment tests. |
| S04 | Sprint, sight and sound | Twenty simulated chases, diagonal and stationary movement, indoor/outdoor fixtures, direct hit evidence and legitimate pursuit tested. |
| S05 | Population and schedule | All six scheduled wave totals preserved. Wave reserve and activation are separately measured. |
| S06 | Barricading, defense layers, repairs and escape | 47 placement checks and eight defect regressions including gate operation, occupied openings, replacement wreckage and legal exits. 54 survival scenarios over Nights 3–18 verified one reward each; reinforced and advanced cases preserved all three structural openings. |
| S07 | Compatibility and release | 650 automated checks, including the seven deterministic replay checkpoints, passed. TypeScript/production build and dependency audit passed. Edge passed the previous-build to candidate to rollback to candidate actual UI walkthrough, including mid-stair carry, both save slots, appearance, furniture, starter sling and quest receipts. Simulated WebKit passed the same existing-player UI rehearsal. Current and backup revisions in both slots passed Chrome and WebKit through two previous-client writes and re-upgrade. The 185 recipe UI actions, twelve station upgrade actions, family and preview, controls, streaming, forest, music, names, entry and real-time practice tests passed. The 120-swap memory test retained 152 geometries, seven textures, 49 listeners and 366 DOM nodes. Independent reviewer approved 152a947 and integration candidate 02e2c36 after 55/55 checks plus a protected spear fixture. Subsequent layout-only corrections require renewed exact review before integration and deployment. |

The tuning lives in combat.ts, separate from the original reference catalog. Journal receipts use existing persistent XP keys. No identity or shared world-storage changes. The original runtime catalog remains identical to the handoff. Preferences and tracking are optional and per world. On narrow phones the tracker header remains accessible.

## Performance

Windows simulated WebKit, 1024 × 768 CSS pixels at device pixel ratio 2, automatic quality. Baseline bedroom measured 30.7 FPS. Early journal tracker lowered it to 28–29 FPS. Controlled tracker experiments isolated the compositing overhead. Compact translucent tracker rows, with 48 px controls and the same three-objective capacity, restored 32.7–34.5 FPS across three independent runs. The 95th percentile frame time was 34 ms, startup 1.44–1.49 seconds.

Four simulated 30-zombie visible-drove samples achieved 30.7–31.5 FPS, with 231 draw calls and about 200,000 triangles. Three defense samples with six active attackers achieved 30.4–31.3 FPS, with 150 calls and about 128,000 triangles. There is no physical iPad acceptance yet. These timings are specific to the Windows test machine and graphics backend.

## Reproduction

Run the existing suites plus game/qa/journal-combat.spec.ts, journal.spec.ts, journal-play.spec.ts, journal-placement.spec.ts, journal-defects.spec.ts and journal-survival.spec.ts. The isolated browser walkthrough uses game/qa/journal-ui.mjs, journal-details.mjs and journal-home-ui.mjs with chrome, msedge and webkit. Use the isolated Vite server on port 5199, or LB_QA_PORT for the actual isolated port. Pass complete to journal-home-ui.mjs to exercise all 30 quest actions in one disposable profile, with fixture setup explicitly isolated from player actions. Use journal-rollback.mjs with the verified previous game directory for same-origin save and rollback checks, and journal-upgrade-ui.mjs with the previous and candidate local Vite ports for actual UI compatibility. No real family data is required.

The seven replay checkpoints passed equality across both art styles, mid-wave swap and reload. The previous main retains the original checkpoint values.
