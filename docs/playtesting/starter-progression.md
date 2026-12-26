# Starter slingshot and progression audit

> Historical checkpoint. See [current acceptance and release status](completeness.md) before using any pending status or rollback instruction.

## Release requirements

Baseline main 948220a; live development e4949f67-3272-4cc1-a9cc-c7c39567d42a. Retain that version for rollback. Scope: starter slingshot, unlimited shots and actual starter progression blockers; preserve all inventories, quest receipts, house and membership state.

| ID | Required behavior | Current verification |
| --- | --- | --- |
| S1 | Fresh player owns one slingshot in Bag, link 7, unlimited ammunition | VERIFIED locally. Normal/practice fixtures and actual Chrome and WebKit Bag, hotbar, approved artwork, equip, attack, reload and unlimited shots verified. |
| S2 | Existing device-local and shared players with missing sling recover without duplicate grants | TESTED. Pre-fix reproductions: missing item with old receipt; stored sling suppresses repair while writing receipt; shared join never ran personal recovery. One-time checked receipt, stock-first retrieval, repeated loads/joins, private stock isolation passed. Existing full custom hotbar stays intact; Bag lists sling first, empty slot assigned if available. If a player deliberately removes the shortcut, it remains removed. Original craftable slingshot (Workbench 1, 2 wood + 2 fiber) remains available. Four authenticated browser clients upgraded the previous Worker and assets in Chrome and WebKit: two intentionally stored/missing slings recovered from stock first, third player's two legitimate slings retained, both guests fired via hotbar and reconnected. Custom ten-link layout preserved until the player chose a slot via the visible Add to hotbar controls. |
| S3 | All 50 starter quests have obtainable prerequisites and real completion triggers, fresh and returning personal/shared worlds | TESTED. Four full command routes earned every objective; see matrix below. Four admitted players crafted and placed a slow mat each after removal of the normal-world global placement cap, in both base and fully expanded houses; spacing, debit, authoritative ownership and reload verified. Fixed practice trap retained. Chrome playthrough credited Q01–14 through the actual interface, including firing the starter sling. |
| S4 | Login/save protection, tests, independent review, private deployment and live verification | VERIFIED for the earlier starter release. No schema or storage identifier changes. New entitlement receipt uses compatible XP key. 2,049 checks passed (63 + 1,986); audit clean, production build successful. All seven prior canonical gameplay hashes match when excluding the new migration-receipt metadata; the entire current hash including the receipt agrees between graphics and reload. Actual previous/current personal/practice/shared archive upgrade, rollback, newer progress and re-upgrade passed. Hosted prior disposable issue reproduced. Starter release subsequently activated as 39de38f6 (progress record 2026-12-21 19:41). See current matrix for present release gates. |

## Item and objective audit

All 50 IDs remain stable. The four actual full simulation routes in `opening-route.spec.ts` include a previously depleted shared area and missing-sling returning fixture. `starter-sling.spec.ts` covers inventory, receipt, stock-first recovery, original replacement recipe, four-player trap concurrency and archive recovery. Refer to [starter resource distribution](radio-yard.md) for individually measured walking paths, replenishment and four-player quantities. Existing materials are obtainable without starter tools.

| # | Objective | Actual credit and accessible prerequisite or recovery |
| ---: | --- | --- |
| 1 | radio | Take downstairs radio; personal receipt, table near green chair. |
| 2 | walk | Move inside ground floor. |
| 3 | camera | Rotate and zoom, or existing Skip Camera. |
| 4 | bag | Open Bag then inspect owned item; starter tools are present. |
| 5 | journal | Open Journal. |
| 6 | cupboard | Approach cupboard. If removed, craft at Workbench 1 with 5 wood or use existing cupboard. |
| 7 | store | Successfully store spare item. Starter meal, renewable resources; withdraw an item if stock is full. |
| 8 | stove | Open physical stove; replacement Workbench 1, 5 stone + 2 scrap. |
| 9 | inspect | Inspect kitchen glass; intact/damaged/destroyed opening remains identifiable. |
| 10 | workshop | Open workbench; hand craft replacement with 5 wood + 1 stone. |
| 11 | bat | Equip bat; starter or hand craft 3 wood. |
| 12 | swing | Attack with equipped melee weapon; starter bat or axe, replacement bat by hand. |
| 13 | aim | Slingshot shot at least 1.5 m within ground-floor house. Guaranteed fresh tool and one-time returning recovery; original Workbench 1 replacement with 2 wood + 2 fiber; no ammo. |
| 14 | stairs | Complete continuous ascent from ground floor. |
| 15 | target | Hit upstairs practice zombie; if all already killed, practice shot indoors downstairs credits it. |
| 16 | welcome | Visit west and east bedrooms and office upstairs. |
| 17 | rest | Approach bed. Existing bed or free furnishing replacement. |
| 18 | sleep | Tap bed and read availability; no wait for night to receive credit. |
| 19 | look | Choose and wear appearance in safe interior. |
| 20 | move | Carry heavy furnishing from upper to lower floor; free heavy furnishings available, can carry upstairs first. Shared existing window barricade also credits earlier preparation on approach. |
| 21 | window | Confirm heavy barricade at kitchen window; free heavy furniture, or approach existing shared barricade. |
| 22 | map | Open town map. |
| 23 | exit | Approach back doorway within 2 m. |
| 24 | gather | Gather 4 loose wood without axe. Starter yard replenishes. |
| 25 | fiber | Gather loose fiber without tools. |
| 26 | stone | Gather 3 loose stone by hand. |
| 27 | hand | Handcraft pick, 2 wood + 3 stone. |
| 28 | axe | Equip starter axe or hand craft 2 wood + 2 stone. |
| 29 | pine | Fell one tree after successive chops; axe, accessible renewable trees. |
| 30 | berries | Gather 3 berries, renewable yard/gardens. |
| 31 | water | Fill cup or bucket at well; handcraft cup with 1 wood. |
| 32 | boil | Stove 1, 1 raw water; unlimited well. |
| 33 | cook | Stove 1, 3 berries + 1 clean water. |
| 34 | care | Consume meal and clean water from bag or hotbar; renewable prerequisites above. |
| 35 | trap | Handcraft slow mat, 2 wood + 1 fiber, successfully place near clear ground-floor window or door. Fixed global cap preventing subsequent shared players; non-overlapping sites at entrances, one material debit and one credit per action. |
| 36 | weapon | Handcraft spare bat, 3 wood. |
| 37 | door | Confirm heavy furniture at doorway, or approach previously placed shared barricade. |
| 38 | neighbor | Walk near locked neighboring house; residential street. |
| 39 | garden | Harvest any material from actual residential garden source. |
| 40 | scrap | Harvest salvage; starter yard and distinct roadside sources replenish. |
| 41 | landmark | Discover library or school on foot. |
| 42 | trade | Workbench 1, 1 scrap -> 3 nails. |
| 43 | upgrade | Upgrade workbench with 3 wood + 1 nail; existing shared level 2+ credits on approach. |
| 44 | sewing | Workbench 1+, 6 wood + 2 scrap; existing shared table credits on approach. |
| 45 | forest | Reach forest boundary on foot. |
| 46 | timber | Fell 3 trees total, cumulative axe chops and replenishing trees. |
| 47 | mine | Harvest rocky deposit using stone pick; recipe and loose materials in #27. |
| 48 | cover | Fire from inside through open/barred gap; break kitchen glass with starter bat if needed, then equip unlimited sling. |
| 49 | wave | Survive scheduled every-third-night wave. A later wave remains available after death. |
| 50 | repair | After wave repair damage with obtainable wood/scrap or inspect if defenses are undamaged/already repaired. |

Prior saves with existing item counts keep them. Recovery moves one available storage sling rather than creating another, otherwise repairs the old record once. Current play protects the last sling in the same manner as the other starter tools; crafted spares remain transferable. Full custom shortcuts are not overwritten. If a replacement is needed after the repair receipt, craft one with the existing recipe.
