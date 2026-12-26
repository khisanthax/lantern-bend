# Gameplay and usability refinements

> Historical checkpoint. See [current acceptance and release status](completeness.md) before using any pending status or rollback instruction.

Baseline 68f6586, active e1a1c36f. Owner authorized the following changes for private development only. Prior rollback is 598f37c9. Current release is proposed rollback. Numbered acceptance matrix (update with evidence before release).

| ID | Expected behavior | Baseline / status | Verification |
| --- | --- | --- | --- |
| 1 | Radio activation, signal, individual calls, replay, emergency, stairs, independent receipts | existing code, retest | radio-idle, radio-routes, broadcast-browser, four-player radio |
| 2 | All 50 objectives actionable, camera two checks, skip, replenishable yard | unclear titles and partial guidance | opening route, journal details, yard, quest matrix |
| 3 | Preloaded intro transition, skip, reduced motion | immediate cut | browser actual completion and skip, timing |
| 4 | Phone radial, tablet and desktop standard, manual overrides | short viewport misclassified | control matrix and radial browser |
| 5 | Unlimited inventory, ten links, pack continuity | enforced capacity | large bags, all pickup, transfer, crafting, pack tests |
| 6 | Crafting from bag then authorized house storage, all stations, atomic and permissions | bag-only crafting, already shared house-wide stock | catalog all recipes, stock changes, concurrent settlement, room recovery |
| 7 | Functional icons, object click, distance, floor, clutter, move mode | radio alone | marker catalog and browser navigation |
| 8 | Accounts and all saves preserved | no storage migrations planned | existing fixtures, mixed worlds, prior/new releases |
| 9 | Independent approval and live verification, performance and rollback | NOT STARTED | exact candidate gates, Chrome/WebKit, hosted sessions |
| 10 | GitHub progress and current state | IN PROGRESS | sanitized checkpoints |

## Acceptance evidence

1. Existing radio state machine preserved. Both engines verified the seven clips, individual captions and replay. Four authenticated clients verified two independent pickups and two foot-of-stair warnings, recovery and reconnect. Radio-first visibility preserves out-of-order receipts. Stationary repeat checked on WebKit; final rerun pending.
2. All 50 objectives have explicit guidance tied to gameplay receipts. Camera rotation/zoom, Bag inspection, room visits, eating/drinking and trap crafting/placement have independent visible checkmarks. Journal awards and full opening route tests, all yard quantities and timed replenishment passed. Chrome details at five sizes passed; final WebKit repeat pending.
3. Protected intro skips with observed playback in Chromium. Preloads approved destination and keeps modal through fade and startup. Natural ending and reduced-motion fixture tests underway.
4. Both engines verified phone defaults, iPad and desktop defaults including orientation. Explicit overrides and wheel interaction in the existing radial suite. Retain on-screen multitouch functionality.
5. Transfers, pickups, backpack removal, 10-slot shortcuts and saves retain quantities above historical limits. Bag pages show 24 item types and retain selection and all underlying item counts.
6. 185/185 recipe and upgrade tests consume bag first, shared stock second; cancellation, depleted stock, basement/expansion access, concurrent contention, role demotion and cross-world separation covered. One existing world-owned stock is accessed by all eligible physical containers; it is deliberately not duplicated per container. Private player bags remain separate.
7. Six station and seven storage marker types opened their actual interfaces in Chrome; 106 functional/decorative kind classifications checked. Markers appear within eight meters on the visible current floor, avoid controls, characters and each other, and are hidden during Room mode, carrying and panels. Browser interaction and WebKit results tracked in progress record.
8. Prior release personal and shared readers loaded expanded quantities and consumed stock, continued play, then recovered the new format. No schema or storage key change.
9. Isolated 1024x768 five-second frame samples in Chrome and simulated 2x Windows WebKit (old → candidate FPS, p95): Chrome idle 101.4 → 102.0 (10.7 → 10.7 ms), Bag 102.4 → 102.0 (10.7 → 10.7); WebKit idle 32.4 → 30.3 (34 → 37), large Bag 13.1 → 12.7 (87 → 90). Physical iPad pending. Large Bag remains a slow simulated WebKit case. Test deliberately supplies all 185 items at one million units for stress; disposable data only.
10. Sanitized progress-record checkpoints. Final exact review, merge, deploy and rollback receipt recorded there.

## Final integration checks

Clean installation and all 63 + 1,790 automated checks passed. Chrome and WebKit actual intro playback reached the natural ending, skipped with the same fade, and switched immediately in reduced-motion. Both engines verified stationary five-second activation (within 28 ms of target in final samples), repeated calls, pickup and silence. All 50 Journal details passed at five sizes per engine. Chrome and WebKit verified the six station and seven container marker actions. Browser preview gameplay, login fixtures and four-client radio/recovery passed.

A Chrome CDP hold-slide gesture could reach the Bag Close button with pointerdown/up but no click. Fixed stationary touch release fallback only when a normal click was not delivered and the same panel is still open. Cancel delayed fallback on new touch or normal click. Five repeated hold-slide, immediate Close and quick reopen cycles and full Chrome radial/furniture regression passed. No changes to the gameplay simulation, login, or saved format in that correction.
