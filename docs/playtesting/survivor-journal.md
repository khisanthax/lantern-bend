# Survivor's Journal, combat and home defense expansion

Development candidate. The complete numbered acceptance matrix and raw screenshots, timing samples and disposable save fixtures are private. Integration and deployment require exact independent approval.

| ID | Requirement | Current evidence |
|---|---|---|
| S01 | 30 quest objectives and 775 XP | All 30 receipts, objective counts, rewards and detail pages tested. 27 objectives exercised by successful simulation events, with staged positions where required. The first 12 also passed the player interface and reload on Chrome, Edge and simulated WebKit. A full 30-quest interface walkthrough remains outstanding. |
| S02 | Journal and three-objective tracker | All 30 details at five sizes, tracking/collapse and reload exercised. Chrome, Edge and simulated WebKit. Queued quest feedback remains separate from generic action messages. |
| S03 | One-time starting sling and unlimited conventional shots | Save receipt, three weapons and interface equipment tests. |
| S04 | Sprint, sight and sound | Twenty simulated chases, diagonal and stationary movement, indoor/outdoor fixtures, direct hit evidence and legitimate pursuit tested. |
| S05 | Population and schedule | All six scheduled wave totals preserved. Wave reserve and activation are separately measured. |
| S06 | Barricading, defense layers, repairs and escape | 47 placement and repair checks including gate operation, occupied openings and legal exits. 54 survival scenarios over Nights 3–18 verified one reward each; reinforced and advanced cases preserved all three structural openings. |
| S07 | Compatibility and release | 649 automated checks, including the seven deterministic replay checkpoints, passed. TypeScript/production build and dependency audit passed. Browser regression and independently approved integration and deployment remain release gates. |

The tuning lives in combat.ts, separate from the original reference catalog. Journal receipts use existing persistent XP keys. No identity or shared world-storage changes. The original runtime catalog remains identical to the handoff. Preferences and tracking are optional and per world. On narrow phones the tracker header remains accessible.

## Performance

Windows simulated WebKit, 1024 × 768 CSS pixels at device pixel ratio 2, automatic quality. Baseline bedroom measured 30.7 FPS. Early journal tracker lowered it to 28–29 FPS. Controlled tracker experiments isolated the compositing overhead. Compact translucent tracker rows, with 48 px controls and the same three-objective capacity, restored 32.7–34.5 FPS across three independent runs. The 95th percentile frame time was 34 ms, startup 1.44–1.49 seconds.

Four simulated 30-zombie visible-drove samples achieved 30.7–31.5 FPS, with 231 draw calls and about 200,000 triangles. Three defense samples with six active attackers achieved 30.4–31.3 FPS, with 150 calls and about 128,000 triangles. There is no physical iPad acceptance yet. These timings are specific to the Windows test machine and graphics backend.

## Reproduction

Run the existing suites plus game/qa/journal-combat.spec.ts, journal.spec.ts, journal-play.spec.ts, journal-placement.spec.ts, journal-defects.spec.ts and journal-survival.spec.ts. The isolated browser walkthrough uses game/qa/journal-ui.mjs, journal-details.mjs and journal-home-ui.mjs with chrome, msedge and webkit. Use the isolated Vite server on port 5199, or LB_QA_PORT for the actual isolated port. Use journal-rollback.mjs with the verified previous game directory for same-origin save and rollback checks. No real family data is required.

The seven replay checkpoints passed equality across both art styles, mid-wave swap and reload. The previous main retains the original checkpoint values.
