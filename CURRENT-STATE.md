# Lantern Bend current state

Compact menus on codex/compact-menus, based on main c21d6f5 (development 598f37c9). [Evidence and reference matrix](docs/playtesting/compact-menus.md). See codex/progress-record LOGBOOK.md for approval, deployment and rollback status. Physical devices pending.

Updated 2026-12-21. PR #44 deployed and verified on development. See [20 illustrated screens](docs/playtesting/illustrated-interface.md) and [accounts and recovery](docs/playtesting/independent-access.md). Preserve newer worlds and use only the compatible recovery bridge.

PR #39 visual creator verified live. Prior PR #37 practice combat verified live. See LOGBOOK C1–C5. Physical listening pending.

| Item | Current state |
| --- | --- |
| Approved scope | Milestone A, including shared worlds, account/movement/camera, Moonlight House, crafting, furniture, world streaming and multiplayer simplification/iPad installation. Owner-approved one-time world reset completed; preserve all newer worlds. |
| Latest verified main runtime | `dcf62e298149be5f6f1db0541384de6dba8e82d1` (PR #44) |
| Active development | [Lantern Bend](https://lantern-bend-development.lantern-bend.workers.dev/), Cloudflare version `1a27a41d-413d-4656-bf82-fa2d5ce53975`, verified enabled rollback `e10132d7-2a46-42c2-8d10-bffa775b362e`. Epoch `2026-12-20-fresh-worlds`, browser storage generation 3. Do not restore the old singular-membership release or rerun the reset. |
| Previous release | [Merged PR #29](https://github.com/khisanthax/lantern-bend/pull/29), 10-minute night, 5% joystick and compact radial mobile HUD, deployed and verified. [Acceptance matrix](docs/playtesting/mobile-radials-night.md). |
| Prior assignment | [Visual avatar creator](docs/playtesting/avatar-creator.md) deployed and verified on development. See game/src/creator.ts, game/src/avatar-continuity.ts and game/qa/avatar.mjs. |
| Remaining | Physical iPad touch and native Home Screen/storage/performance acceptance and interactive external Google provider check. Await owner device feedback. |
| Relevant files | [Acceptance matrix](docs/playtesting/multiplayer-install.md), [private build](docs/private-build.md), [standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md), game/src/main.ts, game/src/shared-menu.ts, game/src/store.ts, infrastructure/login/world-membership.mjs, infrastructure/login/world-directory.mjs, game/qa/login.mjs. |
| Latest verification | 1,616 checks, 14 browser suites, clean audit, 312 identical files. Hosted recovery, managed continuity, two-player QR join and reconnect passed. See LOGBOOK. |
| Earlier verification | Two checkouts passed 1583 automated checks, npm audit zero, byte-identical 292-file candidate and bridge. Three-engine four-player/simplified/standalone flows, Chromium/WebKit authentication, gameplay and focused crafting/wave switching passed. Paired Chrome 4-client FPS 109.1–109.5 before, 113.0–113.6 after. Live returning disposable identity, appearance, shared membership, new world, three-word child enrollment, remote movement and reconnect verified. Hosted signed personal copy into isolated simulated standalone passed; original retained and overwrite rejected. 288 protected paths denied and 4 public installation paths matched. Provider active version reverified. |
| Addendum verification | 1585/1585 automated checks, zero audit vulnerabilities, exact fresh build and prior/new save rollback passed. Actual Chrome and simulated WebKit verified radial input, ten slots, furniture, layout and authenticated standalone; four-player Chrome passed. Paired 390×844 Chrome 102.7→102.7 FPS; simulated WebKit 47.0→61.7. Exact final review APPROVED; live mobile radial, returning signed identity/appearance/previous memberships, shared reconnect, 288 protected paths and four public metadata asset hashes verified. |
| Blockers | Physical-device and interactive external Google acceptance remain unavailable. No unresolved release-critical access, save or provider problem identified. |

[Continuous checkpoints](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md). Private QA evidence, raw saves, inputs, icon artwork and operator material remain outside Git. Refresh after significant checkpoints, integration and verified deployment.

[Radio and yard](docs/playtesting/radio-yard.md) on codex/radio-02-08. See progress-record for current review, activation and rollback status.
