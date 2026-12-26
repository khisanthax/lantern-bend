# Milestone A · direct controls · 2026-12-26

Chrome on Windows with disposable personal and signed loopback shared worlds. Both modes used visible player controls and passive objective observations. Each row records observed credit, separate from four command-level opening-route checks. The source of truth for prerequisites is [starter progression](starter-progression.md).

Q01–36 used milestone-route with earlier UI progress retained on retry. Q37–50 used seven independently imported, disposable checkpoints generated using normal simulation actions (milestone-seeds). Only credits earned **after** import count. No inventory grants or position writes for an objective. The room fixture observes the signed client's server snapshots and exposes only the game's projection for pointing. This is segmented coverage, not two uninterrupted campaigns, a four-child playtest, a live identity check or an entire real-time night. The wave checkpoint joins the final 16 seconds.

| # | Trigger | Player control or observation | Fixture | Personal | Shared |
|---|---|---|---|---|---|
| Q01 | radio | Pick up table radio | early | TESTED | TESTED |
| Q02 | walk | Walk with keyboard | early | TESTED | TESTED |
| Q03 | camera | Orbit and change zoom | early | TESTED | TESTED |
| Q04 | bag | Open bag | early | TESTED | TESTED |
| Q05 | journal | Read journal | early | TESTED | TESTED |
| Q06 | cupboard | Open cupboard | early | TESTED | TESTED |
| Q07 | store | Store meal | early | TESTED | TESTED |
| Q08 | stove | Open stove | early | TESTED | TESTED |
| Q09 | inspect | Inspect glass | early | TESTED | TESTED |
| Q10 | workshop | Use workbench | early | TESTED | TESTED |
| Q11 | bat | Equip bat | early | TESTED | TESTED |
| Q12 | swing | Attack | early | TESTED | TESTED |
| Q13 | aim | Fire sling | early | TESTED | TESTED |
| Q14 | stairs | Traverse stairs | early | TESTED | TESTED |
| Q15 | target | Hit practice target | early | TESTED | TESTED |
| Q16 | welcome | Clear upstairs | early | TESTED | TESTED |
| Q17 | rest | Find bed | early | TESTED | TESTED |
| Q18 | sleep | Rest at bed | early | TESTED | TESTED |
| Q19 | look | Wear appearance | early | TESTED | TESTED |
| Q20 | move | Move furniture | early | TESTED | TESTED |
| Q21 | window | Block or inspect window | early | TESTED | TESTED |
| Q22 | map | Read town map | early | TESTED | TESTED |
| Q23 | exit | Leave home | early | TESTED | TESTED |
| Q24 | gather | Gather wood | early | TESTED | TESTED |
| Q25 | fiber | Collect fiber | early | TESTED | TESTED |
| Q26 | stone | Gather stone | early | TESTED | TESTED |
| Q27 | hand | Hand craft | early | TESTED | TESTED |
| Q28 | axe | Equip axe | early | TESTED | TESTED |
| Q29 | pine | Chop tree | early | TESTED | TESTED |
| Q30 | berries | Pick berries | early | TESTED | TESTED |
| Q31 | water | Fill water | early | TESTED | TESTED |
| Q32 | boil | Boil water | early | TESTED | TESTED |
| Q33 | cook | Cook meal | early | TESTED | TESTED |
| Q34 | care | Eat and drink | early | TESTED | TESTED |
| Q35 | trap | Set trap | early | TESTED | TESTED |
| Q36 | weapon | Craft weapon | early | TESTED | TESTED |
| Q37 | door | Block front opening | door | TESTED | TESTED |
| Q38 | neighbor | Reach neighboring house | door | TESTED | TESTED |
| Q39 | garden | Collect garden wood | door | TESTED | TESTED |
| Q40 | scrap | Salvage scrap | door | TESTED | TESTED |
| Q41 | landmark | Discover school | school | TESTED | TESTED |
| Q42 | trade | Make nails | door | TESTED | TESTED |
| Q43 | upgrade | Upgrade bench | door | TESTED | TESTED |
| Q44 | sewing | Build sewing station | door | TESTED | TESTED |
| Q45 | forest | Enter forest | forest | TESTED | TESTED |
| Q46 | timber | Finish third tree | timber | TESTED | TESTED |
| Q47 | mine | Mine iron | iron | TESTED | TESTED |
| Q48 | cover | Fire sling from cover | cover | TESTED | TESTED |
| Q49 | wave | Survive end of scheduled wave | sunrise | TESTED | TESTED |
| Q50 | repair | Repair or inspect window after wave | sunrise | TESTED | TESTED |

Run from a prepared private checkout with a local QA instance on port 5196 and a current build. Use a fresh ignored QA profile only. Run `node game/qa/milestone-route.mjs`, then `node game/qa/milestone-shared.mjs multiplayer` for Q01–36. Run `npx tsx game/qa/milestone-seeds.ts` and pass the seven generated paths under .work/milestone as arguments to `node game/qa/milestone-solo.mjs`. For each shared checkpoint run the shared script with LB_MILESTONE_MODULE set to the file URL of milestone-late.mjs and LB_MILESTONE_FIXTURE to its absolute JSON fixture path. Keep screenshots, profiles and traces private.

Initial automation failures involved camera aim, route reach, the interaction label and event timing. The final runs used the in-game location projection, reachable waypoints, the actual Bench action and completed world updates. No gameplay control or quest condition was bypassed.
