# Milestone A family acceptance

The starting point was 1709275, including the deployment of 8edf81a. The visual handoff at 587d85b predates both that work and the open Google player implementation. Reviewed the GitHub copy of the prompts, feedback, reference images and stair motion. Dropbox was unavailable. Retained the illustrated assets, camera span and physical staircase. No changes to the Google policy, login Worker, operator configuration in Git, save adapter, Windows launcher, recipes, combat values or fixed step.

## Requirements and evidence

"Local" includes fresh synthetic browser profiles. WebKit here is Windows software simulating tablet touch, with a separate narrow phone test. Physical Safari needs its own acceptance.

| Owner item | Implementation and checks | Extent |
| --- | --- | --- |
| 1 | Checked branch history, six draft reviews, worktrees, private receipt and latest deployed game. The illustrated branch was current. | Verified, GitHub references used |
| 2 | Automatic, Performance, Balanced and High Quality. Repeated scene comparisons and control experiments below. | Physical performance open |
| 3 | Analog stick, 13% dead zone, diagonal normalization, immediate cancellation, drag and pinch. Chromium touch protocol held joystick, drag and attack together. Cancel stopped travel. | Local touch, mouse and keyboard |
| 4 | Camera projection, visibility, culling, outdoor picking and movement use the live angle. Orbit tests turn through bedroom, stopped stair, yard and wave with no action sent. | Sampled views, not every possible occlusion |
| 5 | Inventory hotbar and in-hand models. Switching and attacking without a compatibility click tested. Cooldown and 12 damage within two metres checked. | Local |
| 6 | Chop selects axe, reports chops and resources. Bag explains all three tools. Walkthrough harvested and crafted the mat. | Local |
| 7 | Doors open automatically for the player and close on departure. Enemies still meet an intact barrier. Verified panel, frame and enemy collision before breach, after destruction and after repair in both looks. | Local |
| 8 | Walkers face their focus, wind up and recoil on the attack timer. Health changes drive shaking, splinters, cracks and shattering. Recorded a back door under attack. | Local, accelerated final breach check |
| 9 | Explicit strikes on accessible kitchen glass. Cup and repeat hits during cooldown rejected, damage persisted at reload, repair consumed wood. No climbing action. | Local |
| 10 | Wave, outside and proximity explanations. The old distance check ignored floors. Added floor checks while preserving wave priority. | Local |
| 11 | Ten optional outfit layers, with mutually exclusive clothing groups. Original indices remain readable. Checked preview, application and persistence. | Local |
| 12 | My Gold and House Gold, icons and balance deltas. Verified a single practice reward. | Local |
| 13 | Separate start, resume, confirmed restart and return. Tested dismissal and acceptance with a marked personal world. Removed the personal reset shortcut from that menu. | Local |
| 14 | Per-player browser preference for Daylight Mode. Recorded the bright wave and warning. Held the same clock and attack rules. | Local |
| 15 | Retained both styles, elevated floor, foliage, lamps, wider view, furniture placement, stopping, reversing and resuming mid-flight with the shelf. | Local |
| 16 | Old personal and practice snapshots, including house, player, wearables, glass and in-flight shelf, passed both readers. | Disposable copies |
| 17 | Clean install, audit, type check, release build, replay and browser suites. | See results below |
| 18 | Full defense, reload, reward and Day 4 on the unaccelerated clock. Separate fixtures cover combat, destruction, identity and recovery. | Local |
| 19 | Reviewed requirements, first-use labels, screenshots and recordings, frame timing, identity and restore, deployment safeguards. | Physical review remains |
| 20–21 | Use existing private development target only. | See deployment record below |
| 22–24 | Development history, guide, evidence and limitations. | Draft review, no merge |

## Reproduction

Use disposable profiles. Never import a family save or point destructive fixtures at the hosted service. Run `npm ci`, `npm audit`, `npm test` and `npm run build`. Start the compiled launcher from an isolated copy containing only launch.mjs and game/dist. The source launcher can reinstall dependencies when its stamp is missing, which can conflict with a running Vite process on Windows.

Prepare a fresh parent fixture in a clean checkout with the following commands. Use a separate terminal for each server. Keep both ports on loopback.

```powershell
New-Item -ItemType Directory -Path .work -Force
git archive -o .work/family-base.zip 1709275 game
Expand-Archive .work/family-base.zip .work/baseline
node node_modules/tsx/dist/cli.mjs game/qa/family-rollback.ts
node node_modules/vite/bin/vite.js .work/baseline/game --host 127.0.0.1 --port 5176 --strictPort
npm run dev
```

- On 5177 run `npm run qa -- chromium chrome`, repeat with `webkit` and `webkit phone`. Run `node game/qa/controls.mjs chrome` for placement, touch targets, pinch and keyboard. The reload check waits for the async save reader before inspecting state.
- Run `node game/qa/family.mjs video` and `node game/qa/family.mjs webkit`. Only Chromium injects concurrent fingers. WebKit uses taps and a mouse drag. Scene setup and the accelerated end of a breach are explicit in that harness. The temporary offline check covers local controls and IndexedDB only.
- Run `node game/qa/stairs.mjs record`, `node game/qa/stairs.mjs webkit` and both starting in `blocky`. Use `node game/qa/upgrade.mjs` with both servers. It routes loopback assets through one disposable origin.
- Use the compiled launcher on 4277 with `node game/qa/real-time.mjs chrome review` and `node game/qa/devices.mjs msedge review`, repeating devices with chrome and webkit. The review run used the equivalent isolated ports 4377 and 4477 to avoid disrupting another preview.
- Run `npm run qa:login -- chromium` and `npm run qa:login -- webkit`, then both with the extra argument `verify`. These fixtures use ephemeral signed identities in isolated Workers. Windows uses installed Chrome for Chromium by default. Add `software` to select bundled Chromium. The verify transition is never a deployment option.
- Use `node game/qa/visual-timing.mjs compare` separately from other browser jobs. For additional diagnostics run factors.mjs, composite.mjs, matrix.mjs, performance.mjs and profile.mjs under game/qa. The fixed-buffer and disabled-render probes are diagnostic only. Do not use those rows as acceptance samples.

## Review passes

1. **Requirements.** Checked the deployed branch against the family list. Retained the existing authored rooms and reversible stairs. There is one interactive kitchen window. Decorative panes do not become extra entrances.
2. **First use.** Made the tool names, two balances, practice indicator and consequences of restarting explicit. Reviewed the controls at 320×700, 390×844, 844×390, 1024×768 and 1366×768. The target check now covers the joystick and equipment in addition to the HUD. No child participated in the automated review.
3. **Gameplay and visuals.** A three-touch test initially moved and turned but dropped the attack because a multi-touch sequence suppressed click synthesis. Now the dedicated button attacks on contact. A reversed stair view hid the climber behind the gallery. Added a cutaway projected along the current camera ray and rechecked the recording. Furniture and house controls remain in the 3D scene. The procedural look still has more regular edges and broader areas of flat color than the painted reference.
4. **Performance.** Compared the deployed and updated code at the same viewport with separate fresh profiles. Tested reduced quality and style switching independently. See the measurements below.
5. **Identity and worlds.** Isolated Google fixture, unlisted returning subject, separate second subject, manager, remembered managed login, replacement, revocation, backup and import checks. Both real browser storage engines in the upgrade exercise read the previous world, saved changes with the new engine and reopened both slots with the old one. The walkthrough for login and the full wave use separate synthetic sessions.
6. **Deployment.** Review the ten-file manifest against the isolated release build. Check the serving and newest versions independently. Reuse the identical login bundle with the existing directory and inherited secrets. Confirm no D1 binding or migration, no alternate preview and no production change. Verify the immediate prior version is still available after activation.

## Performance investigation

The 1024×768, 2× Windows WebKit simulation is sensitive to presentation cost. It does not establish a physical hardware diagnosis. From the previous release, identical scenes measured about 17 FPS indoors and outdoors. Reducing the buffer from 0.77 to 0.52 scale, removing shadows, trees, distant geometry, the lower floor or the custom shader separately did little. Hiding outdoor surroundings cut triangle submissions from 219,782 to 71,402 but changed 17 FPS to 18. Skipping drawing entirely reached 62–63. Rendering the same canvas at half the CSS width and height reached 43–44. That last diagnostic shrinks the play area, so it is not shipped.

Keeping full screen, nearest-neighbor scaling plus removing soft interface shadows reached 29 and 28 FPS in those short probes. In an intermediate full-scene test, disabling antialiasing or using an opaque WebGL context did not consistently help. Retained antialiasing on accelerated devices. In a stationary wave sample, omitting outline passes cut 134 draws to 75 and simplifying interface edges helped frame rate. The control sample varied from 24 to 30 FPS within the run, so small differences are uncertain.

- Automatic preserves the original top quality and steps down after two sustained slow windows. Four fast windows are needed for recovery. The lower levels avoid the dynamic shadow pass, simplify walker outlines and interface borders and use less costly canvas scaling. The UI still renders at native text resolution. Performance explicitly selects the lower-cost presentation. Balanced caps the 3D buffer at 850,000 pixels. High Quality uses the original upper budget.
- Reuse two distinct sets of geometry, one per look. Keep item transforms and actor joints independent. Refresh equipped tools, model keys, damage and transforms from the live state. The first switch still constructs the other style. The tradeoff is higher retained geometry. Run `node game/qa/lifetime.mjs` to check six groups of six switches. Forced collections are confined to that test.
- `node game/qa/input-timing.mjs` measured 12 synthetic pointer movements per action. In an intermediate pass, median event to visible-state callback was 31.6 ms for movement and 7.4 ms for camera in Chrome, 17 and 19 ms in WebKit. This excludes touch hardware and physical display delay. The simulation steps at 20 Hz. Camera presentation follows the render cadence. HUD mutations were about 1–2 per second in that sample, with a maximum update cadence of 12.5 Hz.
- The extended browser matrix sampled 144 combinations across Chrome, Edge and simulated WebKit densities, six scenes and both styles. It fixes pixel workload independently of the adaptive path. A 13-walker stress case ran on each browser. Chrome and Edge median draw submission times were 1.1 and 1.3 ms, GPU timers about 2.3 and 2.2 ms where available. No WebKit GPU timer. Browser heap samples do not include all native GPU allocations. Texture counts do not measure exact GPU bytes. Concurrent QA can affect individual diagnostic rows. Use the separate adaptive comparison below for release timing.
- A software-rendered Chromium run measured 3.8 FPS in the bedroom and 8.4 FPS during the wave. A separate 1× WebKit run measured 48.2 and 36.9. Neither represents physical Safari. Frame-rate figures exclude authentication. No gameplay fetches were required on loopback. The live session guard is unchanged.

## Matched release comparison

Windows Chrome 1440×900 at 1× and Windows WebKit 1024×768 at 2×. Each ran the old illustrated game then the family build on loopback with Automatic settings in Storybook. After 3.7 seconds per scene, take the median of three 2.4 second samples per metric. The low uses the slowest 1% of frames. Late counts total all three samples above 33, 50 and 100 ms respectively. Orbit adds rotation to the old zoom-only workload. Combat held six walkers. FPS uses browser animation callbacks, not a physical display probe.

| Browser | Scene | Version | Mean / median / low FPS | p50 / p95 / p99 ms | Late frames | Buffer | Meshes / calls / triangles / textures | Ticks/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chrome | bedroom | Old | 101.4 / 103.1 / 91.7 | 9.7 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 42 / 62 / 144410 / 7 | 20 |
| Chrome | bedroom | New | 101 / 99 / 92.6 | 10.1 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 47 / 63 / 144834 / 7 | 20 |
| Chrome | foot | Old | 101.5 / 102 / 92 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 35 / 55 / 95222 / 7 | 20 |
| Chrome | foot | New | 101.3 / 102 / 92.6 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 44 / 59 / 103638 / 7 | 20 |
| Chrome | trees | Old | 102 / 103.1 / 92 | 9.7 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 44 / 58 / 222690 / 7 | 20 |
| Chrome | trees | New | 101.8 / 102 / 92.6 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 56 / 61 / 228242 / 7 | 20 |
| Chrome | flight | Old | 104.1 / 102 / 91.7 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 42 / 59 / 142188 / 7 | 20 |
| Chrome | flight | New | 101.3 / 102 / 92.3 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 48 / 60 / 142616 / 7 | 20 |
| Chrome | orbit | Old | 101.7 / 102 / 92.3 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 37 / 56 / 98396 / 7 | 19.9 |
| Chrome | orbit | New | 101.1 / 102 / 92 | 9.8 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 49 / 60 / 106820 / 7 | 20 |
| Chrome | combat | Old | 101.2 / 99 / 92.3 | 10.1 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 77 / 135 / 245700 / 7 | 20 |
| Chrome | combat | New | 101.7 / 103.1 / 92.6 | 9.7 / 10.7 / 10.8 | 0 / 0 / 0 | 1440×900 | 87 / 138 / 255060 / 7 | 20 |
| WebKit simulation | bedroom | Old | 18.6 / 19.2 / 15.6 | 52 / 61 / 64 | 126 / 116 / 1 | 787×590 | 41 / 56 / 138692 / 7 | 20.6 |
| WebKit simulation | bedroom | New | 37.1 / 38.5 / 30.3 | 26 / 31 / 33 | 0 / 0 / 0 | 828×621 | 46 / 57 / 139114 / 7 | 20.2 |
| WebKit simulation | foot | Old | 18.4 / 18.9 / 15.6 | 53 / 62 / 64 | 134 / 100 / 0 | 787×590 | 34 / 55 / 95220 / 7 | 20.5 |
| WebKit simulation | foot | New | 37.9 / 38.5 / 32.3 | 26 / 30 / 31 | 1 / 0 / 0 | 828×621 | 42 / 58 / 101156 / 7 | 20.3 |
| WebKit simulation | trees | Old | 18.1 / 18.9 / 15.6 | 53 / 63 / 64 | 132 / 125 / 0 | 787×590 | 42 / 55 / 219782 / 7 | 20.5 |
| WebKit simulation | trees | New | 36.6 / 37 / 29.4 | 27 / 31 / 34 | 3 / 0 / 0 | 828×621 | 51 / 58 / 225330 / 7 | 20.4 |
| WebKit simulation | flight | Old | 17.7 / 18.2 / 14.9 | 55 / 65 / 67 | 127 / 125 / 0 | 787×590 | 37 / 55 / 134012 / 7 | 20.6 |
| WebKit simulation | flight | New | 36.3 / 37 / 29.4 | 27 / 32 / 34 | 6 / 0 / 0 | 828×621 | 40 / 56 / 134428 / 7 | 20.2 |
| WebKit simulation | orbit | Old | 18.9 / 19.6 / 15.4 | 51 / 62 / 65 | 138 / 82 / 0 | 787×590 | 35 / 55 / 96136 / 7 | 20.5 |
| WebKit simulation | orbit | New | 39.4 / 40 / 30.3 | 25 / 30 / 33 | 1 / 0 / 0 | 828×621 | 47 / 59 / 104340 / 7 | 20.2 |
| WebKit simulation | combat | Old | 17.9 / 18.9 / 14.5 | 53 / 66 / 69 | 129 / 125 / 0 | 787×590 | 73 / 130 / 126326 / 7 | 20.4 |
| WebKit simulation | combat | New | 38.4 / 40 / 31.3 | 25 / 31 / 32 | 2 / 0 / 0 | 828×621 | 82 / 92 / 135722 / 7 | 20.2 |

The new high-density WebKit samples roughly doubled throughput while maintaining the 20 Hz clock. Desktop rates stayed near 101 FPS. This does not establish sustained physical iPad performance. A single navigation to the first populated scene measured 1306 → 834 ms in Chrome and 1223 → 1056 ms in WebKit. Startup includes local module serving and cache effects, so do not infer a cold-load speedup. Neither revision issued further requests during the measured scenes.

| Operation, median ms | Chrome old → new | WebKit old → new |
| --- | --- | --- |
| save | 2.8 → 2.3 | 5 → 5 |
| load | 1 → 1.1 | 2 → 3 |
| serialize | 0.1 → 0.1 | 0 → 0 |
| pick | 0.9 → 1 | 1 → 1 |
| swap | 51.8 → 0.1 | 125 → 0 |
| path | 0.4 → 0.5 | 0 → 0 |
| collision1000 | 0.3 → 0.2 | 0 → 0 |
| wave100 | 17.2 → 9.1 | 10 → 12 |

Zero means below timer resolution. The swap microbenchmark calls the scene builder directly on the current style. It excludes painting and cannot measure a visible change of style. Collision and wave rows time batches of 1000 checks and 100 game ticks respectively.

## Local release checks

- npm ci, npm audit (zero reported vulnerabilities), TypeScript, npm test (31 infrastructure and 38 game checks including seeded replay), build and the preview, controls, device, family, stairs, profile, recovery and local login suites passed. Build warned about bundle size. The compiled Chrome walkthrough spent 180.5 seconds in the defense, saved and resumed during the attack, switched styles, received one reward, reached Day 4 and returned to the unchanged personal slot. Measured 101.7 FPS before switching, 104.1 downstairs and 101.7 upstairs after switching.
- Chromium and WebKit ran both normal and isolated verification login fixtures. These covered new and returning synthetic Google identities, manager restrictions, managed enrollment, remembered login, revocation, backup recovery and account separation. Edge and WebKit switched between the old and new games on one disposable origin and read both slots in both directions. Reopening and corrupt-current recovery passed. Interrupted local network testing does not establish offline hosted sign-in.
- Chromium visibility events and WebGL loss were simulated. The browser backend did not deliver every OS lifecycle event. Windows WebKit lacked audio support. Physical app switching, Safari audio and hardware touch latency remain open. No live family save was used.
- On an isolated WebKit stair run the first section measured 34.0 FPS with 34 ms p95. The segment after reload including a cold change of art style fell to 13.7 FPS with 181 ms p95. Both sections passed the control and persistence checks. Warm scene measurements cannot predict the cost of first use. A separate Chrome 36-switch trial held 150 geometries, seven textures, 49 listeners and 208 DOM nodes between the sixth and last swaps. Collected JS heap was 10.16 and 10.24 MB at those points. This is a bounded observation.
- A separate Windows WebKit comparison disabled adaptation and held the buffer at 1097×823. Across three fresh loads the median first switch took 384 → 416 ms. Subsequent switches across 21 samples per build took 345 → 128 ms (click through two animation callbacks). With this fixed workload bedroom FPS was 16.5 → 14.7 and Storybook defense 16.4 → 14.8. The final candidate samples overlapped other QA work in part. There is no evidence of a general speedup at fixed high resolution. Automatic presentation is important on constrained systems.
- The illustrated assets and continuous staircase remain interactive. Procedural materials and silhouettes are still simpler than the painted reference. Screenshots and recordings stay local. The recordings predate the last actor reuse optimization.

## Safety and rollback

New fields are optional. The base look and inventory remain valid when the old engine ignores outfit details and the selected tool. If the earlier engine writes the slot again it can discard those optional additions. Preserve an export before planned rollback. Browser keys, version, origin and slot names stay the same. The old illustrated game supports mid-stair data.

Run `node infrastructure/check.mjs profile development` and `node infrastructure/preview/inspect.mjs status development` on the private operator workstation. Use the private playtest operator's check-rollback action. Match both receipts, serving and latest versions, operator scope, original player directory, inherited credentials, players mode, Worker-first asset handling and route flags. Stop on drift. For an authorized recovery use rollback on the matching previous illustrated Worker and asset version. Repeat profile and status checks, signed-out probes and controlled signed-in tests. Never return to an allowlist or family gate. Keep directory, cookies and site data intact.

## Family iPad check

1. Reload the existing Safari tab in landscape. Confirm your outfit, both worlds and balances.
2. Try moving, turning and attacking together. Release the stick, then switch apps and return. Confirm movement stops.
3. Carry the shelf onto the stairs. Stop, turn the camera, reverse and finish downstairs.
4. Try a door and a tree. In practice, watch the walkers pound an entrance. Try Daylight Mode.
5. Enable Menu → Frame rate. Compare Automatic and Performance for 30 seconds each in the bedroom and defense. Note FPS and p95 with the iPad model. Keep site data intact.

## Development deployment · 2026-12-18

Staged the reviewed f99ea1b game with the identical login Worker. The first session accepted a manifest with three changes and returned a provider authentication error before version confirmation. Stopped and independently rechecked profile, scope, original serving and latest version, original receipt, directory and rollback. The fresh session needed no further uploads for that manifest. Verified staging before moving development traffic. The provider now shows the reviewed candidate as both latest and serving 100%. The postflight profile, status and read-only rollback checks passed. Directory, inherited secret bindings, Worker-first routing, disabled version previews and the QR destination are unchanged. No production or database changes.

All 12 distinct candidate and previous game paths denied unauthenticated GET, HEAD and range requests including a retired cookie. The old endpoint stayed closed and both sign-in script hashes matched. Chrome, Edge and tablet WebKit reached managed setup and the Google challenge. Only expected signed-out 401s appeared in the Chromium console. No page exceptions. Version and manifest verification does not independently compare protected bytes through an authenticated browser. There was no active disposable hosted login. Real Google continuity, returning managed access, hosted gameplay, physical Safari performance and family usability remain to be checked.
