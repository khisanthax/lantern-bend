# Illustrated Milestone A review

Local Windows build, 2026-12-18. Work started from the playable successor at `aadbec5`. The owner approved the four visual and movement changes in the handoff at `587d85b`. The running game uses original procedural surfaces and interactive models. Reference images, movies, synthetic saves and raw measurements are excluded from the build and public history. No merge, hosting change, Google patch, paid work or multiplayer.

## Run a separate preview

Use a new browser profile for testing. In PowerShell at this branch's root run the following commands with Node 24.

```powershell
npm ci
npm test
npm run build
$env:LANTERN_PREVIEW_PORT = '4277'
node launch.mjs --no-open
```

Open the local build at `http://127.0.0.1:4277/` on the same computer. The private Windows review package includes a copy of the launcher set to that port. Extract the whole folder before double-clicking **Play Lantern Bend.cmd**. The checked-in launcher retains its original port. A different hostname, port or browser profile has separate IndexedDB worlds. The development site uses the same game bundle and its own browser storage.

## Visual review

The original and revised captures share a disposable practice world, Day 3, 2 minutes of daylight elapsed, matching avatar, furniture, angle and camera position, and a 1024 × 768 viewport. Compare the bedroom at 10.2 and at 13.056, the hall at 13.056 and the full floor at 19. Inspect the real HUD at normal size. Look at the post spacing, boards, warm windows, porch roof, wall thickness and shadows. Moving a seat, turning the lamp off and lifting the shelf were separate live actions.

- The first chair treatment produced alternating stripes. The replacement is a creased cover with its own shape and weave. The desk and bedside lamp light sources follow their furnishings. The upright figure uses the equipped look.
- A first stair cut hid the carrier halfway down. The near side now recedes ahead of the player. A later night recording exposed a similar problem at the window. Its upper frame now yields as attackers approach. The glass and shelf continue to take damage.
- Tests found non-finite branch transforms in the first tree pass. Fixed the vector length calculation and added finite-attribute checks for all six variants in both looks. Color, growth, harvest and independent transforms retain regression coverage.
- This still reads as stylized 3D. The illustrated targets have more irregular ink, nuanced faces, fabric folds, tree crowns, weathered siding and street clutter. Foliage uses repeated leaf sprays. The cutaway has a stippled edge. Feet use an approximate joint solve. The kitchen and stair are separate in the playable floor plan. Owner art review remains open.

## Checks

Use `npm run dev` on loopback port 5177 for the browser adapter. For compiled checks use port 4277 and the explicit `review` option. Never aim these scenarios at a family account.

| Check | Result |
| --- | --- |
| Clean install, TypeScript, production build, audit | Passed. The approximately 750 kB minified JS bundle still triggers Vite's chunk-size warning. Audit found zero vulnerabilities. |
| `npm test` | 31 Node checks plus 29 game checks. The seven canonical replay digests still match. The navigation digest keeps the historical endpoint and separately checks the new landing. The profiler now samples tick 309 instead of 240 because the approach and descent take 99 ticks. It preserves 210 wave ticks. |
| `npm run qa -- chromium chrome`, `npm run qa -- chromium phone chrome`, `npm run qa -- webkit` | Desktop, phone and tablet routes passed. The desktop sequence includes dressing, decorating, both looks, the shelf, gathering, mat crafting, combat, mid-wave reload, sleep, Day 4 and separate slots. |
| `node game/qa/controls.mjs chrome` | Wheel, two-finger pinch without a game command, moving and sitting, save, reload, touch targets, stove, food, run and map passed. Checked five viewport sizes. |
| `node game/qa/devices.mjs <engine> review` | Chrome, Edge and WebKit passed on the local package during development. The old tablet tap projected onto a wall, so the retest taps an identified clear floor position and still requires movement. Browser restart and backup recovery passed. Chrome and Edge passed synthetic hide and resume, audio and WebGL restoration. Native freeze events were unavailable in headless testing. Windows WebKit had no Web Audio API. |
| Offline player checks | Local signed Google fixtures, separate identities, managed setup, remembered device, revocation and recovery passed in Chrome and WebKit. An overloaded software Chromium session timed out on a menu click. The same fixture passed using the system Chrome channel. No live credentials or authentication changes. |
| `node game/qa/real-time.mjs chrome review` | Completed the compiled defense twice at normal speed. The final run reached dusk with a barricade and mat, switched from Storybook to Blocky, reloaded, survived the wave, slept, reached Day 4 and returned to the unchanged personal world. Exactly one 18-gold house reward. |
| `node game/qa/stairs.mjs` and `node game/qa/stairs.mjs webkit` | Keyboard entry, tapping a tread, stop, reverse, zoom restoration, map routing, reduced motion, carrying both ways, switching styles while carrying, mid-stair IndexedDB reload and the same single 120 HP shelf placed at the kitchen window. |
| `node game/qa/stairs.mjs record` | Recorded an uninterrupted, silent 1280 × 800 route from the lower floor through reversal and pickup to the kitchen, yard, street and Night 3 attack. HUD and floor labels hidden. Controls drive the game after preparing a disposable save. |

## Frame timing

Use `node game/qa/visual-timing.mjs compare` with a disposable copy of the prior game served on port 5176 and this branch on 5177. To prepare the comparison on Windows, use a new empty ignored folder, run `git archive --format=zip --output=.work/prior.zip aadbec5 game`, extract the archive to `.work/prior`, then run `node node_modules/vite/bin/vite.js .work/prior/game --host 127.0.0.1 --port 5176 --strictPort` in a separate terminal. The script opens one browser at a time. Each pair uses Storybook, the same 13.056 span and camera, the same inputs and the standard adaptive renderer. Each scene warms for 2.5 seconds before three 2.4-second samples. Numbers are the median of each metric across the three samples. Combat includes six active walkers. The old game had no physical transit to time, so the matched stair row is the foot of the flight.

| Windows engine and scene | FPS before → after | Mean ms before → after | p95 ms before → after |
| --- | ---: | ---: | ---: |
| Chrome · bedroom | 102.1 → 101.4 | 9.8 → 9.9 | 10.7 → 10.8 |
| Chrome · stair foot | 102.0 → 100.9 | 9.8 → 9.9 | 10.7 → 10.8 |
| Chrome · trees | 102.5 → 101.0 | 9.8 → 9.9 | 10.7 → 10.7 |
| Chrome · defense | 101.4 → 101.7 | 9.9 → 9.8 | 10.7 → 10.8 |
| WebKit simulation · bedroom | 15.0 → 15.9 | 66.7 → 62.8 | 73 → 67 |
| WebKit simulation · stair foot | 16.5 → 16.9 | 60.7 → 59.3 | 66 → 64 |
| WebKit simulation · trees | 16.5 → 17.7 | 60.7 → 56.5 | 68 → 63 |
| WebKit simulation · defense | 16.7 → 16.4 | 60.0 → 60.9 | 68 → 69 |

Hardware-backed Chrome used 1440 × 900. Windows WebKit simulated touch at 1024 × 768 and 2× density. Its median drawing buffer changed from 1097 × 823 to 787 × 590 under load. The UI renders independently of that buffer. A separate 1×, 1024 × 768 WebKit check with `node game/qa/performance.mjs webkit` measured 65.6 FPS in the bedroom and 44.0 FPS during the wave. The 1× and 2× simulations have different pixel workloads. These are end-to-end adaptive results. Sustained 30 FPS on a physical iPad remains unverified. Measure on the device via **Menu → Frame rate** and compare the bedroom, stairs, forest edge and window attack for at least 30 seconds each.

A separate Chromium software-rendering check (`node game/qa/performance.mjs`, SwiftShader) produced 4.5 FPS in the bedroom and 10.1 FPS in the wave. This fallback was too slow for comfortable play. Hardware acceleration is recommended.

### Traversal and switching

The prior build transferred between floors in one tick. For this branch the silent recording sampled 768 frames with a player on the stairs at 101.2 FPS and a 10.8 ms p95. Separate WebKit 2× samples included a stopped reversal and a style change while carrying. They measured 17.2 FPS with 86 ms p95 through the first save and 10.4 FPS with 233 ms p95 from reload through the return trip. These short windows include switching stalls. They do not demonstrate 30 FPS tablet gameplay. During development, three Chrome runs of `node game/qa/profile.mjs chrome` each completed eight combat swaps. Geometry counts alternated between 40 and 71, with seven textures. This bounded sample does not rule out long-session memory growth.

Run `node game/qa/stairs.mjs blocky` or `node game/qa/stairs.mjs webkit blocky` to begin with an explicitly saved Blocky preference and repeat the silent route without labels. Both passed. They begin with the same prepared practice world, restore the Storybook carry halfway down and finish with the single barricade. The Blocky-first WebKit route measured 21.8 FPS before reload and 13.5 FPS on the return and switch.

## Local rollback

Keep the previous build on its original port. Close this preview and return to that address for an immediate rollback without touching storage. No infrastructure rollback is involved.

For local progress that must travel back, finish the flight in the new build, step clear, save and export a separate copy of each slot. Keep both original revisions. Use the prior build at `aadbec5` in a disposable profile to check the copies. Do not open a mid-flight save with the earlier engine. It does not understand stair state. A round trip with both synthetic slots loaded an old approach, completed the new descent, placed the shelf and passed the previous validator and ascent after landing. No save key, player namespace, backup key or authentication binding changed.

## Development deployment

The owner subsequently authorized development deployment of game revision 8edf81a. The private operator compared the reviewed ten-file build with the local package, confirmed the previous version against its receipt and matched the login Worker byte for byte. The existing players deployment retained its inherited secrets, directory binding, Worker-first routing and development origin. The staged version received traffic only after the runtime and namespace checks passed.

On iPad, let the game save before reloading the existing Safari tab. Reuse the same player and regular browser profile. Select Storybook with the palette if Blocky is saved. Check pinch zoom and try stopping and reversing with the shelf. Keep site data intact.

### Hosted rollback

Finish any climb and save on a clear landing before a planned rollback. Preserve exports and both browser revisions. Earlier game code cannot interpret an in-progress climb. If needed, keep an affected world closed until a compatible build returns.

Run the development profile and live status checks in the [access runbook](../../infrastructure/login/README.md). Use the private illustrated deployment operator in the reviewed checkout with check-rollback. Require the current receipt, matching player directory, inherited login bindings, original route and the immediately preceding version serving aadbec5. Stop on drift. For an authorized recovery use rollback to restore that exact players version and its paired assets. Repeat profile, status, sign-in and asset denial tests. Never restore a family gate, reset the directory or clear local data.
