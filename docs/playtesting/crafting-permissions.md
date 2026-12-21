# Crafting interface and shared-world gameplay permissions

Owner scope: compact universal station panels derived from the approved Stove reference, full gameplay permission for every admitted member, direct item selection. Baseline b09721c, verified development f57a38d8-0027-4829-b838-98b6a6660b7b; retain as compatible rollback.

| ID | Acceptance requirement | Result before integration |
| --- | --- | --- |
| 1 | Seven crafting views, every station level, compact upgrade requirements and one Upgrade, tap to select with teal state, selected time and combined green/red ingredient quantities, one disabled/enabled Craft, benefits and unlocks | VERIFIED. Hand plus 18 station/level combinations in Chromium and WebKit at 1366×768, 1024×768, 768×1024, 390×844, 844×390 and 320×568. All 185 actions used through the recipe UI per engine. Selected and missing/available states verified. Narrow title, ingredient and footer layout corrected and retested. |
| 2 | Existing and new invited members can craft, build and upgrade, furnish, repair, use stock and barricade without separate grants. Ownership, private bags, admission and removal protected. | VERIFIED locally. Legacy directory rows unchanged and authorized as full members; 370 owner/invitee recipe tests including all upgrades, shared stock and duplicate receipt recovery; concurrent spending and upgrade tests. Guest builds all four modules in Chromium and all four clients synchronize, traverse and reconnect. Four authenticated clients per browser verify invited station crafting/placing, simultaneous shared stock crafting, upgrade, furniture creation/move/cancel/store/damage/repair and reconnect. Unit tests cover permissions, barricades, ownership and all modules. |
| 3 | Permanent direct selection standard; no separate Select controls. | VERIFIED. AGENTS and approved decision updated. Recipe tiles are accessible buttons with pressed state and keyboard support. Current source checked for standalone Select buttons. |
| 4 | Regression, stock concurrency, account membership, save compatibility, desktop and simulated tablets, performance, independent review | TESTED locally. Pre-final suite 2,038 checks passed and audit clean. Chromium/WebKit independent account linking and QR joining passed. Previous personal/practice/shared saves successfully upgraded, four modules and upgraded station loaded in the previous build, progress re-upgraded without loss. Exact fresh-main checks and review required before activation. |
| 5 | Hosted private development only, verified returning login, existing saves/membership, hosted multiplayer, matching assets and compatible rollback | NOT STARTED. Follow the verified operator workflow; current deployment and permissions retained pending review. |

Approved private reference `Archive/04-Stations.png` and `Reference/View-21.jpg` inform the parchment, teal tiles, accent colors, approved illustrations and upgrade placement. Ten reusable approved illustration crops supplement existing item artwork and functional icons. Private screenshots and underlying source artwork are retained outside Git. The illustrated grid scrolls on smaller screens, with details and benefits available on demand.

Three comparative warmed station-panel trials per browser on this workstation:

| Measurement (median of three runs) | Baseline | Candidate |
| --- | ---: | ---: |
| Chromium FPS | 102.8 | 100.9 |
| Chromium p95 frame time | 10.8 ms | 10.9 ms |
| Chromium recipe selection | 129.5 ms | 98.4 ms |
| Simulated WebKit FPS | 11.8 | 20.5 |
| Simulated WebKit p95 frame time | 110 ms | 55 ms |
| Simulated WebKit recipe selection | 228.7 ms | 181.1 ms |

Other local QA was active during this comparison, so the figures show observed results with scheduling variability. Physical iPad performance and actual external Google sign-in remain separate human acceptance checks. No storage names, save schema, account secrets or world directory schema changed. Rolling back also restores the preceding role policy, while retaining newly saved member items, house changes and all memberships. An older client cannot restrict a current member's gameplay.

The initial WebKit route stalled waiting for a harvesting fixture; the revised test imports a stocked disposable house and verifies direct material consumption, then crafting and placement through the UI. The revised route passed. A separate Chromium route also completed gathering before crafting.
