# Crafting v2 · candidate acceptance

This is the development checklist for PR 12. Use the [checkpoint log](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md) for the latest review, activation status and later corrections. Tests use disposable worlds and fixture identities.

## Player guide

Open **Craft** for hand recipes. Gather branches, fiber, stone and scrap by hand. Make a workbench, open **Bag**, choose the bench and tap **Place**. Walk up to it to build specialist tables. Each station has its own level. Select **Unlocks** to inspect improvements, then **Upgrade** there. You can move the station without losing its level. Tap a locked recipe for the missing count and source. Moving out of reach before completion cancels an unspent order.

Use **Bag** to equip clothing, shields and packs. Select an item, expand **Shortcuts** and choose a slot to link or swap it. **Clear** only removes the shortcut. Tap the bar or press 1–9 and 0. New bags start at ten spaces. Sewing adds packs with 16, 24 and 32 spaces. Use storage before downsizing. Existing capacity is retained.

Boil raw water before drinking. Try noise decoys away from your doors. A sprint beats even a fast walker. Break sight, stop making noise and move away from the last place you were seen. Every third night the house still needs defending. Personal and practice saves remain separate.

## Acceptance matrix

TESTED means the named check ran. It does not certify every interaction, prove physical-device results or authorize deployment. Private evidence records retain individual action and source cases.

| ID | Expected and evidence | Status and remaining work |
|---|---|---|
| C01 | v2 archive integrity, internal checks and baseline | VERIFIED · private inputs retained |
| C02 | Permanent execution and interface rules, governance suite | COMPLETE · PR 11 |
| C03 | Source, operator receipt, bindings and rollback pair | TESTED · recheck before any activation |
| C04 | 185 order tests, 173 ordinary output checks, both browser menu runs | TESTED · accelerated clocks, supplied inputs. Separate earned XP simulation uses staged approaches and surplus ledger |
| C05 | Six individual stations, 12 timed Chrome upgrades, reload, locked and maximum state | TESTED · automatic attachments, verify rendered appearance |
| C06 | Contextual actions and 48px reachability | TESTED · physical usability open |
| C07 | 18 materials, 51 routes, regrowth and cooldown on restore | TESTED · multiple sites per type |
| C08 | 10 shortcuts in three engines across seven widths. 10/16/24/32 capacities and overflow | TESTED · synthetic legacy capacity case |
| C09 | Zone counts, drove, depletion, migration and delayed return | TESTED · repaired three trapped anchors |
| C10 | Protected yard, evidence, search expiry and visible spawn exclusion | TESTED · wide view correction in 9772de4 |
| C11 | Bounded movement below sprint | TESTED · per-step movement assertions |
| C12 | Seven scheduled waves including repeated 50. Natural three-minute practice, sleep and return | TESTED · accelerated defeats separately from real-time timeout |
| C13 | Death during orders, travel, gathering, combat, stairs, placement and carry | TESTED · five seconds then ten seconds protected |
| C14 | Cold startup, route and single-drove stress | TESTED · physical iPad pending |
| C15 | Local login, isolation, old-client write and new-client recovery | TESTED · dense legacy overflow corrected |
| C16 | 477 automated checks and build. Desktop, Edge and WebKit exercised | TESTED · repeat browser suites passed |
| C17 | Independent approval for exact build followed by protected integration | IN PROGRESS · b5a3066 approved, recheck final revision |
| C18 | Paired private activation, rollback and live verification | BLOCKED · pending gates |
| C19 | Verified remote checkpoints throughout | IN PROGRESS · continue through verification |
| C20 | Final reconciliation | IN PROGRESS · no stable tag |

## Measurements

Windows, local Vite, isolated fixtures. The route uses 100 frames per staged scene and changes active actor counts. Do not infer actual iPad speed. Cold runs use 120 frames after initialization. Drove samples last ten seconds each.

| Scenario | Prior | Candidate |
|---|---|---|
| Chrome route | 120 FPS | 120 FPS |
| Simulated WebKit bedroom, school, library, forest, street, wave | 23, 29, 28, 26, 26, 24 FPS | 30, 37, 37, 35, 36, 35 FPS at 9d8496a |
| Single visible drove of 30 | Absent | 119.9–120.1 FPS Chrome, 32.3–35.3 WebKit at bec0f68 |
| Simulated dense tablet startup | 23.0–23.5 FPS, p95 66–69 ms before adaptive start | 38.0–39.1 FPS, p95 28–30 ms at f3af988 |

The dense touch buffer starts at 828 pixels wide instead of 1483 in this simulation. A coarse pointer also covers browsers that report zero maximum touch points. The interface stays at CSS resolution. Sustained headroom restores detail. Drove touch-to-next-frame ranged from 15 to 47 ms on simulated WebKit. No WebKit heap API was available.

### Supplementary stress cases

The dense house fixture in `game/qa/defense-load.mjs` combines six upgraded stations, six furnishings and 18 defenses at Night 18. It starts with 44 in reserve and six active attackers. Three ten-second samples were 119.7–120.1 FPS in Chrome and 28.6–32.5 FPS in simulated WebKit. The first tablet interval dipped under 30 FPS. A staged layout tests load, not placement legality.

Use `game/qa/lifetime.mjs` on loopback with LB_QA_PORT set to the Vite port. The original check sampled a changing camera and inbound wave. Three cold repetitions changed geometry counts between 12 and 18 switches. A longer trace reached 152 by switch 18 and stayed there through 120. Once the camera reached the staged defense and all six attackers were active, three 36-switch repetitions passed. The current test compares 120 switches under the same strict resource equality and simulation assertions. It observed 152 geometries, seven textures, 79 scene children and 49 listeners. Collected heap moved from 11.39 to 12.27 MB. This does not establish an indefinite memory bound.

The exact runtime through 9772de4 passed isolated Chrome and WebKit camera checks and both-client rollback tests. See the checkpoint log for the final candidate and any later review or deployment.

## Reproduction and rollback

Follow the [private build](../private-build.md). Start loopback Vite on 5197. Run the following in addition to existing suites.

```text
node game/qa/catalog-ui.mjs 5197
node game/qa/catalog-ui.mjs 5197 webkit
node game/qa/stations.mjs
node game/qa/entry.mjs 5197
node game/qa/entry.mjs 5197 webkit
node game/qa/shortcuts.mjs 5197 chrome
node game/qa/shortcuts.mjs 5197 msedge
node game/qa/shortcuts.mjs 5197 webkit
node game/qa/practice-clock.mjs 5197
node game/qa/practice-clock.mjs 5197 webkit
node game/qa/drove.mjs 5197
node game/qa/drove.mjs 5197 webkit
node game/qa/crafting-rollback.mjs "<verified prior game directory>"
node game/qa/crafting-rollback.mjs "<verified prior game directory>" webkit
```

The rollback drill uses the actual prior reader and writer, both slots and both revisions. Legacy readers have eight wave places within 30 total. Project at most 22 ambient walkers into that view and retain full order separately. Older clients see unspent orders idle and pending furnishings refunded. Match companion data to world, owner, slot and revision. Preserve progress made under the prior client.

Before any deployment verify the dedicated development profile, current receipt, protected route, bindings and matching immutable assets. Retain the active version and assets together. On critical regression reverify the target and restore that pair through the private operator. Recheck live version, route, asset protection, sign-in and disposable saves. Never restore over player data, replace credentials or use a retired gate.
