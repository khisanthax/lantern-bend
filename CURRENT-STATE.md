# Lantern Bend current state

Updated 2026-12-20. This summary complements the authoritative logbook and acceptance matrices.

| Item | Current state |
| --- | --- |
| Approved scope | Milestone A, including shared worlds, account/movement/camera, Moonlight House, crafting, furniture, world streaming and multiplayer simplification/iPad installation. Owner-approved one-time world reset completed; preserve all newer worlds. |
| Latest verified main | `adf86424ad12b094166926ca46a4605345495397` (reset release record; serving runtime `a5882f7`) |
| Active development | [Lantern Bend](https://lantern-bend-development.lantern-bend.workers.dev/), Cloudflare version `22797cc6-bd2c-4e61-bb28-42286e30390c`, compatible rollback `16502a4e-b500-4df5-8118-1796d2e59097`. Epoch `2026-12-20-fresh-worlds`, browser storage generation 3. |
| Current assignment | [Draft PR #27](https://github.com/khisanthax/lantern-bend/pull/27), `codex/multiplayer-install`. Implementation approved at `328e4cf`. Efficiency governance is included in this release. |
| Remaining | Final approval, merge, compatible bridge and candidate deployment, real signed hosted smoke, physical iPad installation/storage acceptance. |
| Relevant files | [Acceptance matrix](docs/playtesting/multiplayer-install.md), [private build](docs/private-build.md), [standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md), game/src/main.ts, game/src/shared-menu.ts, game/src/store.ts, infrastructure/login/world-membership.mjs, infrastructure/login/world-directory.mjs, game/qa/login.mjs. |
| Latest verification | Two checkouts passed 1583 automated checks, npm audit zero, byte-identical 292-file candidate and bridge. Chrome, Edge and simulated WebKit four-player and simplified flows passed. Chrome/WebKit regular and verification-mode auth, standalone copy/layout, local gameplay and focused crafting/combat-wave switch passed. Paired Chrome 4-client FPS 109.1–109.5 before, 113.0–113.6 after. Existing live disposable post-reset identity, appearance and shared membership baseline verified. Operator design and source independently approved subject to final gates. |
| Blockers | Physical iPad unavailable. Local gameplay retest and paired benchmark passed. No unresolved provider permission or credential problem identified. |

[Continuous checkpoints](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md). Private QA evidence, raw saves, inputs, icon artwork and operator material remain outside Git. Refresh after significant checkpoints, integration and verified deployment.
