# Lantern Bend current state

Updated 2026-12-21. Approved scope Milestone A including the gameplay and usability refinements. [Private game](https://lantern-bend-development.lantern-bend.workers.dev/).

- Latest main b09721cc7aada34afc4b30573475d9aa8f69570b, [PR #47](https://github.com/khisanthax/lantern-bend/pull/47).
- Verified active development f57a38d8-0027-4829-b838-98b6a6660b7b. Compatible rollback e1a1c36f-6bef-4e4c-bbe4-dadcf06a00ca via guarded rollback:candidate. Preserve the current world epoch and data.
- Current assignment implemented, reviewed, merged and verified live. See [acceptance matrix](docs/playtesting/gameplay-refinements.md) on main and LOGBOOK.md here.
- 1,853 automated checks, zero failures or skips, zero dependency audit vulnerabilities. 392 identical clean assets. Chrome and WebKit device, journal, audio, intro, markers, stock and gameplay passed. Four-player local and two-player hosted reconnect/recovery passed. Existing remembered managed identity, personal slot, memberships and 80 protected files verified live.
- Hosted owner crafted one more clean water from house stock, stock 2 → 1, guest remained connected. No resets or schema/key changes.
- Simulated WebKit 1024x768 at scale 2 idle 30.3 FPS, large Bag 12.7 FPS. Chrome idle and large Bag around 102 FPS.
- Outstanding human acceptance: physical iPad/phone, native home-screen behavior, interactive Google provider, subjective audio. Large Bag in simulated WebKit remains slow.
- Relevant files game/src/journal.ts, intro.ts, radial-controls.ts, workshop.ts, sim.ts, interactions.ts and game/qa/house-stock.spec.ts, marker-stations.mjs, radial-close.mjs, refinement-perf.mjs.
- Private QA evidence remains outside public Git. Do not begin Milestone B without owner approval.
