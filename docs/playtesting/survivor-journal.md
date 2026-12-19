# Survivor's Journal, combat and home defense expansion

Development candidate. Track complete acceptance in the private numbered verification matrix and chronological progress record. All new work requires independent review, save compatibility and guarded deployment.

| ID | Requirement | Current evidence |
|---|---|---|
| S01 | 30 quest objectives and 775 XP | Receipt tests pass. Individual normal-entry routes still need full coverage. |
| S02 | Journal and three-objective tracker | Chrome, Edge, simulated WebKit bag, bat, sling, tracking and reload walkthrough passed. |
| S03 | One-time starting sling and unlimited conventional shots | Isolated save receipt and three weapon tests passed. |
| S04 | Correct sprint and sound boundaries | 20 actual simulated chases, diagonal and stationary input, indoor/outdoor fixture passed. |
| S05 | Population and schedule preservation | Existing regression suites retained. |
| S06 | Heavy furnishing placement, layer durability and repairs | Layer and repair fixture passed. Full placement and survival checks pending. |
| S07 | Compatibility, QA, performance, exact approval and integration | Pending. No deployment of this candidate. |

The tuning lives in combat.ts, separate from the original reference catalog. New journal receipts use existing persistent XP keys. No shared world storage or identity changes. The original runtime catalog remains identical to the handoff. Display preferences and tracking are optional. On narrow phones the tracker header remains accessible.

The seven replay checkpoints change because the player's starting bag, XP receipts, durability and waves now contain the approved new mechanics. The old main passed the original replay. The updated fixture still requires full equality across both art styles, mid-wave swap and reload.

Run the existing suites plus game/qa/journal-combat.spec.ts and journal.spec.ts. The isolated browser walkthrough uses game/qa/journal-ui.mjs with chrome, msedge and webkit. Use a local Vite server on port 5199, or LB_QA_PORT for the actual isolated port.
