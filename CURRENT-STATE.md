# Lantern Bend current state

Updated 2026-12-21.

| Item | Current state |
| --- | --- |
| Approved scope | Milestone A, including multiplayer, Moonlight House, crafting, streaming, intro, journal, approved illustrations and gameplay/usability refinements. Preserve current world epoch and account data. |
| Latest verified main | 68f6586 (PR #46 compact menus) |
| Active development | [Private site](https://lantern-bend-development.lantern-bend.workers.dev/) version e1a1c36f-6bef-4e4c-bbe4-dadcf06a00ca. Compatible rollback 598f37c9-9140-4c2c-8048-1a2c1491f826. |
| Assignment | codex/gameplay-refinements. [Numbered matrix and evidence](docs/playtesting/gameplay-refinements.md). |
| Implementation | Quest clarity, cinematic transition, automatic device controls, unlimited player bag, house stock crafting, functional markers. Current shared stock and save identifiers preserved. |
| Recent checks | 1851 automated checks in prior refinement run, then 189 focused stock/permission checks. Chrome and WebKit device defaults, all seven radio clips, four-person radio and recovery; 13 station/container marker clicks on Chrome. Final exact candidate verification pending. |
| Relevant files | game/src/journal.ts, intro.ts, radial-controls.ts, workshop.ts, sim.ts, interactions.ts, game/qa/house-stock.spec.ts, refinement-perf.mjs, marker-stations.mjs. |
| Pending | Final exact candidate tests/review, deployment and live verification. Physical iPad/phone, human audio and interactive Google provider acceptance. |

[Continuous GitHub checkpoints](https://github.com/khisanthax/lantern-bend/blob/codex/progress-record/LOGBOOK.md). Private QA evidence and source artwork remain outside Git.
