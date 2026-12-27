# Four Milestone A corrections · acceptance record

Base 570a1b4, branch codex/milestone-a-four. Use this table for this assignment.
Prior milestones retain their own tests. No personal identities, artwork or private
fixtures belong here. Status is scoped to the evidence in the corresponding row.

| ID | Expected outcome | Status | Verification, defects and remaining evidence |
|---|---|---|---|
| 1.1 | Retain 303 approved mappings and images | TESTED | Private extraction and approved map comparison. Five original runtime atlases reproduced, 1,627,772 total bytes. |
| 1.2 | Match approved replacements and verify all 313 | BLOCKED | Original 313 cells accounted for. Ten withheld IDs in the [item register](item-artwork.md) require distinct approved replacement files. Keep prior fallbacks until then. |
| 2.1 | Signed full, partial and denied audio requests | TESTED | Local protected Worker, disposable listeners. Compared the actual four source files with responses, 16 ranges, invalid offsets, anonymous denial. No account or access changes. |
| 2.2 | Decode, play and finish concurrently across four independent WebKit listeners | IN PROGRESS | See native player checks in game/qa/radio-media.mjs. Windows WebKit reported code 4 before playback on the signed fixture. Report native clocks and overlap separately. |
| 2.3 | Retain subtitles, audio settings, personal progression, ordering and reconnect safety | IN PROGRESS | Focused media tests and signed listener cases. Require authentic completion and an individual receipt. |
| 3.1 | Retain tiles, inventory state and shortcuts on unrelated room traffic | TESTED | inventory-room.mjs, Chrome and Windows WebKit. 30 and 32 snapshots with four clients, tile and grid retained. Item detail changed twice during selection. Original build dropped 48 images and disconnected the grid over 31 snapshots with identical actions. Equipment page, storage round trip and peer isolation passed. |
| 3.2 | Preserve unlimited bag, artwork, hotbar, equipment, storage and navigation | IN PROGRESS | Reuse existing artwork, inventory and shortcut tests. Check overlays and touch/keyboard interaction. |
| 3.3 | Measure frame time, DOM work and sustained iPad target | IN PROGRESS | milestone-bag.mjs results below. Actual iPad measurement pending. |
| 4.1 | Room request for any member, 30 s vote, unanimous connected consent | TESTED | makeover.spec.ts includes requester, four votes, expiry, cancellation, replay and interrupted consent. |
| 4.2 | All home, safe, no threats, indoors only | TESTED | Server checks at start, during ballot and at activation. Refuse unsafe player, stairs, carry, threat and outside destinations. |
| 4.3 | Freeze time, AI, survival, production, resources and crafting | TESTED | Frozen state comparisons with real crafting and movement on stairs. Three-second countdown keeps freeze. |
| 4.4 | Concurrent decorating, synchronization, no double ownership, economic isolation | TESTED | Simultaneous furnishing, collision and authority checks. Four signed browser clients placed two rugs, observed all copies, resumed and reconnected. |
| 4.5 | Resume, disconnect, join, revocation, reconnect, persistent items | TESTED | Unit and SQLite tests plus four authenticated clients. Explicit refusal, Home refusal, stair movement, two rugs, non-owner resume (3,169 ms), identity and persisted reconnect. No durable pause flag or save migration. |
| 4.6 | Room and controls accessible in solo, shared, phone, tablet, desktop | IN PROGRESS | Inspect private captures and exercise reachable controls. |
| 5.1 | Regression, access, recovery and independent review | IN PROGRESS | Record exact tested revision. |
| 5.2 | Merge, guarded private deployment, compatible rollback, live verification | NOT STARTED | Hold pending gates. |

Checkpoint: 16 rows. Eight tested (1.1, 2.1, 3.1, 4.1–4.5),
one blocked, six in progress and one awaiting release. Independent approvals: 0.
Tested describes the named checks only.

## Backpack measurements

Windows host, fresh disposable local game, 18 additional stacks. Each run used
three fresh pages per engine, 300 ms settling, three seconds of gameplay plus
three seconds with Bag open, same item assets decoded. Frame timing includes
slow frames. All data below are desktop browser trials. A physical iPad requires
its own sustained run.

| Browser and viewport | Baseline Bag FPS | Updated Bag FPS | Median p95 frame ms before → after |
|---|---|---|---|
| Windows WebKit touch, 1024 × 768, 2× | 20.6 / 19.1 / 22.0 | 25.1 / 27.6 / 27.2 | 51 → 38 |
| Chrome 1366 × 768, 1× | 101.5 / 101.6 / 101.2 | 100.9 / 101.5 / 102.0 | 10.7 → 10.7 |

Single-factor diagnostics found that turning off artwork left the WebKit drawer slow.
Isolating the opaque paper layer reduced repainting over the moving scene.
Same three atlas transfers, 999,478 bytes. Long frames on opening still require
attention. No physical-device claim.
