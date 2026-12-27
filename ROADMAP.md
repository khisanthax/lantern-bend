# Roadmap

Milestone A · [four outstanding corrections](docs/playtesting/household-acceptance.md)
cover conditional replacement art, four-listener native radio, incremental inventory
and a unanimous household decorating pause. Verification in progress.

Milestone A remains open. [Current evidence and holds](docs/playtesting/completeness.md) supersede older progress estimates. Resolve playback, room continuity, inventory timing and release evidence separately from replacement art, missing speech and owner device checks.

Milestone A item artwork acceptance is tracked in the [item artwork matrix](docs/playtesting/item-artwork.md). Corrected replacements for ten withheld source drawings and physical-device acceptance remain outstanding.

Milestone A compact interface acceptance follows the [reference matrix](docs/playtesting/compact-menus.md). Preserve existing illustrations where item-specific art is unavailable.

## 2026-12-21 · PR #41

Milestone A now includes independent accounts, reusable membership codes, My Worlds and the illustrated interface. Physical acceptance remains open.

All milestones follow the [development and QA standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md). Earlier status entries are historical evidence. Verify outstanding criteria separately before claiming completion.

The owner controls sequencing and scope. The targets below describe acceptance criteria. The owner authorized local play, a private hosted development preview and draft review. Later work requires a separate decision.

The multiplayer simplification and iPad installation follow-up is integrated and privately deployed, tracked by [MI01–MI42](docs/playtesting/multiplayer-install.md). Live account, shared world and simulation-based standalone copy checks passed. Physical iPad and interactive external Google acceptance remain pending.

The owner-authorized shorter-night, analog joystick and minimal mobile HUD addendum is integrated and privately deployed, tracked in [N01–V03](docs/playtesting/mobile-radials-night.md). Browser and live regression checks passed; physical iPad acceptance remains pending.

| Stage | Status | Exit check |
| --- | --- | --- |
| Foundation | Established | Public development record, reviewed reference data, independent free infrastructure, separate targets and tested safeguards |
| A · Family preview | Local and private hosted routes verified, physical iPad review pending | Browser play from the upstairs bedroom through a defense, dawn, save and reload |
| A · Player login | Verified on the private development site | [Google and managed sign-in](docs/playtesting/login.md) both reach the game. The shared code is retired. Physical iPad testing remains open. |
| A · Family controls | Live on development · [evidence](docs/playtesting/family-controls.md) | Local walkthroughs and live signed-out checks passed. Verify returning players, physical iPad controls, cold style switching and sustained FPS. |
| A · Illustrated house and stairs | Live on development, art review and physical iPad checks pending | [Review the four changes](docs/playtesting/illustrated-stairs.md), especially the camera cutaway, movement with the shelf, tree silhouettes and sustained frame time. |
| A · Google player access | Deployed to development, real-account acceptance pending | Protected assets and sign-in pages passed live checks. Verify a previously unlisted Google player twice, the original manager, managed login and separate browser worlds. See [results](docs/playtesting/login.md#verified-google-player-enrollment). |
| A · Performance | Deployed privately, signed-in hosted retest pending | [Performance comparison and checks](docs/playtesting/performance-deployment.md). Verify hosted login, progress and play with a disposable player. Sustained 30 FPS in physical iPad Safari remains open. |
| A · Shared worlds and invitations | Live on private development, acceptance in progress | [Acceptance matrix](docs/playtesting/shared-worlds.md). Four actual hosted players, persistent authoritative gameplay, secure enrollment and reconnect. Independent review, integration and hosted smoke tests passed. Physical devices, sustained provider metrics and individual remaining gameplay paths are open. |
| C · Town and forest | Planned | Four blocks, eight shops, renewable resources, routes, professions and collections |
| D · Neighborhood defense | Planned | Rebuild homes with stable floor plans, invite residents, manage upkeep and defend a street |
| E · Campaign | Planned | Five sites and bosses, fair solo completion, continued play and compatible save upgrades |

## First playable review

The owner-authorized [one-time world reset](docs/playtesting/world-reset.md) is verified live following a browser save startup incident. Earlier shared worlds restarted, and old device-local records reset on the next updated visit. Account and world membership access remain in place. Ordinary releases continue to require preservation of all post-reset saves. The next approved work is multiplayer simplification and iPad installation.

Follow the [guide](game/README.md) and the [local](docs/playtesting/milestone-a.md) and [hosted](docs/playtesting/hosted-preview.md) verification records. Still needed are a child's first run without prompts from an adult and frame times on a physical iPad.

1. Start with a walkable bedroom, free wardrobe, furniture and durable local edits. Preserve an accessible private checkpoint for review.
2. Add both floors, carry a bookcase to the kitchen, visit the block, gather supplies and craft a slow mat.
3. Run Day 1 and Try Night 3 in isolated slots using one clock and simulation. Verify attacks, damage, gold, respawn, sleep and dawn.
4. Show both art styles on the same running save. Prove state parity headlessly, during a swap and after reload. Check desktop and touch layouts. Follow the [playtest guide](docs/playtesting/README.md).

The [development Worker](infrastructure/preview/README.md) requires an approved player account. Reverify the target and access controls before every change. No public game endpoint is authorized. The owner brought player authentication and live shared-world multiplayer forward into A. Production and unrelated later milestone features require separate authorization.

## Town and grove

The [town update](docs/playtesting/town-release.md) is live on development and supersedes the local road trial. Continue physical Safari testing, especially during defense.

## Player names

Check badge readability and touch selection on physical Safari. Retain independent world slots and manager-controlled names.

## Interface standard

[Screen inventory](docs/playtesting/ui-inventory.md) and [design rules](docs/decisions/minimal-ui.md) apply to Milestone A and all future screens. Verify physical touch layouts with the family.

## Consolidation review

Preserve all Milestone A features and [private build inputs](docs/private-build.md). The Menu fix is a local candidate. Stable designation requires independent acceptance, fresh main verification and matching release evidence. Only the explicitly approved shared-world multiplayer work is included in A.

### Crafting v2 expansion · review

[Track C01–C20](docs/playtesting/crafting-v2.md). Verify the 185-action tree, six stations, inventory, world resources, roaming groups, scheduled defenses and no-loss recovery. Keep private activation gated on exact review, reproducibility and protected continuity checks. Unrelated later milestone work remains deferred.

### Shared worlds and invitations · live on development

[Shared-world verification matrix](docs/playtesting/shared-worlds.md) records the approved multiplayer implementation and remaining acceptance. PR #15 merged and the matching Cloudflare development version is active. Four-player hosted gameplay, QR generation, direct invitation enrollment, reconnect, personal-world return and returning guest login passed. Physical iPad, phone and Chromebook acceptance, native share, and longer provider usage measurement remain open. Keep the existing compatible guest-aware rollback and independent login directory. This records the approved shared-world release and does not designate all of Milestone A stable.

### Survivor’s Journal and home defense · live on development

[Track this expansion](docs/playtesting/survivor-journal.md). Implemented, tested and independently approved. PR #13 merged, the exact development release is active, and protected hosted checks passed. Physical-device play, signed-in hosted gameplay and natural long-form progression acceptance remain open.

### Furniture expansion · live on development

[Track furniture acceptance F01–F07](docs/playtesting/furniture-expansion.md). Fix contextual obstruction placement at each supported opening and add 88 free furnishings, individual movement, rotation, storage, damage and repair, authority and isolated recovery. PR #18 merged, exact development version 3cd25b30-c18a-4a53-bdfe-ee47f33212b1 verified live, with 1,149 checks, independent review, protected access and disposable signed-in tests. Physical iPad, interactive new Google sign-in and simultaneous hosted furniture acceptance remain open.

### Moonlight House and independent housing upgrades · live on development

[Milestone A outstanding-requirements matrix](docs/playtesting/milestone-a-outstanding.md) records the complete approved base, all four independent additive modules, basement and grounds, furniture and opening regressions, preservation, shared authority and release gates. Existing layouts remain playable until explicit safe conversion. No approved build prices are defined; explicit free build is the handoff's fallback. Local implementation, both browser engines' four-player module synchronization, hosted disposable conversion and rollback rehearsal are recorded in the matrix. Physical-device and simultaneous hosted shared-house acceptance remain open.

### Account management, invitations, movement and camera · authorized

Track the [53-item acceptance matrix](docs/playtesting/account-movement-camera.md), scoped invitation recovery, in-place Google linking, real authoritative jumping and camera improvements. Preserve all existing Moonlight and Milestone A behavior, and keep previously outstanding acceptance open until individually verified.

Verified development release 2026-12-20, PR #23, deployed source `19db2837`, serving `25c1dc83` with compatible account-aware rollback `7abe7a24`. All 1,573 automated checks, browser regression and exact independent review passed. Live protected assets, returning existing manager and disposable managed login, save continuity and real two-player invitation/jump/reconnect passed. Physical iPad numeric performance and independent live Google linking remain pending; retain the complete acceptance matrix and previously outstanding Milestone A requirements.

Milestone A opening v2 and menu logout remain in release QA. See [acceptance](docs/playtesting/opening-v2.md).

## Milestone A · Radio and yard

Owner-approved radio-first guidance with five-second stationary activation, repeated calls, contextual private broadcasts and shared renewable starter resources. Preserve quest keys, early credits and later exploration. [Availability and QA](docs/playtesting/radio-yard.md). Deployment tracked separately in the progress log.
