# Lantern Bend current state

Updated 2026-12-20 after verified development activation. This summary complements the authoritative logbook and acceptance matrices.

| Item | Current state |
| --- | --- |
| Approved scope | Milestone A, including shared worlds, account/movement/camera, Moonlight House, crafting, furniture, world streaming and multiplayer simplification/iPad installation. Owner-approved one-time world reset completed; preserve all newer worlds. |
| Latest verified main runtime | `7da2f36ae0d2dfc86060ea6af2e78edc92605347` (PR #27; subsequent release-record changes are documentation only) |
| Active development | [Lantern Bend](https://lantern-bend-development.lantern-bend.workers.dev/), Cloudflare version `574a6048-567b-4750-aea8-b7959166dbec`, verified membership-compatible rollback `4457f227-4700-4010-99e8-83a3b1adcdb4`. Epoch `2026-12-20-fresh-worlds`, browser storage generation 3. Do not restore the old singular-membership release or rerun the reset. |
| Current assignment | [Merged PR #27](https://github.com/khisanthax/lantern-bend/pull/27), `codex/multiplayer-install`. Source and exact deployment independently approved, active and smoke-tested. Efficiency governance inherited by main. |
| Remaining | Physical iPad Home Screen icon, native standalone launch, actual Safari storage behavior and device-specific performance; real interactive Google provider sign-in where available. Await owner playtest evidence. |
| Relevant files | [Acceptance matrix](docs/playtesting/multiplayer-install.md), [private build](docs/private-build.md), [standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md), game/src/main.ts, game/src/shared-menu.ts, game/src/store.ts, infrastructure/login/world-membership.mjs, infrastructure/login/world-directory.mjs, game/qa/login.mjs. |
| Latest verification | Two checkouts passed 1583 automated checks, npm audit zero, byte-identical 292-file candidate and bridge. Three-engine four-player/simplified/standalone flows, Chromium/WebKit authentication, gameplay and focused crafting/wave switching passed. Paired Chrome 4-client FPS 109.1–109.5 before, 113.0–113.6 after. Live returning disposable identity, appearance, shared membership, new world, three-word child enrollment, remote movement and reconnect verified. Hosted signed personal copy into isolated simulated standalone passed; original retained and overwrite rejected. 288 protected paths denied and 4 public installation paths matched. Provider active version reverified. |
| Blockers | Only physical-device and external Google acceptance remain unavailable in this testing environment. No unresolved release-critical access, save or provider problem identified. |

[Continuous checkpoints](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md). Private QA evidence, raw saves, inputs, icon artwork and operator material remain outside Git. Refresh after significant checkpoints, integration and verified deployment.
