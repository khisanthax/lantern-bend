# Town development checks · 2026-12-19

Use disposable profiles only. Run npm ci, npm audit, npm test and npm run build. Serve 6dc2619 locally on 5176 and the candidate on 5177. Run node game/qa/stream-review.mjs and node game/qa/upgrade.mjs. Exercise forest.mjs, travel.mjs, music.mjs, controls.mjs, family.mjs, stairs.mjs and the normal preview and device suites. Test login.mjs with an isolated local Worker and freshly built assets in normal and verification modes. Never enable verification on a hosted origin.

## Measured local FPS and p95 milliseconds

| Scene | Chrome previous | Chrome town | Windows WebKit previous | Windows WebKit town |
| --- | --- | --- | --- | --- |
| Walking | 120 / 8 | 120 / 9 | 28.2 / 41 | 28 / 44 |
| Wave | 120 / 9 | 120 / 9 | 27.9 / 41 | 26 / 43 |
| Grove | unavailable | 120 / 8 | unavailable | 31.3 / 36 |
| Crossing | unavailable | 120 / 9 | unavailable | 28.4 / 45 |

Short local samples, Chrome 1366 by 768 and tablet simulation 1024 by 768 at 2x. Physical iPad acceptance remains open. Maintain a bounded tile set, cancel stale loads, retry failures and release outgoing geometry. Four Chrome sweeps held 101 geometries and seven textures, with heap around 11.0 to 11.4 MB. A separate 36-switch test finished with 155 geometries and seven textures. Recheck prolonged sessions on hardware. Compare cold and warm roads separately.

## Compatibility and recovery

Edge and WebKit exercised old and new builds at one disposable origin for both slots. Check outfit, shelf, stairs, inventory and gold. Leave the lane, discover a stop and deplete the grove. Verify exact town reload. The previous reader sees a compatible projection, returning to Home when outside its playable bounds. Saving there can change the next spawn. On re-upgrade check discoveries and depletion alongside changes made in the old build. Preserve pre-town copies, revision backups and same-world metadata. Never clear storage.

Use the private operator and pinned players-mode version with its matching assets. Verify the development profile, live status, directory, routing, secrets, receipt and local fingerprints before staging. Verify the staged version against the still-active original before activation. Check status, rollback availability, anonymous asset denial and both login paths afterward. On confirmed critical regression run node .work/town-ops.mjs rollback from the verified workstation after independent target checks. Repeat live checks. Do not redeploy old templates or restore the former family gate. Keep all private evidence and receipts outside source control.
