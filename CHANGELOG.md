# Changelog

## Unreleased · Milestone A

- Keep inventory items in place while other household members move. Preserve
  equipped items, quick slots and storage.
- Request Makeover Time in Room. Everyone connected has 30 seconds to agree.
  Decorate while the clock stays still. Any member can resume after three seconds.
- Track protected radio completion and held item-art inputs in the
  [acceptance matrix](docs/playtesting/household-acceptance.md).

## 2026-12-26 · Milestone A audit candidate

Keep the opening call playing during pickup, retry blocked dialogue without awarding unheard completions, suppress reconnect bursts and reduce competing effects and music together. Clarify five previously prepared household tasks and reduce dense inventory painting. [Verification and limits](docs/playtesting/completeness.md).

## 2026-12-21 · Item illustrations (candidate)

303 individually reviewed new item illustrations across the existing crafting, inventory, equipment, storage, furnishing and journal interfaces. Ten unsuitable source drawings keep previous icons. Five protected private WebP atlases; no gameplay, item identity, save or login changes.

- Milestone A: restrict floating interaction circles to functional storage and crafting stations. Other object interactions and independent quest and radio indicators are preserved.

- Milestone A: repair missing starter slingshots in personal saves and existing shared members, use approved slingshot artwork and clear unlimited-ammunition labeling, audit all 50 introductory objectives, and allow distinct non-overlapping slow mats for each shared player.

Milestone A: compact crafting station panels with direct illustrated recipe selection, one Craft button, material availability and upgrade controls. All admitted shared-world members may build, upgrade, craft and edit shared-house furnishings. Administrative ownership remains separate.

Milestone A gameplay refinements: radio-first journal guidance and camera steps, cinematic transition, device-specific control defaults, unlimited bags with paged item views, shared house stock recipe inputs and current-floor functional furniture indicators.

Compact illustrated Journal, Equipment, Display, Audio, Controls and Help. Four primary in-game choices, separate logout and context-aware world actions. Retain mobile wheels and existing save formats.

## 2026-12-21 · PR #41

Released illustrated sign-in, independent password and recovery, world access management and live avatar and HUD adaptations to development.

### Milestone A · Visual creator

Choose a starter after picking your first world. Tap pictures and colors, drag to turn, then choose Done. Use Dress to make changes later. Existing saves skip first-time creation. Practice keeps its own look. If your shared room accepts a change but the account sync fails, the room keeps your outfit. Reopen Dress and select Done to sync it.

### Milestone A · Upstairs combat practice

The three upstairs zombies stay put and never fight back. Use normal melee or ranged attacks. Defeated targets stay down in that world, without a new payout. Hits and falls carry directional sound. Walls and closed entrances muffle zombie voices. Diagonal keyboard movement now stays within the shared room's input range.

### Development · zombie and defensive sounds

Soft moans grow louder and more frequent nearby. Groups sound deeper, outdoor calls sound muffled inside, and stereo follows the camera. Sound controls these effects independently of music.

Listen for directional pounding, rattles and cracking. Sharper double hits warn of low durability before glass shatters or wood collapses. Moving furniture makes a short scrape.

### Shared-world connection recovery · development release

Refresh open game tabs before joining. Continuous movement and discrete commands have separate limits. Interrupted connections resume the same room and stale account tabs cannot replace the active player. See the [incident report](docs/playtesting/room-recovery.md).

### Passive upstairs residents · development release

Three idle harmless zombie residents appear upstairs in normal worlds. New personal and shared-world players start downstairs; existing saves retain their positions. See [acceptance and release status](docs/playtesting/passive-upstairs.md).

### Shorter nights and compact mobile controls

Ten real minutes of night with original saved relative time and existing daylight/wave timing. Five-percent joystick dead zone and continuous captured gestures. Responsive mobile action, equipment, camera and furniture radial menus, compact HUD, adjustable opacity and standard controls alternative. Independently approved PR #29 deployed and live-verified on the existing development site, version `e3ce2e01-2de1-4d19-a0e3-ba1a0651cc61`. Physical iPad acceptance remains pending. See [verification](docs/playtesting/mobile-radials-night.md).

### Multiplayer simplification and iPad installation

Added Single Player and Multiplayer startup, a unified multiplayer menu, multiple persistent memberships, previous worlds and three-word invitation join. Added standalone launch metadata, illustrated installation instructions and account-bound personal/practice device copy. Prior reset and all newer worlds are preserved. Independently approved and integrated in PR #27, deployed to existing development version `574a6048-567b-4750-aea8-b7959166dbec` and smoke-tested with returning disposable and newly invited accounts. See the [acceptance matrix](docs/playtesting/multiplayer-install.md). Physical iPad and external Google acceptance remain outstanding.


## Unreleased

### One-time world reset · verified development deployment

Owner approved clearing all earlier personal, practice and shared gameplay worlds, keeping accounts, sessions, permissions, preferences and a private recovery export. Browser storage upgrades once on the hosted origin. Shared room reset is resumable and removes old gameplay checkpoints while retaining authorized memberships. Loading and stale-save failures now provide visible recovery guidance. PR #25 merged and exact development version 22797cc6-bd2c-4e61-bb28-42286e30390c verified live. See the [acceptance matrix](docs/playtesting/world-reset.md) for verification and release status.

### Account management, invitations, movement and camera · verified development release

Verified Google players can manage new consenting invited players, privately reveal starting words, issue replacement credentials and link a managed profile to independent Google ownership. Added authoritative jump and double jump, Space/F keyboard and adjacent touch controls, lower camera angle with obstruction recovery, fog and distant detail. Local testing and recovery bridge rehearsal recorded in the acceptance matrix. PR #23 merged, independently approved and deployed to the existing private development site. Actual protected asset gate, remembered managed session, saved outfit, live QR enrollment and cooperative jumps/reconnect verified. Physical iPad and live independent Google linking acceptance remain pending.
### Moonlight House and additive housing

New worlds start with the furnished two-floor Moonlight home and fenced property. Existing worlds offer an explicit safe conversion under Room → House. Garden studio, residential wing, lookout and walkout basement can be built independently, with previews and protected saves. Shared rooms apply construction authoritatively and preserve each member's belongings. Furniture and contextual barricades support the new floors and lower entrance. The exact reviewed application and compatibility bridge are deployed and protected smoke-tested. A follow-up corrects armchair labels and floor-specific stair guidance. See the outstanding matrix for remaining physical-device and shared-hosted acceptance.

### Milestone A shared worlds and invitations

Owner authorized real-time cooperative shared worlds, single-use QR invitations and customizable usernames. The development release adds a separately persisted authoritative simulation, opt-in copies of personal worlds, four-player presence, shared resources and crafting, independent player inventories, custom names, local QR creation and automatic remembered-device friend enrollment. Added explicit compatible application disable/re-enable handling. Local authenticated browser and regression evidence is recorded in the acceptance dashboard. Independent reviewers approved the exact runtime. PR #15 merged and the matching development release is serving; four-player live presence and movement, invited enrollment, personal/shared return, managed login continuity and guest remembered login passed. Physical-device acceptance and sustained provider usage remain open.

### Milestone A consolidation candidate

Keep Menu and Map mounted during saves. Verify attack input during the third touch and require a reviewed private package for the game build. No deployment or save change.

### 2026-12-19 · Development and QA

Added mandatory evidence, independent review, correction and release checks with five reusable templates. No game or data changes.

### 2026-12-19 · Minimal interface

Shortened action labels, added illustrated inventory and crafting selection, compacted map and survival cues, and added shared placement validation. Account controls keep accessible labels and hide internal device handles. No world or session migration.

### 2026-12-19 · Player names

Added a noninteractive avatar badge and username menu with approved choices, session-bound updates, managed name protection and local launcher preferences. No save migration.

### 2026-12-19 · Deployed to development

Added town roads, a tracking map, discovered destinations, safe travel, renewable woodland resources and adaptive exploration and wave music. Keep previous saves readable in either direction.

### 2026-12-19 · Private trial only

- Added isolated street streaming and local traversal checks. The existing family site is unchanged.

### 2026-12-18 · Family controls and display settings

- Steer with the stick, orbit by dragging and use a separate Attack button. The selected bat, axe or cup appears in hand. A deliberate Strike glass action damages kitchen glass. Walkers visibly pound doors and windows. Broken door frames remain and repairs restore the panel.
- Mix new outfit pieces, see why dressing is unavailable, track My Gold and House Gold, and resume or restart practice independently. Fixed a downstairs walker blocking upstairs outfit changes outside a wave.
- Choose Automatic, Performance, Balanced or High Quality. Daylight Mode brightens night without changing the clock. Both preferences stay outside the world. [Family checks](docs/playtesting/family-controls.md) describe evidence and limits.

- The development rollout passed provider and signed-out checks. Interactive hosted play and physical iPad acceptance remain open.

### 2026-12-18 · Illustrated Milestone A preview

- New profiles start in Storybook. Timber, patterned plaster, cloth, glass, warm light and cool shadows distinguish the elevated house from the misty street. Existing style choices still work.
- Normal play opens 28% wider. The selected distance returns after temporary views. Near trees have branching trunks, turned roots and layered autumn foliage in both styles.
- Walk onto a full-height staircase. Stop, reverse, change looks or reload with a bookcase in hand. Arrival at either end is part of normal movement. Clocks and attacks continue.
- [Development deployment and rollback](docs/playtesting/illustrated-stairs.md). The same QR code opens the updated game. Sign-in, browser save keys and production remain unchanged.

### 2026-12-18 · Milestone A Google player access

- Added player sign-up by verified Google identity to the development site in players mode. Existing grants keep the same checks. New players cannot claim unassigned family worlds through the old browser import prompt.
- Deployed the paired Worker and game assets to development. The updated sign-in pages and access controls passed live checks. Real-account sign-in and physical iPad verification remain open.

### 2026-12-18 · Milestone A performance

- Reduced long-route collision work and shared repeated scenery buffers while preserving independent objects and both art styles.
- Smoothed automatic 3D quality changes. Added a local FPS and frame-time readout under Menu. Reused icons and skipped unchanged label updates.
- Added [desktop and simulated tablet results](docs/playtesting/performance-deployment.md) and a player-login rollback procedure. Deployed the reviewed assets to private development. Signed-out checks passed. A new signed-in hosted playthrough and physical Safari acceptance are pending.

### 2026-12-18 · Local performance review

- Reject taps with no legal destination nearby before searching the whole floor. Preserve reachable paths, solid interactions and the existing feedback.
- Build exact-size mesh buffers and share walker geometry within each active group. Keep individual animation, picking and both visual styles.
- Added [repeatable local measurements](docs/playtesting/performance.md), path and replay checks, and a local option for device recovery tests. No changes to hosted play, save data or the Windows launcher.

### 2026-12-18 · Private player access

- Added Google sign-in for approved accounts, managed player access with three words, setup passes, session and device controls, and backup recovery.
- Separated each player's local worlds. An optional one-time copy retains existing browser progress.
- Verified both sign-in methods on the live development site before retiring the family code. Removed both old bindings and confirmed prior family sessions no longer grant access. No multiplayer changes.

### 2026-12-18 · Private development preview

- Protected the development site and every static asset with a family code and a seven-day session. Added an operator check and an emergency shutdown command.
- Adjusted rendering resolution on slower displays, accounted for safe areas and improved audio, background tab and WebGL recovery.
- Added hosted desktop and tablet checks for controls, a full defense, browser restart and recovery from a damaged save. The launcher, save format and simulation are unchanged.

### 2026-12-18 · Local family preview

- Added the Windows launcher, two local saves, autosave, recovery and export.
- Furnished two floors, seven locked neighbors and the walkable woods. Added outfit changes, furniture moves, safe decorating, gathering, cooking, traps and defense.
- Added Try Night 3 with the regular world clock, wave rewards and a route to Day 4.
- Added Blocky and Storybook rendering, independent of the saved game. Included replay, placement, account boundary, asset and browser regression checks.
- Kept game captures, generated builds, private references and provider configuration outside version control.

### 2026-12-18 · Project setup

- Established the development record, ownership rules and milestone checks.
- Imported the reviewed design brief and seven reference tables.
- Defined replaceable game components, private player access, world authority and recovery requirements.
- Separated Cloudflare development and production targets and added local configuration checks.
- Verified both database targets with an isolated operator profile and rejected credentials spanning multiple accounts.

No game version has been released.

### Unreleased · crafting v2

- Added hand and station recipes, individual station improvements, renewable supplies, ten linked shortcuts and backpack tiers.
- Added wandering groups, sound investigation, bounded pursuit and grouped defenses. Protected possessions through respawn.
- Added adaptive dense touch startup, camera-aware entry checks and backward-compatible save views. See [verification scope](docs/playtesting/crafting-v2.md).

### 2026-12-19 · Survivor’s Journal and home defense · deployed to development

- Added 30 optional introductory objectives, 775 Survivor XP, a collapsible right-side tracker and permanent journal.
- Added the one-time starting slingshot entitlement, unlimited ranged ammunition, visible projectile feedback, full-speed analog sprint and reduced exterior hearing.
- Expanded furniture and layered defense placement across the playable house, increased durability, added proportional material repairs and retained destroyed furniture identity.
- Corrected phone tracker label fit and panel notification overlap. All locally applicable release checks and live protected-entry checks passed. Signed-in hosted gameplay and physical iPad acceptance remain open. See [verified results](docs/playtesting/survivor-journal.md).

### Milestone A free furnishings and barricading · live on development

Add 88 illustrated free furnishing choices and Room management, natural opening alignment, collision and damage for ordinary furnishings, free placement without crafting rewards, and permission-aware shared furniture actions. Existing station state and save identity remain compatible. PR #18 merged and matching private development version verified live; previous enabled rollback retained. [Acceptance and evidence](docs/playtesting/furniture-expansion.md).

Unreleased opening v2 adds a protected post-login intro, personal radio and stairs warning, 50 journal objectives, illustrated drawer navigation and menu logout.

## Milestone A · Radio and yard

Owner-approved radio-first guidance with five-second stationary activation, repeated calls, contextual private broadcasts and shared renewable starter resources. Preserve quest keys, early credits and later exploration. [Availability and QA](docs/playtesting/radio-yard.md). Deployment tracked separately in the progress log.
