# Lantern Bend current state

Updated 2026-12-20 after verified development activation. This summary complements the authoritative logbook and acceptance matrices.

Practice combat candidate from `9bc52cc`. See LOGBOOK C1–C5, `game/qa/practice-combat.mjs`, `game/qa/upstairs.spec.ts`. PR #35 remains the rollback baseline. Physical listening pending.

| Item | Current state |
| --- | --- |
| Approved scope | Milestone A, including shared worlds, account/movement/camera, Moonlight House, crafting, furniture, world streaming and multiplayer simplification/iPad installation. Owner-approved one-time world reset completed; preserve all newer worlds. |
| Latest verified main runtime | `796f846aab1f02c67c4b568f19a68e4ad4e50797` (PR #35) |
| Active development | [Lantern Bend](https://lantern-bend-development.lantern-bend.workers.dev/), Cloudflare version `1783a10d-df64-4cc0-a350-0f079100cfbf`, verified enabled rollback `8ea1285d-1741-4085-b8cc-9b1919985267`. Epoch `2026-12-20-fresh-worlds`, browser storage generation 3. Do not restore the old singular-membership release or rerun the reset. |
| Previous release | [Merged PR #29](https://github.com/khisanthax/lantern-bend/pull/29), 10-minute night, 5% joystick and compact radial mobile HUD, deployed and verified. [Acceptance matrix](docs/playtesting/mobile-radials-night.md). |
| Current assignment | [P0 room recovery](docs/playtesting/room-recovery.md) and #31 first-floor starts merged and deployed. 1,590 checks passed, 30 minutes with four local clients, two signed hosted clients passed. Refresh open tabs before joining. |
| Remaining | Physical iPad touch and native Home Screen/storage/performance acceptance and interactive external Google provider check. Await owner device feedback. |
| Relevant files | [Acceptance matrix](docs/playtesting/multiplayer-install.md), [private build](docs/private-build.md), [standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md), game/src/main.ts, game/src/shared-menu.ts, game/src/store.ts, infrastructure/login/world-membership.mjs, infrastructure/login/world-directory.mjs, game/qa/login.mjs. |
| Latest verification | Two checkouts passed 1583 automated checks, npm audit zero, byte-identical 292-file candidate and bridge. Three-engine four-player/simplified/standalone flows, Chromium/WebKit authentication, gameplay and focused crafting/wave switching passed. Paired Chrome 4-client FPS 109.1–109.5 before, 113.0–113.6 after. Live returning disposable identity, appearance, shared membership, new world, three-word child enrollment, remote movement and reconnect verified. Hosted signed personal copy into isolated simulated standalone passed; original retained and overwrite rejected. 288 protected paths denied and 4 public installation paths matched. Provider active version reverified. |
| Addendum verification | 1585/1585 automated checks, zero audit vulnerabilities, exact fresh build and prior/new save rollback passed. Actual Chrome and simulated WebKit verified radial input, ten slots, furniture, layout and authenticated standalone; four-player Chrome passed. Paired 390×844 Chrome 102.7→102.7 FPS; simulated WebKit 47.0→61.7. Exact final review APPROVED; live mobile radial, returning signed identity/appearance/previous memberships, shared reconnect, 288 protected paths and four public metadata asset hashes verified. |
| Blockers | Physical-device and interactive external Google acceptance remain unavailable. No unresolved release-critical access, save or provider problem identified. |

[Continuous checkpoints](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md). Private QA evidence, raw saves, inputs, icon artwork and operator material remain outside Git. Refresh after significant checkpoints, integration and verified deployment.
